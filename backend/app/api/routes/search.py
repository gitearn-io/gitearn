from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import or_
from sqlmodel import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResult, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def global_search(
    session: SessionDep,
    current_user: CurrentUser,
    q: Annotated[str, Query(min_length=1)],
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> Any:
    """
    Search across resources the current user is allowed to see.
    """
    query = q.strip()
    if not query:
        return SearchResultsPublic(data=[], count=0)

    pattern = f"%{query}%"
    item_statement = (
        select(Item)
        .where(or_(Item.title.ilike(pattern), Item.description.ilike(pattern)))
        .order_by(Item.id)
        .limit(limit)
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    results: list[SearchResult] = [
        SearchResult(
            resource_type="item",
            id=item.id or 0,
            title=item.title,
            description=item.description,
            path="/items",
        )
        for item in session.exec(item_statement).all()
    ]

    if current_user.is_superuser and len(results) < limit:
        remaining = limit - len(results)
        user_statement = (
            select(User)
            .where(or_(User.email.ilike(pattern), User.full_name.ilike(pattern)))
            .order_by(User.id)
            .limit(remaining)
        )
        results.extend(
            SearchResult(
                resource_type="user",
                id=user.id or 0,
                title=user.full_name or user.email,
                description=user.email,
                path="/admin",
            )
            for user in session.exec(user_statement).all()
        )

    return SearchResultsPublic(data=results, count=len(results))
