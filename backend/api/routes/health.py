"""Health and capability reporting endpoints for ChemStudio."""

from importlib.util import find_spec

from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["Health"])

APP_VERSION = "0.3.0"


def get_rdkit_info() -> tuple[bool, str | None]:
    """Check whether RDKit is installed and return its version string."""
    if find_spec("rdkit") is None:
        return False, None
    import rdkit

    return True, getattr(rdkit, "__version__", None)


@router.get("/health")
def health_check():
    """Return backend health status, version, and RDKit availability."""
    rdkit_installed, rdkit_version = get_rdkit_info()
    return {
        "status": "ok",
        "service": "chemstudio-api",
        "version": APP_VERSION,
        "stage": "Phases 6-7 - Advanced Chemistry & Release Ready",
        "drawing_engine": "Ketcher",
        "rdkit_installed": rdkit_installed,
        "rdkit_version": rdkit_version,
    }


@router.get("/capabilities")
def get_capabilities():
    """List active and planned ChemStudio capabilities honestly."""
    rdkit_installed, _ = get_rdkit_info()
    active_status = "available" if rdkit_installed else "unavailable"
    return {
        "current_stage": "release-candidate",
        "features": [
            {"id": "drawing", "label": "Structure Drawing & Reaction Editor (Ketcher)", "status": "available"},
            {"id": "formula", "label": "Molecular Formula & Mass", "status": active_status},
            {"id": "descriptors", "label": "LogP, TPSA, HBD, HBA, Rotatable Bonds, Rings", "status": active_status},
            {"id": "functional_groups", "label": "Functional Group Identification (20 groups)", "status": active_status},
            {"id": "templates", "label": "Chemical Structure Template Library (22 templates)", "status": active_status},
            {"id": "clean2d", "label": "2D Structure Cleaning (connectivity-verified)", "status": active_status},
            {"id": "conformer3d", "label": "3D Conformer Viewer (ETKDGv3 + 3Dmol.js)", "status": active_status},
            {"id": "name_to_structure", "label": "Name to Structure (OPSIN)", "status": "available"},
            {"id": "auth_projects", "label": "Accounts, Auth & Saved Projects", "status": "available"},
            {"id": "iupac", "label": "Structure to IUPAC Name (PubChem NIH)", "status": "available"},
            {"id": "spectra", "label": "IR/1H/13C NMR Reference Estimates (educational, not experimental spectra)", "status": active_status},
        ],
    }
