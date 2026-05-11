from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.utils import random_email, random_lower_string


def test_search_requires_query(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    assert content["data"] == []
    assert content["count"] == 0


def test_search_finds_visible_items(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    current_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert current_user
    assert current_user.id
    owned_item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Needle Alpha Search",
            description="Visible search result",
        ),
        owner_id=current_user.id,
    )
    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    assert other_user.id
    crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Needle Alpha Search private",
            description="Hidden search result",
        ),
        owner_id=other_user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/?q=Needle Alpha",
        headers=normal_user_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] == 1
    assert content["data"][0]["id"] == owned_item.id
    assert content["data"][0]["type"] == "item"


def test_search_finds_users_for_superusers(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email=f"search-{random_email()}",
            password=random_lower_string(),
            full_name="Global Search Person",
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/?q=Global Search Person",
        headers=superuser_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    user_results = [
        result
        for result in content["data"]
        if result["type"] == "user" and result["id"] == user.id
    ]
    assert user_results
