-- 006_gotgan_map_url.sql — 만나는 곳을 카카오맵에서 볼 수 있는 링크
-- Supabase 대시보드 > SQL Editor 에서 005 다음에 실행합니다. (여러 번 실행해도 안전)
-- 데이터는 supabase/seed_gotgan.sql 이 함께 넣습니다. 이 파일을 먼저 실행한 뒤 seed 를 다시 실행하세요.
--
-- 우리 지도는 그림이라 정확한 좌표가 없습니다. 그래서 좌표 대신 카카오맵 "검색" 링크를 둡니다.
-- 검색 첫 결과가 그 장소인지 사람이 확인한 검색어로 만들었습니다(web/src/lib/places.ts).
-- 링크는 언어와 상관없이 같아 번역하지 않습니다. 칸이 없거나 비어 있으면 화면은 버튼을 숨깁니다.
alter table public.places add column if not exists map_url text not null default '';
