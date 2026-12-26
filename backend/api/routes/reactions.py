"""Organic reaction prediction API routes."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from chemistry.reactions import predict_reaction_product
from chemistry.ml_reaction_prediction import (
    ReactionPredictorUnavailable,
    predict_with_transformer,
    predictor_status,
)

router = APIRouter(prefix="/api/reactions", tags=["Reactions"])


class ReactionPredictRequest(BaseModel):
    reactants: str = Field(..., min_length=1, max_length=600)
    reagents: str = Field(default="", max_length=400)
    conditions: str = Field(default="", max_length=400)
    category: str = Field(default="auto", description="auto | organic | coordination")


class TransformerPredictRequest(BaseModel):
    reactants_smiles: str = Field(..., min_length=1, max_length=1600)
    reagent_smiles: str = Field(default="", max_length=800)
    conditions: str = Field(default="", max_length=500)
    top_n: int = Field(default=5, ge=1, le=10)


@router.get("/engine-status")
def reaction_engine_status():
    """Report the configured transformer provider and existing curated-rule fallback."""
    return {
        "transformer": predictor_status(),
        "rule_engine": {"available": True, "mode": "curated_rules_and_rdkit_smarts"},
        "atom_mapping": {
            "available": False,
            "mode": "optional_rxnmapper_not_installed_in_serverless_api",
            "note": "Atom mapping requires a complete reactants-to-products reaction.",
        },
    }


@router.post("/predict")
def predict_reaction(payload: ReactionPredictRequest):
    """Match known textbook products using curated rules and RDKit transformations."""
    return predict_reaction_product(
        reactants=payload.reactants,
        reagents=payload.reagents,
        conditions=payload.conditions,
        category=payload.category,
    )


class AtomMapRequest(BaseModel):
    reactants_smiles: str = Field(..., min_length=1, max_length=1600)
    products_smiles: str = Field(..., min_length=1, max_length=1600)


@router.post("/map-atoms")
def map_reaction(payload: AtomMapRequest):
    """Map atom correspondence in a complete, already-known reaction."""
    try:
        return map_reaction_atoms(payload.reactants_smiles, payload.products_smiles)
    except ReactionPredictorUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/predict-ml")
async def predict_reaction_ml(payload: TransformerPredictRequest):
    """Predict product candidates through a separately hosted transformer worker."""
    try:
        return await predict_with_transformer(
            reactants_smiles=payload.reactants_smiles,
            reagent_smiles=payload.reagent_smiles,
            conditions=payload.conditions,
            top_n=payload.top_n,
        )
    except ReactionPredictorUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="The configured reaction-prediction service failed. Check its health and logs.",
        ) from exc
