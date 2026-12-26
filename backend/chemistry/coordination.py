"""Coordination chemistry engine: metals, spectrochemical series, CFT magnetism, and CN 2–12 geometries.

Provides:
- Transition-metal & selected element oxidation/d-electron counts.
- Spectrochemical-series ligands with denticity, charge, and field strength.
- Crystal Field Theory (CFT) orbital filling, unpaired electron count (n),
  spin-only magnetic moment mu_so = sqrt(n*(n+2)) BM, and diamagnetic vs paramagnetic verdict.
- Exact 3D coordinates for coordination numbers CN 2 through CN 12.
"""

import math
from typing import Dict, List

# Atomic number, period row (for 4d/5d low-spin tendency), common oxidation states.
METALS: Dict[str, dict] = {
    "Sc": {"z": 21, "name": "Scandium", "series": "3d", "common_ox": [3]},
    "Ti": {"z": 22, "name": "Titanium", "series": "3d", "common_ox": [2, 3, 4]},
    "V":  {"z": 23, "name": "Vanadium", "series": "3d", "common_ox": [2, 3, 4, 5]},
    "Cr": {"z": 24, "name": "Chromium", "series": "3d", "common_ox": [2, 3, 6]},
    "Mn": {"z": 25, "name": "Manganese", "series": "3d", "common_ox": [2, 3, 4, 7]},
    "Fe": {"z": 26, "name": "Iron", "series": "3d", "common_ox": [2, 3]},
    "Co": {"z": 27, "name": "Cobalt", "series": "3d", "common_ox": [2, 3]},
    "Ni": {"z": 28, "name": "Nickel", "series": "3d", "common_ox": [2, 3]},
    "Cu": {"z": 29, "name": "Copper", "series": "3d", "common_ox": [1, 2]},
    "Zn": {"z": 30, "name": "Zinc", "series": "3d", "common_ox": [2]},
    "Y":  {"z": 39, "name": "Yttrium", "series": "4d", "common_ox": [3]},
    "Zr": {"z": 40, "name": "Zirconium", "series": "4d", "common_ox": [4]},
    "Mo": {"z": 42, "name": "Molybdenum", "series": "4d", "common_ox": [2, 3, 4, 6]},
    "Ru": {"z": 44, "name": "Ruthenium", "series": "4d", "common_ox": [2, 3, 4]},
    "Rh": {"z": 45, "name": "Rhodium", "series": "4d", "common_ox": [1, 3]},
    "Pd": {"z": 46, "name": "Palladium", "series": "4d", "common_ox": [2, 4]},
    "Ag": {"z": 47, "name": "Silver", "series": "4d", "common_ox": [1]},
    "Cd": {"z": 48, "name": "Cadmium", "series": "4d", "common_ox": [2]},
    "W":  {"z": 74, "name": "Tungsten", "series": "5d", "common_ox": [0, 2, 4, 6]},
    "Re": {"z": 75, "name": "Rhenium", "series": "5d", "common_ox": [3, 4, 5, 7]},
    "Os": {"z": 76, "name": "Osmium", "series": "5d", "common_ox": [2, 3, 4, 8]},
    "Ir": {"z": 77, "name": "Iridium", "series": "5d", "common_ox": [1, 3, 4]},
    "Pt": {"z": 78, "name": "Platinum", "series": "5d", "common_ox": [2, 4]},
    "Au": {"z": 79, "name": "Gold", "series": "5d", "common_ox": [1, 3]},
    "Hg": {"z": 80, "name": "Mercury", "series": "5d", "common_ox": [2]},
}

# Total valence (s + d) electrons for neutral transition metal atoms.
_VALENCE_ELECTRONS = {
    "Sc": 3, "Ti": 4, "V": 5, "Cr": 6, "Mn": 7, "Fe": 8, "Co": 9, "Ni": 10, "Cu": 11, "Zn": 12,
    "Y": 3, "Zr": 4, "Mo": 6, "Ru": 8, "Rh": 9, "Pd": 10, "Ag": 11, "Cd": 12,
    "W": 6, "Re": 7, "Os": 8, "Ir": 9, "Pt": 10, "Au": 11, "Hg": 12,
}

