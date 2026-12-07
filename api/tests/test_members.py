"""사이트 회원 가입 · 로그인 · 내 정보 · 로그아웃 · 탈퇴 (docs/api.md "회원")"""

from datetime import datetime, timedelta, timezone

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


@pytest.fixture(autouse=True)
def fresh_limiter(monkeypatch):
    """테스트마다 시도 횟수를 새로 셉니다."""
    monkeypatch.setattr(members, "limiter", members.RateLimiter(limit=10, window=300.0))
    monkeypatch.setattr(members, "withdraw_limiter", members.RateLimiter(limit=5, window=300.0))


def signup(client, **change):
    return client.post("/members/signup", json={**GOOD, **change})


def auth(token):
    return {"Authorization": f"Bearer {token}"}


# ── 처리방침 ──


def test_privacy_returns_policy_and_consent(client):
    res = client.get("/members/privacy")
    assert res.status_code == 200
    body = res.json()
    assert body["version"] == members.PRIVACY_VERSION
    assert body["policy"]["title"] == "개인정보 처리방침"
    assert body["consent"]["title"].startswith("개인정보 수집 · 이용 동의서")
    headings = [s["heading"] for s in body["consent"]["sections"]]
    assert headings == ["수집 목적", "수집 항목", "보유 및 이용 기간", "동의를 거부할 권리"]
    # 받지 않는 정보를 받는다고 적지 않았는지
    items = " ".join(body["consent"]["sections"][1]["lines"])
    assert "이메일" not in items and "전화" not in items


# ── 가입 ──


def test_signup_creates_member_and_logs_in(client, repo):
    res = signup(client)
    assert res.status_code == 201
    body = res.json()
    assert body["member"] == {"login_id": "jeju_fan", "nickname": "감귤러버", "joined_at": "2026-12-04T10:00:00+00:00", "is_admin": False}
    assert len(body["token"]) >= 40
    saved = next(iter(repo.members.values()))
    # 비밀번호 원문과 토큰 원문은 DB 어디에도 없음
    assert "abcd1234" not in str(saved) and saved["password_hash"].startswith("scrypt$")
    assert body["token"] not in repo.sessions and members.token_hash(body["token"]) in repo.sessions
    assert saved["over_14"] is True and saved["privacy_version"] == members.PRIVACY_VERSION


def test_signup_lowercases_login_id(client):
    assert signup(client, login_id="Jeju_Fan").json()["member"]["login_id"] == "jeju_fan"


@pytest.mark.parametrize(
    "change, word",
    [
        ({"agree_privacy": False}, "동의"),
        ({"over_14": False}, "14세"),
        ({"privacy_version": "2025-01-01"}, "방침"),
        ({"login_id": "1abc"}, "아이디"),
        ({"login_id": "ab"}, "아이디"),
        ({"login_id": "jeju-fan"}, "아이디"),
        ({"nickname": " a "}, "닉네임"),
        ({"password": "short1"}, "비밀번호"),
        ({"password": "onlyletters"}, "비밀번호"),
        ({"password": "12345678"}, "비밀번호"),
        ({"login_id": "abcd1234", "password": "ABCD1234"}, "아이디와 다르게"),
    ],
)
def test_signup_rejects_bad_input(client, repo, change, word):
    res = signup(client, **change)
    assert res.status_code == 400
    assert word in res.json()["detail"]
    assert repo.members == {}


def test_signup_without_consent_fields_is_rejected(client):
    body = {k: v for k, v in GOOD.items() if k not in ("agree_privacy", "over_14")}
    assert client.post("/members/signup", json=body).status_code == 400


def test_signup_duplicate_login_id_is_409(client):
    assert signup(client).status_code == 201
    res = signup(client, nickname="다른사람")
    assert res.status_code == 409


def test_signup_and_login_are_rate_limited(client):
    codes = [client.post("/members/login", json={"login_id": "nobody", "password": "x"}).status_code for _ in range(11)]
    assert codes[:10] == [401] * 10 and codes[10] == 429


# ── 로그인 ──


def test_login_with_right_password(client):
    signup(client)
    res = client.post("/members/login", json={"login_id": "JEJU_FAN", "password": "abcd1234"})
    assert res.status_code == 200
    assert res.json()["member"]["nickname"] == "감귤러버"


def test_login_wrong_password_and_unknown_id_look_the_same(client):
    signup(client)
    wrong = client.post("/members/login", json={"login_id": "jeju_fan", "password": "abcd9999"})
    unknown = client.post("/members/login", json={"login_id": "nobody", "password": "abcd1234"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


# ── 내 정보 · 로그아웃 ──


def test_me_needs_token(client):
    assert client.get("/members/me").status_code == 401
    assert client.get("/members/me", headers=auth("not-a-token")).status_code == 401
    assert client.get("/members/me", headers={"Authorization": "Basic abc"}).status_code == 401


def test_me_shows_consent_record(client):
    token = signup(client).json()["token"]
    body = client.get("/members/me", headers=auth(token)).json()
    assert body["login_id"] == "jeju_fan" and body["privacy_version"] == members.PRIVACY_VERSION
    assert body["privacy_agreed_at"]
    assert "password_hash" not in body and "id" not in body


def test_logout_ends_only_that_token(client):
    first = signup(client).json()["token"]
    second = client.post("/members/login", json={"login_id": "jeju_fan", "password": "abcd1234"}).json()["token"]
    assert client.post("/members/logout", headers=auth(first)).status_code == 204
    assert client.get("/members/me", headers=auth(first)).status_code == 401
    assert client.get("/members/me", headers=auth(second)).status_code == 200
    assert client.post("/members/logout").status_code == 204  # 토큰이 없어도 204


def test_expired_token_is_rejected_and_removed(client, repo):
    token = signup(client).json()["token"]
    h = members.token_hash(token)
    member_id, _ = repo.sessions[h]
    repo.sessions[h] = (member_id, (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat())
    assert client.get("/members/me", headers=auth(token)).status_code == 401
    assert h not in repo.sessions


# ── 탈퇴 ──


def test_withdraw_needs_right_password(client, repo):
    token = signup(client).json()["token"]
    res = client.request("DELETE", "/members/me", headers=auth(token), json={"password": "abcd9999"})
    assert res.status_code == 401
    assert len(repo.members) == 1


def test_withdraw_deletes_member_and_all_tokens(client, repo):
    token = signup(client).json()["token"]
    client.post("/members/login", json={"login_id": "jeju_fan", "password": "abcd1234"})
    res = client.request("DELETE", "/members/me", headers=auth(token), json={"password": "abcd1234"})
    assert res.status_code == 204
    assert repo.members == {} and repo.sessions == {}
    assert client.get("/members/me", headers=auth(token)).status_code == 401
    # 같은 아이디로 다시 가입할 수 있음
    assert signup(client).status_code == 201


def test_withdraw_password_guessing_is_rate_limited(client, repo):
    token = signup(client).json()["token"]
    codes = [client.request("DELETE", "/members/me", headers=auth(token), json={"password": "wrong999"}).status_code for _ in range(6)]
    assert codes == [401] * 5 + [429]
    assert len(repo.members) == 1


def test_withdraw_without_token_is_401(client):
    assert client.request("DELETE", "/members/me", json={"password": "abcd1234"}).status_code == 401


# ── 비밀번호 바꾸기 함수 ──


def test_password_hash_is_salted_and_checkable():
    a, b = members.hash_password("abcd1234"), members.hash_password("abcd1234")
    assert a != b
    assert members.check_password("abcd1234", a) and not members.check_password("abcd1235", a)
    assert not members.check_password("abcd1234", "broken")
