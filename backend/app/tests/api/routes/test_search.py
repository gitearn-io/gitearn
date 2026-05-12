from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.user import create_random_user
from app.tests.utils.utils import random_email


def test_search_returns_current_users_items(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    item = {"title": "Needle Search Item", "description": "Findable text"}
    client.post(
        f"{settings.API_V1_STR}/items/",
        headers=normal_user_token_headers,
        json=item,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Needle"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 1
    assert any(
        result["type"] == "item" and result["title"] == item["title"]
        for result in content["data"]
    )


def test_search_hides_other_users_items(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    other_user = create_random_user(db)
    assert other_user.id is not None
    item_in = ItemCreate(
        title="Private Search Needle",
        description="Should not be visible",
    )
    crud.create_item(session=db, item_in=item_in, owner_id=other_user.id)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Private Search Needle"},
    )

    assert response.status_code == 200
    content = response.json()
    assert all(result["title"] != item_in.title for result in content["data"])


def test_superuser_search_returns_users(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    email = random_email()
    user_in = UserCreate(
        email=email,
        password="test-password",
        full_name="Global Search User",
    )
    crud.create_user(session=db, user_create=user_in)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": email},
    )

    assert response.status_code == 200
    content = response.json()
    assert any(
        result["type"] == "user" and result["title"] == user_in.full_name
        for result in content["data"]
    )
