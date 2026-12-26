"""ChemStudio nomenclature service.

- Name -> Structure: Integrates OPSIN (Open Parser for Systematic IUPAC Nomenclature)
  via the official University of Cambridge open REST endpoint (free, no API key).
- Structure -> IUPAC Name: Queries the free, public-domain US NIH PubChem PUG REST
  service by canonical SMILES (with in-memory caching). Returns database IUPAC names
  with explicit source attribution and CID. Never fabricates names for novel or
  unlisted structures.
"""

from collections import OrderedDict
from urllib.parse import quote

import httpx

OPSIN_API_BASE = "https://opsin.ch.cam.ac.uk/opsin"
OPSIN_TIMEOUT_SECONDS = 10.0

PUBCHEM_IUPAC_URL = (
    "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/property/IUPACName,Title/JSON"
)
PUBCHEM_TIMEOUT_SECONDS = 8.0
PUBCHEM_HEADERS = {"User-Agent": "ChemStudio/0.3 (open-source chemistry workbench)"}

# Simple bounded LRU cache to avoid redundant calls to PubChem for identical molecules.
_MAX_CACHE = 256
_iupac_cache: OrderedDict[str, dict] = OrderedDict()


class NomenclatureError(RuntimeError):
    """Raised when a chemical name cannot be converted to a structure."""


async def name_to_smiles_opsin(name: str) -> dict:
    """Resolve a systematic chemical name to SMILES using the open-source OPSIN service."""
    cleaned = (name or "").strip()
    if not cleaned:
        raise NomenclatureError("Please enter a systematic chemical name (e.g., 2-acetoxybenzoic acid).")

    if len(cleaned) > 300:
        raise NomenclatureError("Chemical name is too long (maximum 300 characters).")

    url = f"{OPSIN_API_BASE}/{quote(cleaned, safe='')}.smi"

    try:
        async with httpx.AsyncClient(timeout=OPSIN_TIMEOUT_SECONDS, follow_redirects=True) as client:
            response = await client.get(
                url,
                headers={"Accept": "chemical/x-daylight-smiles, text/plain"},
            )
    except httpx.TimeoutException as exc:
        raise NomenclatureError(
            "OPSIN name resolution timed out. Check your internet connection or try again."
        ) from exc
    except httpx.HTTPError as exc:
        raise NomenclatureError(
            "Could not reach the OPSIN nomenclature service (offline or blocked network)."
        ) from exc

    if response.status_code == 404:
        raise NomenclatureError(
            f"OPSIN could not interpret '{cleaned}'. Try a systematic IUPAC name "
            "(for example: 'ethanol', '2-acetoxybenzoic acid', 'pent-2-ene', '2-methylpropan-1-ol')."
        )

    if response.status_code != 200:
        raise NomenclatureError(
            f"OPSIN returned HTTP {response.status_code} while interpreting '{cleaned}'."
        )

    smiles = response.text.strip().split()[0] if response.text.strip() else ""
    if not smiles:
        raise NomenclatureError(f"OPSIN returned an empty structure for '{cleaned}'.")

    return {
        "query_name": cleaned,
        "smiles": smiles,
        "engine": "OPSIN (University of Cambridge open web service)",
        "license": "Apache-2.0 / Open Academic Service",
    }


def _cache_get(key: str) -> dict | None:
    if key in _iupac_cache:
        _iupac_cache.move_to_end(key)
        return _iupac_cache[key]
    return None


def _cache_set(key: str, value: dict) -> None:
    _iupac_cache[key] = value
    _iupac_cache.move_to_end(key)
    while len(_iupac_cache) > _MAX_CACHE:
        _iupac_cache.popitem(last=False)


async def structure_to_iupac_pubchem(canonical_smiles: str) -> dict:
    """Look up the authoritative IUPAC name and common title from PubChem (NIH).

    Uses POST form-data so SMILES characters such as '#', '/', and '\\' never break URLs.
    """
    if not canonical_smiles:
        return {
            "available": True,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": "No structure provided for IUPAC lookup.",
        }

    cached = _cache_get(canonical_smiles)
    if cached is not None:
        return cached

    try:
        async with httpx.AsyncClient(
            timeout=PUBCHEM_TIMEOUT_SECONDS,
            headers=PUBCHEM_HEADERS,
            follow_redirects=True,
        ) as client:
            response = await client.post(
                PUBCHEM_IUPAC_URL,
                data={"smiles": canonical_smiles},
            )
    except httpx.TimeoutException:
        return {
            "available": False,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": "PubChem lookup timed out. Check your connection and try again.",
        }
    except httpx.HTTPError:
        return {
            "available": False,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": "PubChem is unreachable (offline or blocked network).",
        }

    if response.status_code == 404:
        result = {
            "available": True,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": "Not found in PubChem (novel or unlisted structure). No name fabricated.",
        }
        _cache_set(canonical_smiles, result)
        return result

    if response.status_code != 200:
        return {
            "available": False,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": f"PubChem returned HTTP {response.status_code}.",
        }

    try:
        props = response.json()["PropertyTable"]["Properties"][0]
    except Exception:
        return {
            "available": True,
            "found": False,
            "canonical_smiles": canonical_smiles,
            "iupac_name": None,
            "common_name": None,
            "pubchem_cid": None,
            "source": "PubChem (NIH)",
            "source_url": None,
            "message": "PubChem returned an unexpected response format.",
        }

    cid = props.get("CID")
    iupac_name = props.get("IUPACName")
    common_name = props.get("Title")
    result = {
        "available": True,
        "found": bool(iupac_name),
        "canonical_smiles": canonical_smiles,
        "iupac_name": iupac_name,
        "common_name": common_name,
        "pubchem_cid": cid,
        "source": "PubChem (NIH)",
        "source_url": f"https://pubchem.ncbi.nlm.nih.gov/compound/{cid}" if cid else None,
        "message": (
            "Matched via PubChem database lookup."
            if iupac_name
            else "Compound found in PubChem, but no IUPAC name is listed."
        ),
    }
    _cache_set(canonical_smiles, result)
    return result