# Spectrochemical series ligands (weak -> strong field).
LIGANDS: List[dict] = [
    {"id": "I",    "formula": "I-",    "display": "I⁻",     "name": "Iodide",             "charge": -1, "denticity": 1, "strength": 1, "field": "weak",     "donor": "I"},
    {"id": "Br",   "formula": "Br-",   "display": "Br⁻",    "name": "Bromide",            "charge": -1, "denticity": 1, "strength": 2, "field": "weak",     "donor": "Br"},
    {"id": "Cl",   "formula": "Cl-",   "display": "Cl⁻",    "name": "Chloride",           "charge": -1, "denticity": 1, "strength": 3, "field": "weak",     "donor": "Cl"},
    {"id": "SCN",  "formula": "SCN-",  "display": "SCN⁻",   "name": "Thiocyanate",        "charge": -1, "denticity": 1, "strength": 3, "field": "weak",     "donor": "S"},
    {"id": "F",    "formula": "F-",    "display": "F⁻",     "name": "Fluoride",           "charge": -1, "denticity": 1, "strength": 4, "field": "weak",     "donor": "F"},
    {"id": "OH",   "formula": "OH-",   "display": "OH⁻",    "name": "Hydroxide",          "charge": -1, "denticity": 1, "strength": 4, "field": "weak",     "donor": "O"},
    {"id": "ox",   "formula": "ox",    "display": "C₂O₄²⁻", "name": "Oxalate",            "charge": -2, "denticity": 2, "strength": 5, "field": "moderate", "donor": "O"},
    {"id": "H2O",  "formula": "H2O",   "display": "H₂O",    "name": "Aqua",               "charge": 0,  "denticity": 1, "strength": 5, "field": "weak",     "donor": "O"},
    {"id": "NH3",  "formula": "NH3",   "display": "NH₃",    "name": "Ammine",             "charge": 0,  "denticity": 1, "strength": 7, "field": "strong",   "donor": "N"},
    {"id": "en",   "formula": "en",    "display": "en",     "name": "Ethylenediamine",    "charge": 0,  "denticity": 2, "strength": 8, "field": "strong",   "donor": "N"},
    {"id": "bipy", "formula": "bpy",   "display": "bipy",   "name": "2,2′-Bipyridine",    "charge": 0,  "denticity": 2, "strength": 8, "field": "strong",   "donor": "N"},
    {"id": "NO2",  "formula": "NO2-",  "display": "NO₂⁻",   "name": "Nitro",              "charge": -1, "denticity": 1, "strength": 9, "field": "strong",   "donor": "N"},
    {"id": "PPh3", "formula": "PPh3",  "display": "PPh₃",   "name": "Triphenylphosphine", "charge": 0,  "denticity": 1, "strength": 9, "field": "strong",   "donor": "P"},
    {"id": "CN",   "formula": "CN-",   "display": "CN⁻",    "name": "Cyanide",            "charge": -1, "denticity": 1, "strength": 10,"field": "strong",   "donor": "C"},
    {"id": "CO",   "formula": "CO",    "display": "CO",     "name": "Carbonyl",           "charge": 0,  "denticity": 1, "strength": 11,"field": "strong",   "donor": "C"},
]

LIGAND_MAP = {l["id"]: l for l in LIGANDS}


def _fill_levels(d_count: int, levels: List[tuple[str, int]], high_spin: bool) -> tuple[str, int, List[dict]]:
    """Fill CFT d-orbital energy levels using Hund's rule (high-spin) or pairing first (low-spin)."""
    electrons_left = max(0, min(10, d_count))
    filled = [{"label": lbl, "deg": deg, "e": 0, "unpaired": 0} for lbl, deg in levels]

    if high_spin:
        # Place 1 electron in every degenerate orbital across all levels before pairing.
        for lvl in filled:
            for _ in range(lvl["deg"]):
                if electrons_left <= 0:
                    break
                lvl["e"] += 1
                lvl["unpaired"] += 1
                electrons_left -= 1
        for lvl in filled:
            for _ in range(lvl["deg"]):
                if electrons_left <= 0:
                    break
                lvl["e"] += 1
                lvl["unpaired"] -= 1
                electrons_left -= 1
    else:
        # Fill lower level completely (singles then pairs) before moving upward.
        for lvl in filled:
            cap = lvl["deg"]
            singles = min(cap, electrons_left)
            lvl["e"] += singles
            lvl["unpaired"] += singles
            electrons_left -= singles

            pairs = min(cap, electrons_left)
            lvl["e"] += pairs
            lvl["unpaired"] -= pairs
            electrons_left -= pairs

    config = " ".join(f"{lvl['label']}^{lvl['e']}" for lvl in filled if lvl["e"] > 0) or "d⁰"
    unpaired = sum(lvl["unpaired"] for lvl in filled)
    return config, unpaired, filled


