"""관리자 주소: 축제 · 만날 곳 · 특산물 고치기 · 회원 관리. 받아 넘기고 돌려주기만 합니다(일은 services/admin.py).

머리글 Authorization: Bearer <회원 토큰> 으로 누구인지 알고, 관리자(is_admin)만 들어옵니다.
로그인이 안 되면 401, 관리자가 아니면 403. (docs/api.md "관리자")
"""

from fastapi import APIRouter, Body, Depends, HTTPException, Response

from deps import get_llm
from repo import get_repo
from routers.members import NEED_LOGIN, _token
from schemas import AssistResponse, AdminEvent, AdminEventList, AdminMemberList, AdminPlace, AdminPlaceList, AdminSpecialty, AdminSpecialtyList
from services import admin, admin_ai, members
from services.gemini import LLMError
from services.guide import RateLimiter, TooManyRequests

# AI 에게 시키기: 관리자마다 5분에 20번 (Gemini 사용량 보호)
assist_limiter = RateLimiter(limit=20, window=300.0)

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
    except admin.SelfDelete:
        raise HTTPException(status_code=400, detail="내 계정은 여기서 지울 수 없어요. 내 정보 화면에서 탈퇴해 주세요.")
    except admin.AdminTarget:
        raise HTTPException(status_code=409, detail="관리자는 지울 수 없어요. SQL Editor 에서 관리자 표시를 끈 뒤에 지워 주세요.")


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


# ── 회원 관리 (목록 · 검색 · 완전 삭제) ──


@router.get("/members", response_model=AdminMemberList)
def list_members(q: str | None = None, cursor: str | None = None, limit: int | None = None, me=Depends(current_admin), repo=Depends(get_repo)):
    return _run(lambda: admin.list_members(repo, q, cursor, limit))


@router.delete("/members/{member_id}", status_code=204)
def delete_member(member_id: str, me=Depends(current_admin), repo=Depends(get_repo)):
    _run(lambda: admin.delete_member(repo, member_id, me))
    return Response(status_code=204)


# ── AI 에게 시키기 (제안만, 적용은 위 주소로) ──


@router.post("/assist", response_model=AssistResponse)
def assist(body: dict = Body(...), me=Depends(current_admin), repo=Depends(get_repo), llm=Depends(get_llm)):
    if llm is None:
        raise HTTPException(status_code=503, detail="AI 도우미를 쓸 수 없어요. 서버에 Gemini 키가 없어요.")
    try:
        assist_limiter.check(f"assist:{me['id']}")
    except TooManyRequests:
        raise HTTPException(status_code=429, detail="너무 자주 시켰어요. 잠시 뒤에 다시 시켜 주세요.")
    message = body.get("message") if isinstance(body.get("message"), str) else ""
    try:
        return _run(lambda: admin_ai.propose(repo, llm, message))
    except LLMError as e:
        if e.status == 429:
            raise HTTPException(status_code=429, detail="Gemini 사용량이 다 찼어요. 잠시 뒤나 내일 다시 시켜 주세요.")
        raise HTTPException(status_code=502, detail="AI 가 답하지 못했어요. 잠시 뒤에 다시 시켜 주세요.")
