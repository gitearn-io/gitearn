from typing import Any

from fastapi import APIRouter
from sqlalchemy import or_
from sqlmodel import col, select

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

    result_limit = min(max(limit, 1), 50)
    pattern = f"%{query}%"
    item_filters = or_(
        col(Item.title).ilike(pattern),
        col(Item.description).ilike(pattern),
    )
    item_statement = select(Item).where(item_filters).limit(result_limit)

    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement).all()
    results = [
        SearchResult(
            type="item",
            id=item.id,
            title=item.title,
            description=item.description,
        )
        for item in items
        if item.id is not None
    ]

    if current_user.is_superuser and len(results) < result_limit:
        user_statement = (
            select(User)
            .where(
                or_(
                    col(User.email).ilike(pattern),
                    col(User.full_name).ilike(pattern),
                )
            )
            .limit(result_limit - len(results))
        )
        users = session.exec(user_statement).all()
        results.extend(
            SearchResult(
                type="user",
                id=user.id,
                title=user.full_name or user.email,
                description=user.email,
            )
            for user in users
            if user.id is not None
        )

    return SearchResultsPublic(data=results, count=len(results))