def analyze_complex(
    metal_symbol: str,
    oxidation_state: int,
    ligand_id: str,
    ligand_count: int,
    geometry: str = "auto",
) -> dict:
    """Compute d-count, CFT filling, unpaired electrons, magnetism, and 2D complex MOL block."""
    symbol = metal_symbol.strip()
    if symbol not in METALS:
        raise ValueError(f"Unsupported metal '{symbol}'. Choose a transition metal from the list.")
    if ligand_id not in LIGAND_MAP:
        raise ValueError(f"Unsupported ligand '{ligand_id}'.")

    metal = METALS[symbol]
    ligand = LIGAND_MAP[ligand_id]
    valence = _VALENCE_ELECTRONS[symbol]
    d_count = valence - oxidation_state

    if d_count < 0 or d_count > 10:
        raise ValueError(
            f"Unusual oxidation state {symbol}({oxidation_state:+d}) gives d^{d_count}. "
            "Valid d-electron range is d⁰ to d¹⁰."
        )

    cn = ligand_count * ligand["denticity"]
    if cn < 2 or cn > 12:
        raise ValueError(f"Coordination number CN = {cn} is outside the supported range (2–12).")

    # Auto-detect textbook/experimental geometry — NEVER ask user to guess square planar vs tetrahedral!
    geometry_reason = ""
    if cn == 2:
        eff_geom = "linear"
        geometry_reason = "CN 2 always adopts linear (D∞h, 180°) geometry to minimize ligand repulsion."
    elif cn == 3:
        eff_geom = "trigonal_planar"
        geometry_reason = "CN 3 adopts trigonal planar (D₃h, 120°) geometry in standard transition-metal complexes."
    elif cn == 4:
        if d_count == 8 and (metal["series"] in ("4d", "5d") or ligand["strength"] >= 7):
            eff_geom = "square_planar"
            geometry_reason = (
                f"Auto-detected Square Planar (D₄h): {symbol}({oxidation_state:+d}) is {metal['series']} d⁸ "
                f"with {'strong-field ligand ' + ligand['display'] if ligand['strength'] >= 7 else 'large 4d/5d ligand-field splitting'} "
                "(textbook examples: [Ni(CN)₄]²⁻, [PtCl₄]²⁻, [PdCl₄]²⁻)."
            )
        elif d_count == 8:
            eff_geom = "tetrahedral"
            geometry_reason = (
                f"Auto-detected Tetrahedral (Td): 3d d⁸ {symbol}({oxidation_state:+d}) with weak-field {ligand['display']} "
                "favors high-spin tetrahedral geometry (e.g. [NiCl₄]²⁻)."
            )
        elif d_count == 9 and ligand["strength"] >= 7:
            eff_geom = "square_planar"
            geometry_reason = (
                f"Auto-detected Square Planar (D₄h): d⁹ {symbol}({oxidation_state:+d}) with strong/N-donor {ligand['display']} "
                "prefers planar coordination due to Jahn–Teller stabilization."
            )
        else:
            eff_geom = "tetrahedral"
            geometry_reason = (
                f"Auto-detected Tetrahedral (Td): d^{d_count} {symbol}({oxidation_state:+d}) with {ligand['display']} "
                "minimizes steric repulsion in Td geometry (e.g. [CoCl₄]²⁻, [Zn(NH₃)₄]²⁺, Ni(CO)₄)."
            )
    elif cn == 5:
        if d_count in (0, 5, 8, 10):
            eff_geom = "trigonal_bipyramidal"
            geometry_reason = f"Auto-detected Trigonal Bipyramidal (D₃h) — canonical CN 5 geometry for d^{d_count} (e.g. Fe(CO)₅)."
        else:
            eff_geom = "square_pyramidal"
            geometry_reason = f"Auto-detected Square Pyramidal (C₄v) — common CN 5 geometry for d^{d_count} transition-metal complexes."
    elif cn == 6:
        eff_geom = "octahedral"
        geometry_reason = (
            f"Auto-detected Octahedral (Oh): standard CN 6 geometry for transition-metal complexes."
            + (" Note: d⁹/HS-d⁴ experience Jahn–Teller axial distortion." if d_count in (9,) else "")
        )
    else:
        cn_names = {
            7: "pentagonal_bipyramidal",
            8: "square_antiprismatic",
            9: "tricapped_trigonal_prismatic",
            10: "bicapped_square_antiprismatic",
            11: "edge_capped_cn11",
            12: "icosahedral",
        }
        eff_geom = cn_names.get(cn, "general")
        geometry_reason = f"Auto-detected canonical textbook polyhedron for CN {cn}: {eff_geom.replace('_', ' ')}."

    # Determine spin state: 4d/5d metals & Co3+ with moderate/strong ligands favor low-spin.
    is_4d5d = metal["series"] in ("4d", "5d")
    is_strong_field = ligand["strength"] >= 7 or (symbol == "Co" and oxidation_state == 3 and ligand["strength"] >= 6)
    low_spin = is_4d5d or is_strong_field

    note = ""
    if eff_geom == "octahedral":
        levels = [("t₂g", 3), ("e₉", 2)]
        high_spin = not low_spin
        config, unpaired, level_detail = _fill_levels(d_count, levels, high_spin=high_spin)
        spin_label = "Low-spin (strong field)" if low_spin else "High-spin (weak field)"
        if d_count in (0, 1, 2, 3, 8, 9, 10):
            spin_label = "Single spin state (HS = LS)"
        if symbol == "Co" and oxidation_state == 3 and ligand_id == "H2O":
            high_spin = False
            config, unpaired, level_detail = _fill_levels(d_count, levels, high_spin=False)
            spin_label = "Low-spin (exception: Co³⁺ aqua)"
    elif eff_geom == "square_planar":
        levels = [("dₓᵧ/dₓ_z/dᵧ_z", 2), ("d_z²", 1), ("dₓᵧ", 1), ("dₓ²₋ᵧ²", 1)]
        config, unpaired, level_detail = _fill_levels(d_count, levels, high_spin=False)
        spin_label = "Low-spin (square planar Δsp)"
        note = "Square planar splitting typically produces low-spin diamagnetic d⁸ complexes (e.g. [PtCl₄]²⁻, [Ni(CN)₄]²⁻)."
    elif eff_geom == "tetrahedral":
        levels = [("e", 2), ("t₂", 3)]
        # Tetrahedral splitting Δt ≈ (4/9)Δo → almost always high-spin.
        config, unpaired, level_detail = _fill_levels(d_count, levels, high_spin=True)
        spin_label = "High-spin (Δt is small)"
    else:
        # General Hund's rule estimate across 5 degenerate d-orbitals for CN 2,3,5,7–12.
        levels = [("d", 5)]
        config, unpaired, level_detail = _fill_levels(d_count, levels, high_spin=True)
        spin_label = "Free-ion / general estimate"
        note = (
            f"For CN {cn} ({eff_geom}), exact CFT/LFT splitting depends strongly on ligand symmetry. "
            "Verify magnetism experimentally for lanthanide/actinide or bridged complexes."
        )

    mu_so = round(math.sqrt(unpaired * (unpaired + 2)), 2) if unpaired > 0 else 0.0
    magnetism = "Paramagnetic" if unpaired > 0 else "Diamagnetic"
    total_charge = oxidation_state + ligand_count * ligand["charge"]

    charge_str = ""
    if total_charge > 0:
        charge_str = f"{total_charge}+" if total_charge > 1 else "+"
    elif total_charge < 0:
        charge_str = f"{abs(total_charge)}-" if total_charge < -1 else "-"

    lig_label = ligand["formula"].rstrip("+-")
    formula = (
        f"[{symbol}({lig_label}){ligand_count}]{charge_str}"
        if ligand_count > 1
        else f"[{symbol}({lig_label})]{charge_str}"
    )

    # Build a clean radial 2D MOL block so users can load the complex straight into Ketcher!
    molblock = _build_2d_complex_molblock(symbol, ligand["donor"], min(cn, 12))

    return {
        "metal": symbol,
        "metal_name": metal["name"],
        "series": metal["series"],
        "oxidation_state": oxidation_state,
        "d_electrons": d_count,
        "ligand": ligand,
        "ligand_count": ligand_count,
        "coordination_number": cn,
        "geometry": eff_geom,
        "geometry_reason": geometry_reason,
        "formula": formula,
        "total_charge": total_charge,
        "spin_state": spin_label,
        "orbital_config": config,
        "levels": level_detail,
        "unpaired_electrons": unpaired,
        "spin_only_moment_bm": mu_so,
        "magnetism": magnetism,
        "molblock_2d": molblock,
        "note": note or (
            "Calculated via Crystal Field Theory (CFT) spin-only approximation. "
            "Actual moments can differ due to orbital contribution, spin–orbit coupling, or metal–metal bonding."
        ),
    }


