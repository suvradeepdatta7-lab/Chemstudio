"""ChemStudio RDKit molecular descriptor and atom composition calculations."""

from collections import Counter
from typing import Dict

from rdkit import Chem
from rdkit.Chem import Descriptors, rdMolDescriptors

from schemas.molecular import AtomComposition

HALOGEN_SYMBOLS = {"F", "Cl", "Br", "I"}


def calculate_atom_composition(mol: Chem.Mol) -> AtomComposition:
    """Count atoms by element including implicit hydrogens."""
    mol_with_hs = Chem.AddHs(mol)
    counts = Counter(atom.GetSymbol() for atom in mol_with_hs.GetAtoms())

    other: Dict[str, int] = {}
    standard_keys = {"C", "H", "N", "O", "S", "P", "F", "Cl", "Br", "I"}
    for symbol, count in sorted(counts.items()):
        if symbol not in standard_keys:
            other[symbol] = count

    fluorine = counts.get("F", 0)
    chlorine = counts.get("Cl", 0)
    bromine = counts.get("Br", 0)
    iodine = counts.get("I", 0)

    return AtomComposition(
        carbon=counts.get("C", 0),
        hydrogen=counts.get("H", 0),
        nitrogen=counts.get("N", 0),
        oxygen=counts.get("O", 0),
        sulfur=counts.get("S", 0),
        phosphorus=counts.get("P", 0),
        fluorine=fluorine,
        chlorine=chlorine,
        bromine=bromine,
        iodine=iodine,
        halogens=fluorine + chlorine + bromine + iodine,
        other_elements=other,
    )


def calculate_descriptors(mol: Chem.Mol) -> dict:
    """Calculate core molecular descriptors with documented precision and units.

    Units:
    - molecular_weight: g/mol (average atomic weights)
    - exact_molecular_weight: Da (monoisotopic mass)
    - tpsa: Å² (topological polar surface area)
    - logp: unitless (Wildman-Crippen octanol-water partition coefficient)
    """
    mol_with_hs = Chem.AddHs(mol)

    return {
        "molecular_formula": rdMolDescriptors.CalcMolFormula(mol),
        "molecular_weight": round(float(Descriptors.MolWt(mol)), 4),
        "exact_molecular_weight": round(float(Descriptors.ExactMolWt(mol)), 6),
        "atom_count": int(mol_with_hs.GetNumAtoms()),
        "heavy_atom_count": int(mol.GetNumHeavyAtoms()),
        "bond_count": int(mol.GetNumBonds()),
        "h_bond_donors": int(rdMolDescriptors.CalcNumHBD(mol)),
        "h_bond_acceptors": int(rdMolDescriptors.CalcNumHBA(mol)),
        "tpsa": round(float(rdMolDescriptors.CalcTPSA(mol)), 2),
        "logp": round(float(Descriptors.MolLogP(mol)), 3),
        "rotatable_bonds": int(rdMolDescriptors.CalcNumRotatableBonds(mol)),
        "ring_count": int(rdMolDescriptors.CalcNumRings(mol)),
        "composition": calculate_atom_composition(mol),
    }
