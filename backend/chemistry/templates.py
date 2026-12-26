"""Curated organic chemical structure template library for ChemStudio.

All MOL blocks are generated dynamically by RDKit with clean 2D coordinates.
"""

from functools import lru_cache
from typing import List

from rdkit import Chem
from rdkit.Chem import AllChem, rdMolDescriptors

RAW_TEMPLATES = [
    # Aromatics (10)
    {"id": "benzene", "name": "Benzene", "category": "Aromatics", "smiles": "c1ccccc1"},
    {"id": "toluene", "name": "Toluene", "category": "Aromatics", "smiles": "Cc1ccccc1"},
    {"id": "phenol", "name": "Phenol", "category": "Aromatics", "smiles": "Oc1ccccc1"},
    {"id": "aniline", "name": "Aniline", "category": "Aromatics", "smiles": "Nc1ccccc1"},
    {"id": "benzoic-acid", "name": "Benzoic acid", "category": "Aromatics", "smiles": "O=C(O)c1ccccc1"},
    {"id": "benzaldehyde", "name": "Benzaldehyde", "category": "Aromatics", "smiles": "O=Cc1ccccc1"},
    {"id": "styrene", "name": "Styrene", "category": "Aromatics", "smiles": "C=Cc1ccccc1"},
    {"id": "naphthalene", "name": "Naphthalene", "category": "Aromatics", "smiles": "c1ccc2ccccc2c1"},
    {"id": "anthracene", "name": "Anthracene", "category": "Aromatics", "smiles": "c1ccc2cc3ccccc3cc2c1"},
    {"id": "phenanthrene", "name": "Phenanthrene", "category": "Aromatics", "smiles": "c1ccc2c(c1)ccc1ccccc12"},
    # Heterocycles (10)
    {"id": "pyridine", "name": "Pyridine", "category": "Heterocycles", "smiles": "c1ccncc1"},
    {"id": "pyrrole", "name": "Pyrrole", "category": "Heterocycles", "smiles": "c1cc[nH]c1"},
    {"id": "furan", "name": "Furan", "category": "Heterocycles", "smiles": "c1ccoc1"},
    {"id": "thiophene", "name": "Thiophene", "category": "Heterocycles", "smiles": "c1ccsc1"},
    {"id": "imidazole", "name": "Imidazole", "category": "Heterocycles", "smiles": "c1c[nH]cn1"},
    {"id": "pyrazole", "name": "Pyrazole", "category": "Heterocycles", "smiles": "c1cc[nH]n1"},
    {"id": "pyrimidine", "name": "Pyrimidine", "category": "Heterocycles", "smiles": "c1cncnc1"},
    {"id": "indole", "name": "Indole", "category": "Heterocycles", "smiles": "c1ccc2[nH]ccc2c1"},
    {"id": "quinoline", "name": "Quinoline", "category": "Heterocycles", "smiles": "c1ccc2ncccc2c1"},
    {"id": "purine", "name": "Purine", "category": "Heterocycles", "smiles": "c1ncc2[nH]cnc2n1"},
    # Cycloalkanes (6)
    {"id": "cyclopropane", "name": "Cyclopropane", "category": "Cycloalkanes", "smiles": "C1CC1"},
    {"id": "cyclobutane", "name": "Cyclobutane", "category": "Cycloalkanes", "smiles": "C1CCC1"},
    {"id": "cyclopentane", "name": "Cyclopentane", "category": "Cycloalkanes", "smiles": "C1CCCC1"},
    {"id": "cyclohexane", "name": "Cyclohexane", "category": "Cycloalkanes", "smiles": "C1CCCCC1"},
    {"id": "cycloheptane", "name": "Cycloheptane", "category": "Cycloalkanes", "smiles": "C1CCCCCC1"},
    {"id": "decalin", "name": "Decalin", "category": "Cycloalkanes", "smiles": "C1CCC2CCCCC2C1"},
    # Common amino acids (12)
    {"id": "glycine", "name": "Glycine", "category": "Amino acids", "smiles": "NCC(=O)O"},
    {"id": "alanine", "name": "L-Alanine", "category": "Amino acids", "smiles": "C[C@H](N)C(=O)O"},
    {"id": "valine", "name": "L-Valine", "category": "Amino acids", "smiles": "CC(C)[C@H](N)C(=O)O"},
    {"id": "leucine", "name": "L-Leucine", "category": "Amino acids", "smiles": "CC(C)C[C@H](N)C(=O)O"},
    {"id": "serine", "name": "L-Serine", "category": "Amino acids", "smiles": "N[C@@H](CO)C(=O)O"},
    {"id": "cysteine", "name": "L-Cysteine", "category": "Amino acids", "smiles": "N[C@@H](CS)C(=O)O"},
    {"id": "phenylalanine", "name": "L-Phenylalanine", "category": "Amino acids", "smiles": "N[C@@H](Cc1ccccc1)C(=O)O"},
    {"id": "tyrosine", "name": "L-Tyrosine", "category": "Amino acids", "smiles": "N[C@@H](Cc1ccc(O)cc1)C(=O)O"},
    {"id": "tryptophan", "name": "L-Tryptophan", "category": "Amino acids", "smiles": "N[C@@H](Cc1c[nH]c2ccccc12)C(=O)O"},
    {"id": "aspartic-acid", "name": "L-Aspartic acid", "category": "Amino acids", "smiles": "N[C@@H](CC(=O)O)C(=O)O"},
    {"id": "glutamic-acid", "name": "L-Glutamic acid", "category": "Amino acids", "smiles": "N[C@@H](CCC(=O)O)C(=O)O"},
    {"id": "lysine", "name": "L-Lysine", "category": "Amino acids", "smiles": "NCCCC[C@H](N)C(=O)O"},
    # Sugars (5)
    {"id": "glucose", "name": "D-Glucose", "category": "Sugars", "smiles": "OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O"},
    {"id": "fructose", "name": "D-Fructose", "category": "Sugars", "smiles": "OCC1(O)OC[C@H](O)[C@@H](O)[C@@H]1O"},
    {"id": "galactose", "name": "D-Galactose", "category": "Sugars", "smiles": "OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@H]1O"},
    {"id": "ribose", "name": "D-Ribose", "category": "Sugars", "smiles": "OC[C@H]1OC(O)[C@H](O)[C@@H]1O"},
    {"id": "sucrose", "name": "Sucrose", "category": "Sugars", "smiles": "OC[C@H]1O[C@H](O[C@]2(CO)O[C@H](CO)[C@@H](O)[C@@H]2O)[C@H](O)[C@@H](O)[C@@H]1O"},
    # Everyday & Medicinal Compounds (12)
    {"id": "aspirin", "name": "Aspirin", "category": "Medicinal & Common", "smiles": "CC(=O)Oc1ccccc1C(=O)O"},
    {"id": "paracetamol", "name": "Paracetamol", "category": "Medicinal & Common", "smiles": "CC(=O)Nc1ccc(O)cc1"},
    {"id": "ibuprofen", "name": "Ibuprofen", "category": "Medicinal & Common", "smiles": "CC(C)Cc1ccc(cc1)[C@@H](C)C(=O)O"},
    {"id": "caffeine", "name": "Caffeine", "category": "Medicinal & Common", "smiles": "Cn1c(=O)c2c(ncn2C)n(C)c1=O"},
    {"id": "nicotine", "name": "Nicotine", "category": "Medicinal & Common", "smiles": "CN1CCC[C@H]1c1cccnc1"},
    {"id": "menthol", "name": "Menthol", "category": "Medicinal & Common", "smiles": "CC(C)[C@@H]1CC[C@@H](C)C[C@H]1O"},
    {"id": "urea", "name": "Urea", "category": "Medicinal & Common", "smiles": "NC(=O)N"},
    {"id": "ethanol", "name": "Ethanol", "category": "Medicinal & Common", "smiles": "CCO"},
    {"id": "acetic-acid", "name": "Acetic acid", "category": "Medicinal & Common", "smiles": "CC(=O)O"},
    {"id": "acetone", "name": "Acetone", "category": "Medicinal & Common", "smiles": "CC(=O)C"},
    {"id": "formaldehyde", "name": "Formaldehyde", "category": "Medicinal & Common", "smiles": "C=O"},
    {"id": "glycerol", "name": "Glycerol", "category": "Medicinal & Common", "smiles": "OCC(O)CO"},
]


@lru_cache(maxsize=1)
def get_templates() -> List[dict]:
    """Build and cache 2D MOL blocks for all curated templates."""
    items: List[dict] = []
    for tpl in RAW_TEMPLATES:
        mol = Chem.MolFromSmiles(tpl["smiles"])
        if mol is None:
            continue
        AllChem.Compute2DCoords(mol)
        items.append(
            {
                "id": tpl["id"],
                "name": tpl["name"],
                "category": tpl["category"],
                "smiles": Chem.MolToSmiles(mol, isomericSmiles=True, canonical=True),
                "formula": rdMolDescriptors.CalcMolFormula(mol),
                "molblock": Chem.MolToMolBlock(mol),
            }
        )
    return items
