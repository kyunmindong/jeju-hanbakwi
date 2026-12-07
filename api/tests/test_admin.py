"""관리자 모드: 관리자 확인 · 검색 · 축제 CRUD (docs/api.md "관리자")"""

import pytest

from services import members
from tests.test_members import GOOD, auth

NEW_EVENT = {
    "id": "carrot-day",
    "name": "구좌 당근 잔치",
    "months": [12, 1],
    "region_id": "jeju-city",
    "place_id": None,
    "venue": "구좌읍",
    "summary": "겨울 당근을 맛봐요.",
    "specialty_ids": ["omegi"],
    "has_experience": True,
    "experience": "당근 뽑기",
    "schedule": "해마다 12월",
    "last_start": "2026-12-12",
    "last_end": "2026-12-13",
    "official_url": "https://example.org/carrot",
    "source_url": "",
    "checked_on": "2026-12-07",
}


@pytest.fixture(autouse=True)
def fresh_limiter(monkeypatch):
    monkeypatch.setattr(members, "limiter", members.RateLimiter(limit=50, window=300.0))


def login_as(client, repo, login_id: str, *, is_admin: bool) -> dict:
    """회원으로 가입하고(관리자이면 DB 에서 켜고) 로그인 머리글을 돌려줍니다."""
    token = client.post("/members/signup", json={**GOOD, "login_id": login_id}).json()["token"]
    for m in repo.members.values():
        if m["login_id"] == login_id:
            m["is_admin"] = is_admin
    return auth(token)


@pytest.fixture
def admin_h(client, repo):
    return login_as(client, repo, "gotgan_admin", is_admin=True)


# ── 관리자 확인 ──


def test_me_says_whether_admin(client, repo):
    user = login_as(client, repo, "plain_user", is_admin=False)
    boss = login_as(client, repo, "gotgan_boss", is_admin=True)
    assert client.get("/members/me", headers=user).json()["is_admin"] is False
    assert client.get("/members/me", headers=boss).json()["is_admin"] is True


def test_admin_needs_login_and_admin(client, repo):
    assert client.get("/admin/events").status_code == 401
    assert client.get("/admin/events", headers=auth("wrong-token")).status_code == 401
    user = login_as(client, repo, "plain_user", is_admin=False)
    res = client.get("/admin/events", headers=user)
    assert res.status_code == 403
    assert res.json()["detail"] == "관리자만 쓸 수 있어요."
    # 고치기도 똑같이 막힘
    assert client.delete("/admin/events/market-day", headers=user).status_code == 403
    assert len(repo.events) == 2


# ── 목록 · 검색 ──


def test_list_events_is_korean_with_edit_fields(client, admin_h):
    items = client.get("/admin/events", headers=admin_h).json()["items"]
    assert [e["id"] for e in items] == ["bracken-festival", "market-day"]
    assert items[0]["name"] == "고사리축제"
    assert items[1]["checked_on"] == "2026-12-02"  # date 도 글자로
    assert items[0]["updated_at"] is None and items[0]["updated_by"] == ""


@pytest.mark.parametrize(
    "q, ids",
    [
        ("고사리", ["bracken-festival"]),
        ("해마다", ["bracken-festival", "market-day"]),
        ("해마다 겨울", ["market-day"]),  # 낱말이 모두 들어 있어야
        ("jeju-city", ["market-day"]),  # 지역 id 로도
        ("없는말", []),
        ("  ", ["bracken-festival", "market-day"]),  # 빈 검색은 전부
    ],
)
def test_search_events(client, admin_h, q, ids):
    items = client.get("/admin/events", params={"q": q}, headers=admin_h).json()["items"]
    assert [e["id"] for e in items] == ids


# ── 추가 ──


def test_create_event_shows_on_public_calendar(client, admin_h):
    res = client.post("/admin/events", json=NEW_EVENT, headers=admin_h)
    assert res.status_code == 201
    body = res.json()
    assert body["id"] == "carrot-day"
    assert body["months"] == [1, 12]  # 정렬 · 중복 없음
    assert body["updated_by"] == "gotgan_admin" and body["updated_at"]
    public = client.get("/events", params={"month": 12}).json()["items"]
    assert "carrot-day" in [e["id"] for e in public]


def test_create_event_rejects_same_id(client, admin_h):
    res = client.post("/admin/events", json={**NEW_EVENT, "id": "market-day"}, headers=admin_h)
    assert res.status_code == 409


@pytest.mark.parametrize(
    "change, message",
    [
        ({"id": "Bad ID"}, "id 는"),
        ({"name": "  "}, "축제 이름을(를) 적어 주세요."),
        ({"name": "가" * 61}, "60자까지"),
        ({"months": []}, "열리는 달"),
        ({"months": [13]}, "열리는 달"),
        ({"region_id": "mars"}, "지역이(가) 목록에 없어요."),
        ({"region_id": None}, "지역을 골라 주세요."),
        ({"place_id": "nowhere"}, "장소이(가) 목록에 없어요."),
        ({"specialty_ids": ["unicorn"]}, "주제 특산물에 없는 것이 있어요: unicorn"),
        ({"last_end": "2026-12-01"}, "끝난 날은 시작한 날과 같거나 뒤"),
        ({"last_start": None}, "시작한 날도"),
        ({"last_start": "2026-02-30", "last_end": None}, "없는 날짜"),
        ({"checked_on": ""}, "확인한 날을(를) 적어 주세요."),
        ({"official_url": "javascript:alert(1)"}, "http:// 또는 https://"),
    ],
)
def test_create_event_checks_fields(client, admin_h, change, message):
    res = client.post("/admin/events", json={**NEW_EVENT, **change}, headers=admin_h)
    assert res.status_code == 400
    assert message in res.json()["detail"]


# ── 수정 ──


def test_update_event_drops_only_changed_translations(client, repo, admin_h):
    old = client.get("/admin/events", headers=admin_h).json()["items"][0]
    res = client.put("/admin/events/bracken-festival", json={**old, "name": "한라산 고사리축제"}, headers=admin_h)
    assert res.status_code == 200
    assert res.json()["name"] == "한라산 고사리축제"
    tr = repo.get_event("bracken-festival")["translations"]["en"]
    assert "name" not in tr  # 바뀐 이름의 옛 번역은 지움 → 영어 화면에 새 한국어
    assert tr["experience"] == "Pick bracken"  # 그대로인 칸의 번역은 남김
    en = client.get("/events", params={"lang": "en"}).json()["items"][0]
    assert en["name"] == "한라산 고사리축제"
    assert en["schedule"] == "Every April"


def test_update_missing_event_is_404(client, admin_h):
    res = client.put("/admin/events/nothing-here", json=NEW_EVENT, headers=admin_h)
    assert res.status_code == 404


def test_update_event_checks_fields(client, admin_h):
    old = client.get("/admin/events", headers=admin_h).json()["items"][1]
    res = client.put("/admin/events/market-day", json={**old, "months": []}, headers=admin_h)
    assert res.status_code == 400


# ── 삭제 ──


def test_delete_event(client, admin_h):
    assert client.delete("/admin/events/market-day", headers=admin_h).status_code == 204
    assert [e["id"] for e in client.get("/events").json()["items"]] == ["bracken-festival"]
    assert client.delete("/admin/events/market-day", headers=admin_h).status_code == 404
