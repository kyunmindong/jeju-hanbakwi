// 특산물 사진. 저작권 걱정 없이 쓰도록 위키미디어 공용의 CC0(권리 포기)·퍼블릭 도메인 사진만 골랐습니다.
// 파일은 public/photos/specialties/ 에 가로 960px 로 줄여 넣었습니다(바깥 사이트가 막혀도 나오게).
// 출처 표시 의무는 없지만, 누가 찍었는지 알리려고 저작자와 원본 주소를 함께 보여 줍니다.
//
// 대부분 제주에서 찍은 사진이 아니라 "같은 작물·물고기"의 사진입니다(제주에서 찍은 것: 흑돼지, 녹차밭).
// 그래서 alt 에는 사진에 실제로 보이는 것을 적었습니다. 제주에서 직접 찍은 사진이 생기면 바꿔 넣으세요.
// 알맞은 사진을 찾지 못한 오메기떡·옥돔은 분류 그림으로 나옵니다. 전체 목록: docs/photo-credits.md

export type Photo = {
  src: string; // public 폴더 기준 주소
  alt: string; // 사진을 볼 수 없는 사람을 위한 설명
  author: string;
  license: string; // "CC0" 또는 "퍼블릭 도메인"
  page: string; // 위키미디어 공용 원본 페이지
};

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const photo = (id: string, alt: string, author: string, license: "CC0" | "퍼블릭 도메인", file: string): Photo => ({
  src: `/photos/specialties/${id}.jpg`,
  alt,
  author,
  license,
  page: COMMONS + file,
});

export const SPECIALTY_PHOTOS: Record<string, Photo> = {
  "black-pork": photo("black-pork", "현무암 돌담 옆에서 고개를 내민 검은 털의 제주 흑돼지", "taozi1004", "CC0", "Jeju_Black_pig.jpg"),
  carrot: photo("carrot", "흙에서 막 뽑아 손에 든 당근 한 묶음", "Sirjat", "CC0", "Carrot_harvesting.jpg"),
  abalone: photo("abalone", "붉은 갈색 껍데기의 둥근전복(참전복) 한 마리", "Jan Delsing", "퍼블릭 도메인", "Haliotis_discus.jpg"),
  peanut: photo("peanut", "땅콩 식물의 잎·꽃·뿌리와 꼬투리를 그린 옛 식물 그림", "Franz Eugen Köhler", "퍼블릭 도메인", "Arachis_hypogaea_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-163.jpg"),
  radish: photo("radish", "무청이 달린 굵고 흰 조선무 여러 개", "Daderot", "CC0", "Korean_radish_-_Massachusetts.jpg"),
  "agar-seaweed": photo("agar-seaweed", "바닷가 바위에 붙어 자란 붉은 갈색의 우뭇가사리", "葉子", "CC0", "Gelidium_amansii_216164294.jpg"),
  buckwheat: photo("buckwheat", "흰 꽃이 핀 메밀 줄기와 씨앗을 그린 옛 식물 그림", "Otto Wilhelm Thomé", "퍼블릭 도메인", "Illustration_Fagopyrum_esculentum0.jpg"),
  tangerine: photo("tangerine", "초록 잎 사이에 주렁주렁 달린 주황색 온주밀감", "Batholith", "퍼블릭 도메인", "Citrus_unshiu_20101127_c.jpg"),
  hallabong: photo("hallabong", "꼭지가 볼록 튀어나온 한라봉(부지화) 여러 개", "Thad Zajdowicz", "CC0", "Sumo_citrus.jpg"),
  hairtail: photo("hairtail", "은빛으로 길게 뻗은 갈치 한 마리와 길이를 재는 자", "Hariprasad Shetty10", "CC0", "Trichiurus_lepturus_mangaluru.jpg"),
  "green-tea": photo("green-tea", "제주 서광리 오설록 녹차밭의 줄지어 다듬어진 차나무", "lumoplank", "CC0", "O%27Sulloc_Tea_Fields,_Jeju_-_Osulloc2567.jpg"),
  yellowtail: photo("yellowtail", "등이 푸르고 배가 은빛인 방어를 그린 옛 물고기 그림", "가와하라 게이가 (시볼트 수집품)", "퍼블릭 도메인", "Naturalis_Biodiversity_Center_-_RMNH.ART.197_-_Seriola_quinqueradiata_Temminck_and_Schlegel_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg"),
  garlic: photo("garlic", "흰 껍질에 싸인 통마늘 한 통", "Paolo Neo", "퍼블릭 도메인", "Garlic_plant_allium_sativum.jpg"),
  barley: photo("barley", "까끄라기가 긴 초록 보리 이삭이 가득한 보리밭", "Gerda Arendt", "CC0", "Barley_field,_Ehrenbach,_detail.jpg"),
  broccoli: photo("broccoli", "송이가 큰 초록 브로콜리 두 송이", "စာကလေး SarKaLay", "CC0", "Broccoli_Flower.jpg"),
  cactus: photo("cactus", "손바닥 모양 줄기에 붉은 열매가 맺힌 선인장(백년초와 같은 종)", "Jebulon", "CC0", "Opuntia_ficus_indica_Spain.jpg"),
  shiitake: photo("shiitake", "갓 겉면에 흰 무늬가 있는 표고버섯 두 개", "Batholith", "퍼블릭 도메인", "Lentinula_edodes_20101113_a.jpg"),
  bracken: photo("bracken", "삶아서 보랏빛이 도는 고사리 줄기를 한데 모은 모습", "Fumikas Sagisavas", "CC0", "Mild_bracken.jpg"),
};

/** 첫 화면 배경 사진(귤나무에 달린 온주밀감). 상세 화면의 감귤 사진과 같은 사람이 같은 날 찍은 다른 장면입니다. */
export const HERO_PHOTO: Photo = {
  src: "/photos/hero/tangerine-tree.jpg",
  alt: "", // 꾸밈용 배경이라 화면 읽기 프로그램에는 읽히지 않게 비웁니다
  author: "Batholith",
  license: "퍼블릭 도메인",
  page: COMMONS + "Citrus_unshiu_20101127_b.jpg",
};
