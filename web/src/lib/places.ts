// 특산물과 특산품을 만나 볼 수 있는 곳의 모양(type)과 원본 데이터.
// 화면은 서버(lib/api.ts → /places)에서 받고, 여기 PLACES 는 DB 에 넣을 원본입니다(scripts/build-seed-sql.mjs).
// 지어낸 가게를 넣지 않으려고, 오래 자리를 지켜 온 이름난 시장·식당가·카페·박물관만 골랐습니다.
// 영업 시간·휴무는 바뀔 수 있어 적지 않았고, 화면에 "방문 전 확인" 안내를 함께 보여 줍니다.

export type PlaceKind = "시장" | "식당" | "카페" | "체험·전시";

export type Place = {
  id: string;
  name: string;
  kind: PlaceKind;
  area: string; // 읍·면·동 정도의 대략적인 위치
  description: string;
  specialtyIds: string[]; // 여기서 만날 수 있는 특산물
  // 그린 지도 위 자리: [섬 가운데에서 본 각도, 해안까지를 1 로 본 거리]. 정확한 좌표가 아닌 대략적인 자리입니다.
  at: [number, number];
};

export const PLACE_KINDS: PlaceKind[] = ["시장", "식당", "카페", "체험·전시"];

export const PLACES: Place[] = [
  {
    id: "dongmun-market",
    name: "동문재래시장",
    kind: "시장",
    area: "제주시 이도1동",
    description: "제주에서 가장 오래된 상설 시장. 오메기떡, 귤, 은갈치, 말린 고사리·표고까지 한자리에서 볼 수 있어요.",
    specialtyIds: ["omegi", "tangerine", "hairtail", "bracken", "shiitake", "okdom"],
    at: [270, 0.9],
  },
  {
    id: "black-pork-street",
    name: "흑돼지 거리",
    kind: "식당",
    area: "제주시 건입동",
    description: "흑돼지 구이 식당이 모여 있는 거리. 돔베고기와 몸국을 내는 집도 있어요.",
    specialtyIds: ["black-pork"],
    at: [281, 0.92],
  },
  {
    id: "jeju-5day-market",
    name: "제주민속오일시장",
    kind: "시장",
    area: "제주시 도두일동",
    description: "닷새마다 열리는 제주에서 가장 큰 오일장. 철마다 나는 채소와 나물, 떡을 볼 수 있어요.",
    specialtyIds: ["bracken", "shiitake", "omegi", "radish"],
    at: [255, 0.88],
  },
  {
    id: "sehwa-market",
    name: "세화민속오일시장",
    kind: "시장",
    area: "제주시 구좌읍 세화리",
    description: "바다 바로 앞에 서는 구좌의 오일장. 겨울이면 구좌 당근과 해산물이 나와요.",
    specialtyIds: ["carrot", "abalone"],
    at: [318, 0.9],
  },
  {
    id: "haenyeo-museum",
    name: "제주해녀박물관",
    kind: "체험·전시",
    area: "제주시 구좌읍 하도리",
    description: "해녀의 물질 도구와 삶을 전시하는 박물관. 전복·소라를 따던 해녀 문화를 배울 수 있어요.",
    specialtyIds: ["abalone"],
    at: [330, 0.88],
  },
  {
    id: "udo-cafes",
    name: "우도 항구 카페들",
    kind: "카페",
    area: "제주시 우도면",
    description: "우도 항구 주변 카페들이 섬 땅콩을 올린 아이스크림과 해녀가 딴 우뭇가사리로 만든 푸딩을 내요.",
    specialtyIds: ["peanut", "agar-seaweed"],
    at: [352, 1.1],
  },
  {
    id: "boromwat",
    name: "보롬왓",
    kind: "카페",
    area: "서귀포시 표선면 성읍리",
    description: "넓은 들판에 메밀꽃 등 계절 꽃을 가꾸는 농장 카페. 가을이면 하얀 메밀밭을 걸을 수 있어요.",
    specialtyIds: ["buckwheat"],
    at: [45, 0.45],
  },
  {
    id: "citrus-museum",
    name: "서귀포 감귤박물관",
    kind: "체험·전시",
    area: "서귀포시 신효동",
    description: "감귤의 역사와 품종을 전시하고, 철에 따라 귤 따기와 감귤 가공 체험을 하는 곳이에요.",
    specialtyIds: ["tangerine", "hallabong"],
    at: [72, 0.88],
  },
  {
    id: "olle-market",
    name: "서귀포매일올레시장",
    kind: "시장",
    area: "서귀포시 서귀동",
    description: "서귀포 시내의 상설 시장. 은갈치, 한라봉, 귤, 오메기떡을 파는 가게가 많아요.",
    specialtyIds: ["hairtail", "hallabong", "tangerine", "omegi", "okdom"],
    at: [93, 0.9],
  },
  {
    id: "osulloc",
    name: "오설록 티뮤지엄",
    kind: "카페",
    area: "서귀포시 안덕면 서광리",
    description: "넓은 차밭 옆의 차 박물관 겸 카페. 녹차와 말차 디저트를 맛볼 수 있어요.",
    specialtyIds: ["green-tea"],
    at: [112, 0.48],
  },
  {
    id: "moseulpo-port",
    name: "모슬포항 식당가",
    kind: "식당",
    area: "서귀포시 대정읍 하모리",
    description: "겨울이면 대방어회를 내는 식당이 늘어서는 항구. 방어축제가 열리고, 가파도 청보리밭에 가는 배도 이 근처(운진항)에서 떠요.",
    specialtyIds: ["yellowtail", "barley"],
    at: [148, 0.97],
  },
  {
    id: "daejeong-market",
    name: "대정오일시장",
    kind: "시장",
    area: "서귀포시 대정읍 하모리",
    description: "모슬포에 서는 오일장. 초여름이면 대정 햇마늘이 쏟아져 나와요.",
    specialtyIds: ["garlic", "yellowtail"],
    at: [158, 0.86],
  },
  {
    id: "hallim-market",
    name: "한림민속오일시장",
    kind: "시장",
    area: "제주시 한림읍 한림리",
    description: "서쪽 마을들의 오일장. 겨울에는 브로콜리·양배추 같은 월동채소와 가까운 월령리의 백년초 열매·주스가 나와요.",
    specialtyIds: ["broccoli", "cactus"],
    at: [198, 0.9],
  },
];
