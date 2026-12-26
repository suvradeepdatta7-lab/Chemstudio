"""Coordination chemistry, magnetism (paramagnetic/diamagnetic), and CN 2–12 geometry routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from chemistry.coordination import analyze_complex, get_metadata

router = APIRouter(prefix="/api/coordination", tags=["Coordination Chemistry"])


class ComplexAnalyzeRequest(BaseModel):
    metal: str = Field(..., description="Metal element symbol (e.g. Fe, Co, Ni, Pt).")
    oxidation_state: int = Field(..., ge=-2, le=8)
    ligand_id: str = Field(..., description="Ligand ID from spectrochemical series.")
    ligand_count: int = Field(..., ge=1, le=12)
    geometry: str = Field(default="auto", description="auto | octahedral | tetrahedral | square_planar | general")


@router.get("/metadata")
def coordination_metadata():
    """Return transition metals, spectrochemical-series ligands, and CN 2–12 geometries."""
    return get_metadata()


@router.post("/analyze")
def analyze_coordination_complex(payload: ComplexAnalyzeRequest):
    """Compute d-electron count, CFT splitting, unpaired electrons, and magnetism."""
    try:
        return analyze_complex(
            metal_symbol=payload.metal,
            oxidation_state=payload.oxidation_state,
            ligand_id=payload.ligand_id,
            ligand_count=payload.ligand_count,
            geometry=payload.geometry,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
