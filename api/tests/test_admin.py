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


# ── 만날 곳 ──

NEW_PLACE = {
    "id": "gujwa-cafe",
    "name": "구좌 당근 카페",
    "kind": "카페",
    "area": "제주시 구좌읍",
    "description": "당근 주스를 팔아요.",
    "specialty_ids": ["omegi"],
    "map_angle": 30,
    "map_distance": 0.85,
    "modes": ["버스"],
    "car_free": True,
    "how_to_get": "201번 버스",
    "walk_tip": "",
    "olle": ["20"],
    "market_days": [5, 0],
    "map_url": "https://map.kakao.com/link/search/carrot",
    "checked_on": "2026-12-07",
    "source_url": "",
}


def test_places_list_and_search(client, admin_h):
    items = client.get("/admin/places", headers=admin_h).json()["items"]
    assert [p["id"] for p in items] == ["dongmun-market", "black-pork-street"]
    assert items[0]["map_angle"] == 270 and "at" not in items[0]
    found = client.get("/admin/places", params={"q": "식당"}, headers=admin_h).json()["items"]
    assert [p["id"] for p in found] == ["black-pork-street"]


def test_create_place_shows_on_public_map(client, admin_h):
    res = client.post("/admin/places", json=NEW_PLACE, headers=admin_h)
    assert res.status_code == 201
    assert res.json()["market_days"] == [0, 5]
    public = {p["id"]: p for p in client.get("/places").json()["items"]}
    assert public["gujwa-cafe"]["at"] == [30, 0.85]
    assert client.post("/admin/places", json=NEW_PLACE, headers=admin_h).status_code == 409


@pytest.mark.parametrize(
    "change, message",
    [
        ({"kind": "호텔"}, "종류는"),
        ({"specialty_ids": []}, "하나 이상"),
        ({"modes": ["비행기"]}, "가는 방법은"),
        ({"market_days": [12]}, "끝자리"),
        ({"olle": ["스무"]}, "올레 코스는"),
        ({"map_angle": 400}, "각도는"),
        ({"map_angle": 30.5}, "각도는"),
        ({"map_distance": 2}, "거리는"),
        ({"map_url": "ftp://x"}, "http:// 또는 https://"),
    ],
)
def test_create_place_checks_fields(client, admin_h, change, message):
    res = client.post("/admin/places", json={**NEW_PLACE, **change}, headers=admin_h)
    assert res.status_code == 400
    assert message in res.json()["detail"]


def test_update_place_drops_changed_translation(client, repo, admin_h):
    old = client.get("/admin/places", headers=admin_h).json()["items"][0]
    res = client.put("/admin/places/dongmun-market", json={**old, "description": "새 소개."}, headers=admin_h)
    assert res.status_code == 200
    tr = repo.get_place("dongmun-market")["translations"]["zh"]
    assert "description" not in tr and tr["name"] == "东门传统市场"
    assert client.put("/admin/places/nowhere", json=NEW_PLACE, headers=admin_h).status_code == 404


def test_delete_place_clears_event_link(client, repo, admin_h):
    assert client.delete("/admin/places/dongmun-market", headers=admin_h).status_code == 204
    assert repo.get_event("market-day")["place_id"] is None
    assert "dongmun-market" not in [p["id"] for p in client.get("/places").json()["items"]]
    assert client.delete("/admin/places/dongmun-market", headers=admin_h).status_code == 404


# ── 특산물 (수정만) ──


def test_specialties_list_search_and_update(client, repo, admin_h):
    items = client.get("/admin/specialties", params={"q": "임산물"}, headers=admin_h).json()["items"]
    assert [s["id"] for s in items] == ["bracken"]
    assert set(items[0]) >= {"name", "story", "history", "season_months", "updated_by"}

    res = client.put(
        "/admin/specialties/omegi",
        json={"story": "차조로 빚은 떡.", "history": "Jeju history.", "season_months": [1, 2]},
        headers=admin_h,
    )
    assert res.status_code == 200
    assert res.json()["season_months"] == [1, 2] and res.json()["updated_by"] == "gotgan_admin"
    en = repo.get_specialty("omegi")["translations"]["en"]
    assert "story" not in en and en["name"] == "Omegi-tteok"  # 바뀐 소개만 번역을 지움
    assert client.get("/specialties/omegi").json()["story"] == "차조로 빚은 떡."


