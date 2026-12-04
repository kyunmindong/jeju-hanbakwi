-- 사이트 회원 (구글 로그인이 아닌, 이 사이트에만 쓰는 아이디 · 닉네임 · 비밀번호)
-- 이메일 · 전화번호 · 이름은 받지 않습니다. 비밀번호는 복원할 수 없게 바꾼 값(scrypt)만 둡니다.
-- 가입할 때 받은 만 14세 이상 확인과 개인정보 수집 · 이용 동의의 시각 · 방침 버전을 함께 남깁니다.
-- 탈퇴하면 이 줄을 지우고, 그 회원의 로그인 토큰도 함께 지워집니다(on delete cascade).

create table if not exists public.members (
  id                 uuid primary key default gen_random_uuid(),
  login_id           text not null unique check (login_id ~ '^[a-z][a-z0-9_]{3,19}$'),
  nickname           text not null check (char_length(nickname) between 2 and 12),
  password_hash      text not null,
  over_14            boolean not null check (over_14),
  privacy_version    text not null,
  privacy_agreed_at  timestamptz not null default now(),
  joined_at          timestamptz not null default now()
);

-- 로그인 토큰. 원문이 아니라 SHA-256 해시만 둡니다. 30일 뒤 끝납니다(서버가 확인).
create table if not exists public.member_sessions (
  token_hash  text primary key,
  member_id   uuid not null references public.members(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index if not exists member_sessions_member_idx on public.member_sessions(member_id);

-- 웹·앱의 공개 키(anon)로는 못 읽고 못 씁니다. 우리 서버(service_role)만.
alter table public.members enable row level security;
alter table public.member_sessions enable row level security;
revoke all on public.members from anon, authenticated;
revoke all on public.member_sessions from anon, authenticated;
grant all on public.members to service_role;
grant all on public.member_sessions to service_role;
