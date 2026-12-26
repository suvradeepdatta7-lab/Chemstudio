"""ChemStudio structure parsing, sanitization, 2D coordinate, and conversion helpers."""

from typing import Tuple

from rdkit import Chem
from rdkit.Chem import AllChem


class StructureParseError(ValueError):
    """Raised when a chemical structure cannot be parsed or sanitized."""

    def __init__(self, message: str, issues=None):
        super().__init__(message)
        self.issues = issues or []


def detect_format(structure: str, requested_format: str = "auto") -> str:
    """Infer whether the input string is SMILES, MOL, or SDF."""
    if requested_format and requested_format != "auto":
        return requested_format.lower()

    if "$$$$" in structure:
        return "sdf"

    if "M  END" in structure or "V2000" in structure or "V3000" in structure:
        return "mol"

    return "smiles"


def parse_raw_mol(structure: str, requested_format: str = "auto") -> Tuple[Chem.Mol | None, str]:
    """Parse a structure into an unsanitized RDKit Mol along with its detected format."""
    text = (structure or "").strip()
    if not text:
        raise StructureParseError("No chemical structure was provided.")

    fmt = detect_format(text, requested_format)

    if fmt == "smiles":
        if "\n" in text and "M  END" in text:
            fmt = "mol"
        else:
            # Take the first whitespace-separated token only if user pasted e.g. "CCO ethanol"
            # Wait: reject multi-line non-mol strings so bad input isn't silently truncated.
            if len(text.splitlines()) > 1:
                raise StructureParseError(
                    "Invalid SMILES: expected a single-line SMILES string (or a MOL/SDF block)."
                )
            smiles_token = text.split()[0]
            mol = Chem.MolFromSmiles(smiles_token, sanitize=False)
            return mol, "smiles"

    if fmt == "mol":
        # Preserve original leading blank lines required by MDL V2000 molblocks!
        raw_block = structure.replace("\r\n", "\n")
        if raw_block.lstrip("\n").startswith("\n"):
            pass
        mol = Chem.MolFromMolBlock(raw_block, sanitize=False, removeHs=False)
        return mol, "mol"

    if fmt == "sdf":
        first_record = structure.replace("\r\n", "\n").split("$$$$", 1)[0]
        mol = Chem.MolFromMolBlock(first_record, sanitize=False, removeHs=False)
        return mol, "sdf"

    raise StructureParseError(f"Unsupported structure format: '{fmt}'. Use smiles, mol, or sdf.")


def ensure_2d_coords(mol: Chem.Mol) -> Chem.Mol:
    """Generate 2D depiction coordinates if the molecule lacks conformers."""
    mol_copy = Chem.Mol(mol)
    if mol_copy.GetNumConformers() == 0:
        AllChem.Compute2DCoords(mol_copy)
    return mol_copy


def to_canonical_smiles(mol: Chem.Mol) -> str:
    """Return isomeric canonical SMILES for a sanitized molecule."""
    return Chem.MolToSmiles(mol, isomericSmiles=True, canonical=True)


def to_molblock(mol: Chem.Mol, v3000: bool = False) -> str:
    """Return an MDL Molblock (V2000 by default, or V3000) with 2D coordinates."""
    mol_2d = ensure_2d_coords(mol)
    return Chem.MolToMolBlock(mol_2d, forceV3000=v3000)


def to_sdf(mol: Chem.Mol) -> str:
    """Return a single-record SDF string."""
    block = to_molblock(mol, v3000=False)
    if not block.endswith("\n"):
        block += "\n"
    return f"{block}$$$$\n"


def convert_mol(mol: Chem.Mol, target_format: str) -> str:
    """Convert a sanitized RDKit molecule to the requested output format."""
    target = target_format.lower()
    if target == "smiles":
        return to_canonical_smiles(mol)
    if target == "mol":
        return to_molblock(mol, v3000=False)
    if target == "mol_v3000":
        return to_molblock(mol, v3000=True)
    if target == "sdf":
        return to_sdf(mol)
    raise StructureParseError(
        f"Unsupported target format: '{target_format}'. Use smiles, mol, mol_v3000, or sdf."
    )
