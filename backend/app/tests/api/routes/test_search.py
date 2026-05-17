from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.user import user_authentication_headers
from app.tests.utils.utils import random_email, random_lower_string


def test_search_returns_current_user_items_only(
    client: TestClient, db: Session
) -> None:
    password = random_lower_string()
    user = crud.create_user(
        session=db, user_create=UserCreate(email=random_email(), password=password)
    )
    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    assert user.id is not None
    assert other_user.id is not None

    own_item = crud.create_item(
        session=db,
        item_in=ItemCreate(title="Needle project", description="Public note"),
        owner_id=user.id,
    )
    crud.create_item(
        session=db,
        item_in=ItemCreate(title="Needle secret", description="Hidden note"),
        owner_id=other_user.id,
    )
    headers = user_authentication_headers(client=client, email=user.email, password=password)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"q": "needle"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] == 1
    assert content["data"][0]["resource_type"] == "item"
    assert content["data"][0]["id"] == own_item.id


def test_search_superuser_can_find_users(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email=f"search-{random_email()}",
            password=random_lower_string(),
            full_name="Searchable Person",
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "searchable"},
    )

    assert response.status_code == 200
    content = response.json()
    assert any(
        result["resource_type"] == "user" and result["id"] == user.id
        for result in content["data"]
    )
