"""Health and capability reporting endpoints for ChemStudio."""

import os
from importlib.util import find_spec

from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["Health"])

APP_VERSION = "0.4.1"


def get_rdkit_info() -> tuple[bool, str | None]:
    """Check whether RDKit is installed and return its version string."""
    if find_spec("rdkit") is None:
        return False, None
    import rdkit

    return True, getattr(rdkit, "__version__", None)


def get_runtime_capabilities() -> dict:
    """Return runtime-aware feature availability without overstating persistence."""
    from core.config import DATABASE_URL, IS_VERCEL

    rdkit_installed, rdkit_version = get_rdkit_info()
    persistent_database = not (IS_VERCEL and DATABASE_URL.startswith("sqlite"))
    stable_signing_secret = bool(os.getenv("CHEMSTUDIO_SECRET_KEY", "").strip())
    auth_projects_ready = persistent_database and stable_signing_secret
    return {
        "persistent_database": persistent_database,
        "stable_signing_secret_configured": stable_signing_secret,
        "auth_projects_ready": auth_projects_ready,
        "rdkit_installed": rdkit_installed,
        "rdkit_version": rdkit_version,
    }


@router.get("/health")
def health_check():
    """Return backend health status, version, and runtime capability metadata."""
    runtime = get_runtime_capabilities()
    return {
        "status": "ok",
        "service": "chemstudio-api",
        "version": APP_VERSION,
        "stage": "advanced chemistry modules implemented; production acceptance pending",
        "drawing_engine": "Ketcher",
        **runtime,
    }


@router.get("/capabilities")
def get_capabilities():
    """List implemented features and disclose deployment-dependent limitations."""
    runtime = get_runtime_capabilities()
    rdkit_installed = runtime["rdkit_installed"]
    active_status = "available" if rdkit_installed else "unavailable"
    if runtime["auth_projects_ready"]:
        auth_status = "available"
    elif not runtime["persistent_database"]:
        auth_status = "local-only"
    else:
        auth_status = "configuration-required"
    return {
        "current_stage": "integration-verification",
        "features": [
            {"id": "drawing", "label": "Structure Drawing & Reaction Editor (Ketcher)", "status": "available"},
            {"id": "formula", "label": "Molecular Formula & Mass", "status": active_status},
            {"id": "descriptors", "label": "LogP, TPSA, HBD, HBA, Rotatable Bonds, Rings", "status": active_status},
            {"id": "functional_groups", "label": "Functional Group Identification", "status": active_status},
            {"id": "templates", "label": "Chemical Structure Template Library", "status": active_status},
            {"id": "clean2d", "label": "2D Structure Cleaning", "status": active_status},
            {"id": "conformer3d", "label": "3D Conformer Viewer (ETKDGv3 + 3Dmol.js)", "status": active_status},
            {"id": "name_to_structure", "label": "Name to Structure (OPSIN)", "status": "available"},
            {"id": "auth_projects", "label": "Accounts, Auth & Saved Projects", "status": auth_status},
            {"id": "iupac", "label": "Structure to IUPAC Name (PubChem NIH lookup)", "status": "available"},
            {"id": "spectra", "label": "IR/1H/13C NMR correlation estimates (not measured spectra)", "status": "experimental"},
            {"id": "reaction_suggestions", "label": "Rule/template-based reaction suggestions", "status": "experimental"},
        ],
        "runtime": runtime,
    }
}
