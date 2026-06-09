from fastapi import APIRouter, Depends
from typing import List

from ..deps import get_db

router = APIRouter()

@router.get("/search")
async def search(q: str, db=Depends(get_db)):
    """Minimal global search endpoint (bounty scaffold).

    This implements a very small, non-invasive search over items and users.
    Maintainers can expand indexing and ranking later.
    """
    results = {"items": [], "users": []}
    # Placeholder: return query echo. Replace with real DB search integration.
    if q:
        results["items"].append({"id": 0, "title": f"sample result for {q}"})
        results["users"].append({"id": 0, "username": f"sample_user_for_{q}"})
    return results
