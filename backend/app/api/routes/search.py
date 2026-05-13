from typing import Any

from fastapi import APIRouter
from sqlalchemy import or_
from sqlmodel import col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str,
    limit: int = 10,
) -> Any:
    """
    Search visible items, and users when the requester is a superuser.
    """
    query = q.strip()
    if not query:
        return SearchResultsPublic(items=[], users=[])

    safe_limit = max(1, min(limit, 50))
    pattern = f"%{query}%"
    item_statement = select(Item).where(
        or_(
            col(Item.title).ilike(pattern),
            col(Item.description).ilike(pattern),
        )
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)
    item_statement = item_statement.limit(safe_limit)

    items = list(session.exec(item_statement).all())
    users: list[User] = []
    if current_user.is_superuser:
        user_statement = (
            select(User)
            .where(
                or_(
                    col(User.email).ilike(pattern),
                    col(User.full_name).ilike(pattern),
                )
            )
            .limit(safe_limit)
        )
        users = list(session.exec(user_statement).all())

    return SearchResultsPublic(items=items, users=users)