def test_specialty_cannot_be_added_or_deleted(client, admin_h):
    assert client.post("/admin/specialties", json={"id": "x"}, headers=admin_h).status_code == 405
    assert client.delete("/admin/specialties/omegi", headers=admin_h).status_code == 405


@pytest.mark.parametrize(
    "body, message",
    [
        ({"story": "", "history": "", "season_months": [1]}, "한 줄 소개"),
        ({"story": "가", "history": "", "season_months": []}, "제철 달"),
    ],
)
def test_update_specialty_checks_fields(client, admin_h, body, message):
    res = client.put("/admin/specialties/omegi", json=body, headers=admin_h)
    assert res.status_code == 400 and message in res.json()["detail"]
    assert client.put("/admin/specialties/unicorn", json=body, headers=admin_h).status_code == 404


# ── 쪽 나눔 (커서 방식) ──


def _many_events(client, admin_h, n: int) -> None:
    for i in range(n):
        body = {**NEW_EVENT, "id": f"page-test-{i:02d}", "name": f"쪽 시험 {i}"}
        assert client.post("/admin/events", json=body, headers=admin_h).status_code == 201


def test_events_cursor_pages_cover_everything_once(client, admin_h):
    _many_events(client, admin_h, 5)  # 원래 2개 + 5개 = 7개
    seen, cursor, pages = [], None, 0
    while True:
        params = {"limit": 3, **({"cursor": cursor} if cursor else {})}
        body = client.get("/admin/events", params=params, headers=admin_h).json()
        seen += [e["id"] for e in body["items"]]
        pages += 1
        cursor = body["next_cursor"]
        if cursor is None:
            break
    assert pages == 3  # 3 + 3 + 1
    assert body["total"] == 7  # 어느 쪽에서나 전체 개수
    assert len(seen) == 7 and len(set(seen)) == 7
    assert seen[:2] == ["bracken-festival", "market-day"]  # sort_order 차례


def test_cursor_is_stable_when_rows_are_deleted(client, admin_h):
    _many_events(client, admin_h, 4)  # 6개
    first = client.get("/admin/events", params={"limit": 2}, headers=admin_h).json()
    # 다음 쪽을 받기 전에 이미 본 줄을 지워도, 다음 쪽은 건너뛰지 않고 이어집니다(쪽 번호 방식은 한 줄을 건너뜀)
    assert client.delete("/admin/events/bracken-festival", headers=admin_h).status_code == 204
    second = client.get("/admin/events", params={"limit": 2, "cursor": first["next_cursor"]}, headers=admin_h).json()
    assert [e["id"] for e in first["items"]] == ["bracken-festival", "market-day"]
    assert [e["id"] for e in second["items"]] == ["page-test-00", "page-test-01"]  # 쪽 번호 방식이면 page-test-00 을 건너뜀


def test_cursor_works_with_search(client, admin_h):
    _many_events(client, admin_h, 3)
    page1 = client.get("/admin/events", params={"q": "쪽 시험", "limit": 2}, headers=admin_h).json()
    assert [e["id"] for e in page1["items"]] == ["page-test-00", "page-test-01"]
    assert page1["total"] == 3  # 검색에 맞는 것만 셈
    page2 = client.get("/admin/events", params={"q": "쪽 시험", "limit": 2, "cursor": page1["next_cursor"]}, headers=admin_h).json()
    assert [e["id"] for e in page2["items"]] == ["page-test-02"] and page2["next_cursor"] is None


def test_last_page_has_no_cursor(client, admin_h):
    body = client.get("/admin/events", params={"limit": 2}, headers=admin_h).json()
    assert len(body["items"]) == 2 and body["next_cursor"] is None  # 딱 맞게 끝나면 빈 쪽을 더 부르지 않게


