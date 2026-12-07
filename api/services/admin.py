"""관리자 모드: 축제 · 만날 곳 · 특산물을 고칩니다. (docs/api.md "관리자")

- 관리자는 회원 표의 is_admin 이 켜진 회원뿐입니다(009_admin.sql). 화면에서 만들 수 없습니다.
- 관리 주소는 한국어 원문만 다룹니다. 한국어 글 칸을 바꾸면 그 칸의 번역을 지워,
  다른 언어 화면에 옛 번역 대신 새 한국어가 나오게 합니다(번역이 없으면 한국어를 보여 주는 규칙, services/gotgan.py).
- 칸 검사 메시지는 화면에 그대로 보여 줄 한국어입니다.
DB 는 repo 의 함수로만 만집니다(가짜 DB 로 테스트할 수 있게).
"""

import base64
import binascii
import json
import re
from datetime import date, datetime, timezone

from services import members
from services.gotgan import to_event


class NotAdmin(Exception):
    """로그인은 했지만 관리자가 아님 (403)"""


class BadInput(Exception):
    """칸이 틀림 (400). 메시지는 화면에 그대로 보여 줍니다."""


class NotFound(Exception):
    """없는 id (404)"""


class Taken(Exception):
    """이미 있는 id 로 추가 (409)"""


def require_admin(repo, token: str | None) -> dict:
    """토큰의 회원이 관리자이면 그 회원. 로그인이 안 되면 members.WrongLogin, 관리자가 아니면 NotAdmin."""
    member = members.current(repo, token)
    if not member.get("is_admin"):
        raise NotAdmin()
    return member


# ── 검색 ──


def matches(row: dict, q: str | None, fields: tuple[str, ...]) -> bool:
    """띄어쓰기로 나눈 낱말이 fields 글 어딘가에 모두 들어 있으면 True. q 가 비면 모두 True."""
    words = (q or "").lower().split()
    if not words:
        return True
    text = " ".join(str(row.get(f) or "") for f in fields).lower()
    return all(w in text for w in words)


# ── 쪽 나눔 (커서 방식, docs/api.md "쪽 나눔") ──

PAGE_SIZE = 20
MAX_PAGE = 50


def _key(row: dict) -> tuple[int, str]:
    """목록 차례이자 커서가 가리키는 자리: (sort_order, id). id 가 겹치지 않아 차례가 늘 하나로 정해집니다."""
    return (int(row.get("sort_order") or 0), str(row["id"]))


def encode_cursor(row: dict, key=_key) -> str:
    raw = json.dumps(list(key(row)), ensure_ascii=False, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode_cursor(cursor: str) -> tuple[int, str]:
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4))
        order, row_id = json.loads(raw)
        if isinstance(order, bool) or not isinstance(order, int) or not isinstance(row_id, str):
            raise ValueError
        return (order, row_id)
    except (ValueError, TypeError, binascii.Error, UnicodeDecodeError):
        raise BadInput("다음 쪽 표시(cursor)가 올바르지 않아요. 목록을 처음부터 다시 받아 주세요.")


def paginate(rows: list[dict], cursor: str | None, limit: int | None, key=_key) -> tuple[list[dict], str | None]:
    """key 차례(기본 (sort_order, id))로 세워 cursor 다음부터 limit 줄. 더 있으면 마지막 줄의 커서를 함께 돌려줍니다."""
    size = PAGE_SIZE if limit is None else limit
    if isinstance(size, bool) or not isinstance(size, int) or not 1 <= size <= MAX_PAGE:
        raise BadInput(f"한 번에 받을 줄 수(limit)는 1~{MAX_PAGE} 사이로 적어 주세요.")
    ordered = sorted(rows, key=key)
    if cursor:
        after = decode_cursor(cursor)
        ordered = [r for r in ordered if key(r) > after]
    page = ordered[:size]
    return page, (encode_cursor(page[-1], key) if len(ordered) > size else None)


# ── 칸 검사 도우미 ──

ID = re.compile(r"[a-z0-9][a-z0-9-]{2,39}")
DAY = re.compile(r"\d{4}-\d{2}-\d{2}")


