"""관리자 AI 도우미: 관리자가 말로 시킨 일을 Gemini 가 "바꿀 내용 제안"으로 만듭니다. (docs/api.md "POST /admin/assist")

여기서는 DB 를 바꾸지 않습니다. 제안마다 services/admin.py 의 검사를 미리 돌려
적용할 몸통(body) · 바뀌는 칸(changed) · 문제(problem)를 붙여 돌려주고,
관리자가 화면에서 **적용**을 누르면 그때 기존 관리 주소(POST · PUT · DELETE /admin/...)가 다시 검사하고 저장합니다.
"""

import json
from datetime import datetime, timedelta, timezone

from services import admin
from services.admin import BadInput

MAX_CHANGES = 10
MAX_MESSAGE = 1000
KINDS = ("events", "places", "specialties")
OPS = ("create", "update", "delete")

# Gemini 가 지킬 답 모양. 칸 이름이 종류마다 달라 fields_json(JSON 글자)으로 받고 서버가 풉니다.
SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "reply": {"type": "STRING"},
        "changes": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "op": {"type": "STRING", "enum": list(OPS)},
                    "kind": {"type": "STRING", "enum": list(KINDS)},
                    "id": {"type": "STRING"},
                    "fields_json": {"type": "STRING"},
                    "reason": {"type": "STRING"},
                },
                "required": ["op", "kind", "id", "reason"],
            },
        },
    },
    "required": ["reply", "changes"],
}

FIELDS_HELP = """축제(events) 칸:
- name 축제 이름(1~60자), months 열리는 달 목록(1~12), region_id 지역 id(아래 목록), place_id 만날 곳 id 또는 null
- venue 열리는 곳, summary 소개(300자까지), specialty_ids 주제 특산물 id 목록(아래 목록에 있는 것만, 없으면 [])
- has_experience 체험 있음(true/false), experience 체험 내용, schedule 열리는 때 글(예: "해마다 4월 말, 이틀쯤")
- last_start · last_end 가장 최근 회차의 시작 · 끝 날(YYYY-MM-DD 또는 null), official_url · source_url (http(s):// 또는 ""), checked_on 확인한 날(YYYY-MM-DD)
만날 곳(places) 칸:
- name, kind("시장" · "식당" · "카페" · "체험·전시" 중 하나), area 동네(예: "제주시 일도1동"), description 소개
- specialty_ids 만날 수 있는 특산물 id 목록(하나 이상), modes 가는 방법 목록("버스" · "도보" · "배" · "차"), car_free 차 없이 갈 수 있음
- how_to_get 가는 길, walk_tip 걸어서 이어 가기, olle 올레 코스 목록(예: ["1", "1-1"]), market_days 오일장 날의 끝자리 목록(0~9), map_url 카카오맵 링크, checked_on 자료 기준일(YYYY-MM-DD), source_url 확인한 곳(http(s):// 또는 "")
- map_angle 그린 지도 위 각도(정수 0~359, 한라산에서 본 방향: 0 동쪽 · 90 남쪽 · 180 서쪽 · 270 북쪽), map_distance 거리(0 가운데 ~ 1 해안, 섬은 1.1 쯤)
특산물(specialties): 추가 · 삭제는 할 수 없고, update 로 story 한 줄 소개(1~300자) · history 역사(1000자까지) · season_months 제철 달 목록만 고칠 수 있음"""


def today_kst() -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=9)).date().isoformat()


def _plain(row: dict) -> dict:
    """제안을 만들고 비교할 때 쓰는 칸만(고친 기록 칸은 뺌)."""
    return {k: v for k, v in row.items() if k not in ("updated_at", "updated_by")}


def current_data(repo) -> dict:
    """AI 에게 넘길 지금 자료(한국어 원문)."""
    return {
        "regions": [{"id": r["id"], "name": r["name"]} for r in repo.list_regions()],
        "events": [_plain(admin._admin_event(r)) for r in repo.list_events()],
        "places": [_plain(admin._admin_place(r)) for r in repo.list_places()],
        "specialties": [_plain(admin._admin_specialty(r)) for r in repo.list_specialties()],
    }


def system_prompt(data: dict, today: str) -> str:
    return f"""너는 "제주 곳간"(제주 특산물 학습 사이트)의 관리자를 돕는 도우미야. 오늘은 {today} (한국 시간).
관리자의 요청을 축제(events) · 만날 곳(places) · 특산물(specialties) 자료를 바꾸는 "제안"으로 바꿔.
너는 직접 바꾸지 않아. 관리자가 제안을 하나씩 확인하고 적용을 눌러야 바뀌어.

규칙:
1. 관리자가 말하지 않은 사실(날짜 · 주소 · 링크 · 전화 · 가격 · 횟수)은 지어내지 마. 모르면 그 칸을 비우거나(""/null) 그대로 두고, reply 에 "확인이 필요해요"라고 적어.
2. update 는 바뀌는 칸만 fields_json 에 넣어(예: {{"last_start": "2027-04-24"}}). id 는 아래 자료에 있는 것만.
3. create 는 필요한 칸을 모두 fields_json 에 넣고, id 는 영문 소문자 · 숫자 · - 3~40자로 새로 지어(예: "gujwa-carrot-festival"). 이미 있는 id 는 안 돼.
   새 만날 곳의 지도 자리(map_angle · map_distance)는 같은 동네의 기존 장소를 보고 비슷하게 어림해.
4. delete 는 관리자가 분명히 지우라고 할 때만. 특산물은 추가 · 삭제하지 마.
5. "정리해 줘"는 글을 다듬는 것(맞춤법 · 띄어쓰기 · 중복 · 너무 긴 문장). 뜻과 사실은 바꾸지 마.
6. 바꿀 것이 없거나 질문이면 changes 는 빈 목록, reply 로 답해.
7. 한 번에 제안은 {MAX_CHANGES}개까지. reply 는 한국어 2~4문장, 무엇을 제안했는지와 확인할 점.
8. fields_json 은 JSON 객체 글자(큰따옴표). 글은 한국어로만(번역은 서버가 따로 다룸).

{FIELDS_HELP}

지금 자료(JSON):
{json.dumps(data, ensure_ascii=False, separators=(",", ":"))}"""