@pytest.mark.parametrize("kind", ["places", "specialties"])
def test_places_and_specialties_page_too(client, admin_h, kind):
    body = client.get(f"/admin/{kind}", params={"limit": 1}, headers=admin_h).json()
    assert len(body["items"]) == 1 and body["next_cursor"]
    rest = client.get(f"/admin/{kind}", params={"limit": 50, "cursor": body["next_cursor"]}, headers=admin_h).json()
    assert body["items"][0]["id"] not in [r["id"] for r in rest["items"]]


@pytest.mark.parametrize(
    "params, message",
    [
        ({"cursor": "엉터리"}, "cursor"),
        ({"cursor": "WyJ4IiwxXQ"}, "cursor"),  # ["x",1]: 모양이 틀림
        ({"limit": 0}, "limit"),
        ({"limit": 51}, "limit"),
    ],
)
def test_bad_cursor_or_limit_is_400(client, admin_h, params, message):
    res = client.get("/admin/events", params=params, headers=admin_h)
    assert res.status_code == 400 and message in res.json()["detail"]


# ── 탈퇴하면 개인정보 완전 삭제 ──


def _leftovers(repo, *words) -> list:
    """가짜 DB 전체에서 words 가 남은 곳을 찾습니다."""
    blob = repr([repo.members, repo.sessions, repo.quiz_records, repo.events, repo.places, repo.specialties])
    return [w for w in words if w in blob]


def test_withdraw_erases_admin_login_id_from_edit_records(client, repo, admin_h):
    assert client.post("/admin/events", headers=admin_h, json=NEW_EVENT).status_code == 201
    sid = repo.specialties[0]["id"]
    assert client.put(f"/admin/specialties/{sid}", headers=admin_h, json={"story": "새 소개", "history": "", "season_months": [1]}).status_code == 200
    assert _leftovers(repo, "gotgan_admin")
    res = client.request("DELETE", "/members/me", headers=admin_h, json={"password": GOOD["password"]})
    assert res.status_code == 204
    assert _leftovers(repo, "gotgan_admin", GOOD["nickname"]) == []
    # 고친 내용과 고친 때는 그대로, 누가 고쳤는지만 비움
    event = next(e for e in repo.events if e["id"] == "carrot-day")
    assert event["updated_by"] == "" and event["updated_at"]


# ── 회원 관리 ──


def _member_id(repo, login_id):
    return next(m["id"] for m in repo.members.values() if m["login_id"] == login_id)


@pytest.fixture
def three_members(client, repo, admin_h):
    """관리자 1 + 회원 3. 가입 시각을 달리 둡니다(최근 가입부터 나오는지 보려고)."""
    for i, login_id in enumerate(["tangerine", "carrot_kid", "jeju_fan"]):
        client.post("/members/signup", json={**GOOD, "login_id": login_id, "nickname": f"회원{i}"})
        repo.members[_member_id(repo, login_id)]["joined_at"] = f"2026-12-0{i + 5}T10:00:00+00:00"
    repo.members[_member_id(repo, "gotgan_admin")]["joined_at"] = "2026-12-01T10:00:00+00:00"
    return admin_h


def test_members_list_newest_first_without_secrets(client, three_members):
    res = client.get("/admin/members", headers=three_members)
    assert res.status_code == 200
    body = res.json()
    assert [m["login_id"] for m in body["items"]] == ["jeju_fan", "carrot_kid", "tangerine", "gotgan_admin"]
    assert body["total"] == 4 and body["next_cursor"] is None
    first = body["items"][0]
    assert set(first) == {"id", "login_id", "nickname", "joined_at", "privacy_version", "privacy_agreed_at", "is_admin"}
    assert "password" not in res.text and "hash" not in res.text
    assert body["items"][-1]["is_admin"] is True


def test_members_search_and_cursor(client, three_members):
    res = client.get("/admin/members", headers=three_members, params={"q": "회원1"}).json()
    assert [m["login_id"] for m in res["items"]] == ["carrot_kid"]
    seen, cursor = [], None
    while True:
        params = {"limit": 3, **({"cursor": cursor} if cursor else {})}
        page = client.get("/admin/members", headers=three_members, params=params).json()
        seen += [m["login_id"] for m in page["items"]]
        cursor = page["next_cursor"]
        if not cursor:
            break
    assert seen == ["jeju_fan", "carrot_kid", "tangerine", "gotgan_admin"]
    assert client.get("/admin/members", headers=three_members, params={"cursor": "!!"}).status_code == 400


