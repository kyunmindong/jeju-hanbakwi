-- 학습 안내자(챗봇) 무료 이용 횟수: 기기(브라우저 · 휴대폰)마다 한국 날짜 하루 3번 + 사이트 전체 하루 상한
-- 서버의 Gemini 키로 답할 때만 셉니다. 본인 Gemini 키로 묻는 것은 세지 않고, 그 키는 DB 어디에도 저장하지 않습니다.
-- 기기 번호는 화면이 처음 열 때 만든 무작위 번호(UUID)라 누구인지 알 수 없습니다. 전체 상한은 device = '*' 한 줄로 셉니다.

-- 앞선 로그인 방식 초안(사용자별 표)을 이미 실행했어도 깨끗이 바꿉니다.
drop function if exists public.take_guide_use(uuid, date, int);
drop function if exists public.give_back_guide_use(uuid, date);
drop table if exists public.guide_usage;

create table public.guide_usage (
  device  text not null,                                -- 기기 번호(UUID) 또는 '*'(사이트 전체)
  day     date not null,                                -- 한국 시간 기준 날짜
  count   int  not null default 0 check (count >= 0),
  primary key (device, day)
);

-- 웹·앱의 공개 키(anon)로는 못 읽고 못 씁니다. 우리 서버(service_role)만.
alter table public.guide_usage enable row level security;
revoke all on public.guide_usage from anon, authenticated;
grant  all on public.guide_usage to service_role;

-- 기기 한도와 전체 한도 안이면 둘 다 1 더하고 'ok'. 기기가 다 썼으면 'device', 전체가 다 찼으면 'total'.
-- (동시에 여러 번 눌러도 한도를 넘지 않게 DB 안에서 한 번에 셉니다)
create or replace function public.take_guide_use(p_device text, p_day date, p_limit int, p_total int)
returns text
language plpgsql
as $$
declare
  taken int;
begin
  if p_device = '*' or p_limit < 1 or p_total < 1 then
    return 'device';
  end if;
  insert into public.guide_usage as g (device, day, count) values (p_device, p_day, 1)
  on conflict (device, day) do update set count = g.count + 1 where g.count < p_limit
  returning g.count into taken;
  if taken is null then
    return 'device';
  end if;
  taken := null;
  insert into public.guide_usage as g (device, day, count) values ('*', p_day, 1)
  on conflict (device, day) do update set count = g.count + 1 where g.count < p_total
  returning g.count into taken;
  if taken is null then
    update public.guide_usage set count = count - 1 where device = p_device and day = p_day and count > 0;
    return 'total';
  end if;
  return 'ok';
end;
$$;

-- 답을 받지 못했으면 가져간 1번을 기기와 전체 모두 돌려줍니다.
create or replace function public.give_back_guide_use(p_device text, p_day date)
returns void
language sql
as $$
  update public.guide_usage set count = count - 1
  where device in (p_device, '*') and day = p_day and count > 0;
$$;

revoke all on function public.take_guide_use(text, date, int, int) from public, anon, authenticated;
revoke all on function public.give_back_guide_use(text, date) from public, anon, authenticated;
grant execute on function public.take_guide_use(text, date, int, int) to service_role;
grant execute on function public.give_back_guide_use(text, date) to service_role;