def _fields(raw: object) -> dict:
    if raw in (None, ""):
        return {}
    try:
        value = json.loads(raw) if isinstance(raw, str) else raw
    except ValueError:
        raise BadInput("AI 가 준 칸을 읽지 못했어요. 다시 시켜 주세요.")
    if not isinstance(value, dict):
        raise BadInput("AI 가 준 칸의 모양이 틀렸어요. 다시 시켜 주세요.")
    return {k: v for k, v in value.items() if k not in ("id", "updated_at", "updated_by", "translations", "sort_order")}


def _diff(before: dict, after: dict, keys) -> list[dict]:
    out = []
    for k in keys:
        b, a = before.get(k), after.get(k)
        if b != a and not (b in (None, "", []) and a in (None, "", [])):
            out.append({"field": k, "before": b, "after": a})
    return out


def _get(repo, kind: str, row_id: str) -> dict | None:
    if kind == "events":
        row = repo.get_event(row_id)
        return _plain(admin._admin_event(row)) if row else None
    if kind == "places":
        row = repo.get_place(row_id)
        return _plain(admin._admin_place(row)) if row else None
    row = repo.get_specialty(row_id)
    return _plain(admin._admin_specialty(row)) if row else None


def _check(repo, kind: str, body: dict) -> None:
    if kind == "events":
        admin.clean_event(repo, body)
    elif kind == "places":
        admin.clean_place(repo, body)
    else:
        admin.clean_specialty(body)


def review(repo, raw: dict, today: str) -> dict:
    """AI 제안 하나를 서버 규칙으로 미리 검사해 화면에 보일 모양으로 만듭니다. 문제가 있으면 problem 에 적습니다."""
    op, kind = raw.get("op"), raw.get("kind")
    row_id = str(raw.get("id") or "").strip().lower()
    out = {"op": op, "kind": kind, "id": row_id, "name": "", "reason": str(raw.get("reason") or "")[:300], "body": None, "changed": [], "problem": ""}
    try:
        if op not in OPS or kind not in KINDS:
            raise BadInput("알 수 없는 제안이에요.")
        fields = _fields(raw.get("fields_json"))
        old = _get(repo, kind, row_id) if row_id else None
        if op == "create":
            if kind == "specialties":
                raise BadInput("특산물은 추가할 수 없어요(사진 · 퀴즈 · 지도가 특산물에 묶여 있음).")
            if not admin.ID.fullmatch(row_id):
                raise BadInput("id 는 영문 소문자 · 숫자 · - 로 3~40자여야 해요.")
            if old:
                raise BadInput(f"이미 있는 id 예요: {row_id}")
            if kind in ("events", "places") and not fields.get("checked_on"):
                fields["checked_on"] = today
            out["name"] = str(fields.get("name") or "")
            out["body"] = {"id": row_id, **fields}
            out["changed"] = _diff({}, fields, fields.keys())
            _check(repo, kind, out["body"])
        elif op == "update":
            if not old:
                raise BadInput(f"없는 id 예요: {row_id}")
            out["name"] = str(old.get("name") or "")
            if kind == "specialties":
                extra = set(fields) - {"story", "history", "season_months"}
                if extra:
                    raise BadInput("특산물은 소개 · 역사 · 제철 달만 고칠 수 있어요.")
                base = {k: old.get(k) for k in ("story", "history", "season_months")}
            else:
                base = {k: v for k, v in old.items() if k != "id"}
            merged = {**base, **fields}
            out["body"] = merged
            out["changed"] = _diff(base, merged, merged.keys())
            if not out["changed"]:
                raise BadInput("바뀌는 칸이 없어요.")
            _check(repo, kind, merged)
        else:  # delete
            if kind == "specialties":
                raise BadInput("특산물은 지울 수 없어요(사진 · 퀴즈 · 지도가 특산물에 묶여 있음).")
            if not old:
                raise BadInput(f"없는 id 예요: {row_id}")
            out["name"] = str(old.get("name") or "")
    except BadInput as e:
        out["problem"] = str(e)
    return out


def propose(repo, llm, message: str, today: str | None = None) -> dict:
    """관리자의 말 → {reply, changes}. llm 이 None 이면 호출하는 쪽이 503 으로 바꿉니다."""
    text = (message or "").strip()
    if not text:
        raise BadInput("AI 에게 시킬 일을 적어 주세요.")
    if len(text) > MAX_MESSAGE:
        raise BadInput(f"시킬 일은 {MAX_MESSAGE}자까지 적을 수 있어요.")
    day = today or today_kst()
    answer = llm.generate_json(system_prompt(current_data(repo), day), [{"role": "user", "text": text}], SCHEMA, max_tokens=8192)
    raws = answer.get("changes") if isinstance(answer.get("changes"), list) else []
    changes = [review(repo, r, day) for r in raws[:MAX_CHANGES] if isinstance(r, dict)]
    reply = str(answer.get("reply") or "").strip()[:1000] or "제안을 만들었어요. 하나씩 확인해 주세요."
    return {"reply": reply, "changes": changes}
