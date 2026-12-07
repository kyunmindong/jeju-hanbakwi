"""사이트 회원 가입 · 로그인 · 탈퇴. (구글 로그인이 아닌 아이디 · 닉네임 · 비밀번호)

비밀번호는 파이썬 기본 라이브러리의 scrypt 로 복원할 수 없게 바꿔 둡니다(새 패키지 없음).
로그인하면 무작위 토큰을 주고, DB 에는 토큰의 SHA-256 해시만 둡니다. 토큰은 30일 뒤 끝납니다.
DB 는 repo 의 함수로만 만집니다(가짜 DB 로 테스트할 수 있게).
"""

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path

from services.guide import RateLimiter, TooManyRequests  # noqa: F401  (라우터가 TooManyRequests 를 잡음)

PRIVACY_VERSION = "2026-12-07"
SESSION_DAYS = 30

LOGIN_ID = re.compile(r"[a-z][a-z0-9_]{3,19}")
CONTENT = Path(__file__).parent.parent / "content"

# 가입 · 로그인 시도: IP 마다 5분에 10번
limiter = RateLimiter(limit=10, window=300.0)
withdraw_limiter = RateLimiter(limit=5, window=300.0)  # 탈퇴: 회원마다 5분에 5번

# scrypt 설정 (메모리 16MB 정도, 한 번에 0.1초 안팎)
N, R, P = 2**14, 8, 1


class BadInput(Exception):
    """칸 모양이 틀림 · 동의 없음 · 방침 버전 다름 (400). 메시지는 화면에 그대로 보여 줍니다."""


class LoginIdTaken(Exception):
    """이미 쓰는 아이디 (409)"""


class WrongLogin(Exception):
    """아이디가 없거나 비밀번호가 틀림 · 토큰이 없거나 끝남 (401)"""


# ── 개인정보 처리방침 · 동의서 ──


def _parse(md: str) -> dict:
    """'# 제목', '## 소제목', 나머지 줄로 된 글을 {title, sections:[{heading, lines}]} 로 바꿉니다."""
    title, sections = "", []
    for raw in md.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("## "):
            sections.append({"heading": line[3:].strip(), "lines": []})
        elif line.startswith("# "):
            title = line[2:].strip()
        elif sections:
            sections[-1]["lines"].append(line)
    return {"title": title, "sections": sections}


def privacy() -> dict:
    read = lambda name: (CONTENT / name).read_text(encoding="utf-8")  # noqa: E731
    return {"version": PRIVACY_VERSION, "policy": _parse(read("privacy.md")), "consent": _parse(read("consent.md"))}


# ── 비밀번호 · 토큰 ──


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=N, r=R, p=P, dklen=32)
    return f"scrypt${N}${R}${P}${salt.hex()}${digest.hex()}"


def check_password(password: str, stored: str) -> bool:
    try:
        _, n, r, p, salt, digest = stored.split("$")
        got = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=int(n), r=int(r), p=int(p), dklen=32)
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(got.hex(), digest)


# 없는 아이디로 로그인할 때도 같은 시간이 걸리게(아이디가 있는지 시간으로 알아내지 못하게) 비교할 가짜 값
_DUMMY_HASH = hash_password("not-a-real-password-0")


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _now() -> datetime:
    return datetime.now(timezone.utc)


# ── 칸 검사 ──


def _check_signup(body: dict) -> tuple[str, str, str]:
    login_id = str(body.get("login_id") or "").strip().lower()
    nickname = str(body.get("nickname") or "").strip()
    password = str(body.get("password") or "")
    if not LOGIN_ID.fullmatch(login_id):
        raise BadInput("아이디는 영문 소문자로 시작하는 영문 소문자 · 숫자 · _ 4~20자로 적어 주세요.")
    if not 2 <= len(nickname) <= 12 or any(ord(c) < 32 for c in nickname):
        raise BadInput("닉네임은 2~12자로 적어 주세요.")
    if not 8 <= len(password) <= 64 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise BadInput("비밀번호는 영문과 숫자를 모두 넣어 8~64자로 적어 주세요.")
    if password.lower() == login_id:
        raise BadInput("비밀번호를 아이디와 다르게 적어 주세요.")
    if body.get("over_14") is not True:
        raise BadInput("만 14세 이상만 가입할 수 있어요.")
    if body.get("agree_privacy") is not True:
        raise BadInput("개인정보 수집 · 이용에 동의해야 가입할 수 있어요.")
    if body.get("privacy_version") != PRIVACY_VERSION:
        raise BadInput("개인정보 처리방침이 바뀌었어요. 새 방침을 확인하고 다시 동의해 주세요.")
    return login_id, nickname, password


def public(member: dict) -> dict:
    return {
        "login_id": member["login_id"],
        "nickname": member["nickname"],
        "joined_at": member["joined_at"],
        # 009_admin.sql 전의 DB 에는 칸이 없어 False
        "is_admin": bool(member.get("is_admin")),
    }


def _start_session(repo, member: dict) -> dict:
    token = secrets.token_urlsafe(32)
    repo.create_member_session(token_hash(token), member["id"], (_now() + timedelta(days=SESSION_DAYS)).isoformat())
    return {"token": token, "member": public(member)}


# ── 하는 일 ──


def signup(repo, body: dict, ip: str) -> dict:
    limiter.check(ip)
    login_id, nickname, password = _check_signup(body)
    member = repo.create_member(
        {
            "login_id": login_id,
            "nickname": nickname,
            "password_hash": hash_password(password),
            "over_14": True,
            "privacy_version": PRIVACY_VERSION,
            "privacy_agreed_at": _now().isoformat(),
        }
    )
    if member is None:
        raise LoginIdTaken()
    return _start_session(repo, member)


