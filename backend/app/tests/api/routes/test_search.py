from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import settings
from app.tests.utils.item import create_random_item


def test_search_items_for_superuser(
    client: TestClient, superuser_token_headers: dict[str, str], db: Session
) -> None:
    item = create_random_item(db, title="Searchable bounty task")

    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": "bounty"},
    )

    assert response.status_code == 200
    content = response.json()
    assert content["count"] >= 1
    assert any(
        result["type"] == "item" and result["id"] == item.id
        for result in content["data"]
    )


def test_search_requires_query(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/search/",
        headers=superuser_token_headers,
        params={"q": ""},
    )

    assert response.status_code == 422
