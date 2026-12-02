-- 005_gotgan_travel.sql — 여행자에게 쓸모 있는 정보: 가는 길 · 지역의 자연환경과 이야기 · 축제 달력
-- Supabase 대시보드 > SQL Editor 에서 004 다음에 실행합니다. (여러 번 실행해도 안전)
-- 데이터는 supabase/seed_gotgan.sql 이 함께 넣습니다. 이 파일을 먼저 실행한 뒤 seed 를 다시 실행하세요.
--
-- 서버는 이 칸들이 아직 없어도 빈 값으로 돌려주도록 만들었습니다(배포 순서가 바뀌어도 화면이 죽지 않게).

-- 1) 만나는 곳: 가는 길 --------------------------------------------------------
-- 갈 수 있는 방법(modes)과 올레 코스(olle)는 화면이 거르기·그림에 쓰는 "값"이라 번역하지 않습니다.
-- 가는 길 · 걷기 안내 글(how_to_get, walk_tip)만 translations 로 번역합니다.
alter table public.places add column if not exists modes       text[]  not null default '{}';  -- 버스 · 도보 · 배 · 차
alter table public.places add column if not exists car_free    boolean not null default false; -- 차 없이 다녀오기 쉬운가
alter table public.places add column if not exists how_to_get  text    not null default '';
alter table public.places add column if not exists walk_tip    text    not null default '';
alter table public.places add column if not exists olle        text[]  not null default '{}';  -- 제주올레 코스 번호 (예: 1-1)
alter table public.places add column if not exists market_days int[]   not null default '{}';  -- 오일장 날의 끝자리 (예: {2,7})

-- 2) 지역: 잘 자라는 까닭과 생활 이야기 -------------------------------------------
-- 짧은 목록이라 특산물의 성분처럼 jsonb 로 둡니다.
--   environment: [{"factor": "흙", "text": "..."}]   factor = 바람 · 흙 · 바다 · 지형 · 햇볕 · 물
--   stories:     [{"title": "...", "text": "..."}]
alter table public.regions add column if not exists environment jsonb not null default '[]';
alter table public.regions add column if not exists stories     jsonb not null default '[]';

-- 3) 축제 달력 -----------------------------------------------------------------
-- 날짜는 해마다 바뀌므로, "보통 열리는 달(months)"로 달력을 그리고
-- 확인한 가장 최근 회차의 날짜(last_start, last_end)와 확인한 날(checked_on)을 함께 둡니다.
create table if not exists public.events (
  id              text primary key,                -- 예: bangeo-festival
  sort_order      int  not null default 0,
  name            text not null,
  months          int[] not null default '{}',     -- 보통 열리는 달 (1~12)
  region_id       text references public.regions (id) on delete set null,
  place_id        text references public.places (id) on delete set null,
  venue           text not null default '',
  summary         text not null default '',
  specialty_ids   text[] not null default '{}',    -- 주제 특산물
  has_experience  boolean not null default false,
  experience      text not null default '',
  schedule        text not null default '',        -- 예: 해마다 11월 중순
  last_start      date,
  last_end        date,
  official_url    text not null default '',       -- 공식 홈페이지 (못 찾으면 빈 글)
  source_url      text not null default '',       -- 날짜를 확인한 기사·안내 쪽
  checked_on      date not null,
  translations    jsonb not null default '{}'
);

create index if not exists events_months_idx on public.events using gin (months);

-- 4) 보안: 003 과 같이 비밀 키를 가진 우리 서버만 읽습니다.
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant  all on public.events to service_role;
