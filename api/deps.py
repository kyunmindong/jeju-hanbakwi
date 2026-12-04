"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB  → repo.get_repo
  AI  → deps.get_llm (Gemini. 키가 없으면 None → 챗봇 주소가 503)
  AI  → deps.get_user_llm (사용자가 X-Gemini-Key 로 보낸 본인 키. 이번 요청에만 쓰고 버림)
  기기 → deps.get_device (X-Device-Id. 무료 횟수를 기기마다 세는 무작위 번호)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

import re

from fastapi import Header, HTTPException

from config import settings  # noqa: E402
from services.gemini import GeminiClient  # noqa: E402


# Gemini 키는 영문 · 숫자 · - _ 로 된 한 줄(대개 39자). 머리글에 엉뚱한 글이 오면 Gemini 에 보내지 않습니다.
USER_KEY_PATTERN = re.compile(r"[A-Za-z0-9_\-]{20,200}")


def get_llm() -> GeminiClient | None:
    """챗봇이 쓸 Gemini. 키가 없으면 None. 테스트는 이 함수를 가짜로 바꿔 끼웁니다."""
    if not settings.gemini_api_key:
        return None
    return GeminiClient(settings.gemini_api_key, settings.gemini_model, fallback_model=settings.gemini_fallback_model)


def get_user_llm(x_gemini_key: str | None = Header(default=None)) -> GeminiClient | None:
    """사용자 본인의 Gemini 키(머리글 X-Gemini-Key). 없으면 None.

    이 키는 이번 요청에만 쓰고 저장 · 기록하지 않습니다. 모양이 키가 아니면 400.
    """
    if x_gemini_key is None or not x_gemini_key.strip():
        return None
    key = x_gemini_key.strip()
    if not USER_KEY_PATTERN.fullmatch(key):
        raise HTTPException(status_code=400, detail="Gemini API 키 모양이 아니에요. 다시 확인해 주세요.")
    return GeminiClient(key, settings.gemini_model, fallback_model=settings.gemini_fallback_model)


# 화면이 처음 열 때 만든 무작위 UUID. 누구인지 알 수 없는 번호라 무료 횟수를 세는 데만 씁니다.
DEVICE_PATTERN = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")


def get_device(x_device_id: str | None = Header(default=None)) -> str | None:
    """기기 번호(머리글 X-Device-Id). 없거나 UUID 모양이 아니면 None(무료로는 못 씀)."""
    device = (x_device_id or "").strip().lower()
    return device if DEVICE_PATTERN.fullmatch(device) else None
