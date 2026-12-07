-- 퀴즈 기록 계정 저장 (선택). 회원이 퀴즈 화면에서 켰을 때만 한 줄 생깁니다.
-- 기본은 기기에만 저장하고, 켜면 다른 기기에서도 기록 · 배지를 이어 봅니다.
-- 저장을 끄면 서버가 이 줄을 지우고, 탈퇴하면 회원 줄과 함께 지워집니다(on delete cascade).
-- Supabase SQL Editor 에서 한 번 실행합니다(여러 번 실행해도 괜찮음).

create table if not exists public.quiz_records (
  member_id   uuid primary key references public.members(id) on delete cascade,
  record      jsonb not null,               -- 푼 수 · 맞힌 수 · 판 수 · 유형별 · 맞힌 특산물 id · 푼 날짜
  agreed_at   timestamptz not null default now(),  -- 계정 저장에 동의한(처음 켠) 시각
  updated_at  timestamptz not null default now()
);

-- 웹·앱의 공개 키(anon)로는 못 읽고 못 씁니다. 우리 서버(service_role)만.
alter table public.quiz_records enable row level security;
revoke all on public.quiz_records from anon, authenticated;
grant all on public.quiz_records to service_role;
