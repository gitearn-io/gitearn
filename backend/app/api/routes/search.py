from typing import Any

from fastapi import APIRouter, Query
from sqlalchemy import or_
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResultPublic, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=10, ge=1, le=50),
) -> Any:
    """
    Search across records the current user can access.
    """
    query = q.strip().lower()
    if not query:
        return SearchResultsPublic(data=[], count=0)

    results: list[SearchResultPublic] = []

    item_filters = [
        or_(
            func.lower(Item.title).contains(query),
            func.lower(func.coalesce(Item.description, "")).contains(query),
        )
    ]
    if not current_user.is_superuser:
        item_filters.append(Item.owner_id == current_user.id)

    item_statement = select(Item).where(*item_filters).limit(limit)
    items = session.exec(item_statement).all()
    for item in items:
        results.append(
            SearchResultPublic(
                id=item.id or 0,
                type="item",
                title=item.title,
                subtitle=item.description,
                path="/items",
            )
        )

    remaining = limit - len(results)
    if current_user.is_superuser and remaining > 0:
        user_statement = (
            select(User)
            .where(
                or_(
                    func.lower(User.email).contains(query),
                    func.lower(func.coalesce(User.full_name, "")).contains(query),
                )
            )
            .limit(remaining)
        )
        users = session.exec(user_statement).all()
        for user in users:
            results.append(
                SearchResultPublic(
                    id=user.id or 0,
                    type="user",
                    title=user.full_name or user.email,
                    subtitle=user.email,
                    path="/admin",
                )
            )

    return SearchResultsPublic(data=results, count=len(results))
