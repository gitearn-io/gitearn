from typing import Any

from fastapi import APIRouter
from sqlmodel import col, or_, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResults, User

router = APIRouter()


@router.get("/", response_model=SearchResults)
def global_search(
    session: SessionDep, current_user: CurrentUser, q: str, limit: int = 10
) -> Any:
    """
    Search across items and users available to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResults(data=[], count=0)

    safe_limit = max(1, min(limit, 25))
    pattern = f"%{query}%"
    results: list[SearchResult] = []

    item_statement = select(Item).where(
        or_(
            col(Item.title).ilike(pattern),
            col(Item.description).ilike(pattern),
        )
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement.limit(safe_limit)).all()
    results.extend(
        SearchResult(
            id=item.id,
            type="item",
            title=item.title,
            subtitle=item.description,
            url="/items",
        )
        for item in items
        if item.id is not None
    )

    if current_user.is_superuser and len(results) < safe_limit:
        remaining = safe_limit - len(results)
        user_statement = select(User).where(
            or_(
                col(User.email).ilike(pattern),
                col(User.full_name).ilike(pattern),
            )
        )
        users = session.exec(user_statement.limit(remaining)).all()
        results.extend(
            SearchResult(
                id=user.id,
                type="user",
                title=user.full_name or user.email,
                subtitle=user.email,
                url="/admin",
            )
            for user in users
            if user.id is not None
        )

    return SearchResults(data=results, count=len(results))
