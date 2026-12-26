"""Regression tests for core ChemStudio cheminformatics helpers.

Run from the backend directory with:
    python -m pip install -r requirements-dev.txt
    python -m pytest
"""

import pytest
from rdkit import Chem

from chemistry.descriptors import calculate_descriptors
from chemistry.functional_groups import identify_functional_groups
from chemistry.structure import (
    StructureParseError,
    convert_mol,
    parse_raw_mol,
)
from chemistry.validation import validate_structure


def test_valid_smiles_is_validated_and_canonicalized():
    result, mol = validate_structure("CCO")

    assert result.valid is True
    assert result.input_format == "smiles"
    assert result.canonical_smiles == "CCO"
    assert mol is not None
    assert mol.GetNumHeavyAtoms() == 3


@pytest.mark.parametrize("value", ["", "   ", "C1(", "not-a-smiles"])
def test_empty_or_invalid_smiles_returns_validation_error(value):
    result, mol = validate_structure(value)

    assert result.valid is False
    assert result.errors
    assert mol is None


def test_descriptor_calculation_for_ethanol():
    mol = Chem.MolFromSmiles("CCO")
    assert mol is not None

    result = calculate_descriptors(mol)

    assert result["molecular_formula"] == "C2H6O"
    assert result["molecular_weight"] == pytest.approx(46.069, abs=0.001)
    assert result["heavy_atom_count"] == 3
    assert result["atom_count"] == 9
    assert result["h_bond_donors"] == 1
    assert result["h_bond_acceptors"] == 1


@pytest.mark.parametrize(
    ("smiles", "expected_group"),
    [
        ("CC(=O)O", "carboxylic_acid"),
        ("CC(=O)OC", "ester"),
        ("CCO", "alcohol"),
        ("CC#N", "nitrile"),
        ("c1ccccc1", "aromatic_ring"),
    ],
)
def test_functional_group_identification(smiles, expected_group):
    mol = Chem.MolFromSmiles(smiles)
    assert mol is not None

    groups = identify_functional_groups(mol)

    assert expected_group in {group["id"] for group in groups}


def test_mol_and_sdf_conversion_round_trip():
    mol = Chem.MolFromSmiles("CCO")
    assert mol is not None

    mol_block = convert_mol(mol, "mol")
    sdf_block = convert_mol(mol, "sdf")

    parsed_mol, detected_format = parse_raw_mol(mol_block, "auto")
    parsed_sdf, detected_sdf_format = parse_raw_mol(sdf_block, "auto")

    assert detected_format == "mol"
    assert detected_sdf_format == "sdf"
    assert parsed_mol is not None
    assert parsed_sdf is not None
    assert Chem.MolToSmiles(parsed_mol) == "CCO"
    assert Chem.MolToSmiles(parsed_sdf) == "CCO"


def test_unsupported_output_format_raises_clear_error():
    mol = Chem.MolFromSmiles("CCO")
    assert mol is not None

    with pytest.raises(StructureParseError, match="Unsupported target format"):
        convert_mol(mol, "xyz")
