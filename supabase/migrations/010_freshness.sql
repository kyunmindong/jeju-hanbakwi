-- 자료 기준일 (docs/api.md "Place" · "Specialty")
-- 만날 곳과 체험(비용)은 바뀔 수 있어, 언제 · 어디서 확인한 자료인지 화면에 함께 보여 줍니다.
-- 1) 만날 곳: checked_on(자료 기준일) · source_url(확인한 곳)
-- 2) 체험(specialties.experiences 의 각 항목): checked_on · source_url
-- 지금 있는 자료는 정리한 날(2026-12-02)을 기준일로 넣습니다. 관리 화면에서 고칠 수 있습니다.
-- 다시 실행해도 괜찮습니다(칸이 있으면 두고, 비어 있는 것만 채움).

alter table public.places add column if not exists checked_on date;
alter table public.places add column if not exists source_url text not null default '';
update public.places set checked_on = date '2026-12-02' where checked_on is null;

update public.specialties s
set experiences = (
  select coalesce(jsonb_agg(
           case when e ? 'checked_on' then e
                else e || jsonb_build_object('checked_on', '2026-12-02', 'source_url', coalesce(e->>'source_url', ''))
           end order by n), '[]'::jsonb)
  from jsonb_array_elements(s.experiences) with ordinality as x(e, n)
)
where jsonb_array_length(s.experiences) > 0;

-- 보안은 그대로: 이 표들은 RLS 가 켜져 있고 우리 서버(service_role)만 읽고 씁니다.
