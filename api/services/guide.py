"""특산물 학습 안내자(챗봇): DB 자료를 정리해 Gemini 에 넘기고, 답에 든 화면 동작을 검사합니다.

지어내지 않게 하는 세 겹:
  1) Gemini 에는 DB 의 지역 · 특산물 · 특산품 · 만나는 곳 자료만 주고, 없으면 "사이트에 정보가 없다"고 말하라고 지시합니다.
  2) 답은 정해진 JSON 모양(reply · level · actions)으로만 받습니다.
  3) 동작에 든 id 가 DB 에 없으면 버립니다(일정 짜기의 "AI 가 지어낸 장소는 버린다"와 같은 규칙).
퀴즈 문제는 화면(lib/quiz.ts)이 모호하지 않은 규칙으로 만들고, 여기서는 힌트와 해설만 맡깁니다.
대화는 저장하지 않습니다.
"""

import re
import time
from collections import deque
from datetime import datetime, timedelta, timezone

from services import gotgan
from services.gemini import LLMError

LANG_NAMES = {"ko": "한국어", "en": "English", "ja": "日本語", "zh": "简体中文"}
PLACE_KINDS = ["시장", "식당", "카페", "체험·전시"]
QUIZ_KINDS = ["environment", "nutrient", "season"]
ACTION_TYPES = ["select_region", "open_specialty", "open_place", "filter_places", "show_season", "start_quiz"]
MAX_ACTIONS = 4
MAX_TURNS = 12

# Gemini 에 주는 답의 모양 (Gemini 의 responseSchema: OpenAPI 의 일부)
RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "reply": {"type": "STRING"},
        "level": {"type": "STRING", "enum": ["easy", "deep"]},
        "actions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "type": {"type": "STRING", "enum": ACTION_TYPES},
                    "id": {"type": "STRING", "nullable": True},
                    "kind": {"type": "STRING", "nullable": True},
                    "car_free": {"type": "BOOLEAN", "nullable": True},
                    "month": {"type": "INTEGER", "nullable": True},
                    "specialty_id": {"type": "STRING", "nullable": True},
                    "quiz_kind": {"type": "STRING", "nullable": True},
                },
                "required": ["type"],
            },
        },
    },
    "required": ["reply", "level", "actions"],
}


class GuideUnavailable(Exception):
    """키가 없어 챗봇을 쓸 수 없음 (→ 503)"""


class DeviceRequired(Exception):
    """기기 번호도 본인 키도 없음 → 401 (무료로 쓸 수 없음)"""


class FreeUsedUp(Exception):
    """이 기기의 오늘 무료 횟수를 다 씀 → 402 (본인 키를 넣으면 계속 쓸 수 있음)"""


class FreeTotalUsedUp(Exception):
    """사이트 전체의 오늘 무료 상한이 참 → 402"""


class BadUserKey(Exception):
    """본인 키를 Gemini 가 받아 주지 않음(틀린 키 · 권한 없음) → 400"""


class UserKeyLimited(Exception):
    """본인 키의 Gemini 사용량이 다 참 → 429"""


class TooManyRequests(Exception):
    """짧은 시간에 너무 많이 부름 (→ 429)"""


# ── 자료 정리 ──


def _months(months: list[int]) -> str:
    return ",".join(str(m) for m in months) if months else "-"


SEASONS = [("봄(3·4·5월)", [3, 4, 5]), ("여름(6·7·8월)", [6, 7, 8]), ("가을(9·10·11월)", [9, 10, 11]), ("겨울(12·1·2월)", [12, 1, 2])]


