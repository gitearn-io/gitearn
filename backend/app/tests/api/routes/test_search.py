from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.user import user_authentication_headers
from app.tests.utils.utils import random_email, random_lower_string


def test_search_returns_matching_items_for_current_user(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    password = random_lower_string()
    user = crud.create_user(
        session=db, user_create=UserCreate(email=email, password=password)
    )
    assert user.id is not None
    item = crud.create_item(
        session=db,
        item_in=ItemCreate(title="Quarterly roadmap", description="Planning notes"),
        owner_id=user.id,
    )
    headers = user_authentication_headers(client=client, email=email, password=password)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"q": "roadmap"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] == 1
    assert content["data"][0]["id"] == item.id
    assert content["data"][0]["type"] == "item"
    assert content["data"][0]["path"] == "/items"


def test_search_hides_other_users_items_for_normal_users(
    client: TestClient, db: Session
) -> None:
    owner = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    assert owner.id is not None
    crud.create_item(
        session=db,
        item_in=ItemCreate(title="Private launch plan", description=None),
        owner_id=owner.id,
    )

    email = random_email()
    password = random_lower_string()
    crud.create_user(session=db, user_create=UserCreate(email=email, password=password))
    headers = user_authentication_headers(client=client, email=email, password=password)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"q": "launch"},
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}


def test_search_includes_users_for_superusers(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    crud.create_user(
        session=db,
        user_create=UserCreate(
            email="searchable-user@example.com",
            password=random_lower_string(),
            full_name="Searchable User",
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "searchable"},
    )

    assert response.status_code == 200
    content = response.json()
    assert any(result["type"] == "user" for result in content["data"])
