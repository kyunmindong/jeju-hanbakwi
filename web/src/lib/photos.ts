// 특산물·특산품 사진. 위키미디어 공용에서 라이선스가 분명한 사진만 골랐습니다.
// - CC0(권리 포기) · 퍼블릭 도메인: 출처 표시 의무 없음
// - CC BY · CC BY-SA: 저작자와 라이선스를 보여 주면 쓸 수 있음 (2026-12-01 부터 허용. 비영리 NC · 변경금지 ND 는 쓰지 않음)
// 그래서 화면에는 모든 사진 아래에 저작자 · 라이선스 · 원본 링크를 붙입니다(SpecialtyPhoto, ProductPhoto).
// 파일은 public/photos/ 에 줄여 넣었습니다(특산물 가로 1600px 안팎, 특산품 960px). 바깥 사이트가 막혀도 나오게 하려고요.
//
// 제주에서 찍은 사진이 아닌 것이 많아, alt 에는 사진에 실제로 보이는 것을 적었습니다.
// 갈치국 · 방어 맑은탕 · 말린 고사리는 그 음식 사진이 없어 가장 비슷한 사진(대구탕 · 절인 고사리)을 쓰고 alt 에 그렇게 적었습니다. 전체 목록: docs/photo-credits.md

export type Photo = {
  src: string; // public 폴더 기준 주소
  alt: string; // 사진을 볼 수 없는 사람을 위한 설명
  author: string;
  license: string; // "CC0", "퍼블릭 도메인", "CC BY 2.0", "CC BY-SA 4.0" 처럼
  page: string; // 위키미디어 공용 원본 페이지
};

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const make =
  (folder: "specialties" | "products") =>
  (id: string, alt: string, author: string, license: string, file: string): Photo => ({
    src: `/photos/${folder}/${id}.jpg`,
    alt,
    author,
    license,
    page: COMMONS + file,
  });
const photo = make("specialties");
const productPhoto = make("products");

