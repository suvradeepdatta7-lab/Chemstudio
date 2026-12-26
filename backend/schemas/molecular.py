"""Pydantic schemas for ChemStudio molecular, auth, and project endpoints."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

StructureFormat = Literal["auto", "smiles", "mol", "sdf"]
ConvertTargetFormat = Literal["smiles", "mol", "mol_v3000", "sdf"]
ItemType = Literal["structure", "reaction"]


class StructureRequest(BaseModel):
    structure: str = Field(..., description="Chemical structure string (SMILES, MOL V2000/V3000, or SDF).")
    format: StructureFormat = Field(default="auto", description="Input format hint.")


class SmilesRequest(BaseModel):
    smiles: str = Field(..., description="Input SMILES string.")


class NameRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=300, description="Systematic chemical name.")


class ConvertRequest(BaseModel):
    structure: str = Field(..., description="Chemical structure string to convert.")
    source_format: StructureFormat = Field(default="auto")
    target_format: ConvertTargetFormat


class ValidationIssue(BaseModel):
    type: str
    message: str
    atoms: List[int] = Field(default_factory=list)


class ValidationResponse(BaseModel):
    valid: bool
    input_format: Optional[str] = None
    canonical_smiles: Optional[str] = None
    errors: List[ValidationIssue] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    note: str = (
        "RDKit validation checks syntax, connectivity, and valence rules. "
        "It does not guarantee chemical stability or experimental validity."
    )


class AtomComposition(BaseModel):
    carbon: int = 0
    hydrogen: int = 0
    nitrogen: int = 0
    oxygen: int = 0
    sulfur: int = 0
    phosphorus: int = 0
    halogens: int = 0
    fluorine: int = 0
    chlorine: int = 0
    bromine: int = 0
    iodine: int = 0
    other_elements: Dict[str, int] = Field(default_factory=dict)


class FunctionalGroupMatch(BaseModel):
    id: str
    name: str
    category: str
    count: int
    occurrences: List[List[int]] = Field(default_factory=list)
    atom_indices: List[int] = Field(default_factory=list)
    smarts: str
    note: str = ""


class DescriptorUnits(BaseModel):
    molecular_weight: str = "g/mol (average)"
    exact_molecular_weight: str = "Da (monoisotopic)"
    tpsa: str = "Å²"
    logp: str = "unitless (Wildman-Crippen)"


class AnalysisResponse(BaseModel):
    valid: bool
    input_format: str
    canonical_smiles: str
    molecular_formula: str
    molecular_weight: float
    exact_molecular_weight: float
    atom_count: int
    heavy_atom_count: int
    bond_count: int
    h_bond_donors: int
    h_bond_acceptors: int
    tpsa: float
    logp: float
    rotatable_bonds: int
    ring_count: int
    composition: AtomComposition
    functional_groups: List[FunctionalGroupMatch] = Field(default_factory=list)
    molblock: str
    units: DescriptorUnits = Field(default_factory=DescriptorUnits)
    validation: ValidationResponse


class StructureResponse(BaseModel):
    input_format: str
    canonical_smiles: str
    molecular_formula: str
    molecular_weight: float
    atom_count: int
    heavy_atom_count: int
    bond_count: int
    molblock: str
    composition: AtomComposition


class ConvertResponse(BaseModel):
    source_format: str
    target_format: str
    canonical_smiles: str
    output: str


class Conformer3DResponse(BaseModel):
    canonical_smiles: str
    molecular_formula: str
    molblock_3d: str
    atom_count: int
    method: str
    force_field: str
    energy_kcal_mol: Optional[float] = None
    is_experimental: bool = False
    disclaimer: str


class Clean2DResponse(BaseModel):
    canonical_smiles: str
    connectivity_preserved: bool
    molblock: str


# ---------- Auth schemas ----------
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    full_name: str = Field(..., min_length=1, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class PasswordResetRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ---------- Project & saved item schemas ----------
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=140)
    description: str = Field(default="", max_length=2000)


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str
    item_count: int
    created_at: datetime
    updated_at: datetime


class SavedItemCreateRequest(BaseModel):
    project_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=180)
    item_type: ItemType = "structure"
    structure_data: str = Field(..., min_length=1)
    format: str = Field(default="mol", max_length=20)
    canonical_smiles: Optional[str] = None
    molecular_formula: Optional[str] = None
    molecular_weight: Optional[float] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class SavedItemResponse(BaseModel):
    id: int
    project_id: int
    title: str
    item_type: str
    structure_data: str
    format: str
    canonical_smiles: Optional[str] = None
    molecular_formula: Optional[str] = None
    molecular_weight: Optional[float] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime
