from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.user import user_authentication_headers
from app.tests.utils.utils import random_email, random_lower_string


def test_search_returns_visible_items_for_regular_users(
    client: TestClient, db: Session
) -> None:
    password = random_lower_string()
    user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=password),
    )
    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    assert user.id is not None
    assert other_user.id is not None

    visible_item = crud.create_item(
        session=db,
        owner_id=user.id,
        item_in=ItemCreate(title="Global Search Match", description="visible"),
    )
    hidden_item = crud.create_item(
        session=db,
        owner_id=other_user.id,
        item_in=ItemCreate(title="Global Search Match", description="hidden"),
    )
    headers = user_authentication_headers(
        client=client, email=user.email, password=password
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"q": "global search"},
    )

    assert response.status_code == 200
    content = response.json()
    result_ids = {item["id"] for item in content["items"]}
    assert visible_item.id in result_ids
    assert hidden_item.id not in result_ids
    assert content["users"] == []


def test_search_returns_users_for_superusers(
    client: TestClient,
    superuser_token_headers: dict[str, str],
    db: Session,
) -> None:
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email="searchable-user@example.com",
            full_name="Searchable Person",
            password=random_lower_string(),
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "searchable"},
    )

    assert response.status_code == 200
    content = response.json()
    result_ids = {result["id"] for result in content["users"]}
    assert user.id in result_ids


def test_search_rejects_unauthenticated_requests(client: TestClient) -> None:
    response = client.get(f"{settings.API_V1_STR}/search/", params={"q": "anything"})

    assert response.status_code == 401
