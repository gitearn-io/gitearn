from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.models import ItemCreate
from app.tests.utils.user import create_random_user


def test_search_returns_visible_items_for_normal_user(
    client: TestClient,
    normal_user_token_headers: dict[str, str],
    db: Session,
) -> None:
    current_user = crud.get_user_by_email(session=db, email=settings.EMAIL_TEST_USER)
    assert current_user is not None
    assert current_user.id is not None

    visible_item = crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Visible Alpha Search Item",
            description="Normal user can find this",
        ),
        owner_id=current_user.id,
    )
    other_user = create_random_user(db)
    assert other_user.id is not None
    crud.create_item(
        session=db,
        item_in=ItemCreate(
            title="Hidden Alpha Search Item",
            description="Normal user cannot find this",
        ),
        owner_id=other_user.id,
    )

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Alpha Search"},
    )

    assert response.status_code == 200
    content = response.json()
    result_ids = {result["id"] for result in content["data"]}
    assert f"item-{visible_item.id}" in result_ids
    assert all(result["title"] != "Hidden Alpha Search Item" for result in content["data"])


def test_search_returns_users_only_for_superuser(
    client: TestClient,
    superuser_token_headers: dict[str, str],
    normal_user_token_headers: dict[str, str],
    db: Session,
) -> None:
    user = create_random_user(db)
    user.full_name = "Unique Search Person"
    db.add(user)
    db.commit()
    db.refresh(user)

    superuser_response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "Unique Search Person"},
    )
    normal_user_response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=normal_user_token_headers,
        params={"q": "Unique Search Person"},
    )

    assert superuser_response.status_code == 200
    assert normal_user_response.status_code == 200
    assert any(
        result["id"] == f"user-{user.id}"
        for result in superuser_response.json()["data"]
    )
    assert all(
        result["id"] != f"user-{user.id}"
        for result in normal_user_response.json()["data"]
    )
