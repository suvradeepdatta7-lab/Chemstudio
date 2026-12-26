# ChemStudio

A free, open-source web-based chemical drawing and molecular analysis workbench — built as an alternative to ChemDraw using React, Vite, Ketcher, FastAPI, and RDKit.

> **Current status:** Phases 2–5 complete locally — Ketcher chemical drawing editor, modular FastAPI backend, RDKit cheminformatics engine, and interactive Molecular Analysis Dashboard.

## Technology Stack

- **Frontend:** React 18, JavaScript, Vite 6, HTML, CSS
- **Chemical Editor:** Ketcher `3.21.0` (`ketcher-react`, `ketcher-core`, `ketcher-macromolecules`, `ketcher-standalone`)
- **Backend:** Python 3.12, FastAPI, Pydantic, Uvicorn
- **Cheminformatics:** RDKit (`2026.09.3`, BSD 3-Clause)
- **Version Control:** Git, GitHub

## Project Structure

```text
ChemStudio/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── AnalysisPanel.jsx
│   │   │   ├── ChemicalEditor.jsx
│   │   │   ├── Icons.jsx
│   │   │   └── Navbar.jsx
│   │   ├── pages/
│   │   │   ├── DocsPage.jsx
│   │   │   └── HomePage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   └── chemistry.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── api/
│   │   └── routes/
│   │       ├── chemistry.py
│   │       └── health.py
│   ├── chemistry/
│   │   ├── __init__.py
│   │   ├── descriptors.py
│   │   ├── structure.py
│   │   └── validation.py
│   ├── schemas/
│   │   └── molecular.py
│   ├── services/
│   │   └── chemistry_service.py
│   ├── main.py
│   └── requirements.txt
├── docs/
│   └── setup-guide.md
├── .gitignore
└── README.md
```

## API Endpoints

- `GET /` — API metadata
- `GET /api/health` — Backend status and RDKit version
- `GET /api/capabilities` — Active and planned feature list
- `POST /api/chemistry/structure` — Parse & standardize SMILES, MOL, or SDF
- `POST /api/chemistry/smiles` — Process SMILES and generate 2D MOL coordinates
- `POST /api/chemistry/validate` — RDKit syntax, connectivity, and valence validation
- `POST /api/chemistry/analyze` — Full molecular formula, average/exact weights, composition, and descriptors
- `POST /api/chemistry/convert` — Convert between SMILES, MOL V2000, MOL V3000, and SDF

Interactive Swagger documentation is available at `http://127.0.0.1:8000/docs`.

## Quick Start

### 1. Start the backend (FastAPI + RDKit)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### 2. Start the frontend (React + Vite + Ketcher)

In a second terminal:

```powershell
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

For beginner setup steps, see [docs/setup-guide.md](docs/setup-guide.md).

## Roadmap

- [x] Phase 1: Project structure, React + Vite starter UI, FastAPI health API
- [x] Phase 2: Ketcher chemical drawing editor + import/export (MOL, SDF, SMILES, SVG, PNG)
- [x] Phase 3: Modular FastAPI backend & React API service
- [x] Phase 4: RDKit integration, validation, conversion, and descriptor calculation
- [x] Phase 5: Molecular Analysis Dashboard with manual & optional debounced auto-analysis
- [ ] Future: IUPAC naming, functional group recognition, reaction drawing/prediction, 3D viewer, NMR/IR spectra, database search
