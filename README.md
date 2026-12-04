# 제주 곳간

제주의 땅과 바다가 기른 재료가 사람의 손을 거쳐 음식이 되기까지 — **지역별 특산물을 배우는 학습 서비스**입니다.
지도에서 지역을 고르면 그 지역의 특산물을 "어디서 · 왜 거기서 · 어떻게 써 왔나 · 지금은 무엇이 되나" 차례로 배우고, 제철 · 축제 · 만날 곳 · 퀴즈 · AI 학습 안내자로 이어집니다.
웹과 앱이 **같은 서버, 같은 DB** 를 씁니다.

- 만든 사람: 견민준 · 제작 기간: 2026.11.30 ~ 12.9
- 10개 지역 · 특산물 20가지 · 가공 특산품 40가지 · 만날 곳 13곳 · 축제 11개 · 4개 언어(한국어 · 영어 · 일본어 · 중국어)

```
[web  Next.js] ─┐                     ┌─ Supabase (PostgreSQL: 지역 · 특산물 · 만날 곳 · 축제 · 회원)
                ├─→ [api  FastAPI] ───┤
[app  Flutter] ─┘                     └─ Gemini (AI 학습 안내자 곳간이)
```

## 목차

1. [제출물 — 포트폴리오 · 영상 · 배포 주소 · QR](#제출물--포트폴리오--영상--배포-주소--qr)
2. [주요 기능](#주요-기능)
3. [폴더 구성](#폴더-구성)
4. [빠르게 시작하기 (로컬)](#빠르게-시작하기-로컬)
5. [문서](#문서)
6. [지키는 규칙](#지키는-규칙)
7. [쓴 기술과 외부 서비스](#쓴-기술과-외부-서비스)

## 제출물 — 포트폴리오 · 영상 · 배포 주소 · QR

파일은 [portfolio/](portfolio) 폴더에 있습니다.

| 번호 | 무엇 | 어디 |
|---|---|---|
| 1 | 포트폴리오 (PPT) | [portfolio/jeju_portfolio.pptx](portfolio/jeju_portfolio.pptx) |
| 2 | 웹 소개 영상 (1분 33초, 한국어 음성 안내 + 자막: 첫 화면 · 지도 · 특산물 상세 · 제철 · 축제 · 만날 곳 · 퀴즈 · 기록과 배지 · 곳간이 · 4개 언어 · 회원 가입과 동의) | [portfolio/jeju_intro.mp4](portfolio/jeju_intro.mp4) |
| 3 | Vercel 배포 주소 | 웹 <https://jeju-gotgan-web.vercel.app> · 서버 <https://jeju-gotgan-api.vercel.app/docs> |
| 4 | 웹 주소 QR 코드 | [portfolio/qr_web.png](portfolio/qr_web.png) |

<img src="portfolio/qr_web.png" alt="제주 곳간 웹으로 가는 QR 코드" width="180">

## 주요 기능

| 기능 | 내용 |
|---|---|
| 지도 | 직접 그린 제주 지도에서 10개 지역을 골라 그 지역의 특산물 · 환경 · 생활 이야기 보기 |
| 특산물 상세 | 어디서 → 왜 거기서 → 어떻게 써 왔나 → 지금은 무엇이 되나 → 영양 · 가공 특산품 · 체험 |
| 제철 · 축제 | 달마다 제철 특산물과 특산물 축제 달력 |
| 특산물 · 만날 곳 | 전체 특산물 목록, 시장 · 체험장 13곳의 가는 길(버스) · 오일장 날 · 카카오맵 |
| 퀴즈 | 네 유형(재료와 음식 · 지역과 특산물 · 제철 감각 · 제주 생활 이야기), 3문제씩 · 짧은 풀이 · 점수 |
| 퀴즈 기록 · 배지 | 푼 문제 · 정답률 · 만점 판을 기기에 쌓고, 배지 6개(첫걸음 · 만점 · 네 갈래 · 특산물 박사 · 끈기 · 꾸준함). 판이 끝나면 새 배지 알림. 회원이 아니어도 쌓임 |
| AI 학습 안내자 "곳간이" | 직접 만든 캐릭터 곳간이에게 묻는 챗봇(4개 언어). Gemini 가 우리 데이터만 보고 답함. 기기마다 하루 3번 무료, 그 뒤는 본인 Gemini 키. 바쁠 때 다시 묻기 · 예비 모델 |
| 회원 가입 | 아이디 · 닉네임 · 비밀번호(이메일 · 이름 받지 않음). 만 14세 이상 확인 + 개인정보 수집 · 이용 동의, 내 정보 · 로그아웃 · 회원 탈퇴 |
| 첫 화면 | 감귤 · 한라산 · 백년초 · 소라 · 돌하르방 · 성산일출봉 사진이 차례로 바뀜(공개 라이선스, 출처 표시) |

## 폴더 구성

| 폴더 | 내용 |
|---|---|
| `web/` | 웹 화면 (Next.js · Tailwind) |
| `app/` | 앱 화면 (Flutter — 안드로이드) |
| `api/` | 서버 (FastAPI) · 테스트 · 개인정보 처리방침 원문(`api/content/`) |
| `supabase/` | DB 표 정의 (`migrations/` 001 ~ 008) · 시드 데이터 |
| `docs/` | 문서 (아래 "문서") |
| `dev/` | Docker 로 띄우는 로컬 DB |
| `portfolio/` | 포트폴리오 · 소개 영상 · QR |
| `dev.cmd` · `dev.ps1` | 설치 · 시작 · 종료 명령 |

## 빠르게 시작하기 (로컬)

준비물: Git · Python 3.12+ · Node.js 22+ · Flutter 3.50+ (앱) · Docker Desktop(선택). 자세한 순서는 [시작하는 방법](docs/start.md).

```powershell
git clone https://github.com/kyunmindong/jeju-hanbakwi.git C:\work\jeju\jeju-hanbakwi
cd C:\work\jeju\jeju-hanbakwi
git checkout my-jeju
.\dev.cmd setup              # 처음 한 번: 서버 · 웹 · 앱 패키지 설치, 설정 파일 복사
```

| 명령 | 하는 일 |
|---|---|
| `.\dev.cmd start` | 서버 <http://localhost:8000/docs> + 웹 <http://localhost:3000> 켜기 (`api\.env` 의 Supabase 사용) |
| `.\dev.cmd start -LocalDb` | 키 없이 Docker 로컬 DB 로 켜기 |
| `.\dev.cmd status` | 켜져 있는지 보기 |
| `.\dev.cmd stop` | 모두 끄기 |
| `.\dev.cmd app` | 에뮬레이터에 앱 실행 |

비밀 키는 `api\.env` 에만 둡니다(git 에 올라가지 않음).

## 문서

| 문서 | 내용 |
|---|---|
| [시작하는 방법](docs/start.md) | 다시 열 때: 준비물 · 설치 · 시작 / 종료 · 앱 · 검사 · 배포 · 막힐 때 |
| [API 명세](docs/api.md) | 웹 · 앱이 함께 쓰는 서버 주소와 응답 모양 |
| [구조와 설계](docs/architecture.md) | 층 나누기, 자료가 흐르는 길, 테스트 전략 |
| [화면 · 디자인 기준](docs/design.md) | 디자인 토큰, 화면 구성 |
| [배포 안내](docs/deploy.md) | Supabase + Vercel 에 올리는 순서 |
| [앱 스토어 출시 안내](docs/store-release.md) | 구글 플레이 · 앱 스토어 비용과 조건, 업로드 키, `.aab` 만들기 (이번에는 출시 취소 — 준비한 것만 남김) |
| [개인정보 처리방침](api/content/privacy.md) · [수집 · 이용 동의서](api/content/consent.md) | 서버가 웹 · 앱 화면에 내려주는 원문 |
| [체크리스트](docs/CHECKLIST.md) | 무엇을 확인했고(✅) 무엇이 남았는지(⏳) |
| [사진 출처](docs/photo-credits.md) | 사진의 저작자와 라이선스 |

## 지키는 규칙

1. 화면(web, app)은 DB · AI 를 직접 부르지 않고 **반드시 서버(api)를 거칩니다.**
2. **비밀 키는 `api/.env` 에만** 둡니다. 코드 · 문서 · 커밋에 넣지 않습니다.
3. 사용자 본인의 Gemini 키는 그 기기에만 두고, 질문할 때 그 요청에만 씁니다.
4. 비밀번호는 복원할 수 없게 바꾼 값만, 로그인 토큰은 해시만 DB 에 둡니다.
5. 기능마다 테스트를 쓰고, 확인한 것만 체크리스트에 ✅ 로 적습니다.

## 쓴 기술과 외부 서비스

Next.js · Tailwind · Flutter · FastAPI · Supabase(PostgreSQL) · Vercel · Google Gemini · 카카오맵 검색 링크 · 공공데이터포털 · 위키미디어 공용(사진)