def _text(body: dict, key: str, label: str, *, max_len: int, required: bool = False) -> str:
    value = body.get(key, "")
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise BadInput(f"{label}을(를) 글로 적어 주세요.")
    value = value.strip()
    if required and not value:
        raise BadInput(f"{label}을(를) 적어 주세요.")
    if len(value) > max_len:
        raise BadInput(f"{label}은(는) {max_len}자까지 적을 수 있어요.")
    return value


def _months(body: dict, key: str, label: str) -> list[int]:
    value = body.get(key)
    if not isinstance(value, list) or not value or not all(isinstance(m, int) and not isinstance(m, bool) and 1 <= m <= 12 for m in value):
        raise BadInput(f"{label}을(를) 1~12월 중 하나 이상 골라 주세요.")
    return sorted(set(value))


def _day(body: dict, key: str, label: str, *, required: bool = False) -> str | None:
    value = body.get(key)
    if value in (None, ""):
        if required:
            raise BadInput(f"{label}을(를) 적어 주세요.")
        return None
    if not isinstance(value, str) or not DAY.fullmatch(value):
        raise BadInput(f"{label}은(는) 2026-12-07 처럼 적어 주세요.")
    try:
        date.fromisoformat(value)
    except ValueError:
        raise BadInput(f"{label}이(가) 없는 날짜예요.")
    return value


def _url(body: dict, key: str, label: str) -> str:
    value = _text(body, key, label, max_len=500)
    if value and not re.match(r"https?://\S+$", value):
        raise BadInput(f"{label}은(는) http:// 또는 https:// 로 시작하는 주소로 적어 주세요.")
    return value


def _ids(body: dict, key: str, label: str, known: set[str], *, required: bool = False) -> list[str]:
    value = body.get(key) or []
    if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
        raise BadInput(f"{label}을(를) 목록에서 골라 주세요.")
    if required and not value:
        raise BadInput(f"{label}을(를) 하나 이상 골라 주세요.")
    unknown = [v for v in value if v not in known]
    if unknown:
        raise BadInput(f"{label}에 없는 것이 있어요: {', '.join(unknown)}")
    return list(dict.fromkeys(value))  # 같은 것은 한 번만, 차례는 그대로


def _one_id(body: dict, key: str, label: str, known: set[str]) -> str | None:
    value = body.get(key)
    if value in (None, ""):
        return None
    if value not in known:
        raise BadInput(f"{label}이(가) 목록에 없어요.")
    return value


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def drop_changed_translations(old: dict, new: dict, fields: tuple[str, ...]) -> dict:
    """한국어가 바뀐 글 칸의 번역을 지운 translations. 바뀌지 않은 칸의 번역은 그대로 둡니다."""
    changed = [f for f in fields if old.get(f) != new.get(f)]
    out = {}
    for lang, tr in (old.get("translations") or {}).items():
        kept = {k: v for k, v in (tr or {}).items() if k not in changed}
        if kept:
            out[lang] = kept
    return out


def _edited(row: dict) -> dict:
    return {"updated_at": str(row["updated_at"]) if row.get("updated_at") else None, "updated_by": row.get("updated_by") or ""}


# ── 축제 ──

EVENT_SEARCH = ("name", "venue", "summary", "schedule", "region_id")
EVENT_TEXT = ("name", "venue", "summary", "experience", "schedule")


def _admin_event(row: dict) -> dict:
    event = to_event({k: v for k, v in row.items() if k not in ("translations", "updated_at", "updated_by")})
    return {**event, **_edited(row)}


def list_events(repo, q: str | None = None, cursor: str | None = None, limit: int | None = None) -> dict:
    found = [r for r in repo.list_events() if matches(r, q, EVENT_SEARCH)]
    rows, next_cursor = paginate(found, cursor, limit)
    return {"items": [_admin_event(r) for r in rows], "next_cursor": next_cursor, "total": len(found)}