def _build_2d_complex_molblock(metal_symbol: str, donor_symbol: str, cn: int) -> str:
    """Create a valid radial V2000 MOL block for Ketcher (metal center + donor atoms)."""
    atoms = [(0.0, 0.0, metal_symbol)]
    bonds = []
    radius = 1.65
    for i in range(cn):
        angle = (2 * math.pi * i) / cn - math.pi / 2
        atoms.append((round(radius * math.cos(angle), 4), round(radius * math.sin(angle), 4), donor_symbol))
        bonds.append((1, i + 2, 1))

    lines = [
        f"{metal_symbol} complex (CN {cn})",
        "  ChemStudio          2D",
        "",
        f"{len(atoms):3d}{len(bonds):3d}  0  0  0  0  0  0  0  0999 V2000",
    ]
    for x, y, sym in atoms:
        lines.append(f"{x:10.4f}{y:10.4f}    0.0000 {sym:<3s} 0  0  0  0  0  0  0  0  0  0  0  0")
    for a1, a2, bt in bonds:
        lines.append(f"{a1:3d}{a2:3d}{bt:3d}  0  0  0  0")
    lines.append("M  END")
    return "\n".join(lines) + "\n"


def _normalize(pts: List[List[float]]) -> List[List[float]]:
    out = []
    for x, y, z in pts:
        d = math.sqrt(x * x + y * y + z * z) or 1.0
        out.append([round(x / d, 4), round(y / d, 4), round(z / d, 4)])
    return out


def _ring(n: int, y: float, r: float, phase: float = 0.0) -> List[List[float]]:
    return [
        [r * math.cos(phase + 2 * math.pi * i / n), y, r * math.sin(phase + 2 * math.pi * i / n)]
        for i in range(n)
    ]


