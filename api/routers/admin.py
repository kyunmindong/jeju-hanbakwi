"""관리자 주소: 축제 · 만날 곳 · 특산물 고치기. 받아 넘기고 돌려주기만 합니다(일은 services/admin.py).

머리글 Authorization: Bearer <회원 토큰> 으로 누구인지 알고, 관리자(is_admin)만 들어옵니다.
로그인이 안 되면 401, 관리자가 아니면 403. (docs/api.md "관리자")
"""

from fastapi import APIRouter, Body, Depends, HTTPException, Response

from repo import get_repo
from routers.members import NEED_LOGIN, _token
from schemas import AdminEvent, AdminEventList, AdminPlace, AdminPlaceList, AdminSpecialty, AdminSpecialtyList
from services import admin, members

router = APIRouter(prefix="/admin", tags=["관리자"])


def current_admin(token: str | None = Depends(_token), repo=Depends(get_repo)) -> dict:
    """이 주소들을 부른 관리자. 아니면 401 · 403 으로 막습니다."""
    try:
        return admin.require_admin(repo, token)
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)
    except admin.NotAdmin:
        raise HTTPException(status_code=403, detail="관리자만 쓸 수 있어요.")


def _run(job):
    """서비스의 오류를 알맞은 상태 번호로 바꿉니다."""
    try:
        return job()
    except admin.BadInput as e:
        raise HTTPException(status_code=400, detail=str(e))
    except admin.NotFound:
        raise HTTPException(status_code=404, detail="찾을 수 없어요. 다른 관리자가 지웠을 수 있어요.")
    except admin.Taken:
        raise HTTPException(status_code=409, detail="이미 있는 id 예요. 다른 id 를 적어 주세요.")


# ── 축제 ──


@router.get("/events", response_model=AdminEventList)
def list_events(q: str | None = None, cursor: str | None = None, limit: int | None = None, me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.list_events(repo, q, cursor, limit))


@router.post("/events", response_model=AdminEvent, status_code=201)
def create_event(body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.create_event(repo, body, me))


@router.put("/events/{event_id}", response_model=AdminEvent)
def update_event(event_id: str, body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.update_event(repo, event_id, body, me))


@router.delete("/events/{event_id}", status_code=204)
def delete_event(event_id: str, me=Depends(current_admin), repo=Depends(get_repo)):
    _run(lambda: admin.delete_event(repo, event_id))
    return Response(status_code=204)


# ── 만날 곳 ──


@router.get("/places", response_model=AdminPlaceList)
def list_places(q: str | None = None, cursor: str | None = None, limit: int | None = None, me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.list_places(repo, q, cursor, limit))


@router.post("/places", response_model=AdminPlace, status_code=201)
def create_place(body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.create_place(repo, body, me))


@router.put("/places/{place_id}", response_model=AdminPlace)
def update_place(place_id: str, body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.update_place(repo, place_id, body, me))


@router.delete("/places/{place_id}", status_code=204)
def delete_place(place_id: str, me=Depends(current_admin), repo=Depends(get_repo)):
    _run(lambda: admin.delete_place(repo, place_id))
    return Response(status_code=204)


# ── 특산물 (수정만) ──


@router.get("/specialties", response_model=AdminSpecialtyList)
def list_specialties(q: str | None = None, cursor: str | None = None, limit: int | None = None, me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.list_specialties(repo, q, cursor, limit))


@router.put("/specialties/{specialty_id}", response_model=AdminSpecialty)
def update_specialty(specialty_id: str, body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.update_specialty(repo, specialty_id, body, me))
