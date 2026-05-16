from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.utils import random_email, random_lower_string


def test_search_returns_items_and_users_for_superuser(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    needle = f"search-{random_lower_string()}"
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email=random_email(),
            password="password",
            full_name=f"{needle} user",
        ),
    )
    assert user.id is not None
    item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title=f"{needle} item",
            description="Visible to superusers",
        ),
        owner_id=user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": needle},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 2
    assert {
        "type": "item",
        "id": item.id,
        "title": item.title,
        "description": item.description,
    } in content["data"]
    assert {
        "type": "user",
        "id": user.id,
        "title": user.full_name,
        "description": user.email,
    } in content["data"]


def test_search_limits_normal_user_to_own_items(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    db: Session,
) -> None:
    needle = f"private-{random_lower_string()}"
    normal_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert normal_user is not None
    assert normal_user.id is not None

    own_item = crud.create_item(
        session=db,
        item_in=ItemCreate(title=f"{needle} visible", description="Owned match"),
        owner_id=normal_user.id,
    )
    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password="password"),
    )
    assert other_user.id is not None
    hidden_item = crud.create_item(
        session=db,
        item_in=ItemCreate(title=f"{needle} hidden", description="Hidden match"),
        owner_id=other_user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": needle},
    )

    assert response.status_code == 200
    content = response.json()
    result_ids = {
        (result["type"], result["id"]) for result in content["data"]
    }
    assert ("item", own_item.id) in result_ids
    assert ("item", hidden_item.id) not in result_ids
    assert all(result["type"] == "item" for result in content["data"])


def test_search_count_includes_matches_beyond_limit(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    needle = f"limit-{random_lower_string()}"
    user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password="password"),
    )
    assert user.id is not None
    items = [
        crud.create_item(
            session=db,
            item_in=ItemCreate(title=f"{needle} item {index}", description=None),
            owner_id=user.id,
        )
        for index in range(3)
    ]

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": needle, "limit": 2},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 3
    assert len(content["data"]) == 2
    item_ids = []
    for item in items:
        assert item.id is not None
        item_ids.append(item.id)
    expected_ids = sorted(item_ids, reverse=True)[:2]
    assert [result["id"] for result in content["data"]] == expected_ids


def test_search_returns_empty_results_for_blank_query(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "   "},
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}
