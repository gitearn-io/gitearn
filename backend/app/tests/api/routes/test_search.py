from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate, UserCreate
from app.tests.utils.user import create_random_user
from app.tests.utils.utils import random_email, random_lower_string


def test_search_items_scoped_to_normal_user(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    normal_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert normal_user
    assert normal_user.id is not None

    own_item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Scoped Alpha Result",
            description="Visible to the normal user",
        ),
        owner_id=normal_user.id,
    )
    other_user = create_random_user(db)
    assert other_user.id is not None
    other_item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Scoped Alpha Secret",
            description="Hidden from the normal user",
        ),
        owner_id=other_user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/?q=Scoped%20Alpha",
        headers=normal_user_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    item_ids = {item["id"] for item in content["items"]}
    assert own_item.id in item_ids
    assert other_item.id not in item_ids
    assert content["users"] == []
    assert content["user_count"] == 0


def test_search_superuser_includes_users(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    marker = random_lower_string()
    email = f"{marker}@example.com"
    user_in = UserCreate(
        email=email,
        password=random_lower_string(),
        full_name=f"Search Target {marker}",
    )
    crud.create_user(session=db, user_create=user_in)

    response = client.get(
        f"{settings.API_V1_STR}/search/?q={marker}",
        headers=superuser_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    assert any(user["email"] == email for user in content["users"])
    assert content["user_count"] >= 1