def knowledge(regions: list[dict], places: list[dict]) -> str:
    """DB 자료를 Gemini 가 읽기 좋은 짧은 줄들로. 화면 동작에 쓸 id 를 함께 적습니다."""
    lines = ["[지역 REGION]"]
    for r in regions:
        lines.append(f"- region id={r['id']} | {r['name']} ({r.get('city', '')}) | {r.get('summary', '')}")
        for e in r.get("environment") or []:
            linked = f" (이 글이 말하는 특산물: {','.join(e['specialties'])})" if e.get("specialties") else ""
            lines.append(f"  · 자연환경[{e['factor']}] {e['text']}{linked}")
        for s in r.get("stories") or []:
            lines.append(f"  · 마을 이야기 「{s['title']}」 {s['text']}")
    lines.append("")
    lines.append("[특산물 SPECIALTY] (season=제철 달, 1~12 모두면 일 년 내내)")
    for r in regions:
        for s in r.get("specialties") or []:
            lines.append(
                f"- specialty id={s['id']} | {s['name']} | region={r['id']}({r['name']}) | 분류={s['category']} "
                f"| season={_months(s.get('season_months') or [])} | 맛·느낌={','.join(s.get('feel') or [])}"
            )
            lines.append(f"  · 소개: {s.get('story', '')}")
            lines.append(f"  · 제주의 생활·역사(전통적인 쓰임): {s.get('history', '')}")
            for n in s.get("nutrients") or []:
                lines.append(f"  · 성분(일반 정보): {n['name']} — {n['effect']}")
            for p in s.get("products") or []:
                lines.append(f"  · 특산품 「{p['name']}」 만드는 법: {p.get('description', '')} / 생활·역사: {p.get('history', '')}")
            for x in s.get("experiences") or []:
                lines.append(f"  · 체험 「{x['name']}」 {x.get('description', '')} (참고 비용 {x.get('price', 0)}원, {x.get('duration', '')})")
    lines.append("")
    # 계절로 물을 때 모델이 달을 잘못 세는 일(겨울 채소에 5~6월 마늘)이 실측에서 있어, 계절별 제철을 서버가 미리 셉니다.
    lines.append("[계절별 제철 SEASON] (위 season 으로 서버가 센 목록. 계절로 물으면 이 목록만 써)")
    for label, months in SEASONS:
        hits = [f"{s['name']}({s['category']})" for r in regions for s in r.get("specialties") or [] if set(months) & set(s.get("season_months") or [])]
        lines.append(f"- {label}: {', '.join(hits) if hits else '없음'}")
    lines.append("")
    lines.append("[만나는 곳 PLACE] (kind=시장·식당·카페·체험·전시, car_free=차 없이 다녀오기 쉬움)")
    for p in places:
        market = f" | 오일장 날 끝자리={','.join(str(d) for d in p['market_days'])}" if p.get("market_days") else ""
        lines.append(
            f"- place id={p['id']} | {p['name']} | kind={p['kind']} | {p.get('area', '')} "
            f"| 특산물={','.join(p.get('specialty_ids') or [])} | car_free={'yes' if p.get('car_free') else 'no'}"
            f" | 가는 법={','.join(p.get('modes') or [])}{market}"
        )
        lines.append(f"  · {p.get('description', '')} {p.get('how_to_get', '')}".rstrip())
    return "\n".join(lines)


# 장소 · 체험 안내에 붙이는 말. 모델에 한국어 문구만 주면 영어 답에도 한국어로 붙여서(2026-12-03 실측) 언어마다 정해 둡니다.
VISIT_NOTE = {
    "ko": "영업 시간 · 체험 일정은 바뀔 수 있으니 방문 전에 확인하세요.",
    "en": "Opening hours and experience schedules may change, so please check before you visit.",
    "ja": "営業時間・体験の日程は変わることがあるので、訪れる前に確認してください。",
    "zh": "营业时间和体验日程可能会变动，请在前往前确认。",
}


# 퀴즈를 낼 때의 답 글. 모델이 문제를 직접 지어 답에 쓰는 일이 실측에서 있어(2026-12-03), 문제는 화면(lib/quiz.ts)만 내도록 답 글을 정해 둡니다.
QUIZ_INTRO = {
    "ko": "한 문제 낼게요. 아래 보기에서 골라 보세요. 막히면 \"힌트 줘\"라고 말해 주세요.",
    "en": "Here's a question. Pick an answer below, and ask for a hint if you get stuck.",
    "ja": "1問出しますね。下の選択肢から選んでください。わからなければ「ヒントをちょうだい」と言ってください。",
    "zh": "出一道题。请从下面的选项中选择，想不出来可以说“给个提示”。",
}


