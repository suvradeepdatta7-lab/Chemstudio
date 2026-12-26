"""ChemStudio correlation-table spectroscopy reference estimator (IR, 1H NMR, 13C NMR).

IMPORTANT SCIENTIFIC NOTE:
These estimates are derived from RDKit-identified functional groups and local
atomic environments matched against standard organic-chemistry correlation tables.
They are educational/reference ESTIMATES — NOT experimental measured spectra and
NOT quantum-mechanical (DFT) simulations.
"""

from typing import Dict, List

from rdkit import Chem

from chemistry.functional_groups import identify_functional_groups

_IR_GROUP_BANDS: Dict[str, List[dict]] = {
    "carboxylic_acid": [
        {"bond": "O–H stretch (acid, broad)", "min_cm": 2500, "max_cm": 3300, "center_cm": 2950, "intensity": "strong, broad", "depth": 0.62, "width": 260},
        {"bond": "C=O stretch (acid)", "min_cm": 1695, "max_cm": 1725, "center_cm": 1710, "intensity": "strong", "depth": 0.88, "width": 28},
        {"bond": "C–O stretch (acid)", "min_cm": 1210, "max_cm": 1320, "center_cm": 1265, "intensity": "strong", "depth": 0.60, "width": 38},
    ],
    "ester": [
        {"bond": "C=O stretch (ester)", "min_cm": 1730, "max_cm": 1755, "center_cm": 1742, "intensity": "strong", "depth": 0.90, "width": 24},
        {"bond": "C–O stretch (ester)", "min_cm": 1150, "max_cm": 1300, "center_cm": 1220, "intensity": "strong", "depth": 0.70, "width": 40},
    ],
    "acid_anhydride": [
        {"bond": "C=O stretch (asym)", "min_cm": 1800, "max_cm": 1830, "center_cm": 1815, "intensity": "strong", "depth": 0.86, "width": 22},
        {"bond": "C=O stretch (sym)", "min_cm": 1740, "max_cm": 1775, "center_cm": 1758, "intensity": "strong", "depth": 0.82, "width": 24},
    ],
    "acid_chloride": [
        {"bond": "C=O stretch (acyl chloride)", "min_cm": 1785, "max_cm": 1815, "center_cm": 1800, "intensity": "strong", "depth": 0.90, "width": 22},
    ],
    "aldehyde": [
        {"bond": "C=O stretch (aldehyde)", "min_cm": 1720, "max_cm": 1740, "center_cm": 1728, "intensity": "strong", "depth": 0.88, "width": 24},
        {"bond": "C–H stretch (Fermi doublet)", "min_cm": 2700, "max_cm": 2830, "center_cm": 2740, "intensity": "medium", "depth": 0.44, "width": 32},
    ],
    "ketone": [
        {"bond": "C=O stretch (ketone)", "min_cm": 1705, "max_cm": 1725, "center_cm": 1715, "intensity": "strong", "depth": 0.89, "width": 24},
    ],
    "amide": [
        {"bond": "C=O stretch (amide I)", "min_cm": 1630, "max_cm": 1690, "center_cm": 1655, "intensity": "strong", "depth": 0.85, "width": 28},
        {"bond": "N–H bend (amide II)", "min_cm": 1510, "max_cm": 1570, "center_cm": 1540, "intensity": "medium-strong", "depth": 0.56, "width": 28},
    ],
    "alcohol": [
        {"bond": "O–H stretch (H-bonded)", "min_cm": 3200, "max_cm": 3550, "center_cm": 3360, "intensity": "strong, broad", "depth": 0.78, "width": 130},
        {"bond": "C–O stretch (alcohol)", "min_cm": 1030, "max_cm": 1150, "center_cm": 1080, "intensity": "strong", "depth": 0.65, "width": 35},
    ],
    "phenol": [
        {"bond": "O–H stretch (phenol)", "min_cm": 3200, "max_cm": 3550, "center_cm": 3380, "intensity": "strong, broad", "depth": 0.75, "width": 120},
        {"bond": "C–O stretch (phenol)", "min_cm": 1200, "max_cm": 1265, "center_cm": 1230, "intensity": "strong", "depth": 0.66, "width": 30},
    ],
    "ether": [
        {"bond": "C–O–C stretch (ether)", "min_cm": 1070, "max_cm": 1150, "center_cm": 1110, "intensity": "strong", "depth": 0.74, "width": 32},
    ],
    "amine": [
        {"bond": "N–H stretch (amine)", "min_cm": 3300, "max_cm": 3500, "center_cm": 3380, "intensity": "medium", "depth": 0.48, "width": 45},
    ],
    "nitrile": [
        {"bond": "C≡N stretch", "min_cm": 2210, "max_cm": 2260, "center_cm": 2235, "intensity": "medium-strong", "depth": 0.66, "width": 18},
    ],
    "nitro": [
        {"bond": "N–O stretch (asym)", "min_cm": 1500, "max_cm": 1560, "center_cm": 1525, "intensity": "strong", "depth": 0.84, "width": 25},
        {"bond": "N–O stretch (sym)", "min_cm": 1300, "max_cm": 1370, "center_cm": 1345, "intensity": "strong", "depth": 0.78, "width": 25},
    ],
    "alkyne": [
        {"bond": "C≡C stretch", "min_cm": 2100, "max_cm": 2260, "center_cm": 2140, "intensity": "weak-medium", "depth": 0.35, "width": 20},
    ],
    "alkene": [
        {"bond": "C=C stretch (alkene)", "min_cm": 1620, "max_cm": 1680, "center_cm": 1650, "intensity": "medium", "depth": 0.50, "width": 24},
    ],
    "aromatic_ring": [
        {"bond": "C=C stretch (aromatic)", "min_cm": 1450, "max_cm": 1600, "center_cm": 1585, "intensity": "medium", "depth": 0.52, "width": 26},
        {"bond": "C=C stretch (aromatic)", "min_cm": 1450, "max_cm": 1510, "center_cm": 1480, "intensity": "medium", "depth": 0.48, "width": 26},
    ],
    "thiol": [
        {"bond": "S–H stretch", "min_cm": 2550, "max_cm": 2600, "center_cm": 2575, "intensity": "weak", "depth": 0.28, "width": 22},
    ],
    "alkyl_halide": [
        {"bond": "C–X stretch (halide)", "min_cm": 500, "max_cm": 850, "center_cm": 710, "intensity": "strong", "depth": 0.68, "width": 32},
    ],
}


