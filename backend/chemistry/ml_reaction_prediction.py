"""Optional transformer reaction-prediction adapter.

ChemStudio's Vercel API remains lightweight. Run RXN-Sandbox (or another
compatible transformer inference service) as a separate worker and configure
CHEMSTUDIO_RXN_PREDICTOR_URL. The service must accept the JSON contract below.
The model is a candidate generator; RDKit validates every returned product.
"""
from __future__ import annotations

import os
from typing import Any

import httpx
from rdkit import Chem
from rdkit.Chem import Descriptors, rdMolDescriptors, Draw


class ReactionPredictorUnavailable(RuntimeError):
    pass


def predictor_status() -> dict[str, Any]:
    url = os.getenv("CHEMSTUDIO_RXN_PREDICTOR_URL", "").strip()
    return {
        "available": bool(url),
        "provider": os.getenv("CHEMSTUDIO_RXN_PREDICTOR_NAME", "RXN-Sandbox"),
        "mode": "remote_transformer" if url else "not_configured",
        "message": (
            "Transformer inference endpoint configured."
            if url else
            "Deploy RXN-Sandbox separately and set CHEMSTUDIO_RXN_PREDICTOR_URL."
        ),
    }


def _validate_product(smiles: str, score: Any, rank: int) -> dict[str, Any] | None:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return None
    canonical = Chem.MolToSmiles(mol, canonical=True)
    svg = Draw.MolToSVG(mol, size=(420, 280), kekulize=True)
    try:
        confidence = float(score) if score is not None else None
    except (TypeError, ValueError):
        confidence = None
    return {
        "rank": rank,
        "smiles": canonical,
        "formula": rdMolDescriptors.CalcMolFormula(mol),
        "molecular_weight": round(float(Descriptors.MolWt(mol)), 3),
        "svg": svg,
        "model_score": confidence,
    }


async def predict_with_transformer(
    reactants_smiles: str,
    reagent_smiles: str = "",
    conditions: str = "",
    top_n: int = 5,
) -> dict[str, Any]:
    """Call a separately hosted RXN-Sandbox-compatible inference endpoint.

    Contract: POST JSON {reactants: dot-separated SMILES, topn: int,
    conditions: str}; response {predictions: [{product_smiles|smiles, score?}]}.
    RXN-Sandbox itself is a Docker/Celery model stack, not a Vercel function;
    a thin HTTP adapter must expose this contract around its prediction worker.
    """
    base = os.getenv("CHEMSTUDIO_RXN_PREDICTOR_URL", "").strip()
    if not base:
        raise ReactionPredictorUnavailable(
            "Transformer prediction is not configured. Set CHEMSTUDIO_RXN_PREDICTOR_URL "
            "to the RXN-Sandbox adapter endpoint."
        )
    tokens = [part.strip() for part in (reactants_smiles + "." + reagent_smiles).strip(".").split(".") if part.strip()]
    if not tokens:
        raise ValueError("Provide at least one reactant SMILES.")
    for token in tokens:
        if Chem.MolFromSmiles(token) is None:
            raise ValueError(f"Invalid SMILES component: {token}")
    payload = {
        "reactants": ".".join(tokens),
        "topn": max(1, min(int(top_n), 10)),
        "conditions": conditions[:500],
    }
    timeout = httpx.Timeout(90.0, connect=10.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        headers = {}
        token = os.getenv("CHEMSTUDIO_RXN_PREDICTOR_TOKEN", "").strip()
        if token:
            headers["Authorization"] = f"Bearer {token}"
        response = await client.post(base, json=payload, headers=headers)
        response.raise_for_status()
        result = response.json()

    raw = result if isinstance(result, list) else result.get("predictions", [])
    candidates = []
    seen = set()
    for item in raw[:10]:
        if isinstance(item, str):
            smiles, score = item, None
        else:
            smiles = item.get("product_smiles") or item.get("smiles") or item.get("product")
            score = item.get("score") or item.get("confidence")
        if not smiles:
            continue
        product = _validate_product(str(smiles), score, len(candidates) + 1)
        if product and product["smiles"] not in seen:
            seen.add(product["smiles"])
            candidates.append(product)
        if len(candidates) >= top_n:
            break
    return {
        "engine": "transformer",
        "provider": os.getenv("CHEMSTUDIO_RXN_PREDICTOR_NAME", "RXN-Sandbox"),
        "predictions": candidates,
        "conditions_used_by_model": bool(result.get("conditions_used", False)) if isinstance(result, dict) else False,
        "disclaimer": (
            "Machine-learning candidate predictions are not guaranteed products. "
            "Review chemoselectivity, regioselectivity, stereochemistry, work-up and literature."
        ),
    }


def map_reaction_atoms(reactants_smiles: str, products_smiles: str) -> dict[str, Any]:
    """Optionally map atoms in a known reaction using RXNMapper."""
    reaction = f"{reactants_smiles}>>{products_smiles}"
    try:
        from rxnmapper import RXNMapper
    except ImportError as exc:
        raise ReactionPredictorUnavailable(
            "RXNMapper is optional. Install backend/requirements-ml.txt in the ML worker."
        ) from exc
    try:
        mapper = RXNMapper()
        mapped = mapper.get_attention_guided_atom_maps([reaction])[0]
    except Exception as exc:
        raise ValueError("RXNMapper could not map this reaction.") from exc
    if not mapped or not mapped.get("mapped_rxn"):
        raise ValueError("RXNMapper returned no atom mapping for this reaction.")
    return {
        "mapped_reaction_smiles": mapped["mapped_rxn"],
        "mapping_confidence": mapped.get("confidence"),
        "engine": "RXNMapper",
        "note": "Atom correspondence only; this does not establish a mechanism or curved-arrow pathway.",
    }


def atom_mapper_status() -> dict[str, Any]:
    """Check whether the optional RXNMapper package is installed."""
    try:
        from importlib.util import find_spec
        installed = find_spec("rxnmapper") is not None
    except (ImportError, ValueError):
        installed = False
    return {
        "available": installed,
        "mode": "optional_rxnmapper" if installed else "not_installed",
        "note": "Atom mapping requires a complete reactants-to-products reaction.",
    }
