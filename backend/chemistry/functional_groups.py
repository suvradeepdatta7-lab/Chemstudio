"""ChemStudio functional group identification using RDKit SMARTS matching.

Patterns use explicit exclusions and priority ordering so overlapping groups
(for example, -OH inside a carboxylic acid, C=O inside an ester/amide/acid,
or -O- inside an ester/anhydride) do not trigger false positives.
"""

from dataclasses import dataclass
from typing import List, Set, Tuple

from rdkit import Chem


@dataclass(frozen=True)
class FunctionalGroupRule:
    group_id: str
    name: str
    category: str
    smarts: str
    note: str = ""
    # Optional: claim matched heteroatom/carbonyl-carbon indices to prevent lower-priority overlaps.
    claim_atoms: bool = False


# Ordered from highest specificity / priority down to broader groups.
FUNCTIONAL_GROUP_RULES: List[FunctionalGroupRule] = [
    FunctionalGroupRule(
        "acid_anhydride",
        "Acid anhydride",
        "Carbonyl derivatives",
        "[#6][CX3](=[OX1])[OX2][CX3](=[OX1])[#6]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "acid_chloride",
        "Acid chloride",
        "Carbonyl derivatives",
        "[CX3](=[OX1])[Cl]",
        note="Specific subset of acyl halides containing chlorine.",
        claim_atoms=False,
    ),
    FunctionalGroupRule(
        "acyl_halide",
        "Acyl halide",
        "Carbonyl derivatives",
        "[CX3](=[OX1])[F,Cl,Br,I]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "carboxylic_acid",
        "Carboxylic acid",
        "Carbonyl derivatives",
        "[CX3](=[OX1])[OX2H1]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "ester",
        "Ester",
        "Carbonyl derivatives",
        "[#6][CX3](=[OX1])[OX2][#6;!$(C=O)]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "amide",
        "Amide",
        "Carbonyl derivatives",
        "[NX3][CX3](=[OX1])[#6,H]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "nitrile",
        "Nitrile",
        "Nitrogen groups",
        "[CX2]#[NX1]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "nitro",
        "Nitro",
        "Nitrogen groups",
        "[$([NX3](=O)=O),$([NX3+](=O)[O-])]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "aldehyde",
        "Aldehyde",
        "Carbonyls",
        "[CX3H1](=[OX1])[#6,H]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "ketone",
        "Ketone",
        "Carbonyls",
        "[#6][CX3](=[OX1])[#6]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "phenol",
        "Phenol",
        "Oxygen groups",
        "[OX2H][c]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "alcohol",
        "Alcohol",
        "Oxygen groups",
        "[OX2H][CX4]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "ether",
        "Ether",
        "Oxygen groups",
        "[OD2]([#6;!$(C=O)])[#6;!$(C=O)]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "amine",
        "Amine",
        "Nitrogen groups",
        "[NX3;H2,H1,H0;!$(NC=O);!$(NC=S);!$(N=O);!$([N+]);!$([n])]",
        note="Primary, secondary, or tertiary non-amide/non-nitro amine.",
        claim_atoms=False,
    ),
    FunctionalGroupRule(
        "thiol",
        "Thiol",
        "Sulfur groups",
        "[SX2H][#6]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "thioether",
        "Thioether",
        "Sulfur groups",
        "[SD2]([#6;!$(C=S)])[#6;!$(C=S)]",
        claim_atoms=True,
    ),
    FunctionalGroupRule(
        "alkyne",
        "Alkyne",
        "Hydrocarbon bonds",
        "[CX2]#[CX2]",
        claim_atoms=False,
    ),
    FunctionalGroupRule(
        "alkene",
        "Alkene",
        "Hydrocarbon bonds",
        "[CX3]=[CX3]",
        note="Non-aromatic carbon-carbon double bonds only.",
        claim_atoms=False,
    ),
    FunctionalGroupRule(
        "alkyl_halide",
        "Alkyl halide",
        "Halides",
        "[CX4][F,Cl,Br,I]",
        claim_atoms=False,
    ),
]

