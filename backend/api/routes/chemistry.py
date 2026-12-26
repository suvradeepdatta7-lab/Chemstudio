"""Chemistry processing, validation, descriptors, functional groups, nomenclature, 3D, and templates."""

from fastapi import APIRouter, HTTPException

from chemistry.nomenclature import (
    NomenclatureError,
    name_to_smiles_opsin,
    structure_to_iupac_pubchem,
)
from chemistry.spectroscopy import get_spectroscopy_status, predict_spectroscopy_estimates
from chemistry.structure import StructureParseError
from chemistry.templates import get_templates
from schemas.molecular import (
    AnalysisResponse,
    Clean2DResponse,
    Conformer3DResponse,
    ConvertRequest,
    ConvertResponse,
    NameRequest,
    SmilesRequest,
    StructureRequest,
    StructureResponse,
    ValidationResponse,
)
from services.chemistry_service import (
    analyze_structure,
    build_3d_conformer,
    clean_2d_structure,
    convert_structure,
    detect_functional_groups,
    process_structure,
    validate_only,
)

router = APIRouter(prefix="/api/chemistry", tags=["Chemistry"])


def _handle_parse_error(exc: StructureParseError) -> HTTPException:
    detail = {
        "message": str(exc),
        "issues": [issue.model_dump() for issue in getattr(exc, "issues", [])],
    }
    return HTTPException(status_code=422, detail=detail)


@router.post("/structure", response_model=StructureResponse)
def submit_structure(payload: StructureRequest):
    """Accept a SMILES, MOL, or SDF structure and return a standardized representation."""
    try:
        return process_structure(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/smiles", response_model=StructureResponse)
def submit_smiles(payload: SmilesRequest):
    """Accept a SMILES string and return canonical SMILES, counts, and 2D MOL block."""
    try:
        return process_structure(payload.smiles, "smiles")
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/validate", response_model=ValidationResponse)
def validate_chemistry_structure(payload: StructureRequest):
    """Check whether the submitted structure can be parsed and sanitized by RDKit."""
    return validate_only(payload.structure, payload.format)


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_chemistry_structure(payload: StructureRequest):
    """Calculate formula, molecular weights, composition, descriptors, and functional groups."""
    try:
        return analyze_structure(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/functional-groups")
def functional_groups_endpoint(payload: StructureRequest):
    """Identify organic functional groups with occurrence counts and atom positions."""
    try:
        return detect_functional_groups(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/convert", response_model=ConvertResponse)
def convert_chemistry_structure(payload: ConvertRequest):
    """Convert a chemical structure between SMILES, MOL V2000, MOL V3000, and SDF."""
    try:
        return convert_structure(
            payload.structure, payload.source_format, payload.target_format
        )
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/clean2d", response_model=Clean2DResponse)
def clean_2d_endpoint(payload: StructureRequest):
    """Recompute clean 2D layout coordinates while verifying connectivity preservation."""
    try:
        return clean_2d_structure(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/conformer3d", response_model=Conformer3DResponse)
def conformer_3d_endpoint(payload: StructureRequest):
    """Generate a computational 3D conformer using RDKit ETKDGv3 + MMFF94/UFF."""
    try:
        return build_3d_conformer(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/name-to-structure")
async def name_to_structure_endpoint(payload: NameRequest):
    """Convert a systematic chemical name to a 2D molecular structure via OPSIN."""
    try:
        resolved = await name_to_smiles_opsin(payload.name)
    except NomenclatureError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    try:
        processed = process_structure(resolved["smiles"], "smiles")
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc

    return {
        "query_name": resolved["query_name"],
        "engine": resolved["engine"],
        "license": resolved["license"],
        "canonical_smiles": processed.canonical_smiles,
        "molecular_formula": processed.molecular_formula,
        "molecular_weight": processed.molecular_weight,
        "molblock": processed.molblock,
    }


@router.post("/structure-to-iupac")
async def structure_to_iupac_endpoint(payload: StructureRequest):
    """Look up the authoritative IUPAC name and common title from PubChem (NIH)."""
    try:
        processed = process_structure(payload.structure, payload.format)
    except StructureParseError as exc:
        raise _handle_parse_error(exc) from exc
    return await structure_to_iupac_pubchem(processed.canonical_smiles)


@router.get("/templates")
def templates_endpoint():
    """Return curated organic structure templates with RDKit-generated 2D MOL blocks."""
    templates = get_templates()
    return {"count": len(templates), "templates": templates}


@router.get("/spectroscopy/status")
def spectroscopy_status_endpoint():
    """Return capability metadata for IR, 1H NMR, and 13C NMR reference estimators."""
    return get_spectroscopy_status()


@router.post("/spectroscopy/predict")
def spectroscopy_predict_endpoint(payload: StructureRequest):
    """Estimate IR bands, 1H NMR, and 13C NMR reference shifts using RDKit environments."""
    from chemistry.validation import validate_structure

    validation, mol = validate_structure(payload.structure, payload.format)
    if not validation.valid or mol is None:
        msg = validation.errors[0].message if validation.errors else "Invalid chemical structure."
        raise HTTPException(status_code=422, detail=msg)
    result = predict_spectroscopy_estimates(mol)
    result["canonical_smiles"] = validation.canonical_smiles or ""
    return result
