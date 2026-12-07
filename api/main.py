"""서버의 시작점. 앱을 만들고, 주소 묶음(라우터)을 끼웁니다.

실행:  uvicorn main:app --reload        (api 폴더에서)
확인:  http://localhost:8000/docs       (주소를 직접 눌러 볼 수 있는 화면)

구조 (자세한 설명은 docs/architecture.md)
  routers/   주소 — 요청을 받아 넘기고 결과를 돌려주기만 합니다
  repo.py    DB — 다른 파일은 DB 를 직접 만지지 않고 여기 함수만 부릅니다
  deps.py    주소들이 함께 쓰는 "주입할 것"
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from routers import admin, gotgan, guide, members, spots, system

app = FastAPI(
    title="제주 한 바퀴 API",
    version="1.1.0",
    # 배포 서버에서는 주소 목록 화면을 닫습니다(config.show_api_docs)
    docs_url="/docs" if settings.show_api_docs else None,
    redoc_url="/redoc" if settings.show_api_docs else None,
    openapi_url="/openapi.json" if settings.show_api_docs else None,
)

# 요청 몸통 크기 상한 (OWASP A04 — 아주 큰 요청으로 서버를 붙잡지 못하게). 가장 큰 요청(퀴즈 기록)도 수 KB 입니다.
MAX_BODY = 64 * 1024


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    size = request.headers.get("content-length")
    if size and (not size.isdigit() or int(size) > MAX_BODY):
        return JSONResponse(status_code=413, content={"detail": "요청이 너무 커요."})
    return await call_next(request)


# 다른 주소의 화면(웹·앱)이 이 서버를 부를 수 있게 허락합니다.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    # 개발 중에는 localhost 의 어떤 포트든 허용 (Flutter 웹은 실행할 때마다 포트가 바뀝니다)
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["*"],
    allow_headers=["*"],
)

# 주소 묶음을 끼웁니다. 새 주소 묶음을 만들면 여기에 한 줄 더합니다.
app.include_router(system.router)   # /health
app.include_router(spots.router)    # /meta, /spots
app.include_router(gotgan.router)   # /regions, /specialties, /places, /events (제주 곳간)
app.include_router(guide.router)    # /guide/chat (특산물 학습 안내자 챗봇)
app.include_router(members.router)  # /members/... (사이트 회원 가입 · 로그인 · 탈퇴)
app.include_router(admin.router)    # /admin/... (관리자: 축제 · 만날 곳 · 특산물 고치기)