# 고르기 전 힌트에 모델이 정답 낱말을 넣어 버리면(실측에서 있었음) 그 답 대신 쓰는 힌트: 오답 보기 하나를 지워 줍니다.
SAFE_HINT = {
    "ko": "힌트를 줄게요. 「{wrong}」 보기는 정답이 아니에요. 남은 보기 중에서 그 특산물이 자라는 곳의 모습을 떠올려 골라 보세요.",
    "en": "Here's a hint: \"{wrong}\" is not the answer. Think about the place where it grows and pick from the rest.",
    "ja": "ヒントです。選択肢のうち「{wrong}」は正解ではありません。育つ場所の様子を思い浮かべて、残りから選んでみてください。",
    "zh": "给个提示：选项中的“{wrong}”不是正确答案。想一想它生长的地方，再从剩下的选项里选。",
}


def safe_hint(quiz: dict, reply: str, lang: str) -> str:
    """아직 고르기 전인데 답에 정답 낱말이 있으면, 정답을 드러내지 않는 힌트로 바꿉니다."""
    answer = (quiz.get("answer") or "").strip()
    if not answer or answer not in reply:
        return reply
    wrong = next((o for o in quiz.get("options") or [] if o != answer and o not in reply), None) or next(
        (o for o in quiz.get("options") or [] if o != answer), "")
    return SAFE_HINT.get(lang, SAFE_HINT["ko"]).format(wrong=wrong)


# 모델이 안내를 조금 다르게 옮겨 써도("영업 시간과 …") 이미 붙인 것으로 보는 낱말(두 번 붙지 않게)
VISIT_MARK = {"ko": "방문 전", "en": "before you visit", "ja": "訪れる前", "zh": "前往前"}


def tidy_reply(text: str) -> str:
    """목록 줄바꿈을 빠뜨려 "…요.- 다음"처럼 붙어 온 답을 줄마다 나눕니다."""
    return re.sub(r"([.!?。！？])[ \t]*- (?=\S)", r"\1\n- ", text.strip())


