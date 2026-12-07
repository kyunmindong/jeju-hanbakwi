"""관리자 AI 도우미: 제안만 만들고 DB 는 바꾸지 않음, 서버 규칙으로 미리 검사 (docs/api.md "POST /admin/assist")"""

import json

import main
import pytest
from deps import get_llm
from services.gemini import LLMError
from tests.test_admin import admin_h, fresh_limiter, login_as  # noqa: F401  (픽스처를 함께 씀)


class FakeLLM:
    """정해 둔 답을 돌려주고, 받은 지시를 기록합니다."""

    def __init__(self, answer=None, error: LLMError | None = None):
        self.answer = answer or {"reply": "바꿀 것이 없어요.", "changes": []}
        self.error = error
        self.calls = []

    def generate_json(self, system, turns, schema, max_tokens=2048):
        self.calls.append({"system": system, "turns": turns, "schema": schema, "max_tokens": max_tokens})
        if self.error:
            raise self.error
        return self.answer


@pytest.fixture(autouse=True)
def fresh_assist_limiter(monkeypatch):
    """테스트마다 AI 에게 시킨 횟수를 새로 셉니다."""
    from routers import admin as admin_router

    monkeypatch.setattr(admin_router, "assist_limiter", admin_router.RateLimiter(limit=20, window=300.0))


@pytest.fixture
def use_llm():
    def _use(llm):
        main.app.dependency_overrides[get_llm] = lambda: llm
        return llm

    yield _use
    main.app.dependency_overrides.pop(get_llm, None)


def change(op, kind, row_id, fields=None, reason="요청"):
    c = {"op": op, "kind": kind, "id": row_id, "reason": reason}
    if fields is not None:
        c["fields_json"] = json.dumps(fields, ensure_ascii=False)
    return c


def ask(client, headers, message="정리해 줘"):
    return client.post("/admin/assist", json={"message": message}, headers=headers)


# ── 막기 ──


def test_assist_needs_admin(client, repo, use_llm):
    use_llm(FakeLLM())
    assert client.post("/admin/assist", json={"message": "x"}).status_code == 401
    user = login_as(client, repo, "plain_user", is_admin=False)
    assert ask(client, user).status_code == 403


def test_assist_without_server_key_is_503(client, admin_h):  # noqa: F811
    main.app.dependency_overrides[get_llm] = lambda: None
    try:
        res = ask(client, admin_h)
    finally:
        main.app.dependency_overrides.pop(get_llm, None)
    assert res.status_code == 503 and "Gemini 키" in res.json()["detail"]


@pytest.mark.parametrize("message, text", [("   ", "적어 주세요"), ("가" * 1001, "1000자")])
def test_assist_checks_message(client, admin_h, use_llm, message, text):  # noqa: F811
    llm = use_llm(FakeLLM())
    res = ask(client, admin_h, message)
    assert res.status_code == 400 and text in res.json()["detail"]
    assert llm.calls == []  # Gemini 를 부르지 않음


@pytest.mark.parametrize("status, code", [(503, 502), (None, 502), (429, 429)])
def test_assist_gemini_errors(client, admin_h, use_llm, status, code):  # noqa: F811
    use_llm(FakeLLM(error=LLMError("x", status)))
    assert ask(client, admin_h).status_code == code


# ── 지시 ──


def test_prompt_has_data_rules_and_today(client, admin_h, use_llm):  # noqa: F811
    llm = use_llm(FakeLLM())
    res = ask(client, admin_h, "고사리축제 소개를 다듬어 줘")
    assert res.status_code == 200 and res.json() == {"reply": "바꿀 것이 없어요.", "changes": []}
    call = llm.calls[0]
    assert "bracken-festival" in call["system"] and "dongmun-market" in call["system"] and "omegi" in call["system"]
    assert "지어내지 마" in call["system"] and "오늘은 20" in call["system"]
    assert call["turns"] == [{"role": "user", "text": "고사리축제 소개를 다듬어 줘"}]
    assert call["max_tokens"] > 2048


# ── 제안 검사 ──


