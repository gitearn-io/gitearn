from typing import Any

from fastapi import APIRouter, Query
from sqlalchemy import or_
from sqlmodel import col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResults, User

router = APIRouter()


@router.get("/", response_model=SearchResults)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str = Query(min_length=1, max_length=100),
    limit: int = Query(default=8, ge=1, le=25),
) -> Any:
    """
    Search records visible to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResults(data=[], count=0)

    pattern = f"%{query}%"
    item_statement = select(Item).where(
        or_(
            col(Item.title).ilike(pattern),
            col(Item.description).ilike(pattern),
        )
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement.limit(limit)).all()
    results: list[SearchResult] = [
        SearchResult(
            id=f"item-{item.id}",
            title=item.title,
            description=item.description or f"Item #{item.id}",
            category="Item",
            path="/items",
        )
        for item in items
    ]

    if current_user.is_superuser and len(results) < limit:
        remaining = limit - len(results)
        user_statement = select(User).where(
            or_(
                col(User.email).ilike(pattern),
                col(User.full_name).ilike(pattern),
            )
        )
        users = session.exec(user_statement.limit(remaining)).all()
        results.extend(
            SearchResult(
                id=f"user-{user.id}",
                title=user.full_name or user.email,
                description=f"{user.email} - "
                f"{'Superuser' if user.is_superuser else 'User'}",
                category="User",
                path="/admin",
            )
            for user in users
        )

    return SearchResults(data=results, count=len(results))
