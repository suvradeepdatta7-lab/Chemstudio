# ChemStudio Setup Guide (Beginner Friendly)

This guide explains how to run ChemStudio locally on Windows.

## 1. How the two parts work together

- **Frontend (`frontend/`)**: React + Vite + **Ketcher** chemical structure editor (runs client-side in your browser).
- **Backend (`backend/`)**: Python **FastAPI** + **RDKit** server that validates structures and calculates molecular formula, molecular weight, exact mass, canonical SMILES, atom composition, and physicochemical descriptors.

## 2. Running locally

Open **two** PowerShell terminals inside `ChemStudio/`.

### Terminal 1 — Start the FastAPI + RDKit backend

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Check:
- Health check: `http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### Terminal 2 — Start the React + Ketcher frontend

```powershell
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

## 3. Recreating the environment on another machine

1. Install **Python 3.12** from https://www.python.org/downloads/ (enable **Add python.exe to PATH**).
2. Install **Node.js 24+** from https://nodejs.org/.
3. Install backend packages:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

4. Install frontend packages:

```powershell
cd frontend
npm install
```

*(Optional)* Copy `frontend/.env.example` to `frontend/.env` if you ever want to point the frontend to a non-default API URL (`VITE_API_BASE_URL`).
