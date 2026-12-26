"""Orchestration layer connecting FastAPI routes with RDKit chemistry helpers."""

from rdkit import Chem
from rdkit.Chem import AllChem

from chemistry.conformer3d import ConformerError, generate_3d_conformer
from chemistry.descriptors import calculate_descriptors
from chemistry.functional_groups import identify_functional_groups
from chemistry.structure import StructureParseError, convert_mol, to_canonical_smiles, to_molblock
from chemistry.validation import validate_structure
from schemas.molecular import (
    AnalysisResponse,
    Clean2DResponse,
    Conformer3DResponse,
    ConvertResponse,
    FunctionalGroupMatch,
    StructureResponse,
    ValidationResponse,
)


def _require_valid_mol(structure: str, requested_format: str = "auto"):
    """Validate structure and raise StructureParseError with readable details if invalid."""
    validation, mol = validate_structure(structure, requested_format)
    if not validation.valid or mol is None:
        first_msg = (
            validation.errors[0].message
            if validation.errors
            else "The submitted chemical structure could not be processed."
        )
        raise StructureParseError(first_msg, issues=validation.errors)
    return validation, mol


def process_structure(structure: str, requested_format: str = "auto") -> StructureResponse:
    """Parse, sanitize, and return a standardized representation with basic counts."""
    validation, mol = _require_valid_mol(structure, requested_format)
    desc = calculate_descriptors(mol)
    return StructureResponse(
        input_format=validation.input_format or "unknown",
        canonical_smiles=validation.canonical_smiles or "",
        molecular_formula=desc["molecular_formula"],
        molecular_weight=desc["molecular_weight"],
        atom_count=desc["atom_count"],
        heavy_atom_count=desc["heavy_atom_count"],
        bond_count=desc["bond_count"],
        molblock=to_molblock(mol),
        composition=desc["composition"],
    )


def validate_only(structure: str, requested_format: str = "auto") -> ValidationResponse:
    """Return full validation feedback without raising on chemistry errors."""
    validation, _ = validate_structure(structure, requested_format)
    return validation


def analyze_structure(structure: str, requested_format: str = "auto") -> AnalysisResponse:
    """Run full RDKit validation, descriptor calculation, and functional group matching."""
    validation, mol = _require_valid_mol(structure, requested_format)
    desc = calculate_descriptors(mol)
    fgs = [FunctionalGroupMatch(**g) for g in identify_functional_groups(mol)]
    return AnalysisResponse(
        valid=True,
        input_format=validation.input_format or "unknown",
        canonical_smiles=validation.canonical_smiles or "",
        molecular_formula=desc["molecular_formula"],
        molecular_weight=desc["molecular_weight"],
        exact_molecular_weight=desc["exact_molecular_weight"],
        atom_count=desc["atom_count"],
        heavy_atom_count=desc["heavy_atom_count"],
        bond_count=desc["bond_count"],
        h_bond_donors=desc["h_bond_donors"],
        h_bond_acceptors=desc["h_bond_acceptors"],
        tpsa=desc["tpsa"],
        logp=desc["logp"],
        rotatable_bonds=desc["rotatable_bonds"],
        ring_count=desc["ring_count"],
        composition=desc["composition"],
        functional_groups=fgs,
        molblock=to_molblock(mol),
        validation=validation,
    )


def detect_functional_groups(structure: str, requested_format: str = "auto") -> dict:
    """Identify organic functional groups with counts and atom indices."""
    validation, mol = _require_valid_mol(structure, requested_format)
    groups = identify_functional_groups(mol)
    return {
        "canonical_smiles": validation.canonical_smiles or "",
        "total_group_types": len(groups),
        "total_occurrences": sum(g["count"] for g in groups),
        "functional_groups": groups,
    }


def clean_2d_structure(structure: str, requested_format: str = "auto") -> Clean2DResponse:
    """Recompute clean 2D coordinates and verify connectivity is preserved."""
    validation, mol = _require_valid_mol(structure, requested_format)
    original_smiles = validation.canonical_smiles or ""

    cleaned = Chem.Mol(mol)
    AllChem.Compute2DCoords(cleaned)
    cleaned_block = Chem.MolToMolBlock(cleaned)
    roundtrip = Chem.MolFromMolBlock(cleaned_block)
    cleaned_smiles = to_canonical_smiles(roundtrip) if roundtrip is not None else ""

    return Clean2DResponse(
        canonical_smiles=cleaned_smiles or original_smiles,
        connectivity_preserved=(cleaned_smiles == original_smiles),
        molblock=cleaned_block,
    )


def build_3d_conformer(structure: str, requested_format: str = "auto") -> Conformer3DResponse:
    """Generate a computational 3D conformer via RDKit ETKDGv3 + MMFF/UFF."""
    validation, mol = _require_valid_mol(structure, requested_format)
    desc = calculate_descriptors(mol)
    try:
        conf = generate_3d_conformer(mol)
    except ConformerError as exc:
        raise StructureParseError(str(exc)) from exc

    return Conformer3DResponse(
        canonical_smiles=validation.canonical_smiles or "",
        molecular_formula=desc["molecular_formula"],
        **conf,
    )


def convert_structure(
    structure: str, source_format: str, target_format: str
) -> ConvertResponse:
    """Convert a chemical structure between supported RDKit formats."""
    validation, mol = _require_valid_mol(structure, source_format)
    converted = convert_mol(mol, target_format)
    return ConvertResponse(
        source_format=validation.input_format or source_format,
        target_format=target_format,
        canonical_smiles=validation.canonical_smiles or "",
        output=converted,
    )
