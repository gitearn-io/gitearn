from typing import Any

from fastapi import APIRouter
from sqlmodel import col, or_, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def search(
    session: SessionDep, current_user: CurrentUser, q: str, limit: int = 10
) -> Any:
    """
    Search across resources visible to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResultsPublic(data=[], count=0)

    like_query = f"%{query}%"
    max_results = max(1, min(limit, 50))
    results: list[SearchResult] = []

    item_statement = select(Item).where(
        or_(
            col(Item.title).ilike(like_query),
            col(Item.description).ilike(like_query),
        )
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement.limit(max_results)).all()
    for item in items:
        results.append(
            SearchResult(
                id=item.id or 0,
                type="item",
                title=item.title,
                subtitle=item.description,
                path="/items",
            )
        )

    if current_user.is_superuser and len(results) < max_results:
        remaining = max_results - len(results)
        user_statement = select(User).where(
            or_(
                col(User.email).ilike(like_query),
                col(User.full_name).ilike(like_query),
            )
        )
        users = session.exec(user_statement.limit(remaining)).all()
        for user in users:
            results.append(
                SearchResult(
                    id=user.id or 0,
                    type="user",
                    title=user.full_name or user.email,
                    subtitle=user.email,
                    path="/admin",
                )
            )

    return SearchResultsPublic(data=results, count=len(results))
