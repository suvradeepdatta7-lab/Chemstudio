"""HTTP-level smoke tests for the ChemStudio API contract."""

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from api.routes import auth as auth_routes
from main import app

client = TestClient(app)


def test_health_endpoint_reports_rdkit():
    response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "chemstudio-api"
    assert isinstance(payload["rdkit_installed"], bool)


def test_capabilities_endpoint_is_well_formed():
    response = client.get("/api/capabilities")

    assert response.status_code == 200
    payload = response.json()
    assert payload["features"]
    assert {feature["id"] for feature in payload["features"]} >= {
        "drawing",
        "formula",
        "descriptors",
        "functional_groups",
    }


def test_analyze_ethanol_api_contract():
    response = client.post(
        "/api/chemistry/analyze",
        json={"structure": "CCO", "format": "smiles"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["molecular_formula"] == "C2H6O"
    assert abs(payload["molecular_weight"] - 46.069) < 0.01


def test_invalid_structure_returns_validation_error():
    response = client.post(
        "/api/chemistry/analyze",
        json={"structure": "C1(", "format": "smiles"},
    )

    assert response.status_code == 422
    assert "detail" in response.json()


def test_name_to_structure_rejects_empty_name():
    response = client.post("/api/chemistry/name-to-structure", json={"name": ""})

    assert response.status_code == 422


def test_vercel_auth_fails_closed_without_persistent_database(monkeypatch):
    monkeypatch.setattr(auth_routes, "IS_VERCEL", True)
    monkeypatch.setattr(auth_routes, "DATABASE_URL", "sqlite:////tmp/chemstudio.db")

    with pytest.raises(HTTPException) as exc_info:
        auth_routes._ensure_auth_storage()

    assert exc_info.value.status_code == 503


def test_vercel_auth_requires_stable_signing_secret(monkeypatch):
    monkeypatch.setattr(auth_routes, "IS_VERCEL", True)
    monkeypatch.setattr(
        auth_routes,
        "DATABASE_URL",
        "postgresql+psycopg://user:password@example.test/chemstudio",
    )
    monkeypatch.delenv("CHEMSTUDIO_SECRET_KEY", raising=False)

    with pytest.raises(HTTPException) as exc_info:
        auth_routes._ensure_auth_storage()

    assert exc_info.value.status_code == 503


def test_vercel_auth_guard_passes_with_durable_storage_and_secret(monkeypatch):
    monkeypatch.setattr(auth_routes, "IS_VERCEL", True)
    monkeypatch.setattr(
        auth_routes,
        "DATABASE_URL",
        "postgresql+psycopg://user:password@example.test/chemstudio",
    )
    monkeypatch.setenv("CHEMSTUDIO_SECRET_KEY", "test-only-stable-secret")

    auth_routes._ensure_auth_storage()


def test_reaction_engine_status_reports_optional_transformer():
    response = client.get("/api/reactions/engine-status")
    assert response.status_code == 200
    payload = response.json()
    assert payload["rule_engine"]["available"] is True
    assert "transformer" in payload


def test_transformer_prediction_fails_clearly_when_not_configured(monkeypatch):
    monkeypatch.delenv("CHEMSTUDIO_RXN_PREDICTOR_URL", raising=False)
    response = client.post(
        "/api/reactions/predict-ml",
        json={"reactants_smiles": "CCO", "reagent_smiles": "", "conditions": "", "top_n": 3},
    )
    assert response.status_code == 503
    assert "CHEMSTUDIO_RXN_PREDICTOR_URL" in response.json()["detail"]


def test_transformer_prediction_rejects_invalid_smiles(monkeypatch):
    monkeypatch.setenv("CHEMSTUDIO_RXN_PREDICTOR_URL", "https://model.example/predict")
    response = client.post(
        "/api/reactions/predict-ml",
        json={"reactants_smiles": "not-a-smiles", "top_n": 3},
    )
    assert response.status_code == 422
