"""HTTP-level smoke tests for the ChemStudio API contract."""

from fastapi.testclient import TestClient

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
