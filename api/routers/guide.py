"""특산물 학습 안내자(챗봇) 주소. 받아 넘기고 돌려주기만 합니다(일은 services/guide.py).

화면은 Gemini 를 직접 부르지 않고 이 주소만 부릅니다. 키는 서버의 api/.env 에만 있습니다.
"""

from fastapi import APIRouter, Depends, HTTPException, Request

from deps import get_llm
from repo import get_repo
from schemas import GuideChatRequest, GuideChatResponse
from services import guide
from services.gemini import LLMError
from services.gotgan import DEFAULT_LANG, Lang

router = APIRouter(tags=["제주 곳간"])


def _client_key(request: Request) -> str:
    """횟수 제한에 쓰는 부르는 쪽 주소. Vercel 뒤에서는 X-Forwarded-For 의 첫 값이 실제 주소입니다."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/guide/chat", response_model=GuideChatResponse, response_model_exclude_none=True)
def guide_chat(
    body: GuideChatRequest,
    request: Request,
    lang: Lang = DEFAULT_LANG,
    repo=Depends(get_repo),
    llm=Depends(get_llm),
):
    try:
        return guide.chat(repo, llm, body.model_dump(), lang, _client_key(request))
    except guide.GuideUnavailable:
        raise HTTPException(status_code=503, detail="학습 안내자가 아직 준비되지 않았어요.")
    except guide.TooManyRequests:
        raise HTTPException(status_code=429, detail="질문이 너무 빨라요. 잠시 뒤에 다시 물어봐 주세요.")
    except LLMError:
        raise HTTPException(status_code=502, detail="안내자가 지금 답하지 못했어요. 잠시 뒤에 다시 시도해 주세요.")
