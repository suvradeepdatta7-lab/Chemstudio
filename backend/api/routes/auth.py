"""Authentication routes: register, login, logout, current user, and reset architecture."""

import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from core.config import DATABASE_URL, IS_VERCEL
from core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    require_bearer_token,
    verify_password,
)
from db.database import get_db
from db.models import PasswordResetToken, Project, User
from schemas.molecular import (
    AuthResponse,
    LoginRequest,
    PasswordResetRequest,
    RegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _ensure_auth_storage():
    """Fail closed on Vercel unless durable storage and a stable JWT secret exist."""
    if not IS_VERCEL:
        return
    if DATABASE_URL.startswith("sqlite"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Accounts and saved projects are temporarily unavailable until persistent PostgreSQL storage is configured.",
        )
    if not os.getenv("CHEMSTUDIO_SECRET_KEY", "").strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Accounts are temporarily unavailable until a stable signing secret is configured.",
        )


def _normalize_email(email: str) -> str:
    cleaned = email.strip().lower()
    if not _EMAIL_RE.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid email address.",
        )
    return cleaned


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Return the authenticated User or raise an authorization/storage error."""
    _ensure_auth_storage()
    token = require_bearer_token(request)
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please sign in again.",
        )
    try:
        user_id = int(payload["sub"])
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session token.",
        ) from exc

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account no longer exists.",
        )
    return user


def _to_user_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        created_at=user.created_at,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new ChemStudio user account with salted scrypt password hashing."""
    _ensure_auth_storage()
    email = _normalize_email(payload.email)
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    default_project = Project(
        user_id=user.id,
        name="My Workspace",
        description="Default ChemStudio project for saved structures and reactions.",
    )
    db.add(default_project)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.post("/login", response_model=AuthResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate an existing ChemStudio user and issue a signed JWT bearer token."""
    _ensure_auth_storage()
    email = _normalize_email(payload.email)
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_user_response(user))


@router.post("/logout")
def logout_user():
    """Stateless JWT logout confirmation (client clears token)."""
    return {"status": "ok", "message": "Signed out successfully."}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user profile."""
    return _to_user_response(current_user)


@router.post("/password-reset/request")
def request_password_reset(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    """Prepare a reset token only when durable storage and stable signing are configured.

    Email delivery and token redemption are not implemented yet; this endpoint must
    not be presented as a complete password-reset workflow.
    """
    _ensure_auth_storage()
    email = _normalize_email(payload.email)
    user = db.query(User).filter(User.email == email).first()
    if user:
        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
                used=False,
            )
        )
        db.commit()

    return {
        "status": "accepted",
        "message": (
            "If an account exists for that email, a password reset token has been prepared. "
            "Email delivery and token redemption must be configured before this is a usable reset flow."
        ),
    }