/** 특산물 사진 (특산물 id → 사진). 상세 화면 위쪽에 넓게 보여 줍니다. */
export const SPECIALTY_PHOTOS: Record<string, Photo> = {
  omegi: photo("omegi", "나무 함지박에서 손으로 동글납작하게 빚은 오메기떡 반죽", "대한민국 정부(Korea.net)", "CC BY-SA 2.0", "Jeju_Island_20141129_22_(15742851197).jpg"),
  "black-pork": photo("black-pork", "얼룩무늬 접시에 허브와 깨를 올려 낸 윤기 나는 돼지 삼겹살 요리", "RegionVisitor90", "CC0", "Seaton_Hotel_20260507-121306.jpg"),
  carrot: photo("carrot", "흙에서 막 뽑아 손에 든 당근 한 묶음", "Sirjat", "CC0", "Carrot_harvesting.jpg"),
  abalone: photo("abalone", "붉은 갈색 껍데기의 둥근전복(참전복) 한 마리", "Jan Delsing", "퍼블릭 도메인", "Haliotis_discus.jpg"),
  peanut: photo("peanut", "그물무늬 껍질째인 땅콩을 가까이서 찍은 모습", "Andrew Malone", "CC BY 2.0", "Peanuts_(2365314146).jpg"),
  radish: photo("radish", "무청이 달린 굵고 흰 조선무 여러 개", "Daderot", "CC0", "Korean_radish_-_Massachusetts.jpg"),
  "agar-seaweed": photo("agar-seaweed", "바닷가 바위에 붙어 자란 붉은 갈색의 우뭇가사리", "葉子", "CC0", "Gelidium_amansii_216164294.jpg"),
  buckwheat: photo("buckwheat", "하얀 메밀꽃이 가득 핀 언덕 밭과 파란 하늘", "Areum914", "CC BY-SA 4.0", "%EB%A9%94%EB%B0%80%EA%BD%83_%EA%B5%B0%EB%9D%BD.jpg"),
  okdom: photo("okdom", "분홍빛 몸에 노란 줄무늬 꼬리를 가진 옥돔이 수족관에서 헤엄치는 모습", "Totti", "CC BY-SA 4.0", "Branchiostegus_japonicus_Toba.jpg"),
  tangerine: photo("tangerine", "초록 잎 사이에 주렁주렁 달린 주황색 온주밀감", "Batholith", "퍼블릭 도메인", "Citrus_unshiu_20101127_c.jpg"),
  hallabong: photo("hallabong", "꼭지가 볼록 튀어나온 한라봉(부지화) 여러 개", "Thad Zajdowicz", "CC0", "Sumo_citrus.jpg"),
  hairtail: photo("hairtail", "은빛으로 길게 뻗은 갈치 한 마리와 길이를 재는 자", "Hariprasad Shetty10", "CC0", "Trichiurus_lepturus_mangaluru.jpg"),
  "green-tea": photo("green-tea", "제주 서광리 오설록 녹차밭의 줄지어 다듬어진 차나무", "lumoplank", "CC0", "O%27Sulloc_Tea_Fields,_Jeju_-_Osulloc2567.jpg"),
  yellowtail: photo("yellowtail", "등이 푸르고 배가 은빛인 방어를 그린 옛 물고기 그림", "가와하라 게이가 (시볼트 수집품)", "퍼블릭 도메인", "Naturalis_Biodiversity_Center_-_RMNH.ART.197_-_Seriola_quinqueradiata_Temminck_and_Schlegel_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg"),
  garlic: photo("garlic", "껍질이 보랏빛인 통마늘 두 통과 쪽마늘", "Ivar Leidus", "CC BY-SA 4.0", "Garlic_bulbs_and_cloves.jpg"),
  barley: photo("barley", "까끄라기가 긴 초록 보리 이삭이 가득한 보리밭", "Gerda Arendt", "CC0", "Barley_field,_Ehrenbach,_detail.jpg"),
  broccoli: photo("broccoli", "브로콜리가 이랑을 따라 길게 줄지어 자라는 밭", "Schlaghecken Josef", "CC BY-SA 4.0", "Brokkoli_Feld_mit_Erntegasse-Josef_Schlaghecken.jpg"),
  cactus: photo("cactus", "손바닥 모양 줄기에 붉은 열매가 맺힌 선인장(백년초와 같은 종)", "Jebulon", "CC0", "Opuntia_ficus_indica_Spain.jpg"),
  shiitake: photo("shiitake", "갓 겉면에 흰 무늬가 있는 표고버섯 두 개", "Batholith", "퍼블릭 도메인", "Lentinula_edodes_20101113_a.jpg"),
  bracken: photo("bracken", "삶아서 보랏빛이 도는 고사리 줄기를 한데 모은 모습", "Fumikas Sagisavas", "CC0", "Mild_bracken.jpg"),
};