def get_cn_geometries() -> List[dict]:
    """Exact 3D unit-sphere coordinates for coordination numbers CN 2 through CN 12."""
    phi = (1 + math.sqrt(5)) / 2
    s_inv = 1 / math.sqrt(3)
    c_oct = 1 / math.sqrt(2)

    return [
        {
            "cn": 2,
            "name": "Linear",
            "point_group": "D∞h",
            "angles": "180°",
            "examples": ["[Ag(NH₃)₂]⁺", "[CuCl₂]⁻", "[Au(CN)₂]⁻"],
            "coords": _normalize([[-1, 0, 0], [1, 0, 0]]),
            "edges": [],
        },
        {
            "cn": 3,
            "name": "Trigonal planar",
            "point_group": "D₃h",
            "angles": "120°",
            "examples": ["[HgI₃]⁻", "[Cu(CN)₃]²⁻", "[Pt(PPh₃)₃]"],
            "coords": _normalize(_ring(3, 0.0, 1.0)),
            "edges": [[0, 1], [1, 2], [2, 0]],
        },
        {
            "cn": 4,
            "name": "Tetrahedral",
            "point_group": "Td",
            "angles": "109.5°",
            "examples": ["[NiCl₄]²⁻", "[CoCl₄]²⁻", "Ni(CO)₄"],
            "coords": _normalize([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]),
            "edges": [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]],
        },
        {
            "cn": 4,
            "name": "Square planar",
            "point_group": "D₄h",
            "angles": "90° / 180°",
            "examples": ["[PtCl₄]²⁻", "Cisplatin", "[Ni(CN)₄]²⁻"],
            "coords": _normalize(_ring(4, 0.0, 1.0, math.pi / 4)),
            "edges": [[0, 1], [1, 2], [2, 3], [3, 0]],
        },
        {
            "cn": 5,
            "name": "Trigonal bipyramidal",
            "point_group": "D₃h",
            "angles": "120° eq / 90° ax",
            "examples": ["Fe(CO)₅", "[CuCl₅]³⁻", "PCl₅"],
            "coords": _normalize(_ring(3, 0.0, 1.0) + [[0, 1, 0], [0, -1, 0]]),
            "edges": [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3], [0, 4], [1, 4], [2, 4]],
        },
        {
            "cn": 5,
            "name": "Square pyramidal",
            "point_group": "C₄v",
            "angles": "~90°",
            "examples": ["[VO(acac)₂]", "[Ni(CN)₅]³⁻", "[Cr(CO)₅]²⁻"],
            "coords": _normalize(_ring(4, -0.35, 0.94, math.pi / 4) + [[0, 1.0, 0]]),
            "edges": [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]],
        },
        {
            "cn": 6,
            "name": "Octahedral",
            "point_group": "Oh",
            "angles": "90° / 180°",
            "examples": ["[Fe(CN)₆]⁴⁻", "[Co(NH₃)₆]³⁺", "SF₆"],
            "coords": _normalize([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]),
            "edges": [
                [0, 2], [0, 3], [0, 4], [0, 5],
                [1, 2], [1, 3], [1, 4], [1, 5],
                [2, 4], [4, 3], [3, 5], [5, 2],
            ],
        },
        {
            "cn": 6,
            "name": "Trigonal prismatic",
            "point_group": "D₃h",
            "angles": "~82°",
            "examples": ["W(CH₃)₆", "[Re(S₂C₂Ph₂)₃]", "MoS₂"],
            "coords": _normalize(_ring(3, 0.65, 0.76) + _ring(3, -0.65, 0.76)),
            "edges": [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]],
        },
        {
            "cn": 7,
            "name": "Pentagonal bipyramidal",
            "point_group": "D₅h",
            "angles": "72° eq / 90° ax",
            "examples": ["[ZrF₇]³⁻", "[UF₇]³⁻", "IF₇"],
            "coords": _normalize(_ring(5, 0.0, 1.0) + [[0, 1, 0], [0, -1, 0]]),
            "edges": [
                [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
                [0, 5], [1, 5], [2, 5], [3, 5], [4, 5],
                [0, 6], [1, 6], [2, 6], [3, 6], [4, 6],
            ],
        },
        {
            "cn": 8,
            "name": "Square antiprismatic",
            "point_group": "D₄d",
            "angles": "~75° / 118°",
            "examples": ["[ReF₈]²⁻", "[TaF₈]³⁻", "[Zr(acac)₄]"],
            "coords": _normalize(_ring(4, 0.56, 0.83, 0.0) + _ring(4, -0.56, 0.83, math.pi / 4)),
            "edges": [
                [0, 1], [1, 2], [2, 3], [3, 0],
                [4, 5], [5, 6], [6, 7], [7, 4],
                [0, 4], [0, 7], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7],
            ],
        },
        {
            "cn": 9,
            "name": "Tricapped trigonal prismatic",
            "point_group": "D₃h",
            "angles": "variable (3 caps)",
            "examples": ["[ReH₉]²⁻", "[Ln(H₂O)₉]³⁺"],
            "coords": _normalize(
                _ring(3, 0.65, 0.76, 0.0)
                + _ring(3, -0.65, 0.76, 0.0)
                + _ring(3, 0.0, 1.0, math.pi / 3)
            ),
            "edges": [
                [0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3],
                [0, 3], [1, 4], [2, 5],
            ],
        },
        {
            "cn": 10,
            "name": "Bicapped square antiprismatic",
            "point_group": "D₄d",
            "angles": "variable (2 axial caps)",
            "examples": ["[Th(C₂O₄)₄·2H₂O]⁴⁻", "[B₁₀H₁₀]²⁻"],
            "coords": _normalize(
                _ring(4, 0.45, 0.89, 0.0)
                + _ring(4, -0.45, 0.89, math.pi / 4)
                + [[0, 1, 0], [0, -1, 0]]
            ),
            "edges": [
                [0, 1], [1, 2], [2, 3], [3, 0],
                [4, 5], [5, 6], [6, 7], [7, 4],
                [0, 8], [1, 8], [2, 8], [3, 8],
                [4, 9], [5, 9], [6, 9], [7, 9],
            ],
        },
        {
            "cn": 11,
            "name": "Edge-capped / Pentagonal-based (CN 11)",
            "point_group": "C₂v / Cs",
            "angles": "irregular polyhedron",
            "examples": ["[Th(NO₃)₄(H₂O)₃]", "[La(OH₂)₁₁]³⁺ (approx.)"],
            "coords": _normalize(
                _ring(5, 0.32, 0.94, 0.0)
                + _ring(5, -0.42, 0.90, math.pi / 5)
                + [[0, 1.0, 0]]
            ),
            "edges": [
                [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
                [5, 6], [6, 7], [7, 8], [8, 9], [9, 5],
                [0, 10], [1, 10], [2, 10], [3, 10], [4, 10],
            ],
        },
        {
            "cn": 12,
            "name": "Icosahedral",
            "point_group": "Ih",
            "angles": "63.4° / 116.6°",
            "examples": ["[Ce(NO₃)₆]²⁻", "[Th(NO₃)₆]²⁻", "[B₁₂H₁₂]²⁻"],
            "coords": _normalize([
                [0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi],
                [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0],
                [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1],
            ]),
            "edges": [],
        },
        {
            "cn": 12,
            "name": "Cuboctahedral",
            "point_group": "Oh",
            "angles": "60° / 90°",
            "examples": ["[Pr(naphthyridine)₆]³⁺", "FCC lattice CN 12"],
            "coords": _normalize([
                [c_oct, c_oct, 0], [c_oct, -c_oct, 0], [-c_oct, c_oct, 0], [-c_oct, -c_oct, 0],
                [c_oct, 0, c_oct], [c_oct, 0, -c_oct], [-c_oct, 0, c_oct], [-c_oct, 0, -c_oct],
                [0, c_oct, c_oct], [0, c_oct, -c_oct], [0, -c_oct, c_oct], [0, -c_oct, -c_oct],
            ]),
            "edges": [],
        },
    ]


