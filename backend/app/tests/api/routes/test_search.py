from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.utils import random_email


def test_search_returns_items_and_users_for_superuser(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    user_in = UserCreate(
        email=random_email(),
        password="password",
        full_name="Search Target",
    )
    user = crud.create_user(session=db, user_create=user_in)
    assert user.id is not None
    item_in = ItemCreate(
        title="Searchable bounty",
        description="Global search should find this item",
    )
    item = crud.create_item(session=db, item_in=item_in, owner_id=user.id)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "search"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 2
    assert {"type": "item", "id": item.id, "title": item.title, "description": item.description} in content["data"]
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
    normal_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert normal_user
    assert normal_user.id is not None

    own_item = crud.create_item(
        session=db,
        item_in=ItemCreate(title="Private needle", description="Visible match"),
        owner_id=normal_user.id,
    )
    other_user = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password="password"),
    )
    assert other_user.id is not None
    crud.create_item(
        session=db,
        item_in=ItemCreate(title="Private needle", description="Hidden match"),
        owner_id=other_user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "needle"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["data"] == [
        {
            "type": "item",
            "id": own_item.id,
            "title": own_item.title,
            "description": own_item.description,
        }
    ]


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
