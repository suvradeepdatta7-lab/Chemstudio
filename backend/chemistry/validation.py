"""ChemStudio chemical structure validation powered by RDKit."""

from typing import List, Tuple

from rdkit import Chem

from chemistry.structure import StructureParseError, parse_raw_mol, to_canonical_smiles
from schemas.molecular import ValidationIssue, ValidationResponse


def _detect_problems(mol: Chem.Mol) -> List[ValidationIssue]:
    """Run RDKit's chemistry problem detector and return readable issues."""
    issues: List[ValidationIssue] = []
    try:
        problems = Chem.DetectChemistryProblems(mol)
    except Exception as exc:
        return [ValidationIssue(type="SanitizationError", message=str(exc))]

    for prob in problems:
        atom_indices = []
        if hasattr(prob, "GetAtomIdx"):
            idx = prob.GetAtomIdx()
            if idx >= 0:
                atom_indices = [int(idx)]
        elif hasattr(prob, "GetAtomIndices"):
            atom_indices = [int(i) for i in prob.GetAtomIndices()]

        issues.append(
            ValidationIssue(
                type=prob.GetType(),
                message=prob.Message(),
                atoms=atom_indices,
            )
        )
    return issues


def validate_structure(
    structure: str, requested_format: str = "auto"
) -> Tuple[ValidationResponse, Chem.Mol | None]:
    """Validate and sanitize a chemical structure.

    Returns (ValidationResponse, sanitized_mol_or_None).
    """
    text = (structure or "").strip()
    if not text:
        return (
            ValidationResponse(
                valid=False,
                errors=[
                    ValidationIssue(
                        type="EmptyInput",
                        message="Canvas or input is empty. Draw a molecule or enter a valid SMILES/MOL structure.",
                    )
                ],
            ),
            None,
        )

    try:
        raw_mol, fmt = parse_raw_mol(structure, requested_format)
    except StructureParseError as exc:
        return (
            ValidationResponse(
                valid=False,
                errors=[ValidationIssue(type="ParseError", message=str(exc))],
            ),
            None,
        )

    if raw_mol is None:
        hint = (
            "Check SMILES syntax (balanced parentheses, valid ring closures, and atom symbols)."
            if fmt == "smiles"
            else "Check that the MOL/SDF block is complete and follows MDL V2000/V3000 format."
        )
        return (
            ValidationResponse(
                valid=False,
                input_format=fmt,
                errors=[
                    ValidationIssue(
                        type="SyntaxError",
                        message=f"Could not parse input as {fmt.upper()}. {hint}",
                    )
                ],
            ),
            None,
        )

    if raw_mol.GetNumAtoms() == 0:
        return (
            ValidationResponse(
                valid=False,
                input_format=fmt,
                errors=[
                    ValidationIssue(
                        type="EmptyStructure",
                        message="The provided structure contains zero atoms.",
                    )
                ],
            ),
            None,
        )

    issues = _detect_problems(raw_mol)
    if issues:
        return (
            ValidationResponse(
                valid=False,
                input_format=fmt,
                errors=issues,
            ),
            None,
        )

    # Perform full sanitization on a copy so we catch any remaining errors cleanly.
    sanitized = Chem.Mol(raw_mol)
    try:
        Chem.SanitizeMol(sanitized)
    except Exception as exc:
        return (
            ValidationResponse(
                valid=False,
                input_format=fmt,
                errors=[
                    ValidationIssue(
                        type="SanitizationError",
                        message=f"Structure sanitization failed: {exc}",
                    )
                ],
            ),
            None,
        )

    # Remove explicit hydrogens only for canonical SMILES display; keep original copy for counts if needed.
    display_mol = Chem.RemoveHs(sanitized)
    canonical = to_canonical_smiles(display_mol)

    warnings: List[str] = []
    if "." in canonical:
        warnings.append(
            "Multiple disconnected fragments detected (e.g., salt, mixture, or separate drawings)."
        )

    return (
        ValidationResponse(
            valid=True,
            input_format=fmt,
            canonical_smiles=canonical,
            warnings=warnings,
        ),
        display_mol,
    )
