"""Gemini 를 부르는 아주 작은 연결. (새 패키지 없이 이미 쓰는 httpx 로 REST 를 부릅니다)

키는 config(settings) 에서만 읽고, 여기서 받은 글을 그대로 기록에 남기지 않습니다.
테스트는 진짜 Gemini 를 부르지 않도록 deps.get_llm 을 가짜로 바꿔 끼웁니다.
"""

import json
import logging
import time

import httpx

log = logging.getLogger("gemini")

# Gemini 가 잠깐 바쁠 때 오는 응답(2026-12-04 실측: 3.5-flash-lite 가 16번 중 5번 503 UNAVAILABLE). 다시 물으면 대개 답합니다.
TRANSIENT = {500, 502, 503, 504}
# 다시 묻기 전 쉬는 시간(초): 같은 모델로 한 번, 그다음 예비 모델로 한 번
RETRY_PAUSES = (0.5, 1.0)
# 한 요청에 Gemini 를 기다리는 전체 시간(초). 다시 묻기까지 합쳐 이 안에서 끝냅니다(서버 함수 시간 안에 들게).
BUDGET = 22.0
sleep = time.sleep  # 테스트는 기다리지 않게 바꿔 끼웁니다

API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def thinking_config(model: str) -> dict:
    """생각하는 단계를 가장 짧게. 2.x 는 thinkingBudget 0, 3.x 부터는 thinkingLevel 로 정합니다
    (3.x 에 thinkingBudget 0 을 보내면 400 이 나거나 무시되어 답이 20초 넘게 걸렸습니다, 2026-12-03 실측)."""
    if model.startswith("gemini-2"):
        return {"thinkingBudget": 0}
    return {"thinkingLevel": "minimal"}


class LLMError(Exception):
    """Gemini 가 답하지 못했거나 답이 약속한 모양(JSON)이 아닐 때. status: Gemini 의 응답 번호(있으면)"""

    def __init__(self, message: str, status: int | None = None, transient: bool = False):
        super().__init__(message)
        self.status = status
        # 잠깐의 실패(바쁨 · 연결 끊김)라 다시 물어볼 만한지
        self.transient = transient or status in TRANSIENT


class GeminiClient:
    def __init__(self, api_key: str, model: str, timeout: float = 25.0, fallback_model: str = "", budget: float = BUDGET):
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        # 같은 모델이 두 번 바쁘면 마지막으로 물어볼 예비 모델(없으면 같은 모델로 두 번만)
        self.fallback_model = fallback_model if fallback_model and fallback_model != model else ""
        self.budget = budget

    def generate_json(self, system: str, turns: list[dict], schema: dict, max_tokens: int = 2048) -> dict:
        """system: 지시와 자료, turns: [{"role": "user"|"model", "text": ...}], schema: 답의 JSON 모양, max_tokens: 답의 최대 길이.

        답은 schema 모양의 dict 로 돌려줍니다. 실패하면 LLMError.
        Gemini 가 잠깐 바쁘면(500 · 502 · 503 · 504, 연결 끊김) 같은 모델로 한 번 더, 그래도 안 되면 예비 모델로 한 번 더 묻습니다.
        키 · 한도 · 요청 오류(400 · 401 · 403 · 404 · 429)와 시간 초과는 다시 묻지 않습니다.
        """
        plan = [self.model, self.model] + ([self.fallback_model] if self.fallback_model else [])
        start = time.monotonic()
        last: LLMError | None = None
        for i, model in enumerate(plan):
            if i:
                pause = RETRY_PAUSES[min(i - 1, len(RETRY_PAUSES) - 1)]
                left = self.budget - (time.monotonic() - start) - pause
                if left < 5:  # 다시 물어도 답을 기다릴 시간이 모자라면 그만
                    break
                log.warning("Gemini 다시 묻기 %d (%s → %s)", i, last, model)
                sleep(pause)
            left = self.budget - (time.monotonic() - start)
            try:
                return self._once(model, system, turns, schema, min(self.timeout, left), max_tokens)
            except LLMError as e:
                if not e.transient:
                    raise
                last = e
        assert last is not None
        raise last

    def _once(self, model: str, system: str, turns: list[dict], schema: dict, timeout: float, max_tokens: int = 2048) -> dict:
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": t["role"], "parts": [{"text": t["text"]}]} for t in turns],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": schema,
                "temperature": 0.4,
                "maxOutputTokens": max_tokens,  # 챗봇은 2048, 관리자 AI(여러 줄 제안)는 더 길게
                # 생각하는 단계를 줄이면 답이 빨라 Vercel 함수 시간 안에 듭니다(자료를 함께 넘기므로 깊은 추론은 덜 필요).
                "thinkingConfig": thinking_config(model),
            },
        }
        try:
            res = httpx.post(
                API.format(model=model),
                headers={"x-goog-api-key": self.api_key, "Content-Type": "application/json"},
                json=body,
                timeout=timeout,
            )
        except httpx.TimeoutException as e:  # 시간을 다 썼으므로 다시 묻지 않습니다
            raise LLMError(f"연결 실패: {type(e).__name__}") from e
        except httpx.HTTPError as e:  # 연결 끊김 등은 다시 물어볼 만함
            raise LLMError(f"연결 실패: {type(e).__name__}", transient=True) from e
        if res.status_code != 200:
            # 기록에는 상태 번호와 이유 낱말(예: RESOURCE_EXHAUSTED)만 남깁니다(받은 글 · 키는 남기지 않음).
            try:
                reason = res.json().get("error", {}).get("status", "")
            except ValueError:
                reason = ""
            raise LLMError(f"Gemini 응답 {res.status_code} {reason}".strip(), res.status_code)
        try:
            data = res.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            out = json.loads(text)
        except (KeyError, IndexError, ValueError, TypeError) as e:
            raise LLMError("답을 읽지 못함") from e
        if not isinstance(out, dict):
            raise LLMError("답이 객체가 아님")
        return out
