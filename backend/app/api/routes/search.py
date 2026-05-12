from typing import Any

from fastapi import APIRouter
from sqlalchemy import or_
from sqlmodel import col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResults, User

router = APIRouter()


@router.get("/", response_model=SearchResults)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str,
    limit: int = 10,
) -> Any:
    """
    Search across records visible to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResults(data=[], count=0)

    bounded_limit = max(1, min(limit, 25))
    pattern = f"%{query}%"
    results: list[SearchResult] = []

    item_statement = select(Item).where(
        or_(col(Item.title).ilike(pattern), col(Item.description).ilike(pattern))
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement.limit(bounded_limit)).all()
    results.extend(
        SearchResult(
            type="item",
            id=item.id,
            title=item.title,
            description=item.description,
            url="/items",
        )
        for item in items
        if item.id is not None
    )

    if current_user.is_superuser and len(results) < bounded_limit:
        remaining = bounded_limit - len(results)
        user_statement = select(User).where(
            or_(col(User.email).ilike(pattern), col(User.full_name).ilike(pattern))
        )
        users = session.exec(user_statement.limit(remaining)).all()
        results.extend(
            SearchResult(
                type="user",
                id=user.id,
                title=user.full_name or user.email,
                description=user.email,
                url="/admin",
            )
            for user in users
            if user.id is not None
        )

    return SearchResults(data=results, count=len(results))