def clean_event(repo, body: dict) -> dict:
    """화면이 보낸 축제 칸을 검사해 DB 에 넣을 모양으로. id · sort_order · translations 는 넣지 않습니다."""
    regions = {r["id"] for r in repo.list_regions()}
    places = {p["id"] for p in repo.list_places()}
    specialties = {s["id"] for s in repo.list_specialties()}
    row = {
        "name": _text(body, "name", "축제 이름", max_len=60, required=True),
        "months": _months(body, "months", "열리는 달"),
        "region_id": _one_id(body, "region_id", "지역", regions),
        "place_id": _one_id(body, "place_id", "장소", places),
        "venue": _text(body, "venue", "열리는 곳", max_len=100),
        "summary": _text(body, "summary", "소개", max_len=300),
        "specialty_ids": _ids(body, "specialty_ids", "주제 특산물", specialties),
        "has_experience": bool(body.get("has_experience")),
        "experience": _text(body, "experience", "체험 내용", max_len=300),
        "schedule": _text(body, "schedule", "열리는 때", max_len=100),
        "last_start": _day(body, "last_start", "시작한 날"),
        "last_end": _day(body, "last_end", "끝난 날"),
        "official_url": _url(body, "official_url", "공식 홈페이지"),
        "source_url": _url(body, "source_url", "확인한 안내 쪽"),
        "checked_on": _day(body, "checked_on", "확인한 날", required=True),
    }
    if row["region_id"] is None:
        raise BadInput("지역을 골라 주세요.")
    if row["last_start"] and row["last_end"] and row["last_end"] < row["last_start"]:
        raise BadInput("끝난 날은 시작한 날과 같거나 뒤여야 해요.")
    if row["last_end"] and not row["last_start"]:
        raise BadInput("끝난 날을 적으려면 시작한 날도 적어 주세요.")
    return row


def create_event(repo, body: dict, admin: dict) -> dict:
    event_id = str(body.get("id") or "").strip().lower()
    if not ID.fullmatch(event_id):
        raise BadInput("id 는 영문 소문자 · 숫자 · - 로 3~40자로 적어 주세요(예: bangeo-festival).")
    row = clean_event(repo, body)
    if repo.get_event(event_id):
        raise Taken()
    order = max((r.get("sort_order") or 0 for r in repo.list_events()), default=0) + 1
    saved = repo.insert_event({**row, "id": event_id, "sort_order": order, "translations": {}, "updated_at": _now(), "updated_by": admin["login_id"]})
    if saved is None:
        raise Taken()
    return _admin_event(saved)


def update_event(repo, event_id: str, body: dict, admin: dict) -> dict:
    old = repo.get_event(event_id)
    if not old:
        raise NotFound()
    row = clean_event(repo, body)
    row["translations"] = drop_changed_translations(old, row, EVENT_TEXT)
    saved = repo.update_event(event_id, {**row, "updated_at": _now(), "updated_by": admin["login_id"]})
    if saved is None:
        raise NotFound()
    return _admin_event(saved)


def delete_event(repo, event_id: str) -> None:
    if not repo.delete_event(event_id):
        raise NotFound()


# ── 만날 곳 ──

PLACE_KINDS = ("시장", "식당", "카페", "체험·전시")
PLACE_MODES = ("버스", "도보", "배", "차")
PLACE_SEARCH = ("name", "kind", "area", "description")
PLACE_TEXT = ("name", "area", "description", "how_to_get", "walk_tip")
OLLE = re.compile(r"\d{1,2}(-\d)?")


def _admin_place(row: dict) -> dict:
    place = {k: v for k, v in row.items() if k not in ("translations", "updated_at", "updated_by", "sort_order")}
    if place.get("checked_on") is not None:
        place["checked_on"] = str(place["checked_on"])[:10]
    return {**place, **_edited(row)}


def list_places(repo, q: str | None = None, cursor: str | None = None, limit: int | None = None) -> dict:
    found = [r for r in repo.list_places() if matches(r, q, PLACE_SEARCH)]
    rows, next_cursor = paginate(found, cursor, limit)
    return {"items": [_admin_place(r) for r in rows], "next_cursor": next_cursor, "total": len(found)}