def test_update_event_shows_diff_and_full_body_without_saving(client, repo, admin_h, use_llm):  # noqa: F811
    use_llm(FakeLLM({"reply": "날짜를 바꿔요.", "changes": [change("update", "events", "bracken-festival", {"last_start": "2027-04-17", "last_end": "2027-04-18"})]}))
    before = dict(repo.get_event("bracken-festival"))
    body = ask(client, admin_h).json()
    c = body["changes"][0]
    assert c["problem"] == "" and c["name"] == "고사리축제"
    assert {x["field"]: (x["before"], x["after"]) for x in c["changed"]} == {
        "last_start": (before["last_start"], "2027-04-17"),
        "last_end": (before["last_end"], "2027-04-18"),
    }
    assert repo.get_event("bracken-festival") == before  # 제안만, DB 는 그대로
    # 화면이 적용하면 그 몸통으로 PUT → 저장
    res = client.put("/admin/events/bracken-festival", json=c["body"], headers=admin_h)
    assert res.status_code == 200 and res.json()["last_start"] == "2027-04-17"


def test_create_event_fills_checked_on_today(client, repo, admin_h, use_llm):  # noqa: F811
    fields = {"name": "구좌 당근 잔치", "months": [12], "region_id": "jeju-city", "place_id": None, "venue": "구좌읍", "summary": "당근", "specialty_ids": ["omegi"], "schedule": "해마다 12월"}
    use_llm(FakeLLM({"reply": "추가해요.", "changes": [change("create", "events", "Carrot-Day", fields)]}))
    c = ask(client, admin_h).json()["changes"][0]
    assert c["problem"] == "" and c["id"] == "carrot-day" and c["name"] == "구좌 당근 잔치"
    assert c["body"]["id"] == "carrot-day" and len(c["body"]["checked_on"]) == 10
    assert repo.get_event("carrot-day") is None
    assert client.post("/admin/events", json=c["body"], headers=admin_h).status_code == 201


@pytest.mark.parametrize(
    "raw, problem",
    [
        (change("update", "events", "nothing", {"name": "x"}), "없는 id"),
        (change("update", "events", "market-day", {"months": [13]}), "열리는 달"),
        (change("update", "events", "market-day", {}), "바뀌는 칸이 없어요"),
        (change("create", "events", "market-day", {"name": "x"}), "이미 있는 id"),
        (change("create", "events", "Bad ID!", {"name": "x"}), "id 는"),
        (change("create", "events", "new-fest", {"name": "x", "months": [1]}), "지역"),
        (change("create", "specialties", "unicorn", {"story": "x"}), "추가할 수 없어요"),
        (change("delete", "specialties", "omegi"), "지울 수 없어요"),
        (change("update", "specialties", "omegi", {"name": "새 이름"}), "소개 · 역사 · 제철 달만"),
        (change("update", "places", "dongmun-market", {"kind": "호텔"}), "종류는"),
        (change("delete", "places", "nowhere"), "없는 id"),
        ({"op": "update", "kind": "events", "id": "market-day", "reason": "", "fields_json": "{깨짐"}, "읽지 못했어요"),
        ({"op": "rename", "kind": "events", "id": "market-day", "reason": ""}, "알 수 없는"),
    ],
)
def test_bad_proposals_get_problem(client, repo, admin_h, use_llm, raw, problem):  # noqa: F811
    use_llm(FakeLLM({"reply": "제안", "changes": [raw]}))
    res = ask(client, admin_h)
    assert res.status_code == 200
    assert problem in res.json()["changes"][0]["problem"]


def test_specialty_update_and_place_delete(client, repo, admin_h, use_llm):  # noqa: F811
    use_llm(FakeLLM({"reply": "두 가지", "changes": [
        change("update", "specialties", "omegi", {"story": "차조로 빚은 제주 떡."}),
        change("delete", "places", "dongmun-market"),
    ]}))
    s, p = ask(client, admin_h).json()["changes"]
    assert s["problem"] == "" and s["body"] == {**{k: repo.get_specialty("omegi")[k] for k in ("history", "season_months")}, "story": "차조로 빚은 제주 떡."}
    assert [x["field"] for x in s["changed"]] == ["story"]
    assert p["problem"] == "" and p["body"] is None and p["name"] == "동문재래시장"
    assert repo.get_place("dongmun-market") is not None  # 아직 지우지 않음


def test_at_most_ten_changes(client, admin_h, use_llm):  # noqa: F811
    many = [change("delete", "places", "dongmun-market")] * 15
    use_llm(FakeLLM({"reply": "많이", "changes": many}))
    assert len(ask(client, admin_h).json()["changes"]) == 10


def test_assist_is_rate_limited_per_admin(client, admin_h, use_llm, monkeypatch):  # noqa: F811
    from routers import admin as admin_router

    monkeypatch.setattr(admin_router, "assist_limiter", admin_router.RateLimiter(limit=2, window=300.0))
    use_llm(FakeLLM())
    codes = [ask(client, admin_h).status_code for _ in range(3)]
    assert codes[-1] == 429 and 429 not in codes[:2]
