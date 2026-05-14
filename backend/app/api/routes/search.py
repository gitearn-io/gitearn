from typing import Any

from fastapi import APIRouter
from sqlmodel import col, func, or_, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResults, User

router = APIRouter()


@router.get("/", response_model=SearchResults)
def global_search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str,
    limit: int = 10,
) -> Any:
    """
    Search records visible to the current user.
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
                id=item.id,
                type="item",
                title=item.title,
                description=item.description,
                url="/items",
            )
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
        for user in users:
            results.append(
                SearchResult(
                    id=user.id,
                    type="user",
                    title=user.full_name or user.email,
                    description=user.email,
                    url="/admin",
                )
            )

    item_count_statement = select(func.count()).select_from(Item).where(
        or_(
            col(Item.title).ilike(pattern),
            col(Item.description).ilike(pattern),
        )
    )
    if not current_user.is_superuser:
        item_count_statement = item_count_statement.where(Item.owner_id == current_user.id)

    total_count = session.exec(item_count_statement).one()

    if current_user.is_superuser:
        user_count_statement = select(func.count()).select_from(User).where(
            or_(
                col(User.email).ilike(pattern),
                col(User.full_name).ilike(pattern),
            )
        )
        total_count += session.exec(user_count_statement).one()

    return SearchResults(data=results, count=total_count)