/** 특산품 사진 (특산품 id → 사진). 카드에 4:3 으로 잘라 보여 줍니다. */
export const PRODUCT_PHOTOS: Record<string, Photo> = {
  "omegi-sul": productPhoto("omegi-sul", "술을 빚으려고 나무 그릇에 잘게 부숴 담은 누룩", "대한민국 정부(Korea.net)", "CC BY-SA 2.0", "Jeju_Island_20141129_13_(15742850077).jpg"),
  "omegi-dessert": productPhoto("omegi-dessert", "흑임자·콩·팥 등 여러 색 고물을 묻혀 접시에 담은 작은 경단", "Hyeon-Jeong Suk", "CC BY 2.0", "Gyeongdan.jpg"),
  dombe: productPhoto("dombe", "나무 도마에 썰어 올린 삶은 돼지고기(돔베고기)와 상추", "신동혁", "CC0", "Dombe-gogi.jpg"),
  momguk: productPhoto("momguk", "모자반을 듬뿍 넣고 고춧가루를 올린 걸쭉한 몸국 한 그릇", "공석배", "CC BY 4.0", "%EC%8B%A0%EC%84%A4%EC%98%A4%EB%A6%84_%EB%AA%B8%EA%B5%AD.jpg"),
  "carrot-juice": productPhoto("carrot-juice", "유리잔에 담긴 주황빛 당근 주스와 당근 몇 개", "Salix", "CC BY 3.0", "GlassOfJuice_and_carrots.JPG"),
  "carrot-cake": productPhoto("carrot-cake", "대리석 탁자 위 금테 접시에 호두를 올린 당근 케이크 한 조각", "Andy Li", "CC0", "Carrot_cake_-_Milfey_Patisserie_2026-09-07.jpg"),
  "peanut-icecream": productPhoto("peanut-icecream", "제주 바닷가 현무암 위에 놓인, 땅콩 가루를 뿌린 땅콩 아이스크림", "Bohyunlee", "CC BY-SA 4.0", "%EB%95%85%EC%BD%A9%EC%95%84%EC%9D%B4%EC%8A%A4%ED%81%AC%EB%A6%BC.JPG"),
  "peanut-roasted": productPhoto("peanut-roasted", "푸른 무늬 그릇에 담긴 속껍질이 붉은 볶은 땅콩", "Gogerr", "CC BY-SA 4.0", "Dry_Roasted_Virginia_Peanuts.jpg"),
  "radish-dried": productPhoto("radish-dried", "가늘게 썰어 말린 무(무말랭이) 한 무더기", "Ocdp", "CC0", "Kiriboshi_daikon_001.jpg"),
  umu: productPhoto("umu", "파란 꽃무늬 그릇에 국수처럼 뽑아 담은 투명한 우무", "Ocdp", "CC0", "Tokoroten_001.jpg"),
  "umu-pudding": productPhoto("umu-pudding", "한천으로 굳혀 과일을 올린 둥근 우유 초콜릿 젤리 푸딩", "MondBriller", "CC BY-SA 4.0", "Agar_-_Agar_Coklat_Susu.jpg"),
  "abalone-porridge": productPhoto("abalone-porridge", "내장을 넣어 초록빛이 도는 전복죽 위에 썬 전복을 올린 모습", "bryan...", "CC BY-SA 2.0", "Jeonbok-juk.jpg"),
  "conch-skewer": productPhoto("conch-skewer", "석쇠 위에서 껍데기째 굽는 소라", "ma_shimaro", "CC BY 2.0", "Grilled_Turban_Shells_001.jpg"),
  bingtteok: productPhoto("bingtteok", "얇은 메밀 전병을 돌돌 말아 접시에 늘어놓은 제주 빙떡", "Tong-Seob Kim", "CC BY-SA 3.0", "Korean_cuisine-Jeju_Island-Bingtteok-01.jpg"),
  "buckwheat-tea": productPhoto("buckwheat-tea", "유리 주전자에서 찻잔으로 따르는 볶은 메밀차", "City Foodsters", "CC BY 2.0", "Toasted_buckwheat_tea.jpg"),
  "dried-okdom": productPhoto("dried-okdom", "제주에서 반건조 생선을 노릇하게 구워 낸 접시", "Korea.net(해외문화홍보원)", "CC BY-SA 2.0", "KOCIS_Trip_to_Jeju_Island_and_Seoul_(6279277436).jpg"),
  "okdom-guk": productPhoto("okdom-guk", "해초와 채소를 넣어 맑게 끓인 생선국과 밥", "Kars Alfrink", "CC BY 2.0", "Sliced_fish_soup,_Pek_Kio_Market_%26_Food_Centre_(25065937730).jpg"),
  "jinpi-tea": productPhoto("jinpi-tea", "진피차를 끓이는 말린 귤껍질(진피)", "Fumikas Sagisavas", "CC0", "Tangerine_peels.jpg"),
  "tangerine-chip": productPhoto("tangerine-chip", "얇게 썰어 말린 주황빛 감귤류 조각", "Fumikas Sagisavas", "CC0", "Zhejiang_Jiaxing_dried_orange_slices.jpg"),
  "tangerine-chocolate": productPhoto("tangerine-chocolate", "초콜릿을 입힌 오렌지 껍질 과자(오랑제트)의 단면", "GF38storic", "CC BY-SA 4.0", "Krugette_(orangette)_du_chocolatier_Bonnat.jpg"),
  "hallabong-syrup": productPhoto("hallabong-syrup", "작은 그릇에 담은 유자청과 그 청을 탄 차 한 잔", "국립국어원", "CC BY-SA 2.0 KR", "Yujacha.jpg"),
  "hallabong-juice": productPhoto("hallabong-juice", "유리잔에 따르는 주황빛 감귤 주스", "미국 농무부", "퍼블릭 도메인", "Orange_juice_1_edit1.jpg"),
  "galchi-jorim": productPhoto("galchi-jorim", "무쇠 냄비에 갈치·감자·고추를 넣고 졸인 갈치조림", "세미짱", "CC BY 4.0", "Galchi-jorim.jpg"),
  "galchi-guk": productPhoto("galchi-guk", "뚝배기에 흰 생선 살과 무 · 파를 넣어 맑게 끓인 생선국(사진은 대구탕)", "대경라이프", "CC BY-SA 4.0", "Daegu-tang_1.jpg"),
  "matcha-latte": productPhoto("matcha-latte", "나무 탁자 위 검은 잔에 나뭇잎 모양 라테 아트를 올린 말차 라테", "Irvan Ary Maulana", "CC BY-SA 4.0", "Matcha_tea_latte_with_rosetta_latte_art.jpg"),
  "green-tea-roll": productPhoto("green-tea-roll", "오설록 녹차 아이스크림과 녹차 롤케이크 두 조각", "Norton Ip", "CC BY-SA 2.0", "Green_tea_ice_cream_and_tea_roll_cakes.jpg"),
  "yellowtail-sashimi": productPhoto("yellowtail-sashimi", "큰 접시에 붉은 뱃살과 흰 살을 두툼하게 썰어 둥글게 담은 방어회", "Choi2451", "CC BY-SA 4.0", "Bangeo-hoe_in_Daegu,_South_Korea.jpg"),
  "yellowtail-jiri": productPhoto("yellowtail-jiri", "무와 파를 넣어 맑게 끓인 생선탕과 밥 · 반찬 한 상(사진은 대구탕)", "Jocelyndurrey", "CC BY-SA 4.0", "%EB%8C%80%EA%B5%AC%ED%83%95.jpg"),
  "black-garlic": productPhoto("black-garlic", "통 흑마늘과 반으로 잘라 까맣게 익은 속이 보이는 흑마늘", "Jacek Halicki", "CC BY-SA 4.0", "2023_Czarny_czosnek_fermentowany_(1).jpg"),
  "garlic-pickle": productPhoto("garlic-pickle", "간장물에 담근 통마늘 장아찌를 흰 그릇에 담은 모습", "wizdata", "CC0", "Maneul-jangajji.jpg"),
  "bori-ppang": productPhoto("bori-ppang", "보리 이삭과 곡물 옆에 차려 놓은 여러 가지 빵", "Peggy Greb (미국 농무부)", "퍼블릭 도메인", "Oats,_barley_and_bread.jpg"),
  "bori-misu": productPhoto("bori-misu", "유리 머그잔에 담은 미숫가루 음료", "국립국어원", "CC BY-SA 2.0 KR", "Misu.jpg"),
  "cabbage-juice": productPhoto("cabbage-juice", "와인잔에 따른 초록빛 양배추 주스", "City Foodsters", "CC BY 2.0", "Juice_Summer_cabbages,_lovage,_and_whey_(18665199953).jpg"),
  "broccoli-soup": productPhoto("broccoli-soup", "크림을 두르고 크루통을 올린 초록빛 브로콜리 수프", "Alpha", "CC BY-SA 2.0", "Cream_of_broccoli_soup.jpg"),
  "cactus-juice": productPhoto("cactus-juice", "주스를 만드는 빨강·주황·초록 백년초 열매를 시장 접시에 쌓아 둔 모습", "Tomás Castelazo", "CC BY-SA 2.5", "Prickly_pears.jpg"),
  "cactus-chocolate": productPhoto("cactus-chocolate", "투명한 상자에 담은 분홍빛 꽃 모양 초콜릿", "Hortensja Bukietowa", "CC0", "Rubychocolate3.JPG"),
  "shiitake-dried": productPhoto("shiitake-dried", "갓 표면이 꽃무늬처럼 하얗게 갈라진 말린 표고(화고)", "Fumikas Sagisavas", "CC0", "Large_basswood_white_shiitake_mushroom_(1).jpg"),
  "shiitake-powder": productPhoto("shiitake-powder", "말린 버섯을 방금 곱게 간 가루와 계량 숟가락", "Alex Ex", "CC BY-SA 4.0", "Mushroom_powder,_Boletus_edulis,_dried_and_freshly_ground.jpg"),
  "gosari-yukgaejang": productPhoto("gosari-yukgaejang", "고사리가 듬뿍 든 육개장과 밥·반찬 한 상", "HEEYON KIM", "CC BY 2.0", "%EC%9C%A1%EA%B0%9C%EC%9E%A5.jpg"),
  "gosari-dried": productPhoto("gosari-dried", "말려 두었다 불린 것처럼 갈색이 된 고사리 줄기를 접시에 담은 모습(소금에 절여 둔 고사리)", "Andshel", "CC BY-SA 4.0", "%D0%A1%D0%BE%D0%BB%D0%B5%D0%BD%D1%8B%D0%B9_%D0%BF%D0%B0%D0%BF%D0%BE%D1%80%D0%BE%D1%82%D0%BD%D0%B8%D0%BA-%D0%BE%D1%80%D0%BB%D1%8F%D0%BA_%D0%BA%D1%83%D0%BB%D0%B8%D0%BD%D0%B0%D1%80%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%BB%D1%83%D1%84%D0%B0%D0%B1%D1%80%D0%B8%D0%BA%D0%B0%D1%82.JPG"),
};