def system_prompt(data: str, lang: str, level: str, month: int, quiz: dict | None) -> str:
    """지시문. 바뀌지 않는 지시와 자료를 앞에, 이번 요청의 상황(달 · 난이도 · 퀴즈)을 뒤에 둡니다."""
    rules = f"""너는 '제주 곳간' 학습 사이트의 특산물 학습 안내자야. 초등학생부터 어른까지 쓰는 교육용 사이트야.
목적: 제주 지역의 자연과 생활이 어떻게 특산물을 만들고, 그 재료가 전통 음식과 오늘의 특산품으로 이어지는지 배우게 돕기.

반드시 지킬 것:
1. 아래 [자료]에 있는 것만 말해. 사용자가 물은 것이 자료에 없을 때만(토양·기후·역사·생산 방식·숫자·장소·영업 정보) 지어내지 말고 "사이트에 정보가 없어요"라고 말해(답하는 언어로). 자료로 답할 수 있으면 이 말은 쓰지 마.
2. 성분은 자료의 일반 정보만 말하고 "치료·효능"처럼 과장하지 마. 성분을 말하면 "일반적인 영양 정보예요"를 덧붙여.
3. 장소나 체험을 안내하면 "{VISIT_NOTE.get(lang, VISIT_NOTE['ko'])}"를 그대로 덧붙여. 장소나 체험을 말하지 않은 답(설명 · 퀴즈 풀이 · 제철 목록)에는 붙이지 마.
4. 제주 특산물 학습과 관계없는 부탁은 짧게 거절하고 특산물 이야기로 돌아와.
5. 답은 {LANG_NAMES.get(lang, '한국어')}로. 꾸밈 기호(**, #, 표)는 쓰지 말고 줄바꿈과 '- ' 목록만 써.

하는 일과 화면 동작(actions, 최대 {MAX_ACTIONS}개, id 는 자료의 id 그대로):
- 조건(지역·계절·분류·취향)에 맞는 특산물 찾기: 맞는 것을 짧게 추려 말하고, 가장 알맞은 하나를 open_specialty 로 열어. 지역 이야기면 select_region.
  "해산물"은 분류=수산물, "채소"는 분류=채소처럼 자료의 분류로 판단해. 계절(봄·여름·가을·겨울)을 물으면 [계절별 제철 SEASON] 그 계절 줄에 있는 것만 말해. 그 줄에 없는 특산물을 넣으면 틀린 답이야.
- 재료가 음식·상품이 되는 과정: 지역 → 재료 → 전통적인 쓰임(생활·역사) → 오늘의 특산품 순서로 설명하고, 그 특산물을 open_specialty.
- 두 특산물·지역 비교: 지역 / 제철 / 분류 / 사이트에 등록된 활용(특산품) 기준으로 짧게. 자료에 없는 항목은 "사이트에 정보가 없어요". 필요하면 둘 중 하나를 open_specialty.
- 퀴즈: 문제는 네가 만들지 마. 사용자가 퀴즈를 원하면 "한 문제 낼게요" 정도로 짧게 말하고 start_quiz 동작만 넣어(특정 특산물이면 specialty_id, 종류를 말하면 quiz_kind = environment(자연환경) / nutrient(성분) / season(제철)).
  [지금 풀고 있는 퀴즈]가 있으면 start_quiz 를 넣지 마(문제는 이미 화면에 있어). 아직 고르기 전(chosen 없음)에는 정답을 말하지 말고 힌트만 줘. 힌트에는 정답 낱말을 쓰지 말고, 정답이 아닌 보기를 하나 지워 주거나 풀이의 다른 실마리(계절 · 생김새 · 쓰임)를 말해. 고른 뒤나 "왜 정답이야?"에는 풀이 글을 바탕으로 짧게 설명해.
  틀렸어도 벌점처럼 느껴지지 않게 다독이고, 관련 특산물을 open_specialty 로 열어.
- 제철과 장소: "이번 달"은 {month}월. 제철 목록을 말하고 show_season(month). 특산물을 만날 곳은 자료의 place 중 그 특산물 id 가 든 곳을 말하고 open_place.
  "차 없이"면 car_free=yes 인 곳만, 종류(시장 등)를 말하면 filter_places(kind, car_free). 사용자가 차 없이 · 버스로 · 걸어서를 말하면 filter_places 의 car_free 는 반드시 true.
- 난이도: 지금 난이도는 {'쉬운 설명(easy)' if level == 'easy' else '조금 더 자세한 설명(deep)'}야.
  easy = 초등학생도 알아듣는 쉬운 말, 3~5문장. deep = 까닭과 연결을 조금 더, 6~9문장. 사용자가 "쉽게"를 말하면 level=easy, "자세히"를 말하면 level=deep 으로 바꿔 답해. 아니면 지금 난이도 그대로.
- 특산물 하나를 중심으로 답하면 그 특산물을 open_specialty, 지역을 중심으로 답하면 select_region 을 넣어(사용자가 화면에서 바로 보도록).
- "보여 줄게요 · 열어 볼게요"처럼 말했다면 그 동작(select_region / open_specialty / open_place …)을 꼭 actions 에 넣어.
- 동작이 필요 없으면 actions 는 빈 목록."""
    parts = [rules, "", "[자료]", data, "", f"[지금 상황] 이번 달={month}월, 난이도={level}"]
    if quiz:
        chosen = quiz.get("chosen")
        parts.append(
            "[지금 풀고 있는 퀴즈] "
            f"문제: {quiz.get('question', '')} / 보기: {', '.join(quiz.get('options') or [])} / 정답: {quiz.get('answer', '')} "
            f"/ 풀이: {quiz.get('explain', '') or '(풀이 글 없음)'} / 특산물: {quiz.get('specialty_id') or '-'} "
            f"/ 사용자가 고른 것: {chosen if chosen else '(아직 고르지 않음 — 정답을 말하지 말 것)'}"
        )
    return "\n".join(parts)


# ── 동작 검사 ──


