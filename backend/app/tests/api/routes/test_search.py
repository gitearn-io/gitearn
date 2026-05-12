from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserUpdate
from app.tests.utils.user import create_random_user, user_authentication_headers
from app.tests.utils.utils import random_lower_string


def test_search_returns_visible_items_for_current_user(
    client: TestClient, db: Session
) -> None:
    password = random_lower_string()
    user = create_random_user(db)
    user_in = UserUpdate(password=password)
    user = crud.update_user(session=db, db_user=user, user_in=user_in)
    assert user.id

    item = crud.create_item(
        session=db,
        item_in=ItemCreate(title="Alpha invoice", description="Quarterly report"),
        owner_id=user.id,
    )
    other_user = create_random_user(db)
    assert other_user.id
    crud.create_item(
        session=db,
        item_in=ItemCreate(title="Alpha private", description="Other owner"),
        owner_id=other_user.id,
    )

    headers = user_authentication_headers(client=client, email=user.email, password=password)
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"query": "Alpha"},
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert [result["id"] for result in data if result["type"] == "item"] == [item.id]


def test_search_superuser_can_search_users(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    user = create_random_user(db)
    user.full_name = "Needle Person"
    db.add(user)
    db.commit()

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"query": "Needle"},
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert any(result["type"] == "user" and result["id"] == user.id for result in data)