def _estimate_ir_bands(mol: Chem.Mol, fgs: List[dict]) -> List[dict]:
    bands: List[dict] = []
    seen = set()
    for fg in fgs:
        for band in _IR_GROUP_BANDS.get(fg["id"], []):
            key = (band["bond"], band["center_cm"])
            if key not in seen:
                seen.add(key)
                bands.append({**band, "source_group": fg["name"]})

    has_sp3_ch = any(
        a.GetAtomicNum() == 6 and not a.GetIsAromatic() and a.GetTotalNumHs() > 0
        for a in mol.GetAtoms()
    )
    has_arom_ch = any(
        a.GetAtomicNum() == 6 and a.GetIsAromatic() and a.GetTotalNumHs() > 0
        for a in mol.GetAtoms()
    )
    has_nh = any(a.GetAtomicNum() == 7 and a.GetTotalNumHs() > 0 for a in mol.GetAtoms())

    if has_sp3_ch:
        bands.append({
            "bond": "C–H stretch (sp³ aliphatic)",
            "min_cm": 2850, "max_cm": 2990, "center_cm": 2935,
            "intensity": "medium-strong", "depth": 0.62, "width": 45,
            "source_group": "Aliphatic C–H",
        })
    if has_arom_ch:
        bands.append({
            "bond": "C–H stretch (aromatic sp²)",
            "min_cm": 3000, "max_cm": 3100, "center_cm": 3045,
            "intensity": "weak-medium", "depth": 0.36, "width": 28,
            "source_group": "Aromatic C–H",
        })
    if has_nh and not any("N–H" in b["bond"] for b in bands):
        bands.append({
            "bond": "N–H stretch",
            "min_cm": 3250, "max_cm": 3480, "center_cm": 3340,
            "intensity": "medium", "depth": 0.50, "width": 40,
            "source_group": "N–H bond",
        })

    bands.sort(key=lambda b: b["center_cm"], reverse=True)
    return bands