def clean_place(repo, body: dict) -> dict:
    specialties = {s["id"] for s in repo.list_specialties()}
    kind = body.get("kind")
    if kind not in PLACE_KINDS:
        raise BadInput(f"종류는 {' · '.join(PLACE_KINDS)} 중에서 골라 주세요.")
    modes = body.get("modes") or []
    if not isinstance(modes, list) or any(m not in PLACE_MODES for m in modes):
        raise BadInput(f"가는 방법은 {' · '.join(PLACE_MODES)} 중에서 골라 주세요.")
    days = body.get("market_days") or []
    if not isinstance(days, list) or not all(isinstance(d, int) and not isinstance(d, bool) and 0 <= d <= 9 for d in days):
        raise BadInput("오일장 날은 날짜의 끝자리(0~9)로 골라 주세요. 예: 2일 · 7일 장이면 2, 7")
    olle = body.get("olle") or []
    if not isinstance(olle, list) or not all(isinstance(o, str) and OLLE.fullmatch(o.strip()) for o in olle):
        raise BadInput("올레 코스는 1, 1-1 처럼 적어 주세요.")
    angle, distance = body.get("map_angle"), body.get("map_distance")
    if not isinstance(angle, int) or isinstance(angle, bool) or not 0 <= angle <= 359:
        raise BadInput("지도 위 각도는 0~359 사이 정수로 적어 주세요.")
    if not isinstance(distance, (int, float)) or isinstance(distance, bool) or not 0 <= distance <= 1.2:
        raise BadInput("지도 위 거리는 0~1.2 사이로 적어 주세요(1 이 해안).")
    return {
        "name": _text(body, "name", "장소 이름", max_len=60, required=True),
        "kind": kind,
        "area": _text(body, "area", "동네", max_len=60),
        "description": _text(body, "description", "소개", max_len=300),
        "specialty_ids": _ids(body, "specialty_ids", "만날 수 있는 특산물", specialties, required=True),
        "map_angle": angle,
        "map_distance": round(float(distance), 3),
        "modes": list(dict.fromkeys(modes)),
        "car_free": bool(body.get("car_free")),
        "how_to_get": _text(body, "how_to_get", "가는 길", max_len=300),
        "walk_tip": _text(body, "walk_tip", "걸어서 이어 가기", max_len=300),
        "olle": list(dict.fromkeys(o.strip() for o in olle)),
        "market_days": sorted(set(days)),
        "map_url": _url(body, "map_url", "카카오맵 링크"),
        "checked_on": _day(body, "checked_on", "자료 기준일", required=True),
        "source_url": _url(body, "source_url", "확인한 곳"),
    }


def create_place(repo, body: dict, admin: dict) -> dict:
    place_id = str(body.get("id") or "").strip().lower()
    if not ID.fullmatch(place_id):
        raise BadInput("id 는 영문 소문자 · 숫자 · - 로 3~40자로 적어 주세요(예: dongmun-market).")
    row = clean_place(repo, body)
    if repo.get_place(place_id):
        raise Taken()
    order = max((r.get("sort_order") or 0 for r in repo.list_places()), default=0) + 1
    extra = {"id": place_id, "sort_order": order, "translations": {}, "updated_at": _now(), "updated_by": admin["login_id"]}
    saved = repo.insert_place({**row, **extra})
    if saved is None:
        raise Taken()
    return _admin_place(saved)


def update_place(repo, place_id: str, body: dict, admin: dict) -> dict:
    old = repo.get_place(place_id)
    if not old:
        raise NotFound()
    row = clean_place(repo, body)
    row["translations"] = drop_changed_translations(old, row, PLACE_TEXT)
    saved = repo.update_place(place_id, {**row, "updated_at": _now(), "updated_by": admin["login_id"]})
    if saved is None:
        raise NotFound()
    return _admin_place(saved)


def delete_place(repo, place_id: str) -> None:
    # 이 장소를 쓰던 축제의 place_id 는 DB 가 비웁니다(on delete set null, 005_gotgan_travel.sql).
    if not repo.delete_place(place_id):
        raise NotFound()


# ── 특산물 (수정만: 사진 · 퀴즈 · 지도가 특산물 id 에 엮여 있어 추가 · 삭제는 막음) ──

SPECIALTY_SEARCH = ("name", "category", "region_id", "story")
SPECIALTY_FIELDS = ("id", "name", "category", "region_id", "season_months", "story", "history", "experiences")


def _admin_specialty(row: dict) -> dict:
    return {**{k: row.get(k) for k in SPECIALTY_FIELDS}, **_edited(row)}


