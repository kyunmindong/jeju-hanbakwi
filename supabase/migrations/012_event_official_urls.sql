-- 축제 공식 안내 주소 채우기 · 도새기축제 일정 (2026-12-07 확인).
-- 전용 홈페이지가 있으면 그 주소, 없으면 제주관광공사 비짓제주 · 한국관광공사 대한민국 구석구석의 축제 안내.
-- 제주 도새기축제는 공식 안내 페이지를 찾지 못해 비워 둡니다.
-- Supabase SQL Editor 에서 한 번 실행합니다(여러 번 실행해도 같음).

update public.events set official_url = 'https://www.visitjeju.net/kr/detail/view?contentsid=CNTS_000000000018491' where id = 'udo-sora-festival';
update public.events set official_url = 'https://www.visitjeju.net/kr/festival/view?contentsid=CNTS_300000000014180' where id = 'gapado-barley-festival';
update public.events set official_url = 'https://www.visitjeju.net/kr/festival/view?contentsid=CNTS_300000000014277' where id = 'bomok-jaridom-festival';
update public.events set official_url = 'https://xn--w39ap6a120byyfq5af5t8kbl1x.kr/' where id = 'hairtail-festival';
update public.events set official_url = 'https://korean.visitkorea.or.kr/kfes/detail/fstvlDetail.do?fstvlCntntsId=2de24540-1c20-4ec5-8f29-19aa92ab4ea5' where id = 'gwangeo-festival';

-- 제주 도새기축제: 2026년은 10월 17~18일 새별오름에서 열림(제주의소리 기사로 확인).
update public.events set
  venue = '새별오름 (애월읍)',
  schedule = '해마다 10월, 주말 이틀 (2026년은 10월 17~18일)',
  last_start = '2026-10-17', last_end = '2026-10-18',
  source_url = 'https://www.jejusori.net/news/articleView.html?idxno=507450', checked_on = '2026-12-07',
  translations = jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(translations,
    '{en,venue}', '"Saebyeol Oreum (Aewol-eup)"'), '{en,schedule}', '"Every October, over a weekend (17–18 October in 2026)"'),
    '{ja,venue}', '"セビョルオルム(涯月邑)"'), '{ja,schedule}', '"毎年10月、週末の2日間(2026年は10月17〜18日)"'),
    '{zh,venue}', '"晓星岳(涯月邑)"'), '{zh,schedule}', '"每年10月，周末两天(2026年为10月17日至18日)"')
where id = 'dosaegi-festival';
