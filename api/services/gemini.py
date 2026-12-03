"""Gemini 를 부르는 아주 작은 연결. (새 패키지 없이 이미 쓰는 httpx 로 REST 를 부릅니다)

키는 config(settings) 에서만 읽고, 여기서 받은 글을 그대로 기록에 남기지 않습니다.
테스트는 진짜 Gemini 를 부르지 않도록 deps.get_llm 을 가짜로 바꿔 끼웁니다.
"""

import json

import httpx

API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def thinking_config(model: str) -> dict:
    """생각하는 단계를 가장 짧게. 2.x 는 thinkingBudget 0, 3.x 부터는 thinkingLevel 로 정합니다
    (3.x 에 thinkingBudget 0 을 보내면 400 이 나거나 무시되어 답이 20초 넘게 걸렸습니다, 2026-12-03 실측)."""
    if model.startswith("gemini-2"):
        return {"thinkingBudget": 0}
    return {"thinkingLevel": "minimal"}


class LLMError(Exception):
    """Gemini 가 답하지 못했거나 답이 약속한 모양(JSON)이 아닐 때. status: Gemini 의 응답 번호(있으면)"""

    def __init__(self, message: str, status: int | None = None):
        super().__init__(message)
        self.status = status


class GeminiClient:
    def __init__(self, api_key: str, model: str, timeout: float = 25.0):
        self.api_key = api_key
        self.model = model
        self.timeout = timeout

    def generate_json(self, system: str, turns: list[dict], schema: dict) -> dict:
        """system: 지시와 자료, turns: [{"role": "user"|"model", "text": ...}], schema: 답의 JSON 모양.

        답은 schema 모양의 dict 로 돌려줍니다. 실패하면 LLMError.
        """
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": t["role"], "parts": [{"text": t["text"]}]} for t in turns],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": schema,
                "temperature": 0.4,
                "maxOutputTokens": 2048,
                # 생각하는 단계를 줄이면 답이 빨라 Vercel 함수 시간 안에 듭니다(자료를 함께 넘기므로 깊은 추론은 덜 필요).
                "thinkingConfig": thinking_config(self.model),
            },
        }
        try:
            res = httpx.post(
                API.format(model=self.model),
                headers={"x-goog-api-key": self.api_key, "Content-Type": "application/json"},
                json=body,
                timeout=self.timeout,
            )
        except httpx.HTTPError as e:  # 시간 초과도 여기(ReadTimeout)
            raise LLMError(f"연결 실패: {type(e).__name__}") from e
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
