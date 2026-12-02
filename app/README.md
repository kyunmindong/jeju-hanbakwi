# 제주 곳간 — 앱 (Flutter)

웹(`web/`)의 **제주 곳간**(제주 지역별 특산물 소개)을 앱으로 옮긴 것입니다.
그린 제주 지도에서 지역을 누르면 그곳의 특산물 · 특산품 · 제주의 역사 · 몸에 좋은 성분 · 체험 · 만날 수 있는 곳을 보여 줍니다.
한국어 · English · 日本語 · 中文 을 고를 수 있습니다(처음에는 기기 언어).

틀(폴더 구조 · 상태 관리 방식 · 상태 화면)은 `main` 브랜치의 앱 샘플을 따랐고, 내용은 웹 화면에서 옮겼습니다.
제주 곳간 서버에는 로그인·AI 일정 주소가 없어서, 샘플에 있던 관광지 탐색 · AI 플래너 · 내 여행 · 기업 주제 화면과 로그인은 뺐습니다.

## 실행 방법

```bash
flutter pub get
cp env.example.json env.json        # Windows PowerShell 은 copy 를 쓰세요
flutter run --dart-define-from-file=env.json                 # 안드로이드 에뮬레이터
flutter run -d chrome --dart-define-from-file=env.json       # 크롬
```

## 설정 값 (`env.json`)

비밀 값은 없습니다(로그인을 쓰지 않음).

- `API_URL`: 서버(FastAPI) 주소. 에뮬레이터는 `http://10.0.2.2:8000`, 크롬은 `http://localhost:8000`(에뮬레이터 주소를 적어도 크롬에서는 알아서 바꿉니다). 배포 서버는 `https://jeju-gotgan-api.vercel.app`.
- `WEB_URL`: 웹(Next.js) 주소. 특산물 사진은 앱에 넣지 않고 웹이 함께 배포하는 `web/public/photos/` 를 여기서 불러옵니다(같은 사진 11MB 를 두 번 올리지 않으려고). 배포 웹은 `https://jeju-gotgan-web.vercel.app`. 사진을 못 불러오면 분류 그림이 나옵니다.

## 검사 명령

```bash
flutter analyze   # 정적 분석
flutter test      # 단위·위젯 테스트
```

## 화면 (하단 탭 4개 — 웹 머리말의 메뉴와 같은 차례)

| 탭 | 웹에서 옮긴 것 |
|---|---|
| 지도 | 인사말(귤나무 사진) → 그린 제주 지도(지역 구역 · 장소 핀) → 핀 범례(거르기) → 장소 안내(가는 길 · 다음 장날 · 걸어서 이어 가기) → 지역 이름 버튼 → 지역 설명 · 공공데이터 숫자 · 특산물 목록 · 왜 여기서 잘 자랄까 · 마을 이야기 |
| 제철·축제 | 이달의 제철(어두운 띠) → 축제 달력(열두 달 · 축제 카드 · 공식 링크 · 확인한 날 · 지도에서 보기) → 이 달에 해 볼 수 있는 체험 |
| 모든 특산물 | 분류별 묶음과 개수 |
| 만날 곳 | 만날 수 있는 곳 목록 + 종류 거르기 + 차 없이 갈 수 있는 곳만. 가는 방법 · 장날을 함께 보여 주고, 누르면 지도 탭에서 그 핀을 고름 |
| (상세) | 특산물을 누르면 열림: 사진과 맛·느낌 낱말 → 소개 · 제철 막대 → 제주의 역사 → 몸에 좋은 성분 → 가공 특산품 → 체험 → 만날 수 있는 곳 |

머리말 오른쪽 지구 모양에서 언어를 바꾸면 서버에 `?lang=` 으로 다시 묻습니다. 고른 지역·특산물은 그대로 남습니다.

## 폴더 안내 (`lib/`)

