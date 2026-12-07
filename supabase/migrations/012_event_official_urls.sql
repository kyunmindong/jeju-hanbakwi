-- 축제 공식 안내 주소 채우기 (2026-12-07 확인).
-- 전용 홈페이지가 있으면 그 주소, 없으면 제주관광공사 비짓제주 · 한국관광공사 대한민국 구석구석의 축제 안내.
-- 제주 도새기축제는 공식 안내 페이지를 찾지 못해 비워 둡니다.
-- Supabase SQL Editor 에서 한 번 실행합니다(여러 번 실행해도 같음).

update public.events set official_url = 'https://www.visitjeju.net/kr/detail/view?contentsid=CNTS_000000000018491' where id = 'udo-sora-festival';
update public.events set official_url = 'https://www.visitjeju.net/kr/festival/view?contentsid=CNTS_300000000014180' where id = 'gapado-barley-festival';
update public.events set official_url = 'https://www.visitjeju.net/kr/festival/view?contentsid=CNTS_300000000014277' where id = 'bomok-jaridom-festival';
update public.events set official_url = 'https://xn--w39ap6a120byyfq5af5t8kbl1x.kr/' where id = 'hairtail-festival';
update public.events set official_url = 'https://korean.visitkorea.or.kr/kfes/detail/fstvlDetail.do?fstvlCntntsId=2de24540-1c20-4ec5-8f29-19aa92ab4ea5' where id = 'gwangeo-festival';
