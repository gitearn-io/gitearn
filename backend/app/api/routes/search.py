from typing import Any

from fastapi import APIRouter, Query
from sqlalchemy import or_
from sqlmodel import col, func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=50),
) -> Any:
    """
    Search across resources visible to the current user.
    """
    query = q.strip()
    if not query:
        return SearchResultsPublic(data=[], count=0)

    pattern = f"%{query}%"
    item_filters = or_(
        col(Item.title).ilike(pattern),
        col(Item.description).ilike(pattern),
    )
    item_statement = select(Item).where(item_filters)
    item_count_statement = select(func.count()).select_from(Item).where(item_filters)

    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)
        item_count_statement = item_count_statement.where(
            Item.owner_id == current_user.id
        )

    total_count = session.exec(item_count_statement).one()
    items = session.exec(
        item_statement.order_by(col(Item.id).desc()).limit(limit)
    ).all()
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

    if current_user.is_superuser:
        user_filters = or_(
            col(User.email).ilike(pattern),
            col(User.full_name).ilike(pattern),
        )
        total_count += session.exec(
            select(func.count()).select_from(User).where(user_filters)
        ).one()

        remaining_limit = limit - len(results)
        if remaining_limit > 0:
            users = session.exec(
                select(User)
                .where(user_filters)
                .order_by(col(User.id).desc())
                .limit(remaining_limit)
            ).all()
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

    return SearchResultsPublic(data=results, count=total_count)
