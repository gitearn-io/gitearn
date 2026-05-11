from typing import Any

from fastapi import APIRouter, Query
from sqlalchemy import or_
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str = Query(min_length=1, max_length=100),
    limit: int = Query(default=10, ge=1, le=50),
) -> Any:
    """
    Search across resources visible to the current user.
    """
    query = q.strip().lower()
    if not query:
        return SearchResultsPublic(data=[], count=0)

    results: list[SearchResult] = []
    item_limit = limit if not current_user.is_superuser else max(1, limit // 2)
    user_limit = limit - item_limit

    item_filters = [
        or_(
            func.lower(Item.title).contains(query),
            func.lower(Item.description).contains(query),
        )
    ]
    if not current_user.is_superuser:
        item_filters.append(Item.owner_id == current_user.id)

    item_statement = select(Item).where(*item_filters).limit(item_limit)
    for item in session.exec(item_statement):
        results.append(
            SearchResult(
                type="item",
                id=item.id,
                title=item.title,
                description=item.description,
                url="/items",
            )
        )

    if current_user.is_superuser:
        user_statement = (
            select(User)
            .where(
                or_(
                    func.lower(User.email).contains(query),
                    func.lower(User.full_name).contains(query),
                )
            )
            .limit(user_limit)
        )
        users = session.exec(user_statement)
    else:
        users = [current_user] if _matches_user(current_user, query) else []

    for user in users:
        results.append(
            SearchResult(
                type="user",
                id=user.id,
                title=user.full_name or user.email,
                description=user.email,
                url="/admin" if current_user.is_superuser else "/settings",
            )
        )

    return SearchResultsPublic(data=results[:limit], count=len(results))


def _matches_user(user: User, query: str) -> bool:
    return query in user.email.lower() or (
        user.full_name is not None and query in user.full_name.lower()
    )