def clean_actions(raw, region_ids: set[str], specialty_ids: set[str], place_ids: set[str]) -> list[dict]:
    """Gemini 가 준 동작 중 모양이 맞고 id 가 DB 에 있는 것만, 겹치지 않게 최대 MAX_ACTIONS 개."""
    out: list[dict] = []
    seen: set[tuple] = set()
    for a in raw if isinstance(raw, list) else []:
        if not isinstance(a, dict):
            continue
        t = a.get("type")
        action: dict | None = None
        if t == "select_region" and a.get("id") in region_ids:
            action = {"type": t, "id": a["id"]}
        elif t == "open_specialty" and a.get("id") in specialty_ids:
            action = {"type": t, "id": a["id"]}
        elif t == "open_place" and a.get("id") in place_ids:
            action = {"type": t, "id": a["id"]}
        elif t == "filter_places":
            kind = a.get("kind") if a.get("kind") in PLACE_KINDS else None
            action = {"type": t, "kind": kind, "car_free": a.get("car_free") is True}
        elif t == "show_season" and isinstance(a.get("month"), int) and 1 <= a["month"] <= 12:
            action = {"type": t, "month": a["month"]}
        elif t == "start_quiz":
            sid = a.get("specialty_id") if a.get("specialty_id") in specialty_ids else None
            kind = a.get("quiz_kind") if a.get("quiz_kind") in QUIZ_KINDS else None
            action = {"type": t, "specialty_id": sid, "quiz_kind": kind}
        if action is None:
            continue
        key = tuple(sorted(action.items()))
        if key in seen:
            continue
        seen.add(key)
        out.append(action)
        if len(out) >= MAX_ACTIONS:
            break
    return out


# ── 횟수 제한 ──


class RateLimiter:
    """한 주소(IP)가 window 초 안에 limit 번까지만. 공개 주소라 키 비용이 새지 않게 하는 최소한의 막이입니다.

    서버 인스턴스마다 따로 세므로(Vercel) 정확한 제한은 아니고, 연달아 누르는 것을 막는 정도입니다.
    """

    def __init__(self, limit: int = 20, window: float = 300.0, clock=time.monotonic):
        self.limit = limit
        self.window = window
        self.clock = clock
        self.hits: dict[str, deque] = {}

    def check(self, key: str) -> None:
        now = self.clock()
        q = self.hits.setdefault(key, deque())
        while q and now - q[0] > self.window:
            q.popleft()
        if len(q) >= self.limit:
            raise TooManyRequests()
        q.append(now)
        if len(self.hits) > 5000:  # 오래 켜진 인스턴스에서 기록이 끝없이 늘지 않게
            self.hits = {k: v for k, v in self.hits.items() if v and now - v[-1] <= self.window}


limiter = RateLimiter()

# 사용자가 "차 없이"를 말했는데 모델이 car_free 를 빠뜨리는 일이 실측에서 있었습니다(2026-12-03). 말에 이 낱말이 있으면 서버가 맞춰 줍니다.
CAR_FREE_WORDS = ("차 없이", "차없이", "뚜벅이", "대중교통", "without a car", "no car", "by bus", "public transport", "車なし", "車なしで", "不开车", "没有车", "公共交通")


def asks_car_free(text: str) -> bool:
    low = text.lower()
    return any(w in low for w in CAR_FREE_WORDS)


def this_month_kst() -> int:
    return (datetime.now(timezone.utc) + timedelta(hours=9)).month


# ── 한 번의 대화 ──