def _classify_proton_env(atom: Chem.Atom) -> tuple[str, float, float, float]:
    z = atom.GetAtomicNum()
    nbrs = atom.GetNeighbors()

    if z == 8:
        if any(n.GetAtomicNum() == 6 and any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(n).GetAtomicNum() == 8 for b in n.GetBonds()) for n in nbrs):
            return ("Carboxylic acid (–COOH)", 11.8, 10.0, 13.0)
        if any(n.GetIsAromatic() for n in nbrs):
            return ("Phenolic (Ar–OH)", 5.8, 4.5, 7.5)
        return ("Alcohol / Water (–OH)", 3.5, 1.5, 5.2)

    if z == 7:
        if any(n.GetAtomicNum() == 6 and any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(n).GetAtomicNum() == 8 for b in n.GetBonds()) for n in nbrs):
            return ("Amide (–CONH–)", 7.8, 6.0, 9.2)
        if atom.GetIsAromatic():
            return ("Heteroaromatic N–H", 8.6, 7.5, 11.0)
        return ("Amine (–NH)", 2.2, 0.8, 4.8)

    if z == 16:
        return ("Thiol (–SH)", 1.6, 1.0, 2.5)

    if z == 6:
        if any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(atom).GetAtomicNum() == 8 for b in atom.GetBonds()):
            return ("Aldehyde (–CHO)", 9.75, 9.4, 10.2)
        if atom.GetIsAromatic():
            return ("Aromatic (Ar–H)", 7.35, 6.8, 8.2)
        if atom.GetHybridization() == Chem.HybridizationType.SP:
            return ("Terminal alkyne (≡C–H)", 2.4, 1.8, 3.1)
        if atom.GetHybridization() == Chem.HybridizationType.SP2:
            return ("Alkene (=C–H)", 5.4, 4.6, 6.2)

        has_o_or_n = any(n.GetAtomicNum() in (7, 8, 9, 17, 35) for n in nbrs)
        has_carbonyl = any(
            n.GetAtomicNum() == 6
            and any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(n).GetAtomicNum() == 8 for b in n.GetBonds())
            for n in nbrs
        )
        has_arom = any(n.GetIsAromatic() for n in nbrs)

        if has_o_or_n:
            return ("α to O/N/Halogen (–CH–X)", 3.7, 3.2, 4.5)
        if has_carbonyl:
            return ("α to carbonyl (–CH–C=O)", 2.25, 1.9, 2.7)
        if has_arom:
            return ("Benzylic (Ar–CH)", 2.4, 2.1, 2.7)

        h_count = atom.GetTotalNumHs()
        if h_count == 3:
            return ("Aliphatic methyl (–CH₃)", 0.95, 0.8, 1.2)
        if h_count == 2:
            return ("Aliphatic methylene (–CH₂–)", 1.32, 1.1, 1.6)
        return ("Aliphatic methine (–CH–)", 1.55, 1.3, 1.9)

    return ("Other H", 2.0, 0.5, 5.0)


