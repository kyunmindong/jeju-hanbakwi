-- 003_gotgan.sql — 제주 곳간(지역별 특산물) 테이블
-- Supabase 대시보드 > SQL Editor 에서 001·002 다음에 실행합니다. (여러 번 실행해도 안전)
-- 데이터는 supabase/seed_gotgan.sql 로 넣습니다.
--
-- id 를 숫자 대신 글자("omegi", "gujwa")로 둔 까닭: 화면 주소와 사진 파일 이름에 그대로 쓰고,
-- 특산물 ↔ 만나는 곳을 서로 이어 줄 때도 이 글자 id 를 씁니다.

-- 1) 지역 ------------------------------------------------------------------
create table if not exists public.regions (
  id            text primary key,                 -- 예: gujwa
  sort_order    int  not null default 0,          -- 화면에 보여 줄 차례
  name          text not null,                    -- 예: 구좌·조천
  city          text not null,                    -- 제주시 · 서귀포시 (두 시에 걸치면 함께 적음)
  summary       text not null default '',
  angles        int[],                            -- 그린 지도 위 구역의 각도 [시작, 끝]. 한라산은 null
  citrus_tons   int,                              -- 감귤 생산량(톤, 공공데이터). 자료가 없는 지역은 null
  citrus_farms  int,                              -- 감귤 농가 수(공공데이터)
  facilities    int                               -- 농산물 가공시설 수(공공데이터)
);

-- 2) 특산물 ----------------------------------------------------------------
-- 성분·특산품·체험은 특산물 하나에 딸린 짧은 목록이라 따로 테이블을 만들지 않고 jsonb 로 함께 둡니다.
create table if not exists public.specialties (
  id             text primary key,                -- 예: omegi
  region_id      text not null references public.regions (id) on delete cascade,
  sort_order     int  not null default 0,
  name           text not null,
  category       text not null,                   -- 과일 · 채소 · 곡물 · 수산물 · 축산물 · 임산물 · 차 · 전통 음식
  feel           text[] not null default '{}',    -- 맛과 느낌 낱말
  season_months  int[]  not null default '{}',    -- 제철 달 (1~12)
  story          text not null default '',        -- 한 줄 소개
  history        text not null default '',        -- 제주의 역사와의 관련
  nutrients      jsonb not null default '[]',     -- [{name, effect}]
  products       jsonb not null default '[]',     -- [{id, name, description, history, nutrients}]
  experiences    jsonb not null default '[]'      -- [{name, price, duration, description}]
);

create index if not exists specialties_region_idx on public.specialties (region_id, sort_order);

-- 3) 만나는 곳 (시장·식당·카페·체험) ----------------------------------------
create table if not exists public.places (
  id             text primary key,                -- 예: dongmun-market
  sort_order     int  not null default 0,
  name           text not null,
  kind           text not null,                   -- 시장 · 식당 · 카페 · 체험·전시
  area           text not null default '',        -- 읍·면·동 정도의 대략적인 위치
  description    text not null default '',
  specialty_ids  text[] not null default '{}',    -- 여기서 만날 수 있는 특산물 id
  map_angle      int  not null,                   -- 그린 지도 위 자리: 섬 가운데에서 본 각도
  map_distance   real not null                    -- 해안까지를 1 로 본 거리
);

create index if not exists places_specialty_ids_idx on public.places using gin (specialty_ids);

-- 4) 보안 ------------------------------------------------------------------
-- 001 과 같은 방식: RLS 를 켜고 정책을 만들지 않아, 비밀 키를 가진 우리 서버만 읽습니다.
alter table public.regions     enable row level security;
alter table public.specialties enable row level security;
alter table public.places      enable row level security;

revoke all on public.regions, public.specialties, public.places from anon, authenticated;
grant  all on public.regions, public.specialties, public.places to service_role;
