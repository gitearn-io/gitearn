from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import Item, UserCreate
from app.tests.utils.user import create_random_user
from app.tests.utils.utils import random_email, random_lower_string


def test_search_returns_matching_items_for_current_user(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    current_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert current_user
    assert current_user.id

    item = Item(
        title="Needle bounty task",
        description="Global search should find this",
        owner_id=current_user.id,
    )
    db.add(item)

    other_user = create_random_user(db)
    assert other_user.id
    hidden_item = Item(
        title="Needle hidden task",
        description="This belongs to another user",
        owner_id=other_user.id,
    )
    db.add(hidden_item)
    db.commit()

    response = client.get(
        f"{settings.API_V1_STR}/search/?q=needle",
        headers=normal_user_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] == 1
    assert content["data"][0]["type"] == "item"
    assert content["data"][0]["title"] == item.title


def test_search_returns_users_for_superuser(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    email = random_email()
    user_in = UserCreate(
        email=email,
        password=random_lower_string(),
        full_name="Searchable Person",
    )
    user = crud.create_user(session=db, user_create=user_in)

    response = client.get(
        f"{settings.API_V1_STR}/search/?q=searchable",
        headers=superuser_token_headers,
    )

    assert response.status_code == 200
    content = response.json()
    matches = [result for result in content["data"] if result["type"] == "user"]
    assert matches
    assert matches[0]["id"] == user.id
    assert matches[0]["title"] == user.full_name


def test_search_empty_query_returns_empty_results(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/?q=",
        headers=superuser_token_headers,
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}
