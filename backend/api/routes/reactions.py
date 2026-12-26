"""Textbook reaction product auto-detection API routes."""

from fastapi import APIRouter
from pydantic import BaseModel, Field

from chemistry.reactions import predict_reaction_product

router = APIRouter(prefix="/api/reactions", tags=["Reactions"])


class ReactionPredictRequest(BaseModel):
    reactants: str = Field(..., min_length=1, max_length=600)
    reagents: str = Field(default="", max_length=400)
    conditions: str = Field(default="", max_length=400)
    category: str = Field(default="auto", description="auto | organic | coordination")


@router.post("/predict")
def predict_reaction(payload: ReactionPredictRequest):
    """Auto-detect textbook products for organic or coordination reactions."""
    return predict_reaction_product(
        reactants=payload.reactants,
        reagents=payload.reagents,
        conditions=payload.conditions,
        category=payload.category,
    )