def list_specialties(repo, q: str | None = None, cursor: str | None = None, limit: int | None = None) -> dict:
    found = [r for r in repo.list_specialties() if matches(r, q, SPECIALTY_SEARCH)]
    rows, next_cursor = paginate(found, cursor, limit)
    return {"items": [_admin_specialty(r) for r in rows], "next_cursor": next_cursor, "total": len(found)}


def clean_specialty(body: dict) -> dict:
    """특산물에서 고칠 수 있는 칸(소개 · 역사 · 제철 달)만 검사해 꺼냅니다."""
    return {
        "story": _text(body, "story", "한 줄 소개", max_len=300, required=True),
        "history": _text(body, "history", "역사", max_len=1000),
        "season_months": _months(body, "season_months", "제철 달"),
    }


def clean_experiences(old: dict, body: dict) -> list[dict]:
    """체험은 비용 · 기준일 · 확인한 곳만 고칩니다(이름 · 설명은 번역과 묶여 있어 그대로). 몸통에 없으면 지금 그대로."""
    current = old.get("experiences") or []
    given = body.get("experiences")
    if given is None:
        return current
    if not isinstance(given, list) or len(given) != len(current) or not all(isinstance(g, dict) for g in given):
        raise BadInput("체험은 지금 있는 체험마다 하나씩, 같은 차례로 보내 주세요.")
    out = []
    for n, (now, g) in enumerate(zip(current, given), start=1):
        price = g.get("price")
        if not isinstance(price, int) or isinstance(price, bool) or not 0 <= price <= 1_000_000:
            raise BadInput(f"{n}번째 체험 비용은 0~1,000,000 사이 정수(원)로 적어 주세요.")
        out.append({
            **now,
            "price": price,
            "checked_on": _day(g, "checked_on", f"{n}번째 체험의 자료 기준일", required=True),
            "source_url": _url(g, "source_url", f"{n}번째 체험의 확인한 곳"),
        })
    return out


def update_specialty(repo, specialty_id: str, body: dict, admin: dict) -> dict:
    old = repo.get_specialty(specialty_id)
    if not old:
        raise NotFound()
    row = clean_specialty(body)
    row["experiences"] = clean_experiences(old, body)
    row["translations"] = drop_changed_translations(old, row, ("story", "history"))
    saved = repo.update_specialty(specialty_id, {**row, "updated_at": _now(), "updated_by": admin["login_id"]})
    if saved is None:
        raise NotFound()
    return _admin_specialty(saved)


# ── 회원 관리 (목록 · 검색 · 삭제) ──
# 관리자 켜기 · 끄기는 SQL Editor 에서만(009_admin.sql). 삭제는 탈퇴와 같은 완전 삭제(members.erase).

MEMBER_SEARCH = ("login_id", "nickname")
MEMBER_FIELDS = ("id", "login_id", "nickname", "joined_at", "privacy_version", "privacy_agreed_at")


class SelfDelete(Exception):
    """관리 화면에서 나 자신을 지우려 함 (400)"""


class AdminTarget(Exception):
    """관리자를 지우려 함 (409)"""


def _member_key(row: dict) -> tuple[int, str]:
    """최근 가입한 회원부터: (-가입 시각 초, id)"""
    joined = datetime.fromisoformat(str(row["joined_at"]).replace("Z", "+00:00"))
    return (-int(joined.timestamp()), str(row["id"]))


def _admin_member(row: dict) -> dict:
    return {**{k: str(row[k]) if k.endswith("_at") else row.get(k) for k in MEMBER_FIELDS}, "is_admin": bool(row.get("is_admin"))}


def list_members(repo, q: str | None = None, cursor: str | None = None, limit: int | None = None) -> dict:
    found = [r for r in repo.list_members() if matches(r, q, MEMBER_SEARCH)]
    rows, next_cursor = paginate(found, cursor, limit, _member_key)
    return {"items": [_admin_member(r) for r in rows], "next_cursor": next_cursor, "total": len(found)}


def delete_member(repo, member_id: str, admin: dict) -> None:
    target = repo.get_member(member_id)
    if not target:
        raise NotFound()
    if target["id"] == admin["id"]:
        raise SelfDelete()
    if target.get("is_admin"):
        raise AdminTarget()
    members.erase(repo, target)
