"""ChemStudio FastAPI Backend.

Modular backend providing health checks, RDKit cheminformatics, functional group
identification, OPSIN name resolution, 3D conformer generation, templates,
authentication, and PostgreSQL/SQLite persistence for saved projects.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.routes.auth import router as auth_router
from api.routes.chemistry import router as chemistry_router
from api.routes.coordination import router as coordination_router
from api.routes.health import APP_VERSION, router as health_router
from api.routes.projects import router as projects_router
from api.routes.reactions import router as reactions_router
from core.config import CORS_ORIGINS, IS_VERCEL
from core.security import SecurityMiddleware
from db.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


# On serverless runtimes (e.g. Vercel Functions), ensure tables exist even if lifespan is skipped.
if IS_VERCEL:
    try:
        init_db()
    except Exception:
        pass


app = FastAPI(
    title="ChemStudio API",
    description="Open-source cheminformatics, reaction, and project backend powered by FastAPI and RDKit.",
    version=APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(SecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(Exception)
async def safe_exception_handler(_request: Request, _exc: Exception):
    """Prevent raw Python tracebacks from leaking to clients in production."""
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )


app.include_router(health_router)
app.include_router(chemistry_router)
app.include_router(coordination_router)
app.include_router(reactions_router)
app.include_router(auth_router)
app.include_router(projects_router)


@app.get("/")
def read_root():
    """Welcome endpoint confirming the ChemStudio API is running."""
    return {
        "name": "ChemStudio API",
        "version": APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "health": "/api/health",
    }
