"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB  → repo.get_repo
  AI  → deps.get_llm (Gemini. 키가 없으면 None → 챗봇 주소가 503)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

from config import settings  # noqa: E402
from services.gemini import GeminiClient  # noqa: E402


def get_llm() -> GeminiClient | None:
    """챗봇이 쓸 Gemini. 키가 없으면 None. 테스트는 이 함수를 가짜로 바꿔 끼웁니다."""
    if not settings.gemini_api_key:
        return None
    return GeminiClient(settings.gemini_api_key, settings.gemini_model)
