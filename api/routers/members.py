"""사이트 회원 주소. 받아 넘기고 돌려주기만 합니다(일은 services/members.py).

구글 로그인이 아닌 아이디 · 닉네임 · 비밀번호 가입입니다. 가입 때 만 14세 이상 확인과 개인정보 동의를 받습니다.
회원 주소는 머리글 Authorization: Bearer <회원 토큰> 으로 누구인지 압니다.
"""

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response

from repo import get_repo
from routers.guide import _client_key
from repo import QuizTableMissing
from schemas import MemberAuth, MemberLogin, MemberMe, MemberSignup, MemberWithdraw, PrivacyDoc, QuizRecordBody, QuizRecordView
from services import members
from services.guide import TooManyRequests

router = APIRouter(prefix="/members", tags=["회원"])

WRONG_LOGIN = "아이디 또는 비밀번호가 맞지 않아요."
NEED_LOGIN = "로그인이 필요해요. 다시 로그인해 주세요."


def _token(authorization: str | None = Header(default=None)) -> str | None:
    return members.bearer(authorization)


@router.get("/privacy", response_model=PrivacyDoc)
def privacy():
    """개인정보 처리방침과 수집 · 이용 동의서 (한국어 원문)"""
    return members.privacy()


@router.post("/signup", response_model=MemberAuth, status_code=201)
def signup(body: MemberSignup, request: Request, repo=Depends(get_repo)):
    try:
        return members.signup(repo, body.model_dump(), _client_key(request))
    except members.BadInput as e:
        raise HTTPException(status_code=400, detail=str(e))
    except members.LoginIdTaken:
        raise HTTPException(status_code=409, detail="이미 쓰는 아이디예요. 다른 아이디를 적어 주세요.")
    except TooManyRequests:
        raise HTTPException(status_code=429, detail="시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.")


@router.post("/login", response_model=MemberAuth)
def login(body: MemberLogin, request: Request, repo=Depends(get_repo)):
    try:
        return members.login(repo, body.model_dump(), _client_key(request))
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=WRONG_LOGIN)
    except TooManyRequests:
        raise HTTPException(status_code=429, detail="시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.")


@router.get("/me", response_model=MemberMe)
def me(token: str | None = Depends(_token), repo=Depends(get_repo)):
    try:
        return members.me(repo, token)
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)


@router.post("/logout", status_code=204)
def logout(token: str | None = Depends(_token), repo=Depends(get_repo)):
    members.logout(repo, token)
    return Response(status_code=204)


@router.delete("/me", status_code=204)
def withdraw(body: MemberWithdraw, token: str | None = Depends(_token), repo=Depends(get_repo)):
    try:
        members.current(repo, token)
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)
    try:
        members.withdraw(repo, token, body.password)
    except TooManyRequests:
        raise HTTPException(status_code=429, detail="시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.")
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail="비밀번호가 맞지 않아요. 탈퇴하지 않았어요.")
    return Response(status_code=204)


# ── 퀴즈 기록 계정 저장 (선택, docs/api.md "퀴즈 기록 계정 연결") ──


@router.get("/me/quiz-record", response_model=QuizRecordView)
def get_quiz_record(token: str | None = Depends(_token), repo=Depends(get_repo)):
    try:
        return members.get_quiz_record(repo, token)
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)


@router.put("/me/quiz-record", response_model=QuizRecordView)
def save_quiz_record(body: QuizRecordBody, token: str | None = Depends(_token), repo=Depends(get_repo)):
    try:
        return members.save_quiz_record(repo, token, body.model_dump())
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)
    except members.BadInput as e:
        raise HTTPException(status_code=400, detail=str(e))
    except QuizTableMissing:
        raise HTTPException(status_code=503, detail="퀴즈 기록 계정 저장을 준비 중이에요. 기록은 이 기기에 그대로 있어요.")


@router.delete("/me/quiz-record", status_code=204)
def delete_quiz_record(token: str | None = Depends(_token), repo=Depends(get_repo)):
    try:
        members.delete_quiz_record(repo, token)
    except members.WrongLogin:
        raise HTTPException(status_code=401, detail=NEED_LOGIN)
    return Response(status_code=204)
