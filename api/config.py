"""환경변수(.env)를 한 곳에서 읽습니다.

비밀 값은 코드에 적지 않고 api/.env 파일에 둡니다. (.env 는 git 에 올라가지 않습니다)
처음에는 .env.example 을 .env 로 복사해서 값을 채우세요.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# 어디서 실행하든 api/.env 를 읽도록 이 파일 위치를 기준으로 찾습니다.
load_dotenv(Path(__file__).parent / ".env")


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def _key(name: str) -> str:
    """키에는 빈칸·줄바꿈이 없습니다. 복사하다 끼어든 줄바꿈을 모두 지웁니다.

    대시보드에서 긴 키를 복사하면 중간에 줄바꿈이 들어가기도 합니다. 그대로 요청 머리글에 넣으면
    Supabase 가 HTTP/2 연결을 끊어(StreamReset) 모든 DB 주소가 500 이 됩니다(2026-12-01 배포에서 겪음).
    """
    return "".join(_env(name).split())


def api_docs_open() -> bool:
    """/docs 를 열지: 로컬은 열고, Vercel(VERCEL=1)은 SHOW_API_DOCS=1 일 때만."""
    return _env("SHOW_API_DOCS") == "1" or not _env("VERCEL")


class Settings:
    # Supabase (DB)
    supabase_url = _env("SUPABASE_URL").rstrip("/")
    supabase_service_role_key = _key("SUPABASE_SERVICE_ROLE_KEY")

    # 이 서버를 불러도 되는 화면 주소들(쉼표로 구분). 배포한 웹·앱 주소를 여기에 추가합니다.
    allowed_origins = [o.strip() for o in _env("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]

    # Gemini (특산물 학습 안내자 챗봇). 키가 비어 있으면 /guide/chat 은 503 으로 "준비 전"이라고 답합니다.
    gemini_api_key = _key("GEMINI_API_KEY")
    # .env 에 빈 줄로 있어도 기본값. 2.5-flash 는 새 사용자에게 막혀(404) 3.5-flash-lite 로 (2026-12-03 실측: 17문항 17/18 · 약 3.4초)
    gemini_model = _env("GEMINI_MODEL") or "gemini-3.5-flash-lite"
    # 위 모델이 잠깐 바빠(503) 두 번 실패하면 마지막으로 물어볼 예비 모델. 빈 칸이면 3.1-flash-lite (2026-12-04 실측으로 답함)
    gemini_fallback_model = _env("GEMINI_FALLBACK_MODEL") or "gemini-3.1-flash-lite"
    # 서버 키로 답하는 무료 이용의 사이트 전체 하루 상한(기기마다 3번과 별개). 기기 번호를 바꿔 가며 쓰는 것을 막는 마지막 둑.
    guide_free_daily_total = int(_env("GUIDE_FREE_DAILY_TOTAL") or 300)

    # /docs · /openapi.json (주소 목록 화면). Vercel 은 VERCEL=1 을 넣어 주므로 배포 서버에서는 닫힙니다(OWASP A05).
    # 배포 서버에서 잠깐 보고 싶으면 SHOW_API_DOCS=1.
    show_api_docs = api_docs_open()


settings = Settings()