def test_members_need_admin(client, repo):
    assert client.get("/admin/members").status_code == 401
    h = login_as(client, repo, "plain_user", is_admin=False)
    assert client.get("/admin/members", headers=h).status_code == 403
    assert client.delete(f"/admin/members/{_member_id(repo, 'plain_user')}", headers=h).status_code == 403
    assert _member_id(repo, "plain_user")


def test_admin_delete_member_erases_everything(client, repo, three_members):
    # 지울 회원이 두 기기에서 로그인해 있음
    token = client.post("/members/login", json={"login_id": "carrot_kid", "password": GOOD["password"]}).json()["token"]
    client.post("/members/login", json={"login_id": "carrot_kid", "password": GOOD["password"]})
    target = _member_id(repo, "carrot_kid")
    assert client.delete(f"/admin/members/{target}", headers=three_members).status_code == 204
    assert _leftovers(repo, "carrot_kid", "회원1", target) == []
    assert client.get("/members/me", headers=auth(token)).status_code == 401
    assert client.delete(f"/admin/members/{target}", headers=three_members).status_code == 404
    # 다른 회원은 그대로
    assert {m["login_id"] for m in repo.members.values()} == {"gotgan_admin", "tangerine", "jeju_fan"}


def test_admin_cannot_delete_self_or_other_admin(client, repo, three_members):
    me = _member_id(repo, "gotgan_admin")
    res = client.delete(f"/admin/members/{me}", headers=three_members)
    assert res.status_code == 400 and "내 정보" in res.json()["detail"]
    repo.members[_member_id(repo, "tangerine")]["is_admin"] = True
    res = client.delete(f"/admin/members/{_member_id(repo, 'tangerine')}", headers=three_members)
    assert res.status_code == 409 and "SQL Editor" in res.json()["detail"]
    assert len(repo.members) == 4


# ── 자료 기준일 (010_freshness.sql) ──


def test_public_place_shows_checked_on_as_text(client):
    places = {p["id"]: p for p in client.get("/places").json()["items"]}
    assert places["dongmun-market"]["checked_on"] == "2026-12-02"
    # 010 전 DB 처럼 칸이 없으면 None · ""
    assert places["black-pork-street"]["checked_on"] is None and places["black-pork-street"]["source_url"] == ""


def test_place_needs_checked_on(client, admin_h):
    res = client.post("/admin/places", headers=admin_h, json={**NEW_PLACE, "checked_on": ""})
    assert res.status_code == 400 and "자료 기준일" in res.json()["detail"]
    res = client.post("/admin/places", headers=admin_h, json={**NEW_PLACE, "source_url": "ftp://x"})
    assert res.status_code == 400


def test_specialty_experience_price_and_checked_on(client, repo, admin_h):
    body = {"story": "쫀득한 떡", "history": "", "season_months": [1]}
    exp = [{"price": 30000, "checked_on": "2026-12-08", "source_url": "https://example.org/omegi"}]
    res = client.put("/admin/specialties/omegi", headers=admin_h, json={**body, "experiences": exp})
    assert res.status_code == 200
    saved = res.json()["experiences"][0]
    assert saved["price"] == 30000 and saved["checked_on"] == "2026-12-08" and saved["name"] == "오메기떡 빚기"
    # 공개 주소에도 그대로, 영어 화면은 이름만 번역
    en = client.get("/specialties/omegi", params={"lang": "en"}).json()["experiences"][0]
    assert en["name"] == "Make omegi-tteok" and en["price"] == 30000 and en["checked_on"] == "2026-12-08"
    # 체험 수가 다르거나 비용이 틀리면 400, experiences 가 없으면 그대로
    assert client.put("/admin/specialties/omegi", headers=admin_h, json={**body, "experiences": []}).status_code == 400
    bad = [{**exp[0], "price": -1}]
    assert client.put("/admin/specialties/omegi", headers=admin_h, json={**body, "experiences": bad}).status_code == 400
    assert client.put("/admin/specialties/omegi", headers=admin_h, json=body).json()["experiences"][0]["price"] == 30000
