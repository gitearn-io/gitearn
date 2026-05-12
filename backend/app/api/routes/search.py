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
    query: str,
    limit: int = 10,
) -> Any:
    """
    Search visible users and items.
    """
    term = query.strip()
    if not term:
        return SearchResults(data=[], count=0)

    like_term = f"%{term}%"
    bounded_limit = min(max(limit, 1), 25)

    item_statement = select(Item).where(
        or_(
            col(Item.title).ilike(like_term),
            col(Item.description).ilike(like_term),
        )
    )
    if not current_user.is_superuser:
        item_statement = item_statement.where(Item.owner_id == current_user.id)

    items = session.exec(item_statement.limit(bounded_limit)).all()
    results = [
        SearchResult(
            id=item.id,
            type="item",
            title=item.title,
            subtitle=item.description,
            url="/items",
        )
        for item in items
        if item.id is not None
    ]

    remaining = bounded_limit - len(results)
    if remaining > 0:
        if current_user.is_superuser:
            user_statement = select(User).where(
                or_(
                    col(User.email).ilike(like_term),
                    col(User.full_name).ilike(like_term),
                )
            )
            users = session.exec(user_statement.limit(remaining)).all()
        else:
            user_matches = term.lower() in current_user.email.lower()
            if current_user.full_name:
                user_matches = user_matches or term.lower() in current_user.full_name.lower()
            users = [current_user] if user_matches else []

        results.extend(
            SearchResult(
                id=user.id,
                type="user",
                title=user.full_name or user.email,
                subtitle=user.email,
                url="/admin" if current_user.is_superuser else "/settings",
            )
            for user in users
            if user.id is not None
        )

    return SearchResults(data=results, count=len(results))