def _classify_carbon_env(atom: Chem.Atom) -> tuple[str, float, float, float]:
    nbrs = atom.GetNeighbors()
    double_o = any(
        b.GetBondTypeAsDouble() == 2.0 and b.GetOtherAtom(atom).GetAtomicNum() == 8
        for b in atom.GetBonds()
    )
    if double_o:
        has_hetero = any(n.GetAtomicNum() in (7, 8, 17, 35) and atom.GetTotalNumHs() == 0 for n in nbrs)
        if has_hetero:
            return ("Carbonyl (acid/ester/amide C=O)", 171.0, 162.0, 182.0)
        return ("Carbonyl (aldehyde/ketone C=O)", 202.0, 192.0, 215.0)

    if atom.GetIsAromatic():
        if any(n.GetAtomicNum() in (7, 8) and not n.GetIsAromatic() for n in nbrs):
            return ("Aromatic C–O / C–N", 152.0, 142.0, 162.0)
        return ("Aromatic C", 128.5, 118.0, 142.0)

    if atom.GetHybridization() == Chem.HybridizationType.SP:
        return ("Alkyne / Nitrile sp C", 82.0, 68.0, 120.0)
    if atom.GetHybridization() == Chem.HybridizationType.SP2:
        return ("Alkene C=C", 126.0, 108.0, 148.0)

    if any(n.GetAtomicNum() in (8, 9) for n in nbrs):
        return ("Aliphatic C–O / C–F", 64.0, 50.0, 82.0)
    if any(n.GetAtomicNum() in (7, 17, 35) for n in nbrs):
        return ("Aliphatic C–N / C–Halogen", 44.0, 32.0, 58.0)
    if any(
        n.GetAtomicNum() == 6
        and any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(n).GetAtomicNum() == 8 for b in n.GetBonds())
        for n in nbrs
    ):
        return ("α-Carbonyl C", 30.0, 20.0, 46.0)
    if atom.GetTotalNumHs() == 3:
        return ("Methyl C (–CH₃)", 16.0, 10.0, 24.0)
    if atom.GetTotalNumHs() == 2:
        return ("Methylene C (–CH₂–)", 27.0, 20.0, 36.0)
    return ("Methine / Quaternary C", 34.0, 25.0, 45.0)


def predict_spectroscopy_estimates(mol: Chem.Mol) -> dict:
    """Return correlation-table IR, 1H NMR, and 13C NMR reference estimates."""
    fgs = identify_functional_groups(mol)
    ir_bands = _estimate_ir_bands(mol, fgs)

    h_groups: Dict[str, dict] = {}
    c_groups: Dict[str, dict] = {}

    for atom in mol.GetAtoms():
        h_cnt = atom.GetTotalNumHs()
        if h_cnt > 0:
            label, shift, smin, smax = _classify_proton_env(atom)
            entry = h_groups.setdefault(
                label, {"environment": label, "shift_ppm": shift, "min_ppm": smin, "max_ppm": smax, "protons": 0, "atom_indices": []}
            )
            entry["protons"] += int(h_cnt)
            entry["atom_indices"].append(int(atom.GetIdx()))

        if atom.GetAtomicNum() == 6:
            label, shift, smin, smax = _classify_carbon_env(atom)
            entry = c_groups.setdefault(
                label, {"environment": label, "shift_ppm": shift, "min_ppm": smin, "max_ppm": smax, "carbons": 0, "atom_indices": []}
            )
            entry["carbons"] += 1
            entry["atom_indices"].append(int(atom.GetIdx()))

    h_nmr = sorted(h_groups.values(), key=lambda x: x["shift_ppm"], reverse=True)
    c_nmr = sorted(c_groups.values(), key=lambda x: x["shift_ppm"], reverse=True)

    return {
        "available": True,
        "mode": "correlation-table-estimate",
        "disclaimer": (
            "Estimated reference regions from RDKit atom environments & standard organic-chemistry "
            "correlation tables. NOT experimental measured data or DFT quantum simulations."
        ),
        "ir": {
            "axis": "Wavenumber (4000 → 400 cm⁻¹)",
            "bands": ir_bands,
        },
        "nmr_1h": {
            "axis": "Chemical shift (12 → 0 ppm)",
            "total_protons": sum(p["protons"] for p in h_nmr),
            "signals": h_nmr,
        },
        "nmr_13c": {
            "axis": "Chemical shift (220 → 0 ppm)",
            "total_carbons": sum(c["carbons"] for c in c_nmr),
            "signals": c_nmr,
        },
    }


def get_spectroscopy_status() -> dict:
    return {
        "available": True,
        "mode": "correlation-table-estimate",
        "message": (
            "Correlation-table IR, 1H NMR, and 13C NMR reference estimates are enabled "
            "(educational estimates, not experimental DFT spectra)."
        ),
        "modalities": [
            {"kind": "IR", "status": "available (reference bands)"},
            {"kind": "1H_NMR", "status": "available (estimated shift regions)"},
            {"kind": "13C_NMR", "status": "available (estimated shift regions)"},
        ],
    }
