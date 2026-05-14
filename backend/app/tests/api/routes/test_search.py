from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate


def test_global_search_returns_visible_items(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    owner = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert owner
    assert owner.id

    item_in = ItemCreate(
        title="Alpha search item",
        description="Visible to the normal user",
    )
    crud.create_item(session=db, item_in=item_in, owner_id=owner.id)

    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email="search-owner@example.com",
            password="test-password",
        ),
    )
    assert other_user.id
    other_item_in = ItemCreate(
        title="Alpha hidden item",
        description="Not visible to the normal user",
    )
    crud.create_item(session=db, item_in=other_item_in, owner_id=other_user.id)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Alpha"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] == 1
    assert content["data"][0]["title"] == item_in.title
    assert content["data"][0]["type"] == "item"


def test_global_search_includes_users_for_superusers(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email="global-search-user@example.com",
            password="test-password",
            full_name="Global Search User",
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "Global Search"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 1
    assert any(
        result["id"] == user.id and result["type"] == "user"
        for result in content["data"]
    )


def test_global_search_returns_empty_results_for_blank_query(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "   "},
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}
