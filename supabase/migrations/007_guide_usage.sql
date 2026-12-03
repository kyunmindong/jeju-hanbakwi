-- 학습 안내자(챗봇) 무료 이용 횟수: 로그인한 사람마다 한국 날짜 하루 3번 (서버의 Gemini 키를 쓸 때만 셉니다)
-- 본인 Gemini 키로 묻는 것은 세지 않고, 그 키는 DB 어디에도 저장하지 않습니다.

create table if not exists public.guide_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  day      date not null,                               -- 한국 시간 기준 날짜
  count    int  not null default 0 check (count >= 0),
  primary key (user_id, day)
);

-- 웹·앱의 공개 키(anon)로는 못 읽고 못 씁니다. 우리 서버(service_role)만.
alter table public.guide_usage enable row level security;
revoke all on public.guide_usage from anon, authenticated;
grant  all on public.guide_usage to service_role;

-- 한도 안이면 1 더하고 true, 이미 다 썼으면 false. (동시에 여러 번 눌러도 한도를 넘지 않게 한 문장으로)
create or replace function public.take_guide_use(p_user uuid, p_day date, p_limit int)
returns boolean
language plpgsql
as $$
declare
  taken int;
begin
  if p_limit < 1 then
    return false;
  end if;
  insert into public.guide_usage as g (user_id, day, count)
  values (p_user, p_day, 1)
  on conflict (user_id, day) do update set count = g.count + 1
  where g.count < p_limit
  returning g.count into taken;
  return taken is not null;
end;
$$;

-- 답을 받지 못했으면 가져간 1번을 돌려줍니다.
create or replace function public.give_back_guide_use(p_user uuid, p_day date)
returns void
language sql
as $$
  update public.guide_usage set count = count - 1
  where user_id = p_user and day = p_day and count > 0;
$$;

revoke all on function public.take_guide_use(uuid, date, int) from public, anon, authenticated;
revoke all on function public.give_back_guide_use(uuid, date) from public, anon, authenticated;
grant execute on function public.take_guide_use(uuid, date, int) to service_role;
grant execute on function public.give_back_guide_use(uuid, date) to service_role;
