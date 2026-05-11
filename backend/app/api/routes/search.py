from typing import Any

from fastapi import APIRouter
from sqlmodel import col, or_, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResults, User

router = APIRouter()


@router.get("/", response_model=SearchResults)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str = "",
    limit: int = 20,
) -> Any:
    """
    Search across the resources visible to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResults(data=[], count=0)

    safe_limit = min(max(limit, 1), 50)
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
    for item in items:
        results.append(
            SearchResult(
                id=item.id or 0,
                type="item",
                title=item.title,
                description=item.description,
                url="/items",
            )
        )

    if len(results) < safe_limit:
        user_statement = select(User).where(
            or_(
                col(User.email).ilike(pattern),
                col(User.full_name).ilike(pattern),
            )
        )
        if not current_user.is_superuser:
            user_statement = user_statement.where(User.id == current_user.id)

        users = session.exec(user_statement.limit(safe_limit - len(results))).all()
        for user in users:
            results.append(
                SearchResult(
                    id=user.id or 0,
                    type="user",
                    title=user.full_name or user.email,
                    description=user.email,
                    url="/admin" if current_user.is_superuser else "/settings",
                )
            )

    return SearchResults(data=results, count=len(results))