화면은 "그리기"만, 상태와 데이터 불러오기는 "컨트롤러"가 맡습니다. 계산은 순수 함수 파일로 빼서 화면 없이 테스트합니다.

| 폴더·파일 | 하는 일 | 웹에서 같은 일을 하는 파일 |
|---|---|---|
| `main.dart`, `app.dart` | 앱 시작(글꼴 · 기기 언어) · 기본 틀. `app_scope.dart` 는 화면 어디서든 api · 상태 · 탭 이동을 꺼내 쓰는 통로 | `app/layout.tsx` |
| `api/api_client.dart` | 서버와 통하는 **유일한 문** (`/regions`, `/places`, `/events`) | `lib/api.ts` |
| `models/gotgan.dart` | 서버 응답 모양(지역 · 특산물 · 특산품 · 체험 · 장소 · 축제) | `lib/specialties.ts`, `lib/places.ts`, `lib/events.ts` 의 type |
| `controllers/guide_controller.dart` | 언어 · 불러오기 상태 · 고른 지역/특산물/장소 · 핀 거르기 · 차 없이 거르기 | `hooks/useGuide.ts`, `hooks/useLang.ts` |
| `controllers/events_controller.dart` | 축제 달력: 축제 목록 · 고른 달 (축제를 못 받아도 지도는 그대로) | `hooks/useEvents.ts` |
| `guide.dart` | 제철 · 분류별 개수 · 장소 찾기 · 공공데이터 줄 (순수 함수) | `lib/guide.ts` |
| `travel.dart` | 오일장 다음 장날 · 차 없이 거르기 · 달마다의 축제와 체험 (순수 함수) | `lib/travel.ts` |
| `jeju_map.dart` | 그린 지도의 모양 계산 (순수 함수) | `lib/jejuMap.ts` |
| `i18n.dart` | 네 언어의 화면 문구 · 제철/금액 표기 | `lib/i18n.ts` |
| `photos.dart` | 사진 목록과 출처(저작자 · 라이선스) | `lib/photos.ts` |
| `screens/` | 탭 틀(`home_shell`) · 지도 · 목록 탭 셋(`list_screens`) · 특산물 상세 · 화면 사이 이동(`navigation`) | `components/*` |
| `widgets/` | 지도 그리기(`jeju_map_view`) · 범례/장소 안내/지역 설명(`guide_parts`) · 가는 길/지역 이야기(`travel_parts`) · 축제 달력(`festival_calendar`) · 바깥 링크(`links`) · 제철 표시 · 사진 · 상태 화면 | `components/*` |
| `config.dart`, `brand.dart`, `theme.dart` | 설정 값 읽기 / 서비스 이름 / 색·모서리 (웹의 `globals.css` 와 같은 값) | `globals.css`, `brand.ts` |

`i18n.dart` · `guide.dart` · `travel.dart` · `jeju_map.dart` · `photos.dart` 는 웹 파일과 같은 내용입니다. 한쪽을 고치면 다른 쪽도 함께 고쳐 주세요.

## 웹과 다른 점

- 제목 글꼴: 웹은 명조체(Noto Serif KR), 앱은 글꼴 파일을 늘리지 않으려고 Pretendard 굵은 글씨.
- 인사말 사진: 웹은 천천히 움직이고 멈춤 버튼이 있지만, 앱은 멈춘 사진.
- 고른 언어: 웹은 브라우저에 기억하지만, 앱은 껐다 켜면 다시 기기 언어로 시작(저장 패키지를 더하지 않음).
- 하단 탭을 넷으로 두려고 제철과 축제 달력을 한 탭(제철·축제)에 담았습니다. 웹은 머리말 메뉴가 따로 있습니다.
- 달력의 열두 달: 웹은 휴대폰에서 옆으로 밀어 보지만, 앱은 여섯 칸씩 두 줄로 모두 보입니다.
- 지도 핀은 손가락으로 누르기 쉽게, 핀 둘레를 조금 넉넉히 눌러도 고릅니다.
