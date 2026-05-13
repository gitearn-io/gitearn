from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import Item, ItemCreate, UserCreate
from app.tests.utils.item import create_random_item
from app.tests.utils.user import authentication_token_from_email
from app.tests.utils.utils import random_email, random_lower_string


def test_global_search_finds_items(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert user
    assert user.id is not None
    item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Quarterly hiring roadmap",
            description="Engineering growth plan",
        ),
        owner_id=user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "hiring"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 1
    assert any(
        result["id"] == item.id
        and result["type"] == "item"
        and result["title"] == item.title
        and result["url"] == "/items"
        for result in content["data"]
    )


def test_global_search_hides_other_users_items(
    client: TestClient, normal_user_token_headers: dict[str, str], db: Session
) -> None:
    item = create_random_item(db)
    item.title = "Private launch checklist"
    session_item = db.get(Item, item.id)
    assert session_item
    session_item.title = item.title
    db.add(session_item)
    db.commit()

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Private launch"},
    )

    assert response.status_code == 200
    content = response.json()
    assert all(result["id"] != item.id for result in content["data"])


def test_global_search_superuser_finds_users(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    email = random_email()
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email=email,
            password=random_lower_string(),
            full_name="Searchable teammate",
        ),
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "Searchable"},
    )

    assert response.status_code == 200
    content = response.json()
    assert any(
        result["id"] == user.id
        and result["type"] == "user"
        and result["title"] == user.full_name
        and result["url"] == "/admin"
        for result in content["data"]
    )


def test_global_search_normal_user_does_not_search_users(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    password = random_lower_string()
    crud.create_user(
        session=db,
        user_create=UserCreate(
            email=email,
            password=password,
            full_name="Visible only to admins",
        ),
    )
    headers = authentication_token_from_email(client=client, email=email, db=db)

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=headers,
        params={"q": "Visible only"},
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}


def test_global_search_empty_query(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "   "},
    )

    assert response.status_code == 200
    assert response.json() == {"data": [], "count": 0}
