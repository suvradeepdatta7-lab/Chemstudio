# Nomenclature & Spectroscopy Engine Evaluation

ChemStudio prioritizes scientific honesty: it does **not** fabricate IUPAC names or synthetic NMR/IR spectra.

## 1. Name → Structure (OPSIN) — Active
- **Engine:** OPSIN (Open Parser for Systematic IUPAC Nomenclature, Apache License 2.0, Daniel Lowe / University of Cambridge).
- **Current integration:** Free academic REST endpoint (`https://opsin.ch.cam.ac.uk/opsin/{name}.smi`) wrapped inside `backend/chemistry/nomenclature.py`.
- **Future self-hosted option:** Install Java 17+ and the official OPSIN JAR (`https://github.com/dan2097/opsin`) for offline resolution without external network calls.

## 2. Structure → IUPAC Name — Modular Interface Ready
| Candidate | Approach | License / Notes | Why not bundled by default |
|---|---|---|---|
| **STOUT** (`Kohulan/Smiles-TO-IUPAC-Translator`) | Transformer neural model (PyTorch) | Open-source code/models; training relied on academic OpenEye data | Large PyTorch + model download; probabilistic output can hallucinate complex stereochemistry/spiro names. |
| **smiles-to-iupac** (PyPI) | Rule-based Python | Open-source | Handles simple acyclic/basic compounds; incomplete coverage of complex rings and stereochemistry. |

## 3. ¹H NMR, ¹³C NMR, and IR Spectral Prediction — Interface Ready (`backend/chemistry/spectroscopy.py`)
| Modality | Open-Source Candidates | License | Key Limitations |
|---|---|---|---|
| **¹H NMR** | `nmrsim`, `nmrgnn` | BSD/MIT / Open GitHub | `nmrsim` requires shifts/J as input (simulation only); `nmrgnn` is solvent-specific (mostly CDCl₃/D₂O). |
| **¹³C NMR** | `nmrgnn`, DFT (`cclib` + quantum engine) | Open / Mixed | Accurate shielding tensors require expensive DFT calculations on HPC hardware. |
| **IR** | `ORCA` + `cclib` / `opi` | ORCA is free for **academic** use only (not OSI open-source) | Gas-phase harmonic frequencies require empirical scaling and miss solvent/hydrogen-bond effects. |

Because unvalidated predictions can mislead students and researchers, ChemStudio exposes clean `SpectrumPredictor` interfaces and honestly reports `status: "planned"` until a validated engine is selected.
