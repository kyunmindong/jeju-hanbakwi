"""퀴즈 기록 계정 저장 (선택) — GET · PUT · DELETE /members/me/quiz-record (docs/api.md "퀴즈 기록 계정 연결")"""

import pytest

from services import members

GOOD = {
    "login_id": "jeju_fan",
    "nickname": "감귤러버",
    "password": "abcd1234",
    "over_14": True,
    "agree_privacy": True,
    "privacy_version": members.PRIVACY_VERSION,
}

RECORD = {
    "answered": 6,
    "correct": 4,
    "rounds": 2,
    "perfect": 1,
    "byType": {"food": 2, "region": 1, "season": 1, "life": 0},
    "learned": ["tangerine", "omegi"],
    "days": ["2026-12-06", "2026-12-07"],
}

URL = "/members/me/quiz-record"


@pytest.fixture(autouse=True)
def fresh_limiter(monkeypatch):
    monkeypatch.setattr(members, "limiter", members.RateLimiter(limit=10, window=300.0))


@pytest.fixture
def h(client):
    token = client.post("/members/signup", json=GOOD).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_not_linked_at_first(client, h):
    assert client.get(URL, headers=h).json() == {"linked": False, "record": None, "agreed_at": None, "updated_at": None}


def test_save_needs_agree(client, h, repo):
    res = client.put(URL, headers=h, json={"record": RECORD})
    assert res.status_code == 400
    assert repo.quiz_records == {}


def test_save_then_get_and_agreed_at_stays(client, h):
    first = client.put(URL, headers=h, json={"agree": True, "record": RECORD}).json()
    assert first["linked"] is True and first["record"] == RECORD
    again = client.put(URL, headers=h, json={"agree": True, "record": {**RECORD, "answered": 9}}).json()
    assert again["record"]["answered"] == 9
    assert again["agreed_at"] == first["agreed_at"]
    assert client.get(URL, headers=h).json()["record"]["answered"] == 9


def test_save_keeps_only_known_fields_and_dedupes(client, h):
    body = {**RECORD, "extra": "x", "learned": ["omegi", "omegi"], "byType": {"food": 1}}
    saved = client.put(URL, headers=h, json={"agree": True, "record": body}).json()["record"]
    assert "extra" not in saved
    assert saved["learned"] == ["omegi"]
    assert saved["byType"] == {"food": 1, "region": 0, "season": 0, "life": 0}


@pytest.mark.parametrize(
    "change",
    [
        {"answered": -1},
        {"answered": True},
        {"correct": 99},  # answered 보다 큼
        {"perfect": 3},  # rounds 보다 큼
        {"learned": ["<script>"]},
        {"learned": ["a"] * 301},
        {"days": ["12/07/2026"]},
        {"byType": "food"},
    ],
)
def test_bad_record_is_400(client, h, change):
    assert client.put(URL, headers=h, json={"agree": True, "record": {**RECORD, **change}}).status_code == 400


def test_delete_unlinks(client, h, repo):
    client.put(URL, headers=h, json={"agree": True, "record": RECORD})
    assert client.delete(URL, headers=h).status_code == 204
    assert repo.quiz_records == {}
    assert client.get(URL, headers=h).json()["linked"] is False
    assert client.delete(URL, headers=h).status_code == 204  # 없어도 204


def test_needs_login(client):
    assert client.get(URL).status_code == 401
    assert client.put(URL, json={"agree": True, "record": RECORD}).status_code == 401
    assert client.delete(URL).status_code == 401


def test_withdraw_erases_quiz_record(client, h, repo):
    client.put(URL, headers=h, json={"agree": True, "record": RECORD})
    res = client.request("DELETE", "/members/me", headers=h, json={"password": GOOD["password"]})
    assert res.status_code == 204
    assert repo.quiz_records == {} and repo.members == {}


def test_before_migration_get_is_unlinked_and_put_is_503(client, h, repo):
    repo.quiz_table = False
    assert client.get(URL, headers=h).json()["linked"] is False
    assert client.put(URL, headers=h, json={"agree": True, "record": RECORD}).status_code == 503


def test_privacy_mentions_quiz_record():
    doc = members.privacy()
    lines = " ".join(line for s in doc["policy"]["sections"] for line in s["lines"])
    assert "퀴즈 기록" in lines
    assert doc["version"] == "2026-12-07"
