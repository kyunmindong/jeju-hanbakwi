-- 관리자 모드 (docs/api.md "관리자")
-- 1) 회원 중 관리자 표시. 화면에서는 만들 수 없고, 이 SQL Editor 에서만 켭니다:
--      update public.members set is_admin = true where login_id = '내아이디';
-- 2) 관리자가 고친 줄에 언제 · 누가 고쳤는지 남깁니다(축제 · 만날 곳 · 특산물).
-- 이미 있는 줄은 그대로 두고 칸만 더합니다(다시 실행해도 괜찮음).

alter table public.members     add column if not exists is_admin   boolean not null default false;

alter table public.events      add column if not exists updated_at timestamptz;
alter table public.events      add column if not exists updated_by text not null default '';
alter table public.places      add column if not exists updated_at timestamptz;
alter table public.places      add column if not exists updated_by text not null default '';
alter table public.specialties add column if not exists updated_at timestamptz;
alter table public.specialties add column if not exists updated_by text not null default '';

-- 보안은 그대로: 이 표들은 RLS 가 켜져 있고 웹 · 앱의 공개 키(anon)로는 못 읽고 못 씁니다.
-- 고치기도 비밀 키를 가진 우리 서버(FastAPI)만 하고, 서버가 관리자인지 확인합니다.