def login(repo, body: dict, ip: str) -> dict:
    limiter.check(ip)
    login_id = str(body.get("login_id") or "").strip().lower()
    password = str(body.get("password") or "")
    member = repo.find_member(login_id) if LOGIN_ID.fullmatch(login_id) else None
    ok = check_password(password, member["password_hash"] if member else _DUMMY_HASH)
    if not member or not ok:
        raise WrongLogin()
    return _start_session(repo, member)


def bearer(authorization: str | None) -> str | None:
    """'Bearer <토큰>' 에서 토큰만. 없으면 None."""
    if not authorization:
        return None
    kind, _, token = authorization.strip().partition(" ")
    token = token.strip()
    return token if kind.lower() == "bearer" and token else None


def current(repo, token: str | None) -> dict:
    """토큰의 회원. 없거나 틀리거나 끝났으면 WrongLogin."""
    if not token:
        raise WrongLogin()
    found = repo.member_by_session(token_hash(token))
    if not found:
        raise WrongLogin()
    member, expires_at = found
    if datetime.fromisoformat(str(expires_at).replace("Z", "+00:00")) <= _now():
        repo.delete_member_session(token_hash(token))
        raise WrongLogin()
    return member


def me(repo, token: str | None) -> dict:
    member = current(repo, token)
    return {
        **public(member),
        "privacy_version": member["privacy_version"],
        "privacy_agreed_at": member["privacy_agreed_at"],
    }


def logout(repo, token: str | None) -> None:
    if token:
        repo.delete_member_session(token_hash(token))


def withdraw(repo, token: str | None, password: str) -> None:
    member = current(repo, token)
    withdraw_limiter.check(f"withdraw:{member['id']}")  # 훔친 토큰으로 비밀번호를 맞혀 보지 못하게
    if not check_password(password or "", member["password_hash"]):
        raise WrongLogin()
    erase(repo, member)


def erase(repo, member: dict) -> None:
    """회원의 개인정보를 남김없이 지웁니다(탈퇴 · 관리자 삭제 공통).
    회원 줄(아이디 · 닉네임 · 비밀번호 해시 · 동의 기록) · 로그인 토큰 · 계정에 저장한 퀴즈 기록 · 관리 기록(updated_by)의 아이디."""
    repo.delete_quiz_record(member["id"])  # DB 는 on delete cascade 로도 지우지만, 표가 늦게 생긴 경우까지 확실히
    repo.delete_member(member["id"], member["login_id"])


# ── 퀴즈 기록 계정 저장 (선택) ──

QUIZ_TYPES = ("food", "region", "season", "life")
MAX_COUNT = 1_000_000
MAX_LEARNED = 300
MAX_DAYS = 60
DAY = re.compile(r"\d{4}-\d{2}-\d{2}")
SPECIALTY_ID = re.compile(r"[a-z0-9][a-z0-9-]{0,63}")


def _count(v, name: str) -> int:
    if isinstance(v, bool) or not isinstance(v, int) or not 0 <= v <= MAX_COUNT:
        raise BadInput(f"퀴즈 기록의 {name} 는 0 이상 정수여야 해요.")
    return v


def clean_quiz_record(raw) -> dict:
    """화면이 보낸 퀴즈 기록을 정해진 모양으로만 받습니다(다른 칸은 버림)."""
    if not isinstance(raw, dict):
        raise BadInput("퀴즈 기록 모양이 맞지 않아요.")
    by_type = raw.get("byType")
    if not isinstance(by_type, dict):
        raise BadInput("퀴즈 기록의 byType 이 없어요.")
    learned, days = raw.get("learned"), raw.get("days")
    if not isinstance(learned, list) or not all(isinstance(x, str) and SPECIALTY_ID.fullmatch(x) for x in learned):
        raise BadInput("퀴즈 기록의 learned 는 특산물 id 목록이어야 해요.")
    if not isinstance(days, list) or not all(isinstance(x, str) and DAY.fullmatch(x) for x in days):
        raise BadInput("퀴즈 기록의 days 는 YYYY-MM-DD 목록이어야 해요.")
    if len(learned) > MAX_LEARNED or len(days) > MAX_DAYS:
        raise BadInput("퀴즈 기록이 너무 길어요.")
    record = {
        "answered": _count(raw.get("answered"), "answered"),
        "correct": _count(raw.get("correct"), "correct"),
        "rounds": _count(raw.get("rounds"), "rounds"),
        "perfect": _count(raw.get("perfect"), "perfect"),
        "byType": {t: _count(by_type.get(t, 0), f"byType.{t}") for t in QUIZ_TYPES},
        "learned": list(dict.fromkeys(learned)),
        "days": list(dict.fromkeys(days)),
    }
    if record["correct"] > record["answered"] or record["perfect"] > record["rounds"]:
        raise BadInput("퀴즈 기록의 수가 서로 맞지 않아요.")
    return record


def _quiz_view(row) -> dict:
    if not row:
        return {"linked": False, "record": None, "agreed_at": None, "updated_at": None}
    return {"linked": True, "record": row["record"], "agreed_at": str(row["agreed_at"]), "updated_at": str(row["updated_at"])}


def get_quiz_record(repo, token: str | None) -> dict:
    member = current(repo, token)
    return _quiz_view(repo.get_quiz_record(member["id"]))


def save_quiz_record(repo, token: str | None, body: dict) -> dict:
    member = current(repo, token)
    if body.get("agree") is not True:
        raise BadInput("퀴즈 기록을 계정에 저장하려면 동의가 필요해요.")
    record = clean_quiz_record(body.get("record"))
    return _quiz_view(repo.save_quiz_record(member["id"], record))


def delete_quiz_record(repo, token: str | None) -> None:
    member = current(repo, token)
    repo.delete_quiz_record(member["id"])
