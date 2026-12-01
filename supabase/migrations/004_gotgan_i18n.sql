-- 004_gotgan_i18n.sql — 제주 곳간 글의 영어·일본어·중국어 번역 칸
-- Supabase 대시보드 > SQL Editor 에서 003 다음에 실행합니다. (여러 번 실행해도 안전)
-- 데이터는 supabase/seed_gotgan.sql 이 함께 넣습니다.
--
-- 언어마다 칸(name_en, name_ja …)을 늘리지 않고 jsonb 하나에 모은 까닭:
-- 특산물에는 성분 · 특산품 · 체험처럼 목록으로 된 글이 많아, 언어마다 같은 모양의 묶음을 통째로 두는 편이 단순합니다.
--   예) {"en": {"name": "Omegi-tteok", "story": "...", "products": {"omegi-sul": {...}}}, "ja": {...}, "zh": {...}}
-- 서버(services/gotgan.py)가 요청한 언어의 글을 원래 칸 위에 덮어서 돌려줍니다. 번역이 없으면 한국어 그대로.

alter table public.regions     add column if not exists translations jsonb not null default '{}';
alter table public.specialties add column if not exists translations jsonb not null default '{}';
alter table public.places      add column if not exists translations jsonb not null default '{}';
