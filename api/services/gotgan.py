"""제주 곳간: DB 에서 꺼낸 줄들을 화면이 쓰기 좋은 모양으로 엮습니다.

DB 는 지역과 특산물을 따로 담고 있지만, 화면은 "지역 안의 특산물"로 한 번에 받는 편이 편합니다.
그 엮는 일을 주소(routers) 대신 여기서 해서, 주소 파일은 받아 넘기기만 하게 둡니다.

언어: 각 줄의 `translations` 칸(jsonb)에 {"en": {...}, "ja": {...}, "zh": {...}} 로 번역이 있습니다.
요청한 언어의 글을 원래(한국어) 칸 위에 덮어씁니다. 번역이 없는 글은 한국어 그대로 둡니다.
id · 분류 · 숫자처럼 글이 아닌 칸은 절대 덮지 않습니다(화면의 거르기·지도 계산이 깨지지 않게).
"""

from typing import Literal

Lang = Literal["ko", "en", "ja", "zh"]
DEFAULT_LANG: Lang = "ko"


def _translation(row: dict, lang: str) -> dict:
    """이 줄의 그 언어 번역 묶음. 한국어이거나 번역이 없으면 빈 묶음."""
    if lang == DEFAULT_LANG:
        return {}
    return (row.get("translations") or {}).get(lang) or {}


def _without_translations(row: dict) -> dict:
    return {k: v for k, v in row.items() if k != "translations"}


def _pick(base: dict, tr: dict, fields: tuple[str, ...]) -> dict:
    """base 를 복사하고, tr 에 있는 글 칸만 덮어씁니다."""
    out = dict(base)
    for field in fields:
        if tr.get(field):
            out[field] = tr[field]
    return out


def _merge_list(items: list[dict], tr_items, fields: tuple[str, ...]) -> list[dict]:
    """목록(성분·체험)은 차례대로 짝지어 덮습니다. 개수가 다르면 잘못 짝지을 수 있어 번역을 쓰지 않습니다."""
    if not isinstance(tr_items, list) or len(tr_items) != len(items):
        return items
    return [_pick(item, tr, fields) for item, tr in zip(items, tr_items)]


def localize_region(row: dict, lang: str) -> dict:
    tr = _translation(row, lang)
    out = _pick(_without_translations(row), tr, ("name", "city", "summary"))
    # 까닭의 factor(바람·흙…)는 화면이 그림을 고르는 값이라 그대로 두고 설명만 바꿉니다.
    out["environment"] = _merge_list(row.get("environment") or [], tr.get("environment"), ("text",))
    out["stories"] = _merge_list(row.get("stories") or [], tr.get("stories"), ("title", "text"))
    return out


def localize_specialty(row: dict, lang: str) -> dict:
    tr = _translation(row, lang)
    out = _pick(_without_translations(row), tr, ("name", "story", "history"))
    if isinstance(tr.get("feel"), list) and tr["feel"]:
        out["feel"] = tr["feel"]
    out["nutrients"] = _merge_list(row.get("nutrients") or [], tr.get("nutrients"), ("name", "effect"))
    # 특산품은 id 로 짝짓습니다(차례가 바뀌어도 맞게).
    tr_products = tr.get("products") or {}
    out["products"] = [
        {
            **_pick(p, tr_products.get(p.get("id")) or {}, ("name", "description", "history")),
            "nutrients": _merge_list(p.get("nutrients") or [], (tr_products.get(p.get("id")) or {}).get("nutrients"), ("name", "effect")),
        }
        for p in row.get("products") or []
    ]
    # 체험의 가격은 숫자라 그대로, 이름 · 시간 · 설명만 바꿉니다.
    out["experiences"] = _merge_list(row.get("experiences") or [], tr.get("experiences"), ("name", "duration", "description"))
    return out


def localize_place(row: dict, lang: str) -> dict:
    # 갈 수 있는 방법(modes) · 올레 번호 · 장날은 값이라 그대로, 안내 글만 바꿉니다.
    return _pick(_without_translations(row), _translation(row, lang), ("name", "area", "description", "how_to_get", "walk_tip"))


def localize_event(row: dict, lang: str) -> dict:
    # 달 · 날짜 · 링크 · 확인한 날은 그대로, 글만 바꿉니다.
    return _pick(_without_translations(row), _translation(row, lang), ("name", "venue", "summary", "experience", "schedule"))


def regions_with_specialties(repo, lang: str = DEFAULT_LANG) -> list[dict]:
    """지역마다 그 지역의 특산물을 붙여 돌려줍니다. (DB 를 두 번만 부릅니다)"""
    regions = repo.list_regions()
    specialties = repo.list_specialties()
    by_region: dict[str, list[dict]] = {}
    for specialty in specialties:
        by_region.setdefault(specialty["region_id"], []).append(localize_specialty(specialty, lang))
    return [{**localize_region(region, lang), "specialties": by_region.get(region["id"], [])} for region in regions]


def list_specialties(repo, category: str | None = None, month: int | None = None, lang: str = DEFAULT_LANG) -> list[dict]:
    return [localize_specialty(s, lang) for s in repo.list_specialties(category=category, month=month)]


def get_specialty(repo, specialty_id: str, lang: str = DEFAULT_LANG) -> dict | None:
    row = repo.get_specialty(specialty_id)
    return localize_specialty(row, lang) if row else None


def to_place(row: dict) -> dict:
    """DB 의 지도 자리 두 칸(map_angle, map_distance)을 화면이 쓰던 at: [각도, 거리] 하나로 합칩니다."""
    place = {k: v for k, v in row.items() if k not in ("map_angle", "map_distance")}
    place["at"] = [row["map_angle"], row["map_distance"]]
    place["checked_on"] = _iso_date(row.get("checked_on"))
    return place


def list_places(repo, specialty_id: str | None = None, lang: str = DEFAULT_LANG) -> list[dict]:
    return [to_place(localize_place(row, lang)) for row in repo.list_places(specialty_id=specialty_id)]


def _iso_date(value) -> str | None:
    """DB 의 날짜를 'YYYY-MM-DD' 글자로. (Supabase 는 글자로, 다른 DB 연결은 date 로 줄 수 있어 둘 다 받습니다)"""
    if value is None:
        return None
    return value.isoformat() if hasattr(value, "isoformat") else str(value)[:10]


def to_event(row: dict) -> dict:
    event = {k: v for k, v in row.items() if k != "sort_order"}
    for key in ("last_start", "last_end", "checked_on"):
        event[key] = _iso_date(row.get(key))
    return event


def list_events(repo, month: int | None = None, lang: str = DEFAULT_LANG) -> list[dict]:
    return [to_event(localize_event(row, lang)) for row in repo.list_events(month=month)]
