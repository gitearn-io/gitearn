from typing import Any

from fastapi import APIRouter
from sqlalchemy import or_
from sqlmodel import col, func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Item, SearchResultsPublic, User

router = APIRouter()


@router.get("/", response_model=SearchResultsPublic)
def global_search(
    session: SessionDep,
    current_user: CurrentUser,
    q: str,
    limit: int = 10,
) -> Any:
    """
    Search items visible to the current user and users visible to superusers.
    """
    query = q.strip()
    if not query:
        return SearchResultsPublic(items=[], users=[], item_count=0, user_count=0)

    safe_limit = min(max(limit, 1), 50)
    pattern = f"%{query}%"
    item_filter = or_(
        col(Item.title).ilike(pattern),
        col(Item.description).ilike(pattern),
    )

    item_count_statement = select(func.count()).select_from(Item).where(item_filter)
    item_statement = select(Item).where(item_filter).limit(safe_limit)

    if not current_user.is_superuser:
        item_count_statement = item_count_statement.where(
            Item.owner_id == current_user.id
        )
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    item_count = session.exec(item_count_statement).one()
    items = session.exec(item_statement).all()

    users = []
    user_count = 0
    if current_user.is_superuser:
        user_filter = or_(
            col(User.email).ilike(pattern),
            col(User.full_name).ilike(pattern),
        )
        user_count = (
            session.exec(select(func.count()).select_from(User).where(user_filter))
            .one()
        )
        users = session.exec(select(User).where(user_filter).limit(safe_limit)).all()

    return SearchResultsPublic(
        items=items,
        users=users,
        item_count=item_count,
        user_count=user_count,
    )
