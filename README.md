# ChemStudio

ChemStudio is an open-source chemical drawing and molecular analysis workbench built with React, Vite, Ketcher, FastAPI, and RDKit.

## Current capabilities

- Ketcher 2D chemical structure and reaction drawing, with structure import/export.
- RDKit structure parsing, sanitization, canonical SMILES, validation, formula, molecular weights, elemental composition, and molecular descriptors.
- Functional-group identification using SMARTS patterns.
- 2D coordinate cleanup and connectivity checks.
- Computational 3D conformer generation (ETKDGv3 with MMFF94/UFF) and a 3Dmol.js viewer.
- Name-to-structure using the OPSIN web service.
- Structure-to-IUPAC-name lookup using PubChem (NIH); novel or unlisted structures may not resolve.
- Curated structure templates.
- Coordination-chemistry calculations and rule/template-based reaction suggestions.
- IR and NMR correlation-table/environment estimates for education. These are not measured spectra or quantum-chemical predictions.
- Optional accounts and saved projects, backed by SQLAlchemy.

## Technology

- Frontend: React 18, Vite 6, Ketcher 3.21
- Backend: Python 3.12, FastAPI, Pydantic
- Cheminformatics: RDKit
- Persistence: SQLAlchemy, SQLite for local development; managed PostgreSQL recommended for production
- 3D rendering: 3Dmol.js

## Repository layout

- `frontend/` — React application and Ketcher workspace
- `backend/api/` — FastAPI routes
- `backend/chemistry/` — RDKit and chemistry engines
- `backend/db/` — SQLAlchemy models and database setup
- `backend/tests/` — chemistry regression and API smoke tests
- `docs/` — setup, deployment, and scientific capability notes

## Local development

Backend (Python 3.12):

```bash
cd backend
python -m pip install -r requirements-dev.txt
uvicorn main:app --reload --port 8000
```

Frontend (Node 22+):

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api` requests to FastAPI on port 8000.

## Tests and production build

Backend tests:

```bash
cd backend
python -m pytest -q
```

Frontend production build:

```bash
cd frontend
npm ci
npm run build
```

GitHub Actions runs both checks on pushes to `main` and `phase-1-stabilization`, and on pull requests targeting `main`.

## Production deployment

The Vercel project uses the repository's root `vercel.json` to route the frontend and FastAPI backend. Before enabling production accounts or saved projects, configure:

- `CHEMSTUDIO_ENV=production`
- `CHEMSTUDIO_SECRET_KEY` — a stable, high-entropy encrypted secret
- `DATABASE_URL` — managed PostgreSQL connection string (SQLite under Vercel `/tmp` is temporary and not suitable for durable user data)
- `CHEMSTUDIO_CORS_ORIGINS` — exact trusted frontend origins

See [docs/production-readiness.md](docs/production-readiness.md) and [docs/deployment-guide.md](docs/deployment-guide.md).

## Reaction prediction

The Reaction Mechanism workspace supports a pluggable transformer prediction service. The API validates and renders candidate product structures with RDKit; RXN-Sandbox must be deployed separately and connected using `CHEMSTUDIO_RXN_PREDICTOR_URL`. Optional RXNMapper support is isolated in `backend/requirements-ml.txt` because atom mapping is not the same as product prediction. See [docs/reaction-prediction-engine.md](docs/reaction-prediction-engine.md) for architecture, deployment, licensing and scientific limitations. The transformer is not active until its external inference service is deployed and configured.

## Scientific limitations

Reaction suggestions, coordination models, nomenclature lookups, 3D conformers, and spectroscopy estimates have distinct coverage and assumptions. Do not treat estimated spectra or rule-based reaction suggestions as experimental or guaranteed predictions. Review the scientific notes before using results in research or teaching.

## License

See the repository's license file if/when one is added. Dependencies retain their respective licenses.