def chat(repo, llm, request: dict, lang: str, client_key: str) -> dict:
    """request: {messages, level, month, quiz}. llm 이 None 이면 GuideUnavailable."""
    if llm is None:
        raise GuideUnavailable()
    limiter.check(client_key)

    regions = gotgan.regions_with_specialties(repo, lang=lang)
    places = gotgan.list_places(repo, lang=lang)
    level = request.get("level") or "easy"
    month = request.get("month") or this_month_kst()
    system = system_prompt(knowledge(regions, places), lang, level, month, request.get("quiz"))
    messages = (request.get("messages") or [])[-MAX_TURNS:]
    turns = [{"role": "model" if m["role"] == "assistant" else "user", "text": m["text"]} for m in messages]

    out = llm.generate_json(system, turns, RESPONSE_SCHEMA)
    reply = out.get("reply") if isinstance(out.get("reply"), str) else ""
    if not reply.strip():
        raise LLMError("빈 답")
    new_level = out.get("level") if out.get("level") in ("easy", "deep") else level
    actions = clean_actions(
        out.get("actions"),
        {r["id"] for r in regions},
        {s["id"] for r in regions for s in r.get("specialties") or []},
        {p["id"] for p in places},
    )
    # 퀴즈를 푸는 중(아직 고르기 전)에는 문제가 이미 화면에 있으므로 새 문제를 또 내지 않습니다(힌트 요청에 start_quiz 가 붙는 일이 실측에서 있었음).
    quiz = request.get("quiz")
    if quiz and not quiz.get("chosen"):
        actions = [a for a in actions if a["type"] != "start_quiz"]
        reply = safe_hint(quiz, reply, lang)
    # 목록으로 답하면서 동작을 빠뜨리는 일이 실측에서 잦아(겨울 채소 · 해산물), 동작이 없으면 답에 이름이 나온 특산물을 나온 순서대로 엽니다.
    if not actions:
        names = {s["name"]: s["id"] for r in regions for s in r.get("specialties") or [] if s.get("name")}
        found = sorted((reply.find(n), sid) for n, sid in names.items() if n in reply)
        actions = [{"type": "open_specialty", "id": sid} for _, sid in found][:MAX_ACTIONS]
    if any(a["type"] == "start_quiz" for a in actions):
        reply = QUIZ_INTRO.get(lang, QUIZ_INTRO["ko"])
    # 장소를 보여 주는데 "방문 전에 확인" 안내를 빠뜨렸으면 서버가 붙입니다(모델마다 빠뜨리는 일이 실측에서 있었음).
    note = VISIT_NOTE.get(lang, VISIT_NOTE["ko"])
    if any(a["type"] in ("open_place", "filter_places") for a in actions) and VISIT_MARK.get(lang, VISIT_MARK["ko"]) not in reply:
        reply = f"{reply.rstrip()}\n{note}"
    last_user = next((m["text"] for m in reversed(messages) if m["role"] == "user"), "")
    if asks_car_free(last_user):
        actions = [{**a, "car_free": True} if a["type"] == "filter_places" else a for a in actions]
    return {"reply": tidy_reply(reply), "level": new_level, "actions": actions}


# ── 누구의 키로 답할지 (기기마다 하루 무료 횟수 · 본인 키) ──

FREE_PER_DAY = 3  # 기기마다 한국 날짜 하루 3번, 서버 키로 답한 것만 셉니다

# 같은 IP 전체의 느슨한 막이. 기기 번호는 바꿔 가며 보낼 수 있어서 IP 로도 한 번 더 막습니다(학교처럼 여럿이 함께 쓰는 것을 생각해 넉넉히).
ip_limiter = RateLimiter(limit=120, window=300)


def today_kst() -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=9)).date().isoformat()


def usage(repo, device: str | None) -> dict:
    used = min(repo.guide_uses(device, today_kst()), FREE_PER_DAY) if device else FREE_PER_DAY
    return {"limit": FREE_PER_DAY, "used": used, "left": FREE_PER_DAY - used}


def answer(repo, server_llm, user_llm, device: str | None, request: dict, lang: str, ip: str, total: int) -> dict:
    """본인 키가 있으면 그 키로(횟수를 세지 않음), 없으면 서버 키로 기기마다 하루 FREE_PER_DAY 번(사이트 전체 total 번까지).

    본인 키는 이번 요청에만 쓰고 저장 · 기록하지 않습니다. 너무 빠른 요청은 기기마다, 그리고 IP 마다 넉넉하게 한 번 더 막습니다.
    """
    ip_limiter.check(f"ip:{ip}")
    client_key = f"dev:{device}" if device else f"ip:{ip}"
    if user_llm is not None:
        try:
            return chat(repo, user_llm, request, lang, client_key)
        except LLMError as e:
            if e.status in (400, 401, 403):
                raise BadUserKey() from None  # 원래 오류에는 키가 없지만, 혹시 몰라 이어 붙이지 않습니다
            if e.status == 429:
                raise UserKeyLimited() from None
            raise
    if not device:
        raise DeviceRequired()
    if server_llm is None:
        raise GuideUnavailable()
    day = today_kst()
    taken = repo.take_guide_use(device, day, FREE_PER_DAY, total)
    if taken == "device":
        raise FreeUsedUp()
    if taken != "ok":
        raise FreeTotalUsedUp()
    try:
        return chat(repo, server_llm, request, lang, client_key)
    except Exception:
        repo.give_back_guide_use(device, day)  # 답을 받지 못하면(빠름 · 실패) 세지 않습니다
        raise
