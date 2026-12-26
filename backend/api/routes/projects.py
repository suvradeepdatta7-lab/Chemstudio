"""Authenticated CRUD routes for user projects, saved structures, and saved reactions."""

import json
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from api.routes.auth import get_current_user
from db.database import get_db
from db.models import Project, SavedItem, User
from schemas.molecular import (
    ProjectCreateRequest,
    ProjectResponse,
    SavedItemCreateRequest,
    SavedItemResponse,
)

router = APIRouter(prefix="/api/projects", tags=["Projects & Saved Structures"])


def _to_project_response(project: Project) -> ProjectResponse:
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        item_count=len(project.items),
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _to_item_response(item: SavedItem) -> SavedItemResponse:
    try:
        meta = json.loads(item.metadata_json or "{}")
    except json.JSONDecodeError:
        meta = {}
    return SavedItemResponse(
        id=item.id,
        project_id=item.project_id,
        title=item.title,
        item_type=item.item_type,
        structure_data=item.structure_data,
        format=item.format,
        canonical_smiles=item.canonical_smiles,
        molecular_formula=item.molecular_formula,
        molecular_weight=item.molecular_weight,
        metadata=meta,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


def _get_or_create_default_project(db: Session, user: User) -> Project:
    project = (
        db.query(Project)
        .filter(Project.user_id == user.id)
        .order_by(Project.created_at.asc())
        .first()
    )
    if project:
        return project
    project = Project(
        user_id=user.id,
        name="My Workspace",
        description="Default ChemStudio project.",
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("", response_model=List[ProjectResponse])
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """List all projects belonging to the signed-in user."""
    projects = (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return [_to_project_response(p) for p in projects]


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new private project."""
    project = Project(
        user_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description.strip(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _to_project_response(project)


@router.get("/items", response_model=List[SavedItemResponse])
def list_saved_items(
    project_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List saved structures and reactions owned by the authenticated user."""
    query = db.query(SavedItem).filter(SavedItem.user_id == current_user.id)
    if project_id is not None:
        query = query.filter(SavedItem.project_id == project_id)
    items = query.order_by(SavedItem.updated_at.desc()).all()
    return [_to_item_response(item) for item in items]


@router.post("/items", response_model=SavedItemResponse, status_code=status.HTTP_201_CREATED)
def save_item(
    payload: SavedItemCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Save a structure or reaction scheme into a user-owned project."""
    if payload.project_id is not None:
        project = db.get(Project, payload.project_id)
        if not project or project.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or access denied.",
            )
    else:
        project = _get_or_create_default_project(db, current_user)

    item = SavedItem(
        project_id=project.id,
        user_id=current_user.id,
        title=payload.title.strip(),
        item_type=payload.item_type,
        structure_data=payload.structure_data,
        format=payload.format.lower(),
        canonical_smiles=payload.canonical_smiles,
        molecular_formula=payload.molecular_formula,
        molecular_weight=payload.molecular_weight,
        metadata_json=json.dumps(payload.metadata or {}),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _to_item_response(item)


@router.get("/items/{item_id}", response_model=SavedItemResponse)
def get_saved_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve a single saved item, enforcing owner authorization."""
    item = db.get(SavedItem, item_id)
    if not item or item.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved item not found or access denied.",
        )
    return _to_item_response(item)


@router.delete("/items/{item_id}", status_code=status.HTTP_200_OK)
def delete_saved_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a saved item owned by the authenticated user."""
    item = db.get(SavedItem, item_id)
    if not item or item.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved item not found or access denied.",
        )
    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": item_id}