# Precompile SMARTS patterns once at import time for fast matching.
_COMPILED_RULES: List[Tuple[FunctionalGroupRule, Chem.Mol]] = []
for _rule in FUNCTIONAL_GROUP_RULES:
    _pattern = Chem.MolFromSmarts(_rule.smarts)
    if _pattern is not None:
        _COMPILED_RULES.append((_rule, _pattern))


def _dedupe_matches(matches: Tuple[Tuple[int, ...], ...]) -> List[List[int]]:
    """Deduplicate symmetrical matches (e.g., A-B vs B-A in symmetric groups)."""
    seen: Set[Tuple[int, ...]] = set()
    unique: List[List[int]] = []
    for match in matches:
        key = tuple(sorted(match))
        if key not in seen:
            seen.add(key)
            unique.append(list(match))
    return unique


def _count_aromatic_rings(mol: Chem.Mol) -> List[List[int]]:
    """Detect rings where every atom in the ring is aromatic."""
    ring_info = mol.GetRingInfo()
    aromatic_rings: List[List[int]] = []
    for ring in ring_info.AtomRings():
        if all(mol.GetAtomWithIdx(idx).GetIsAromatic() for idx in ring):
            aromatic_rings.append(list(ring))
    return aromatic_rings


def identify_functional_groups(mol: Chem.Mol) -> List[dict]:
    """Identify common organic functional groups present in a sanitized RDKit molecule.

    Uses a priority-ordered claimed-atom strategy so reactive heteroatoms and
    carbonyl carbons belonging to higher-priority groups (e.g. carboxylic acids,
    esters, amides, anhydrides, acyl halides) are not double-counted as ketones,
    alcohols, or ethers.
    """
    claimed_carbonyl_or_hetero: Set[int] = set()
    results: List[dict] = []

    for rule, pattern in _COMPILED_RULES:
        raw_matches = mol.GetSubstructMatches(pattern, uniquify=True)
        if not raw_matches:
            continue

        unique_matches = _dedupe_matches(raw_matches)
        accepted_matches: List[List[int]] = []

        for match in unique_matches:
            # Check overlap only on heteroatoms and carbonyl carbons (not alkyl carbons).
            key_atoms = {
                idx
                for idx in match
                if (
                    mol.GetAtomWithIdx(idx).GetAtomicNum() in (7, 8, 16, 9, 17, 35, 53)
                    or (
                        mol.GetAtomWithIdx(idx).GetAtomicNum() == 6
                        and any(
                            bond.GetBondTypeAsDouble() == 2.0
                            and bond.GetOtherAtom(mol.GetAtomWithIdx(idx)).GetAtomicNum() == 8
                            for bond in mol.GetAtomWithIdx(idx).GetBonds()
                        )
                    )
                )
            }

            # Exclude lower-priority carbonyl/oxygen groups whose key atom was already claimed.
            if rule.group_id in {"ketone", "aldehyde", "ester", "alcohol", "phenol", "ether", "amide"}:
                if key_atoms & claimed_carbonyl_or_hetero:
                    continue

            accepted_matches.append(match)
            if rule.claim_atoms:
                claimed_carbonyl_or_hetero.update(key_atoms)

        if accepted_matches:
            results.append(
                {
                    "id": rule.group_id,
                    "name": rule.name,
                    "category": rule.category,
                    "count": len(accepted_matches),
                    "occurrences": accepted_matches,
                    "atom_indices": sorted({idx for m in accepted_matches for idx in m}),
                    "smarts": rule.smarts,
                    "note": rule.note,
                }
            )

    # Add aromatic rings using RDKit ring perception (avoids double-counting fused systems).
    aromatic_rings = _count_aromatic_rings(mol)
    if aromatic_rings:
        results.append(
            {
                "id": "aromatic_ring",
                "name": "Aromatic ring",
                "category": "Rings",
                "count": len(aromatic_rings),
                "occurrences": aromatic_rings,
                "atom_indices": sorted({idx for ring in aromatic_rings for idx in ring}),
                "smarts": "aromatic ring (RDKit ring perception)",
                "note": "Detected where all atoms in a perceived SSSR ring are aromatic.",
            }
        )

    return results
