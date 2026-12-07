# API 명세 — 제주 한 바퀴

웹(Next.js)과 앱(Flutter)이 함께 쓰는 약속입니다. 서버(FastAPI)는 이 문서대로 응답합니다.

- 로컬 주소: `http://localhost:8000` (안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`)
- 직접 눌러 보기: `http://localhost:8000/docs` — 로컬에서만. 배포 서버(Vercel)는 `/docs` · `/redoc` · `/openapi.json` 을 닫습니다(`404`).
- 요청 몸통은 64KB 까지. 더 크면 `413`.
- 모든 응답은 JSON, 오류는 `{ "detail": "설명" }`
- 로그인이 필요한 주소는 `Authorization: Bearer <Supabase 액세스 토큰>` 헤더가 있어야 하고, 없거나 틀리면 `401`

## 자료 모양

### Spot (관광지)

```json
{
  "id": 1,
  "title": "성산일출봉",
  "category": "관광지",
  "area": "동부",
  "address": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
  "lat": 33.4581,
  "lng": 126.9426,
  "image_url": null,
  "image_credit": null,
  "image_source_url": null,
  "overview": "긴 소개 글",
  "one_liner": "한 줄 소개",
  "theme_tags": ["오름", "바다", "사진"],
  "indoor": false
}
```

- `image_url` 은 `null` 일 수 있습니다(화면은 대체 그림을 보여 줍니다). 값이 있으면 항상 `http` 로 시작하는 완성된 주소입니다. 우리 서버에 있는 사진은 요청이 들어온 서버 주소가 앞에 붙어 옵니다(예: `http://localhost:8000/photos/S001.jpg`, 에뮬레이터에서는 `http://10.0.2.2:8000/photos/S001.jpg`).
- `image_credit` 은 사진의 저작자와 라이선스입니다(예: `"홍길동 · CC BY-SA 4.0"`). 값이 있으면 **상세 화면의 사진 아래에 반드시 보여 줍니다.** `image_source_url` 이 있으면 그 글자를 원본 쪽으로 가는 링크로 만듭니다. 둘 다 `null` 일 수 있습니다.
- `category`: 관광지 · 문화시설 · 축제 · 레포츠 · 쇼핑 · 음식점
- `area`: 제주시 · 서귀포시 · 동부 · 서부

### Itinerary (일정)

```json
[
  {
    "day": 1,
    "date": "2026-12-01",
    "weather": "비",
    "items": [
      { "time": "오전", "spot_id": 12, "title": "아쿠아플라넷 제주", "reason": "비가 와도 즐길 수 있는 실내 코스" }
    ]
  }
]
```

- `time`: 오전 · 점심 · 오후 · 저녁
- `date`, `weather` 는 `null` 일 수 있습니다.

## 주소 목록

| 방법 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | - | `{ "status": "ok" }` |
| GET | `/status` | - | 무엇이 연결됐는지 (운영 확인용) |
| GET | `/meta` | - | 화면에서 쓰는 선택지 |
| GET | `/spots` | - | 관광지 목록 |
| GET | `/spots/{id}` | - | 관광지 한 곳 (없으면 404) |
| GET | `/regions?lang=` | - | 제주 곳간: 지역 10곳과 지역별 특산물 (언어 선택) |
| GET | `/specialties?lang=` | - | 제주 곳간: 특산물 목록 (분류·제철 달로 거르기, 언어 선택) |
| GET | `/specialties/{id}?lang=` | - | 제주 곳간: 특산물 하나 (없으면 404, 언어 선택) |
| GET | `/places?lang=` | - | 제주 곳간: 특산물을 만나는 곳 (특산물로 거르기, 가는 길 · 오일장 날, 언어 선택) |
| GET | `/events?lang=` | - | 제주 곳간: 특산물 축제 달력 (달로 거르기, 언어 선택) |
| POST | `/guide/chat?lang=` | - | 제주 곳간: 특산물 학습 안내자(챗봇). 기기마다 하루 3번 무료, 그 뒤는 본인 Gemini 키 |
| GET | `/guide/usage` | - | 제주 곳간: 이 기기의 오늘 남은 안내자 무료 횟수 |
| GET · POST · DELETE | `/members/...` | 일부 | 제주 곳간: 사이트 회원 가입 · 로그인 · 탈퇴 (아래 "회원") |
| GET | `/weather` | - | 제주시·서귀포시 오늘부터 4일 날씨 |
| POST | `/agent/plan` | - | AI 일정 짜기 |
| GET | `/me` | 필요 | 로그인한 사용자 |
| GET | `/me/favorites` | 필요 | 찜한 관광지 목록 |
| POST | `/me/favorites` | 필요 | 찜 추가 |
| DELETE | `/me/favorites/{spot_id}` | 필요 | 찜 삭제 |
| GET | `/me/trips` | 필요 | 저장한 일정 목록 |
| POST | `/me/trips` | 필요 | 일정 저장 |
| DELETE | `/me/trips/{id}` | 필요 | 일정 삭제 |

### GET /status

배포한 뒤 문제가 생기면 가장 먼저 여는 주소입니다. 키 값은 나오지 않고 "있다/없다"만 나옵니다.

```json
{ "database": "ok", "spots": 68, "ai": "ai", "login": "on", "photos": 55 }
```

- `database`: `ok` 또는 `error`(DB 주소·키가 틀렸거나 테이블이 없음). `error` 면 `spots` 는 `null`.
- `spots`: 관광지 수. `0` 이면 데이터를 아직 넣지 않은 것.
- `ai`: `ai`(AI 키가 있어 AI 로 일정을 짬) 또는 `rule`(키가 없어 규칙으로만 짬).
- `login`: `on` 또는 `off`(Supabase 설정이 비어 있음).
- `photos`: 서버에 들어 있는 사진 수.

### GET /meta

```json
{
  "themes": ["바다", "오름", "숲", "폭포", "박물관", "체험", "카페", "시장", "역사", "아이와", "사진", "드라이브"],
  "areas": ["제주시", "서귀포시", "동부", "서부"],
  "categories": ["관광지", "문화시설", "축제", "레포츠", "쇼핑", "음식점"]
}
```

### GET /spots

쿼리(모두 선택):

| 이름 | 예 | 뜻 |
|---|---|---|
| `q` | `폭포` | 이름·한 줄 소개에서 찾기 |
| `theme` | `바다` | 테마 태그 하나 |
| `area` | `동부` | 지역 |
| `category` | `관광지` | 분류 |
| `indoor` | `true` / `false` | 실내 / 실외 |
| `page` | `1` | 쪽 번호(1부터) |
| `size` | `20` | 한 쪽 개수(1~50, 기본 20) |

응답:

```json
{ "items": [ Spot, ... ], "total": 42, "page": 1, "size": 20 }
```

### GET /weather

```json
{
  "rainy_today": true,
  "message": "오늘 제주는 비 소식이 있어요. 실내 코스를 추천해요.",
  "areas": [
    {
      "area": "제주시",
      "days": [
        { "date": "2026-12-01", "label": "비", "icon": "rain", "temp_min": 8.1, "temp_max": 12.4, "rain_prob": 80 }
      ]
    },
    { "area": "서귀포시", "days": [ ... ] }
  ]
}
```

- `icon`: `sun` · `cloud` · `rain` · `snow` · `fog`
- `days` 는 오늘부터 4일. 날씨 서비스가 응답하지 않으면 `503`.

### POST /agent/plan

요청:

```json
{ "message": "부모님과 2박 3일, 많이 걷지 않는 코스", "days": 2, "companions": "부모님", "start_date": "2026-12-01" }
```

- `message` 필수(1~500자). `days` 1~3(기본 2). `companions`, `start_date` 는 선택.

응답:

```json
{
  "mode": "ai",
  "answer": "짧은 설명 글",
  "itinerary": [ ... Itinerary ... ],
  "sources": [ Spot, ... ]
}
```

- `mode`: `ai`(AI 가 짠 일정) 또는 `rule`(AI 를 쓸 수 없을 때 규칙으로 짠 일정). 화면은 `rule` 일 때 "간단 추천" 표시를 붙입니다.
- `sources` 는 일정에 나온 관광지입니다. 일정의 `spot_id` 는 항상 `sources` 안에 있습니다.
- 하루 안의 항목은 오전 → 점심 → 오후 → 저녁 순으로 옵니다.
- 글에서 말한 관광지는 먼저 넣습니다(규칙 방식은 하루 3곳까지). 다 넣지 못하면 `answer` 에 넣지 못한 곳을 적어 줍니다.

### GET /me

```json
{ "id": "사용자 UUID", "email": "user@example.com" }
```

### 찜

- `GET /me/favorites` → `[ Spot, ... ]` (최근에 찜한 순)
- `POST /me/favorites` 요청 `{ "spot_id": 12 }` → `201` `{ "spot_id": 12 }` (이미 찜했어도 201, 없는 관광지면 404)
- `DELETE /me/favorites/12` → `204` (본문 없음)

### 저장한 일정

- `GET /me/trips` → `[ { "id": 3, "title": "부모님과 제주", "itinerary": [ ... ], "created_at": "2026-12-01T03:00:00+00:00" } ]`
- `POST /me/trips` 요청 `{ "title": "부모님과 제주", "itinerary": [ ... ] }` → `201` 저장된 일정
- `DELETE /me/trips/3` → `204` (내 일정이 아니면 404)

## 제주 곳간 (지역별 특산물)

내 주제 데이터입니다. 테이블은 `supabase/migrations/003_gotgan.sql`, 데이터는 `supabase/seed_gotgan.sql`(web 의 `scripts/build-seed-sql.mjs` 로 만듦). 모두 로그인 없이 볼 수 있습니다.

### 언어 (`lang`)

다섯 주소(`/regions`, `/specialties`, `/specialties/{id}`, `/places`, `/events`) 모두 쿼리 `lang` 을 받습니다.

| 값 | 언어 |
|---|---|
| `ko` (기본) | 한국어 |
| `en` | 영어 |
| `ja` | 일본어 |
| `zh` | 중국어(간체) |

- 응답 모양은 언어와 상관없이 같습니다. 글(이름 · 소개 · 역사 · 성분 · 특산품 · 체험 이름과 시간 · 지역의 `city` · 장소의 `area`)만 그 언어로 바뀝니다.
- `id`, `category`, `kind`, `season_months`, 숫자(가격 · 공공데이터 · 지도 자리)는 바뀌지 않습니다. `category`, `kind` 는 화면이 언어에 맞게 보여 줍니다.
- 같은 까닭으로 장소의 `modes` · `olle` · `market_days` · `map_url`, 지역 `environment` 의 `factor` · `specialties`, 축제의 `months` · 날짜 · 링크도 바뀌지 않습니다.
- 번역이 없는 글은 한국어로 옵니다. 목록에 없는 `lang`(예: `fr`)은 `422`.
- 번역은 DB 의 `translations` 칸(jsonb)에 있고, 원본은 `web/src/lib/content/{en,ja,zh}.json` 입니다.

### Specialty (특산물)

```json
{
  "id": "omegi",
  "region_id": "jeju-city",
  "name": "오메기떡",
  "category": "전통 음식",
  "feel": ["쫀득함", "구수함"],
  "season_months": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  "story": "한 줄 소개",
  "history": "제주의 역사와의 관련",
  "nutrients": [{ "name": "식이섬유 (차조)", "effect": "성분이 하는 일" }],
  "products": [{ "id": "omegi-sul", "name": "오메기술", "description": "…", "history": "…", "nutrients": [ … ] }],
  "experiences": [{ "name": "오메기떡 빚기", "price": 25000, "duration": "1시간 30분", "description": "…",
                    "checked_on": "2026-12-02", "source_url": "" }]
}
```

- `category`: 과일 · 채소 · 곡물 · 수산물 · 축산물 · 임산물 · 차 · 전통 음식
- `season_months`: 제철 달(1~12). 해마다 날씨에 따라 앞뒤로 달라질 수 있어 화면이 그 안내를 함께 보여 줍니다.
- `experiences` 는 빈 목록일 수 있습니다. `price` 는 1인 참고 비용(원). `checked_on`: 비용 · 내용의 **자료 기준일**(`YYYY-MM-DD`, `010_freshness.sql` 전 DB 는 `null`). `source_url`: 확인한 곳(없으면 `""`). 화면은 "기준일 · 해마다 바뀔 수 있어요"를 함께 보여 줍니다.

### Region (지역)

```json
{
  "id": "gujwa",
  "name": "구좌·조천",
  "city": "제주시",
  "summary": "한 줄 설명",
  "angles": [290, 345],
  "citrus_tons": null,
  "citrus_farms": null,
  "facilities": 70,
  "environment": [
    { "factor": "흙", "text": "화산재가 쌓인 가벼운 검은 흙이라 뿌리가 곧게 뻗어요.", "specialties": ["carrot"] },
    { "factor": "바다", "text": "…" }
  ],
  "stories": [
    { "title": "해녀의 마을", "text": "…" }
  ],
  "specialties": [ Specialty, ... ]
}
```

- `angles`: 그린 지도 위 구역의 각도 `[시작, 끝]`(0 = 동쪽, 90 = 남쪽). 한라산처럼 가운데 원인 구역은 `null`.
- `citrus_tons`, `citrus_farms`: 2022년 감귤 생산량(톤)·농가 수(공공데이터). 자료가 없는 지역은 `null`.
- `facilities`: 농산물 가공시설 수(공공데이터). 없으면 `null`.
- `environment`: 이 지역에서 특산물이 잘 자라거나 잡히는 까닭. `factor` 는 `바람` · `흙` · `바다` · `지형` · `햇볕` · `물` 중 하나(화면이 언어에 맞게 이름과 그림을 붙임), `text` 는 설명. `specialties` 는 그 설명 글이 이름으로 직접 말하는 특산물 id 목록(퀴즈의 "환경 맞히기"가 씀, 이름이 안 나오면 `[]`). 없으면 `[]`.
- `stories`: 해녀 · 오일장 · 밭담처럼 지역 생활과 이어지는 이야기 `{title, text}`. 없으면 `[]`.

### Place (만나는 곳)

```json
{
  "id": "dongmun-market",
  "name": "동문재래시장",
  "kind": "시장",
  "area": "제주시 이도1동",
  "description": "…",
  "specialty_ids": ["omegi", "tangerine"],
  "at": [270, 0.9],
  "modes": ["버스", "도보"],
  "car_free": true,
  "how_to_get": "버스 정류장 '동문시장'에서 내리면 바로예요.",
  "walk_tip": "산지천을 따라 걸으면 흑돼지 거리까지 10분쯤이에요.",
  "olle": ["17", "18"],
  "market_days": [],
  "map_url": "https://map.kakao.com/link/search/제주%20동문재래시장",
  "checked_on": "2026-12-02",
  "source_url": ""
}
```

- `kind`: 시장 · 식당 · 카페 · 체험·전시
- `at`: 그린 지도 위 대략적인 자리 `[섬 가운데에서 본 각도, 해안까지를 1 로 본 거리]`. 정확한 좌표가 아닙니다.
- `modes`: 갈 수 있는 방법 — `버스` · `도보` · `배` · `차` (화면이 언어에 맞게 보여 줌). 없으면 `[]`.
- `car_free`: 차 없이(버스·걷기·배로) 다녀오기 쉬우면 `true`. 화면의 "차 없이 갈 수 있는 곳" 거르기에 씁니다.
- `how_to_get`: 가는 길 안내 글. `walk_tip`: 걸어서 이어 가기 좋은 길·곳. 없으면 `""`.
- `olle`: 근처를 지나는 제주올레 코스 번호(예: `"1-1"`). 없으면 `[]`.
- `market_days`: 오일장이면 장이 서는 날의 끝자리(예: `[2, 7]` → 2·7·12·17·22·27일). 오일장이 아니면 `[]`.
- 버스 노선·시간은 바뀔 수 있어, 정류장 이름과 큰 줄기만 적고 화면에 "방문 전 확인" 안내를 함께 보여 줍니다.
- `checked_on`: 장소 · 가는 길 정보의 **자료 기준일**(`YYYY-MM-DD`). `010_freshness.sql` 전 DB 는 `null`. `source_url`: 확인한 곳(공식 안내 등, 없으면 `""`).
- `map_url`: 카카오맵에서 이 장소를 찾는 링크(`https://map.kakao.com/link/search/검색어`). 우리 지도는 그림이라 정확한 좌표가 없어, 카카오맵 검색 첫 결과가 그 장소인 검색어를 사람이 확인해 넣었습니다. 없으면 `""`(화면은 버튼을 숨김).

### Event (축제)

```json
{
  "id": "bangeo-festival",
  "name": "최남단 방어축제",
  "months": [11],
  "region_id": "daejeong",
  "place_id": "moseulpo-port",
  "venue": "모슬포항 일대",
  "summary": "제철 대방어를 주제로 한 항구 축제예요.",
  "specialty_ids": ["yellowtail"],
  "has_experience": true,
  "experience": "맨손 방어잡기 …",
  "schedule": "해마다 11월 중순, 나흘쯤",
  "last_start": "2025-11-20",
  "last_end": "2025-11-23",
  "official_url": "https://…",
  "source_url": "https://…",
  "checked_on": "2026-12-02"
}
```

- `months`: 보통 열리는 달(1~12). 달력에 이 달마다 표시합니다.
- `region_id`: 지도에서 고를 지역. `place_id`: 지도의 장소 핀과 이어지면 그 id, 없으면 `null`.
- `specialty_ids`: 이 축제의 주제 특산물(특산물 상세로 이어짐).
- `has_experience` · `experience`: 방문객이 해 볼 수 있는 체험이 있는지와 그 내용.
- `schedule`: 해마다 열리는 때를 글로. `last_start` · `last_end`: 확인한 가장 최근 회차의 날짜(`YYYY-MM-DD`), 모르면 `null`.
- `official_url`: 공식 홈페이지(없으면 주최 기관 안내 쪽). 찾지 못했으면 `""`.
- `source_url`: 날짜를 확인한 기사·안내 쪽. 공식 홈페이지에 날짜가 없을 때 씁니다. 없으면 `""`.
- `checked_on`: 날짜와 링크를 사람이 확인한 날. 일정이 바뀔 수 있어 화면에 함께 보여 줍니다.

### GET /regions

`{ "items": [ Region, ... ] }` — 지역과 그 안의 특산물이 화면에 보여 줄 차례대로 옵니다.

### GET /specialties

쿼리(모두 선택): `category`(예: `과일`), `month`(1~12, 그 달이 제철인 것만). 범위를 벗어난 `month` 는 `422`.

`{ "items": [ Specialty, ... ] }`

### GET /specialties/{id}

`Specialty`. 없으면 `404`.

### GET /places

쿼리(선택): `specialty_id`(예: `omegi`, 그 특산물을 만날 수 있는 곳만).

`{ "items": [ Place, ... ] }`

### GET /events

쿼리(선택): `month`(1~12, 그 달에 열리는 축제만). 범위를 벗어난 `month` 는 `422`.

`{ "items": [ Event, ... ] }` — 한 해의 차례(1월 → 12월)대로 옵니다.

### POST /guide/chat

특산물을 찾고 이해하도록 돕는 학습 안내자(챗봇). 서버가 Gemini 를 부르며, 화면은 Gemini 를 직접 부르지 않습니다.
서버는 DB 의 지역 · 특산물 · 특산품 · 만나는 곳 자료만 Gemini 에 넘기고, 자료에 없는 것은 "사이트에 정보가 없다"고 답하게 합니다.
대화는 저장하지 않습니다. 화면이 최근 대화를 매번 함께 보냅니다.

누구의 키로 답하나 (무분별한 호출과 키 비용을 막으려고, 로그인은 없음):

| 상황 | 머리글 | 결과 |
|---|---|---|
| 본인 키를 넣음 | `X-Gemini-Key: <본인 Gemini API 키>` | 그 키로 답함. 무료 횟수를 세지 않음 |
| 본인 키 없음 | `X-Device-Id: <기기 번호 UUID>` | 서버 키로 답함. 기기마다 한국 날짜 하루 3번(답을 받은 것만 셈) |
| 둘 다 없음(또는 기기 번호가 UUID 모양이 아님) | - | `401` |

- 기기 번호는 화면이 처음 열 때 만든 무작위 UUID 를 그 기기에 저장해 두고 매번 보냅니다. 누구인지 알 수 없는 번호입니다.
- 기기 번호는 지우고 새로 만들 수 있어서, 서버 키로 답하는 무료 이용은 사이트 전체로도 하루 `GUIDE_FREE_DAILY_TOTAL`번(기본 300)까지만 합니다.
- 본인 키는 그 요청에만 쓰고 서버 · DB · 기록 어디에도 남기지 않습니다. 화면은 키를 그 기기(브라우저 · 휴대폰)에만 저장합니다.
- 키 모양(영문 · 숫자 · `-` `_` 20~200자)이 아니면 Gemini 에 보내지 않고 `400`.
- 너무 빠른 요청 막기: 기기마다 5분에 20번(기기 번호가 없으면 IP 마다), 그리고 IP 마다 5분에 120번.
- Gemini 가 잠깐 바쁘면(500 · 502 · 503 · 504, 연결 끊김) 서버가 같은 모델로 한 번 더, 그래도 안 되면 예비 모델(`GEMINI_FALLBACK_MODEL`, 기본 `gemini-3.1-flash-lite`)로 한 번 더 묻습니다(합쳐 22초 안). 그래도 못 받으면 `502` 이고 무료 횟수는 세지 않습니다.
- 횟수는 DB `guide_usage`(기기 · 날짜 · 횟수, 전체는 기기 `*`)에 서버만 씁니다(`supabase/migrations/007_guide_usage.sql`). 동시에 여러 번 보내도 한도를 넘지 않게 DB 함수 한 번으로 세고 더합니다.

쿼리(선택): `lang`(ko · en · ja · zh, 기본 ko). 답변도 그 언어로 옵니다.

요청:

```json
{
  "messages": [
    { "role": "user", "text": "겨울에 제주에서 나는 채소 알려줘" }
  ],
  "level": "easy",
  "month": 12,
  "quiz": null
}
```

- `messages` 필수: 오래된 것부터 최근 것까지, 마지막은 `user`. `role` 은 `user` · `assistant`. 최대 12개(넘으면 앞쪽을 버리고 보냄), 글은 1~500자(`assistant` 는 2000자까지).
- `level`: `easy`(기본, 쉬운 말) · `deep`(조금 더 자세히).
- `month`: 화면 기준 이번 달(1~12). "이번 달 제철"을 답할 때 씁니다. 없으면 서버의 한국 시간 기준 달.
- `quiz`: 대화 속에서 풀고 있는 퀴즈(힌트 · 해설을 부탁할 때). 문제는 화면이 `lib/quiz.ts` 로 만들고, 서버(Gemini)는 문제를 새로 짓지 않습니다.
  `{ "question": "...", "options": ["...", "..."], "answer": "정답 글", "explain": "풀이 글", "specialty_id": "carrot", "chosen": null }` — `chosen` 은 고른 보기 글(아직 안 골랐으면 `null`). 고르기 전에는 힌트만 주고 정답을 말하지 않습니다.

응답:

```json
{
  "reply": "겨울(12월)에 나는 채소는 월동무와 ...",
  "level": "easy",
  "actions": [
    { "type": "select_region", "id": "seongsan" },
    { "type": "open_specialty", "id": "radish" }
  ]
}
```

- `reply`: 답변 글(줄바꿈과 `- ` 목록만 씀).
- `level`: 이번 답의 난이도. 사용자가 "쉽게" · "자세히"를 말하면 바뀐 값이 옵니다. 화면은 다음 요청에 이 값을 보냅니다.
- `actions`: 화면이 차례대로 실행할 동작(최대 4개). 서버가 id 가 DB 에 있는지 확인해 없는 것은 버립니다.

| `type` | 칸 | 화면이 할 일 |
|---|---|---|
| `select_region` | `id`(지역) | 지도에서 그 지역을 고름 |
| `open_specialty` | `id`(특산물) | 그 특산물 상세를 엶(지역도 함께 골라짐) |
| `open_place` | `id`(만나는 곳) | 그 장소 카드를 엶 |
| `filter_places` | `kind`(시장 · 식당 · 카페 · 체험·전시 또는 `null`), `car_free`(참/거짓) | 만나는 곳 목록을 그 조건으로 거름 |
| `show_season` | `month`(1~12) | 제철 띠를 그 달로 보여 줌 |
| `start_quiz` | `specialty_id`(특산물 또는 `null`), `quiz_kind`(`environment` · `nutrient` · `season` 또는 `null`) | 대화 안에 퀴즈 한 문제를 냄 |

오류:

| 번호 | 뜻 | 화면이 할 일 |
|---|---|---|
| `401` | 기기 번호도 본인 키도 없음 | 키 넣기 안내 |
| `402` | 이 기기의 오늘 무료 3번을 다 씀, 또는 사이트 전체 무료가 다 참 | 본인 키 넣기 안내 |
| `400` | 본인 키 모양이 아니거나 Gemini 가 그 키를 받지 않음 | 키를 다시 확인하게 함 |
| `429` | 너무 빠름, 또는 본인 키의 Gemini 사용량이 다 참 | 잠시 뒤 다시 |
| `503` | 서버 키가 없음(챗봇 준비 전, 본인 키로는 됨) | 준비 중 안내 |
| `502` | Gemini 가 답하지 못함 | 다시 시도 |
| `422` | 요청 모양이 틀림 | - |

### GET /guide/usage

머리글 `X-Device-Id` 의 기기가 오늘(한국 날짜) 서버 키로 쓴 횟수. 기기 번호가 없거나 모양이 틀리면 `left` 가 0.

```json
{ "limit": 3, "used": 1, "left": 2 }
```


## 회원 (사이트 회원 가입)

구글 같은 외부 로그인이 아니라 이 사이트에만 쓰는 **아이디 · 닉네임 · 비밀번호**로 가입합니다. 이메일 · 전화번호 · 이름은 받지 않습니다.
가입은 **만 14세 이상 확인**과 **개인정보 수집 · 이용 동의**(필수)를 받은 뒤에만 됩니다. 회원이 아니어도 지도 · 퀴즈 · 안내자 등 다른 기능은 그대로 씁니다.

- 비밀번호는 복원할 수 없게 바꾼 값(scrypt + 사람마다 다른 소금)만 DB 에 둡니다.
- 로그인하면 **회원 토큰**을 줍니다. 화면은 그 기기에만 저장하고, 회원 주소를 부를 때 `Authorization: Bearer <회원 토큰>` 으로 보냅니다. 서버는 토큰 원문이 아니라 해시만 DB 에 두고, 토큰은 30일 뒤 끝납니다.
- 표는 `supabase/migrations/008_members.sql` (`members`, `member_sessions`). 웹 · 앱의 공개 키로는 못 읽고 서버만 씁니다.
- 너무 빠른 가입 · 로그인 시도는 IP 마다 5분에 10번까지(넘으면 `429`).

| 방법 | 주소 | 회원 토큰 | 설명 |
|---|---|---|---|
| GET | `/members/privacy` | - | 개인정보 처리방침과 수집 · 이용 동의서 (한국어 원문) |
| POST | `/members/signup` | - | 가입 → 바로 로그인 |
| POST | `/members/login` | - | 로그인 |
| GET | `/members/me` | 필요 | 내 정보 |
| POST | `/members/logout` | 필요 | 이 기기의 토큰을 끝냄 |
| DELETE | `/members/me` | 필요 | 회원 탈퇴 (개인정보를 남김없이 바로 지움, 아래) |
| GET | `/members/me/quiz-record` | 필요 | 계정에 저장한 퀴즈 기록 (연결했을 때만) |
| PUT | `/members/me/quiz-record` | 필요 | 퀴즈 기록을 계정에 저장 · 연결 (선택 동의 `agree: true`) |
| DELETE | `/members/me/quiz-record` | 필요 | 연결 끊기: 서버의 퀴즈 기록을 바로 지움 |

### GET /members/privacy

```json
{
  "version": "2026-12-07",
  "policy":  { "title": "개인정보 처리방침", "sections": [{ "heading": "1. 처리하는 개인정보", "lines": ["…", "- …"] }] },
  "consent": { "title": "개인정보 수집 · 이용 동의서", "sections": [{ "heading": "수집 항목", "lines": ["…"] }] }
}
```

- `lines` 는 한 줄씩. `- ` 로 시작하면 목록 한 칸입니다.
- `version` 은 가입 요청의 `privacy_version` 에 그대로 넣습니다. 방침이 바뀌어 버전이 다르면 가입은 `400` 입니다(새 방침을 다시 보여 주고 동의받기 위해).

### POST /members/signup

```json
{ "login_id": "jeju_fan", "nickname": "감귤러버", "password": "abcd1234", "over_14": true, "agree_privacy": true, "privacy_version": "2026-12-07" }
```

- `login_id`: 영문 소문자로 시작, 영문 소문자 · 숫자 · `_` 4~20자 (대문자는 소문자로 바꿔 받음)
- `nickname`: 앞뒤 빈칸을 뺀 2~12자
- `password`: 8~64자, 영문과 숫자를 모두 넣고, 아이디와 같으면 안 됨

`201`:

```json
{ "token": "회원 토큰", "member": { "login_id": "jeju_fan", "nickname": "감귤러버", "joined_at": "2026-12-04T10:00:00+00:00" } }
```

| 상태 | 뜻 |
|---|---|
| `400` | 칸 모양이 틀림, 만 14세 확인 · 동의가 없음, 또는 방침 버전이 다름 (`detail` 에 이유) |
| `409` | 이미 쓰는 아이디 |
| `429` | 너무 빠름 |

### POST /members/login

```json
{ "login_id": "jeju_fan", "password": "abcd1234" }
```

`200` 은 가입과 같은 모양. 아이디가 없거나 비밀번호가 틀리면 둘 다 같은 `401` ("아이디 또는 비밀번호가 맞지 않아요").

### GET /members/me

```json
{ "login_id": "jeju_fan", "nickname": "감귤러버", "joined_at": "…", "is_admin": false, "privacy_version": "2026-12-04", "privacy_agreed_at": "…" }
```

`is_admin`: 관리자이면 `true`(화면이 '관리' 메뉴를 보일지 정함). 가입 · 로그인 응답의 `member` 에도 같은 칸이 있습니다.

토큰이 없거나 틀리거나 끝났으면 `401`.

### POST /members/logout

`204`. 토큰이 이미 없어도 `204`.

### DELETE /members/me

```json
{ "password": "abcd1234" }
```

`204`. 비밀번호가 틀리면 `401`(지우지 않음). 비밀번호 맞히기를 막으려고 회원마다 5분에 5번까지(넘으면 `429`). 지운 뒤에는 같은 아이디로 다시 가입할 수 있습니다.

**완전 삭제**: 탈퇴(그리고 관리자의 회원 삭제, `DELETE /admin/members/{id}`)는 그 회원의 개인정보를 DB 에서 남김없이 지웁니다.

- `members` 줄: 아이디 · 닉네임 · 비밀번호 해시 · 만 14세 확인 · 동의 버전과 시각 · 가입 시각 · 관리자 표시
- `member_sessions`: 그 회원의 모든 로그인 토큰(해시) — 모든 기기에서 바로 로그아웃
- `quiz_records`: 계정에 연결한 퀴즈 기록(있으면, on delete cascade)
- 관리 기록: 그 회원이 관리자로 고친 축제 · 만날 곳 · 특산물의 `updated_by`(아이디)를 `""` 로 비움. 고친 내용과 `updated_at` 은 사이트 자료라 남깁니다.
- 지우는 표시만 하는 방식(soft delete)이 아니라 줄 자체를 지웁니다. 다른 표(안내자 이용 횟수 등)에는 회원을 알아볼 정보를 두지 않습니다.

### 퀴즈 기록 계정 연결 (선택) — `/members/me/quiz-record`

퀴즈 기록은 기본으로 **그 기기에만** 저장합니다(웹 localStorage · 앱 SharedPreferences). 회원은 원하면 기록을 계정에 저장해 다른 기기에서도 이어 볼 수 있습니다.
연결은 선택 동의이며(가입 동의와 따로), 화면에서 동의 글을 보여 주고 켤 때만 `agree: true` 로 저장합니다. 끄면 서버의 기록을 바로 지웁니다(기기의 기록은 남음).
표는 `supabase/migrations/011_quiz_records.sql` (`quiz_records`, 회원마다 한 줄). 011 을 실행하기 전 서버에서는 GET 이 `linked: false`, PUT 이 `503` 입니다.

QuizRecord 모양(웹 `lib/quizRecord.ts` · 앱 `quiz_record.dart` 와 같음):

```json
{ "answered": 12, "correct": 9, "rounds": 4, "perfect": 1,
  "byType": { "food": 3, "region": 2, "season": 2, "life": 2 },
  "learned": ["tangerine", "omegi"], "days": ["2026-12-06", "2026-12-07"] }
```

- 수는 0 이상 정수(1,000,000 까지), `correct ≤ answered`, `perfect ≤ rounds`. `learned` 는 특산물 id 300개까지, `days` 는 `YYYY-MM-DD` 최근 60개까지. 모양이 틀리면 `400`.

**GET** `200`: `{ "linked": true, "record": QuizRecord, "agreed_at": "…", "updated_at": "…" }` · 연결 안 했으면 `{ "linked": false, "record": null, "agreed_at": null, "updated_at": null }`.

**PUT** 몸: `{ "agree": true, "record": QuizRecord }` → `200` 은 GET 과 같은 모양. `agree` 가 `true` 가 아니면 `400`. 처음 저장한 때가 동의 시각(`agreed_at`)이고, 다시 저장해도 바뀌지 않습니다.
화면은 켤 때 기기 기록과 서버 기록을 합쳐(수는 큰 쪽, 목록은 합침) 저장하고, 그 뒤 문제를 풀 때마다 저장합니다.

**DELETE** `204` (없어도 `204`).

토큰이 없거나 틀리면 셋 다 `401`.

## 관리자 (축제 · 만날 곳 · 특산물 고치기 · 회원 관리)

관리자로 정한 회원만 쓸 수 있는 주소입니다. 머리글 `Authorization: Bearer <회원 토큰>` 이 필요합니다.

- 토큰이 없거나 틀리거나 끝났으면 `401`, 관리자가 아니면 `403`.
- 관리자는 화면에서 만들 수 없습니다. Supabase SQL Editor 에서 `update members set is_admin = true where login_id = '…'` 로만 켭니다(`009_admin.sql`).
- 무엇을 고칠 수 있나(주제에 맞춰): 해마다 날짜가 바뀌는 **축제**, 문을 열고 닫는 **만날 곳**은 추가 · 수정 · 삭제(CRUD). **특산물**은 사진 · 퀴즈 · 지도와 엮여 있어 소개 · 역사 · 제철 달 **수정만**.
- 관리 주소는 **한국어 원문**만 주고받습니다. 한국어 글 칸을 바꾸면 그 칸의 영어 · 일본어 · 중국어 번역은 지워서, 다른 언어 화면에도 옛 번역 대신 새 한국어가 나오게 합니다(번역은 나중에 다시 넣음).
- 고친 줄에는 `updated_at`(시각) · `updated_by`(관리자 아이디)를 남깁니다.
- 칸이 틀리면 `400`(메시지는 화면에 그대로), 없는 id 는 `404`, 이미 있는 id 로 추가하면 `409`.

### 검색 `q`

목록 주소는 `?q=` 를 받습니다. 띄어쓰기로 나눈 낱말이 **모두** 들어 있는 줄만 줍니다(대소문자 무시).

- 축제: 이름 · 장소(venue) · 소개 · 열리는 때 · 지역 id
- 만날 곳: 이름 · 종류 · 동네(area) · 소개 · 지역 id
- 특산물: 이름 · 분류 · 지역 id · 소개
- 회원: 아이디 · 닉네임

### 쪽 나눔 `limit` · `cursor` (커서 방식)

목록은 한 번에 `limit` 줄(1~50, 기본 20)씩 줍니다. 응답의 `next_cursor` 가 `null` 이 아니면 그 값을 `?cursor=` 로 넘겨 다음 쪽을 받습니다. 검색어 `q` 와 함께 쓸 수 있습니다.

```json
{ "items": [ ... ], "next_cursor": "WzEsImJyYWNrZW4tZmVzdGl2YWwiXQ", "total": 11 }
```

- 차례는 `sort_order` → `id` 로 늘 같습니다. 커서는 "마지막으로 받은 줄의 (sort_order, id)"를 담은 글자이고, 다음 쪽은 그 줄 **다음**부터 줍니다.
  그래서 쪽을 넘기는 사이에 다른 관리자가 줄을 더하거나 지워도 같은 줄이 두 번 나오거나 건너뛰지 않습니다(쪽 번호 방식과 다른 점).
- `total` 은 검색어에 맞는 전체 줄 수입니다(쪽과 상관없이). 화면은 "전체 11개 중 10개 표시"처럼 씁니다.
- 커서 글자는 열어 보지 말고 그대로 돌려보내세요. 틀린 커서는 `400`, `limit` 이 1~50 밖이면 `400`.

### GET /admin/events · POST /admin/events · PUT /admin/events/{id} · DELETE /admin/events/{id}

- `GET` → `{ "items": [Event + "updated_at", "updated_by"], "next_cursor": "…" | null, "total": 11 }` (한국어, `sort_order` 차례, 쪽 나눔은 위 `limit` · `cursor`)
- `POST` 몸통: Event 모양(`id` 포함), `201` 로 만든 줄. `PUT` 몸통: Event 모양(`id` 빼고), `200` 로 고친 줄. `DELETE` → `204`.
- 검사: `id` 영문 소문자 · 숫자 · `-` 3~40자 / `name` 1~60자 / `months` 1~12 중 하나 이상 / `region_id` · `place_id` · `specialty_ids` 는 있는 것만(`place_id` 는 비울 수 있음) / 날짜 `YYYY-MM-DD`, `last_end` 는 `last_start` 이후 / 주소 칸은 `http(s)://` 또는 `""` / `checked_on` 필수.

### GET /admin/places · POST /admin/places · PUT /admin/places/{id} · DELETE /admin/places/{id}

- 몸통: Place 모양(`at` 대신 `map_angle` 정수 0~359, `map_distance` 0~1.2). 지울 때 그 장소를 쓰던 축제의 `place_id` 는 비웁니다.
- 검사: `kind` 는 시장 · 식당 · 카페 · 체험·전시 / `specialty_ids` 하나 이상, 있는 것만 / `modes` 는 버스 · 도보 · 배 · 차 / `market_days` 는 오일장 날의 끝자리 0~9 / `map_url` · `source_url` 은 `http(s)://` 또는 `""` / `checked_on`(자료 기준일) 필수.

### GET /admin/specialties · PUT /admin/specialties/{id}

- 추가 · 삭제는 없습니다(사진 · 퀴즈 · 지도가 특산물 id 에 엮여 있음).
- `PUT` 몸통은 고칠 칸만: `{ "story": "…", "history": "…", "season_months": [12, 1, 2] }`. `story` 1~300자, `history` 0~1000자, `season_months` 1~12 중 하나 이상.
- 체험도 고치려면 `"experiences": [{ "price": 25000, "checked_on": "2026-12-08", "source_url": "https://…" }]` 를 **지금 있는 체험마다 같은 차례로** 보냅니다(비용 0~1,000,000 원 정수, 기준일 필수). 이름 · 설명은 번역과 묶여 있어 고치지 않습니다. 빼면 체험은 그대로.

### GET /admin/members · DELETE /admin/members/{id} (회원 관리)

- `GET` → `{ "items": [Member], "next_cursor": "…" | null, "total": 3 }`. 차례는 **최근 가입한 회원부터**(가입 시각 → id), 쪽 나눔 · 검색은 위와 같습니다.

```json
{ "id": "6f1c…", "login_id": "jeju_fan", "nickname": "귤사랑", "joined_at": "2026-12-04T10:00:00+00:00",
  "privacy_version": "2026-12-04", "privacy_agreed_at": "2026-12-04T10:00:00+00:00", "is_admin": false }
```

- 비밀번호 해시 · 토큰은 주지 않습니다. 회원은 이메일 · 전화번호 · 이름을 처음부터 받지 않습니다.
- `DELETE` → `204`. 그 회원을 탈퇴와 똑같이 **완전 삭제**합니다(위 "완전 삭제"). 되돌릴 수 없습니다.
  - 없는 회원 `404`, 나 자신 `400`(내 정보 화면에서 비밀번호로 탈퇴), 관리자 `409`(SQL Editor 에서 `is_admin` 을 끈 뒤에 지움 — 관리자 지정을 SQL 에서만 하는 규칙과 같게).
- 관리자를 켜거나 끄는 것 · 닉네임 바꾸기 · 비밀번호 보기는 없습니다.
- 주소에는 아이디가 아니라 회원 id(UUID)를 씁니다(서버 기록에 아이디가 남지 않게).

### POST /admin/assist (AI 에게 시키기)

관리자가 말로 시키면 Gemini(서버 키)가 **바꿀 내용 제안**을 만듭니다. 이 주소는 DB 를 바꾸지 않습니다.
관리자가 제안을 보고 **적용**을 누르면 화면이 위의 `POST · PUT · DELETE /admin/...` 를 부르고, 서버가 그때 다시 검사합니다.

몸통: `{ "message": "우도 소라축제 올해 날짜를 2027-04-24 ~ 25 로 바꿔 줘" }` (1~1000자)

응답:

```json
{
  "reply": "우도 소라축제의 최근 날짜를 바꾸는 제안이에요. 공식 누리집에서 날짜를 한 번 더 확인해 주세요.",
  "changes": [
    {
      "op": "update", "kind": "events", "id": "udo-sora-festival", "name": "우도 소라축제",
      "reason": "관리자가 알려 준 2027년 날짜",
      "body": { "...": "적용할 때 PUT /admin/events/udo-sora-festival 에 그대로 보낼 몸통" },
      "changed": [ { "field": "last_start", "before": "2026-04-25", "after": "2027-04-24" } ],
      "problem": ""
    }
  ]
}
```

- `op`: `create` · `update` · `delete`, `kind`: `events` · `places` · `specialties`. 한 번에 10개까지.
- `body`: 적용할 때 보낼 몸통(`delete` 는 `null`). `update` 는 지금 줄에 바뀌는 칸만 덮어 만든 전체 몸통입니다.
- `changed`: 바뀌는 칸과 전 · 후 값(`create` 는 채운 칸, `delete` 는 빈 목록).
- `problem`: 서버 검사에 걸리면 한국어 설명(예: 특산물 추가, 없는 id, 틀린 날짜). 비어 있지 않으면 화면은 **적용** 단추를 끕니다.
- AI 는 관리자가 말하지 않은 날짜 · 주소 · 링크를 지어내지 않고 비워 두라고 지시받습니다. 새 축제의 `checked_on` 이 비면 오늘(한국 시간)로 채웁니다.
- 오류: 서버에 Gemini 키가 없으면 `503`, Gemini 가 답하지 못하면 `502`, Gemini 사용량이 다 찼거나 관리자마다 5분에 20번을 넘기면 `429`, 그 밖은 관리자 주소와 같습니다(401 · 403 · 400).