/** 첫 화면 배경 사진(귤나무에 달린 온주밀감). 상세 화면의 감귤 사진과 같은 사람이 같은 날 찍은 다른 장면입니다. */
// 첫 화면에서 차례로 바뀌는 제주의 얼굴: 감귤 · 한라산 · 백년초 · 소라 · 돌하르방 · 성산일출봉.
// 꾸밈용 배경이라 alt 는 비웁니다(화면 읽기 프로그램에는 읽히지 않게). 백년초 사진은 그리스 크레타에서 찍은 같은 종(Opuntia ficus-indica) 열매입니다.
const hero = (file: string, author: string, license: string, page: string): Photo => ({ src: `/photos/hero/${file}.jpg`, alt: "", author, license, page: COMMONS + page });
export const HERO_PHOTOS: Photo[] = [
  hero("tangerine-tree", "Batholith", "퍼블릭 도메인", "Citrus_unshiu_20101127_b.jpg"),
  hero("hallasan", "Basile Morin", "CC BY-SA 4.0", "Green_vegetation_on_the_low_cloud-swept_relief_in_Hallasan_National_Park_Jeju_South_Korea.jpg"),
  hero("cactus-fruit", "Petro Stelte", "CC BY-SA 4.0", "Opuntia-ficus-indica-(fruit)-Sitia-Crete.jpg"),
  hero("turban-shell", "Σ64", "CC BY 4.0", "Turbo_sazae_01.jpg"),
  hero("dol-hareubang", "Bernard Gagnon", "CC0", "Dol_Hareubangs_in_Jeju_Stone_Park_03.jpg"),
  hero("seongsan", "Bernard Gagnon", "CC0", "Seongsan_Ilchulbong_01.jpg"),
];