def get_polynuclear_clusters() -> List[dict]:
    """Bi-, tri-, and tetra-nuclear metal carbonyl clusters with terminal & bridging μ₂-CO ligands."""
    # Exact 3D coordinates: metals (M), terminal CO (t-CO), bridging μ₂-CO (b-CO), M-M bonds, bridge connections.
    s = 1.0
    return [
        # ---------- DINUCLEAR (BI-METALLIC) ----------
        {
            "id": "mn2co10",
            "nuclearity": "Binuclear (2M)",
            "formula": "Mn₂(CO)₁₀",
            "name": "Dimanganese decacarbonyl",
            "point_group": "D₄d (staggered)",
            "mm_bonds": 1,
            "terminal_co": 10,
            "bridging_co": 0,
            "electron_count": "34e⁻ (18e⁻ per Mn)",
            "magnetism": "Diamagnetic",
            "notes": "No bridging CO ligands. Two staggered Mn(CO)₅ halves linked by a single unsupported Mn–Mn bond.",
            "metals": [[-0.95, 0, 0], [0.95, 0, 0]],
            "metal_symbol": "Mn",
            "metal_bonds": [[0, 1]],
            "terminal": [
                {"m": 0, "pos": [-2.05, 0, 0]},
                {"m": 0, "pos": [-0.95, 1.1, 0]}, {"m": 0, "pos": [-0.95, -1.1, 0]},
                {"m": 0, "pos": [-0.95, 0, 1.1]}, {"m": 0, "pos": [-0.95, 0, -1.1]},
                {"m": 1, "pos": [2.05, 0, 0]},
                {"m": 1, "pos": [0.95, 0.78, 0.78]}, {"m": 1, "pos": [0.95, -0.78, 0.78]},
                {"m": 1, "pos": [0.95, 0.78, -0.78]}, {"m": 1, "pos": [0.95, -0.78, -0.78]},
            ],
            "bridging": [],
        },
        {
            "id": "fe2co9",
            "nuclearity": "Binuclear (2M)",
            "formula": "Fe₂(CO)₉",
            "name": "Diiron nonacarbonyl",
            "point_group": "D₃h",
            "mm_bonds": 1,
            "terminal_co": 6,
            "bridging_co": 3,
            "electron_count": "34e⁻ (18e⁻ per Fe)",
            "magnetism": "Diamagnetic",
            "notes": "Classic textbook example with 3 symmetric bridging μ₂-CO ligands, 6 terminal CO ligands, and 1 Fe–Fe bond.",
            "metals": [[-0.85, 0, 0], [0.85, 0, 0]],
            "metal_symbol": "Fe",
            "metal_bonds": [[0, 1]],
            "terminal": [
                {"m": 0, "pos": [-1.85, 0.75, 0]}, {"m": 0, "pos": [-1.85, -0.38, 0.65]}, {"m": 0, "pos": [-1.85, -0.38, -0.65]},
                {"m": 1, "pos": [1.85, 0.75, 0]}, {"m": 1, "pos": [1.85, -0.38, 0.65]}, {"m": 1, "pos": [1.85, -0.38, -0.65]},
            ],
            "bridging": [
                {"ms": [0, 1], "pos": [0, 1.05, 0]},
                {"ms": [0, 1], "pos": [0, -0.52, 0.91]},
                {"ms": [0, 1], "pos": [0, -0.52, -0.91]},
            ],
        },
        {
            "id": "co2co8",
            "nuclearity": "Binuclear (2M)",
            "formula": "Co₂(CO)₈",
            "name": "Dicobalt octacarbonyl (solid C₂v isomer)",
            "point_group": "C₂v",
            "mm_bonds": 1,
            "terminal_co": 6,
            "bridging_co": 2,
            "electron_count": "34e⁻ (18e⁻ per Co)",
            "magnetism": "Diamagnetic",
            "notes": "Solid state has 2 bridging μ₂-CO ligands + 6 terminal CO + 1 Co–Co bond (in solution equilibrates with unbridged D₃d isomer).",
            "metals": [[-0.85, 0, 0], [0.85, 0, 0]],
            "metal_symbol": "Co",
            "metal_bonds": [[0, 1]],
            "terminal": [
                {"m": 0, "pos": [-1.85, 0.75, 0]}, {"m": 0, "pos": [-1.8, -0.55, 0.65]}, {"m": 0, "pos": [-1.8, -0.55, -0.65]},
                {"m": 1, "pos": [1.85, 0.75, 0]}, {"m": 1, "pos": [1.8, -0.55, 0.65]}, {"m": 1, "pos": [1.8, -0.55, -0.65]},
            ],
            "bridging": [
                {"ms": [0, 1], "pos": [0, 0.92, 0.55]},
                {"ms": [0, 1], "pos": [0, 0.92, -0.55]},
            ],
        },
        {
            "id": "re2co10",
            "nuclearity": "Binuclear (2M)",
            "formula": "Re₂(CO)₁₀",
            "name": "Dirhenium decacarbonyl",
            "point_group": "D₄d (staggered)",
            "mm_bonds": 1,
            "terminal_co": 10,
            "bridging_co": 0,
            "electron_count": "34e⁻ (18e⁻ per Re)",
            "magnetism": "Diamagnetic",
            "notes": "5d analogue of Mn₂(CO)₁₀ — staggered D₄d structure with 0 bridging CO and 1 strong Re–Re bond.",
            "metals": [[-1.02, 0, 0], [1.02, 0, 0]],
            "metal_symbol": "Re",
            "metal_bonds": [[0, 1]],
            "terminal": [
                {"m": 0, "pos": [-2.12, 0, 0]},
                {"m": 0, "pos": [-1.02, 1.12, 0]}, {"m": 0, "pos": [-1.02, -1.12, 0]},
                {"m": 0, "pos": [-1.02, 0, 1.12]}, {"m": 0, "pos": [-1.02, 0, -1.12]},
                {"m": 1, "pos": [2.12, 0, 0]},
                {"m": 1, "pos": [1.02, 0.79, 0.79]}, {"m": 1, "pos": [1.02, -0.79, 0.79]},
                {"m": 1, "pos": [1.02, 0.79, -0.79]}, {"m": 1, "pos": [1.02, -0.79, -0.79]},
            ],
            "bridging": [],
        },
        # ---------- TRINUCLEAR (TRI-METALLIC) ----------
        {
            "id": "fe3co12",
            "nuclearity": "Trinuclear (3M)",
            "formula": "Fe₃(CO)₁₂",
            "name": "Triiron dodecacarbonyl",
            "point_group": "C₂v",
            "mm_bonds": 3,
            "terminal_co": 10,
            "bridging_co": 2,
            "electron_count": "48e⁻ cluster (3 Fe–Fe bonds)",
            "magnetism": "Diamagnetic",
            "notes": "Triangular Fe₃ core with 2 bridging μ₂-CO on one edge and 10 terminal CO ligands (unlike Os₃(CO)₁₂ which has 0 bridging CO).",
            "metals": [[0, 1.05, 0], [-0.95, -0.6, 0], [0.95, -0.6, 0]],
            "metal_symbol": "Fe",
            "metal_bonds": [[0, 1], [1, 2], [2, 0]],
            "terminal": [
                {"m": 0, "pos": [0, 2.05, 0.55]}, {"m": 0, "pos": [0, 2.05, -0.55]},
                {"m": 0, "pos": [-0.85, 1.55, 0]}, {"m": 0, "pos": [0.85, 1.55, 0]},
                {"m": 1, "pos": [-1.85, -0.25, 0.45]}, {"m": 1, "pos": [-1.85, -0.25, -0.45]}, {"m": 1, "pos": [-1.45, -1.5, 0]},
                {"m": 2, "pos": [1.85, -0.25, 0.45]}, {"m": 2, "pos": [1.85, -0.25, -0.45]}, {"m": 2, "pos": [1.45, -1.5, 0]},
            ],
            "bridging": [
                {"ms": [1, 2], "pos": [0, -1.15, 0.72]},
                {"ms": [1, 2], "pos": [0, -1.15, -0.72]},
            ],
        },
        {
            "id": "os3co12",
            "nuclearity": "Trinuclear (3M)",
            "formula": "Os₃(CO)₁₂",
            "name": "Triosmium dodecacarbonyl",
            "point_group": "D₃h",
            "mm_bonds": 3,
            "terminal_co": 12,
            "bridging_co": 0,
            "electron_count": "48e⁻ cluster (3 Os–Os bonds)",
            "magnetism": "Diamagnetic",
            "notes": "All 12 CO ligands are terminal! Larger 5d Os–Os bond length disfavors μ₂-CO bridging compared to 3d Fe₃(CO)₁₂.",
            "metals": [[0, 1.15, 0], [-1.0, -0.58, 0], [1.0, -0.58, 0]],
            "metal_symbol": "Os",
            "metal_bonds": [[0, 1], [1, 2], [2, 0]],
            "terminal": [
                {"m": 0, "pos": [0, 1.25, 1.0]}, {"m": 0, "pos": [0, 1.25, -1.0]},
                {"m": 0, "pos": [-0.55, 2.05, 0]}, {"m": 0, "pos": [0.55, 2.05, 0]},
                {"m": 1, "pos": [-1.05, -0.6, 1.0]}, {"m": 1, "pos": [-1.05, -0.6, -1.0]},
                {"m": 1, "pos": [-1.95, -0.35, 0]}, {"m": 1, "pos": [-1.45, -1.45, 0]},
                {"m": 2, "pos": [1.05, -0.6, 1.0]}, {"m": 2, "pos": [1.05, -0.6, -1.0]},
                {"m": 2, "pos": [1.95, -0.35, 0]}, {"m": 2, "pos": [1.45, -1.45, 0]},
            ],
            "bridging": [],
        },
        # ---------- TETRANUCLEAR (TETRA-METALLIC) ----------
        {
            "id": "co4co12",
            "nuclearity": "Tetranuclear (4M)",
            "formula": "Co₄(CO)₁₂",
            "name": "Tetracobalt dodecacarbonyl",
            "point_group": "C₃v",
            "mm_bonds": 6,
            "terminal_co": 9,
            "bridging_co": 3,
            "electron_count": "60e⁻ cluster (6 Co–Co bonds)",
            "magnetism": "Diamagnetic",
            "notes": "Tetrahedral Co₄ core: 1 apical Co carries 3 terminal CO; basal Co₃ triangle carries 3 bridging μ₂-CO + 6 terminal CO.",
            "metals": [
                [0, 1.08, 0],
                [0.95, -0.55, 0.55],
                [-0.95, -0.55, 0.55],
                [0, -0.55, -1.08],
            ],
            "metal_symbol": "Co",
            "metal_bonds": [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]],
            "terminal": [
                {"m": 0, "pos": [0.75, 1.8, 0.4]}, {"m": 0, "pos": [-0.75, 1.8, 0.4]}, {"m": 0, "pos": [0, 1.8, -0.82]},
                {"m": 1, "pos": [1.75, -0.1, 1.0]}, {"m": 1, "pos": [1.55, -1.35, 0.9]},
                {"m": 2, "pos": [-1.75, -0.1, 1.0]}, {"m": 2, "pos": [-1.55, -1.35, 0.9]},
                {"m": 3, "pos": [0.45, -0.1, -1.95]}, {"m": 3, "pos": [-0.45, -1.35, -1.85]},
            ],
            "bridging": [
                {"ms": [1, 2], "pos": [0, -0.95, 1.2]},
                {"ms": [2, 3], "pos": [-1.02, -0.95, -0.6]},
                {"ms": [3, 1], "pos": [1.02, -0.95, -0.6]},
            ],
        },
        {
            "id": "rh4co12",
            "nuclearity": "Tetranuclear (4M)",
            "formula": "Rh₄(CO)₁₂",
            "name": "Tetrarhodium dodecacarbonyl",
            "point_group": "C₃v",
            "mm_bonds": 6,
            "terminal_co": 9,
            "bridging_co": 3,
            "electron_count": "60e⁻ cluster (6 Rh–Rh bonds)",
            "magnetism": "Diamagnetic",
            "notes": "Isostructural with Co₄(CO)₁₂ — 3 bridging μ₂-CO around the basal Rh₃ triangle and 9 terminal CO.",
            "metals": [
                [0, 1.12, 0],
                [0.98, -0.58, 0.57],
                [-0.98, -0.58, 0.57],
                [0, -0.58, -1.12],
            ],
            "metal_symbol": "Rh",
            "metal_bonds": [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]],
            "terminal": [
                {"m": 0, "pos": [0.78, 1.85, 0.4]}, {"m": 0, "pos": [-0.78, 1.85, 0.4]}, {"m": 0, "pos": [0, 1.85, -0.85]},
                {"m": 1, "pos": [1.8, -0.1, 1.04]}, {"m": 1, "pos": [1.58, -1.38, 0.92]},
                {"m": 2, "pos": [-1.8, -0.1, 1.04]}, {"m": 2, "pos": [-1.58, -1.38, 0.92]},
                {"m": 3, "pos": [0.46, -0.1, -2.0]}, {"m": 3, "pos": [-0.46, -1.38, -1.9]},
            ],
            "bridging": [
                {"ms": [1, 2], "pos": [0, -0.98, 1.25]},
                {"ms": [2, 3], "pos": [-1.05, -0.98, -0.62]},
                {"ms": [3, 1], "pos": [1.05, -0.98, -0.62]},
            ],
        },
        {
            "id": "ir4co12",
            "nuclearity": "Tetranuclear (4M)",
            "formula": "Ir₄(CO)₁₂",
            "name": "Tetrairidium dodecacarbonyl",
            "point_group": "Td",
            "mm_bonds": 6,
            "terminal_co": 12,
            "bridging_co": 0,
            "electron_count": "60e⁻ cluster (6 Ir–Ir bonds)",
            "magnetism": "Diamagnetic",
            "notes": "Classic 5d contrast: all 12 CO ligands are terminal (3 per Ir atom), unlike Co₄(CO)₁₂ and Rh₄(CO)₁₂ which have 3 bridging μ₂-CO.",
            "metals": [
                [0.75 * s, 0.75 * s, 0.75 * s],
                [0.75 * s, -0.75 * s, -0.75 * s],
                [-0.75 * s, 0.75 * s, -0.75 * s],
                [-0.75 * s, -0.75 * s, 0.75 * s],
            ],
            "metal_symbol": "Ir",
            "metal_bonds": [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]],
            "terminal": [
                {"m": 0, "pos": [1.65, 0.75, 0.75]}, {"m": 0, "pos": [0.75, 1.65, 0.75]}, {"m": 0, "pos": [0.75, 0.75, 1.65]},
                {"m": 1, "pos": [1.65, -0.75, -0.75]}, {"m": 1, "pos": [0.75, -1.65, -0.75]}, {"m": 1, "pos": [0.75, -0.75, -1.65]},
                {"m": 2, "pos": [-1.65, 0.75, -0.75]}, {"m": 2, "pos": [-0.75, 1.65, -0.75]}, {"m": 2, "pos": [-0.75, 0.75, -1.65]},
                {"m": 3, "pos": [-1.65, -0.75, 0.75]}, {"m": 3, "pos": [-0.75, -1.65, 0.75]}, {"m": 3, "pos": [-0.75, -0.75, 1.65]},
            ],
            "bridging": [],
        },
    ]


def get_metadata() -> dict:
    return {
        "metals": [
            {"symbol": sym, **info}
            for sym, info in METALS.items()
        ],
        "ligands": LIGANDS,
        "geometries": get_cn_geometries(),
        "clusters": get_polynuclear_clusters(),
    }
