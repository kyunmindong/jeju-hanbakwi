"""특산물 학습 안내자(챗봇) 주소. 받아 넘기고 돌려주기만 합니다(일은 services/guide.py).

화면은 Gemini 를 직접 부르지 않고 이 주소만 부릅니다. 키는 서버의 api/.env 에만 있습니다.
기기(X-Device-Id)마다 서버 키로 하루 3번, 그 뒤는 본인 키(X-Gemini-Key)로 묻습니다. 로그인은 없습니다.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Request

from config import settings
from deps import get_device, get_llm, get_user_llm
from repo import get_repo
from schemas import GuideChatRequest, GuideChatResponse, GuideUsage
from services import guide
from services.gemini import LLMError
from services.gotgan import DEFAULT_LANG, Lang

router = APIRouter(tags=["제주 곳간"])
log = logging.getLogger("guide")


def _client_key(request: Request) -> str:
    """횟수 제한에 쓰는 부르는 쪽 주소. Vercel 뒤에서는 X-Forwarded-For 의 첫 값이 실제 주소입니다."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.get("/guide/usage", response_model=GuideUsage)
def guide_usage(device: str | None = Depends(get_device), repo=Depends(get_repo)):
    """이 기기의 오늘 남은 무료 횟수 (기기 번호가 없으면 0번 남음)"""
    return guide.usage(repo, device)


@router.post("/guide/chat", response_model=GuideChatResponse, response_model_exclude_none=True)
def guide_chat(
    body: GuideChatRequest,
    request: Request,
    lang: Lang = DEFAULT_LANG,
    repo=Depends(get_repo),
    llm=Depends(get_llm),
    user_llm=Depends(get_user_llm),
    device: str | None = Depends(get_device),
):
    try:
        return guide.answer(
            repo, llm, user_llm, device, body.model_dump(), lang, _client_key(request), settings.guide_free_daily_total
        )
    except guide.DeviceRequired:
        raise HTTPException(status_code=401, detail="무료로 쓸 수 없는 요청이에요. 본인 Gemini API 키를 넣어 주세요.")
    except guide.FreeUsedUp:
        raise HTTPException(status_code=402, detail="오늘 무료 3번을 다 썼어요. 본인 Gemini API 키를 넣으면 계속 쓸 수 있어요.")
    except guide.FreeTotalUsedUp:
        raise HTTPException(status_code=402, detail="오늘 사이트 전체 무료 이용이 다 찼어요. 본인 Gemini API 키를 넣으면 계속 쓸 수 있어요.")
    except guide.BadUserKey:
        raise HTTPException(status_code=400, detail="Gemini API 키가 맞지 않아요. 키를 다시 확인해 주세요.")
    except guide.UserKeyLimited:
        raise HTTPException(status_code=429, detail="내 키의 Gemini 사용량이 다 찼어요. 잠시 뒤나 내일 다시 시도해 주세요.")
    except guide.GuideUnavailable:
        raise HTTPException(status_code=503, detail="학습 안내자가 아직 준비되지 않았어요.")
    except guide.TooManyRequests:
        raise HTTPException(status_code=429, detail="질문이 너무 빨라요. 잠시 뒤에 다시 물어봐 주세요.")
    except LLMError as e:
        # 왜 못 답했는지(시간 초과 · 횟수 초과 · 모델 없음 …)를 서버 기록에 남깁니다. 대화 글과 키는 남기지 않습니다.
        log.warning("안내자 실패: %s", e)
        raise HTTPException(status_code=502, detail="안내자가 지금 답하지 못했어요. 잠시 뒤에 다시 시도해 주세요.")
