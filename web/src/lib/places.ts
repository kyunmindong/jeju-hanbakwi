// 특산물과 특산품을 만나 볼 수 있는 곳의 모양(type)과 원본 데이터.
// 화면은 서버(lib/api.ts → /places)에서 받고, 여기 PLACES 는 DB 에 넣을 원본입니다(scripts/build-seed-sql.mjs).
// 지어낸 가게를 넣지 않으려고, 오래 자리를 지켜 온 이름난 시장·식당가·카페·박물관만 골랐습니다.
// 영업 시간·휴무는 바뀔 수 있어 적지 않았고, 화면에 "방문 전 확인" 안내를 함께 보여 줍니다.
// 가는 길(access)은 2026-12-02 에 제주버스정보시스템(bus.jeju.go.kr) 정류소 조회와 제주올레 공식 코스 정보로 확인했습니다.
// 노선 번호는 큰 줄기만 적고, 정류장에서 걷는 시간은 확인된 것만 적었습니다.
// 카카오맵 링크(mapUrl)의 검색어는 2026-12-02 에 카카오맵에서 첫 결과가 그 장소인지 하나씩 확인했습니다
// (예: "보롬왓"만 찾으면 제주시의 축구센터가 먼저 나와 "서귀포 보롬왓"으로 씀).

export type PlaceKind = "시장" | "식당" | "카페" | "체험·전시";

/** 갈 수 있는 방법. 화면이 이 값으로 그림과 이름(언어별)을 고릅니다. */
export type TravelMode = "버스" | "도보" | "배" | "차";
export const TRAVEL_MODES: TravelMode[] = ["버스", "도보", "배", "차"];

/** 차 없이 다니는 여행자를 위한 가는 길. 버스 노선·시간은 바뀔 수 있어 정류장과 큰 줄기만 적습니다. */
export type PlaceAccess = {
  modes: TravelMode[];
  carFree: boolean; // 차 없이(버스·걷기·배로) 다녀오기 쉬운가
  howToGet: string;
  walkTip: string; // 걸어서 이어 가기 좋은 길·곳
  olle: string[]; // 근처를 지나는 제주올레 코스 번호
  marketDays: number[]; // 오일장 날의 끝자리 (예: [2, 7]). 오일장이 아니면 []
};

export type Place = {
  id: string;
  name: string;
  kind: PlaceKind;
  area: string; // 읍·면·동 정도의 대략적인 위치
  description: string;
  specialtyIds: string[]; // 여기서 만날 수 있는 특산물
  // 그린 지도 위 자리: [섬 가운데에서 본 각도, 해안까지를 1 로 본 거리]. 정확한 좌표가 아닌 대략적인 자리입니다.
  at: [number, number];
  access: PlaceAccess;
  /** 카카오맵에서 이 장소를 찾는 링크. 우리 지도는 그림이라 좌표 대신 검색 링크를 둡니다. 없으면 "" (버튼을 숨김) */
  mapUrl: string;
  /** 자료 기준일 YYYY-MM-DD. 옛 서버(010 전)는 null */
  checkedOn?: string | null;
  /** 정보를 확인한 곳 (없으면 "") */
  sourceUrl?: string;
};

/** 카카오맵 검색 링크. 검색어는 카카오맵에서 첫 결과가 그 장소인지 확인한 것만 씁니다(2026-12-02). */
export function kakaoMapSearch(query: string): string {
  return `https://map.kakao.com/link/search/${encodeURIComponent(query)}`;
}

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
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "제주시 도심이라 버스가 많아요. '동문로터리' 나 '동문시장' 정류장에서 내리면 바로 앞이에요.",
      walkTip: "흑돼지 거리까지 걸어서 10분 안쪽이에요. 시장 옆으로 산지천이 흐르고, 올레 17코스가 끝나고 18코스가 시작하는 김만덕기념관도 가까워요.",
      olle: ["17", "18"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("제주 동문재래시장"),
  },
  {
    id: "black-pork-street",
    name: "흑돼지 거리",
    kind: "식당",
    area: "제주시 건입동",
    description: "흑돼지 구이 식당이 모여 있는 거리. 돔베고기와 몸국을 내는 집도 있어요.",
    specialtyIds: ["black-pork"],
    at: [281, 0.92],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "'탑동푸른쉼터' 나 '김만덕기념관' 정류장에서 가까워요.",
      walkTip: "동문시장에서 걸어서 10분 안쪽이라 시장 구경과 함께 들르기 좋아요. 탑동 바닷가 산책로도 가까워요.",
      olle: ["18"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("제주 흑돼지거리"),
  },
  {
    id: "jeju-5day-market",
    name: "제주민속오일시장",
    kind: "시장",
    area: "제주시 도두일동",
    description: "닷새마다 열리는 제주에서 가장 큰 오일장. 철마다 나는 채소와 나물, 떡을 볼 수 있어요.",
    specialtyIds: ["bracken", "shiitake", "omegi", "radish"],
    at: [255, 0.88],
    access: {
      modes: ["버스"],
      carFree: true,
      howToGet: "공항에서 가까워요. '제주민속오일장' 정류장에 급행 102번과 간선 버스가 많이 서요.",
      walkTip: "",
      olle: [],
      marketDays: [2, 7],
    },
    mapUrl: kakaoMapSearch("제주민속오일시장"),
  },
  {
    id: "sehwa-market",
    name: "세화민속오일시장",
    kind: "시장",
    area: "제주시 구좌읍 세화리",
    description: "바다 바로 앞에 서는 구좌의 오일장. 겨울이면 구좌 당근과 해산물이 나와요.",
    specialtyIds: ["carrot", "abalone"],
    at: [318, 0.9],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "'세화환승정류장' 에서 가까워요. 동쪽 해안을 도는 201번 버스가 자주 다녀요.",
      walkTip: "세화해변 바로 앞이고, 제주해녀박물관까지 걸어갈 만한 거리예요. 올레 20코스가 지나가요. 장은 오후 2시쯤 파해요.",
      olle: ["20"],
      marketDays: [5, 0],
    },
    mapUrl: kakaoMapSearch("세화민속오일시장"),
  },
  {
    id: "haenyeo-museum",
    name: "제주해녀박물관",
    kind: "체험·전시",
    area: "제주시 구좌읍 하도리",
    description: "해녀의 물질 도구와 삶을 전시하는 박물관. 전복·소라를 따던 해녀 문화를 배울 수 있어요.",
    specialtyIds: ["abalone"],
    at: [330, 0.88],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "'해녀박물관' 쪽 정류장에서 바로예요. 동쪽 해안을 도는 201번 등이 다니는데, 배차 간격은 버스 정보 앱으로 확인하세요.",
      walkTip: "세화해변과 세화오일장이 가까워요. 올레 20코스가 끝나고 21코스가 시작하는 곳이에요.",
      olle: ["20", "21"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("제주해녀박물관"),
  },
  {
    id: "udo-cafes",
    name: "우도 항구 카페들",
    kind: "카페",
    area: "제주시 우도면",
    description: "우도 항구 주변 카페들이 섬 땅콩을 올린 아이스크림과 해녀가 딴 우뭇가사리로 만든 푸딩을 내요.",
    specialtyIds: ["peanut", "agar-seaweed"],
    at: [352, 1.1],
    access: {
      modes: ["배", "버스", "도보"],
      carFree: true,
      howToGet: "성산항에서 배로 10~15분이에요. 성산항까지는 201번이나 급행 111번 버스로 가요. 날씨와 물때에 따라 배가 닿는 항구(천진항 · 하우목동항)가 바뀔 수 있어요.",
      walkTip: "올레 1-1코스가 섬을 한 바퀴 돌아요(11~13km). 겨울에는 마지막 배가 일찍 끊기니 시간을 꼭 확인하세요.",
      olle: ["1-1"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("우도 천진항"),
  },
  {
    id: "boromwat",
    name: "보롬왓",
    kind: "카페",
    area: "서귀포시 표선면 성읍리",
    description: "넓은 들판에 메밀꽃 등 계절 꽃을 가꾸는 농장 카페. 가을이면 하얀 메밀밭을 걸을 수 있어요.",
    specialtyIds: ["buckwheat"],
    at: [45, 0.45],
    access: {
      modes: ["차", "버스"],
      carFree: false,
      howToGet: "가까운 버스 정류장에서도 꽤 걸어야 하고 버스가 자주 오지 않아요. 차나 택시가 편해요.",
      walkTip: "",
      olle: [],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("서귀포 보롬왓"),
  },
  {
    id: "citrus-museum",
    name: "서귀포 감귤박물관",
    kind: "체험·전시",
    area: "서귀포시 신효동",
    description: "감귤의 역사와 품종을 전시하고, 철에 따라 귤 따기와 감귤 가공 체험을 하는 곳이에요.",
    specialtyIds: ["tangerine", "hallabong"],
    at: [72, 0.88],
    access: {
      modes: ["버스", "차"],
      carFree: false,
      howToGet: "박물관 앞 버스(621 · 623 · 624번)는 하루 몇 번뿐이에요. 201번 등이 서는 큰길 '신효동' 정류장에서는 1km쯤 걸어야 해요.",
      walkTip: "",
      olle: [],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("서귀포 감귤박물관"),
  },
  {
    id: "olle-market",
    name: "서귀포매일올레시장",
    kind: "시장",
    area: "서귀포시 서귀동",
    description: "서귀포 시내의 상설 시장. 은갈치, 한라봉, 귤, 오메기떡을 파는 가게가 많아요.",
    specialtyIds: ["hairtail", "hallabong", "tangerine", "omegi", "okdom"],
    at: [93, 0.9],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "서귀포 시내 한가운데라 버스가 많아요. '중앙동주민센터' 정류장에서 가까워요.",
      walkTip: "올레 6코스가 시장과 이중섭거리를 지나가요. 이중섭미술관과 천지연폭포까지 걸어갈 만한 거리예요.",
      olle: ["6", "7"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("서귀포매일올레시장"),
  },
  {
    id: "osulloc",
    name: "오설록 티뮤지엄",
    kind: "카페",
    area: "서귀포시 안덕면 서광리",
    description: "넓은 차밭 옆의 차 박물관 겸 카페. 녹차와 말차 디저트를 맛볼 수 있어요.",
    specialtyIds: ["green-tea"],
    at: [112, 0.48],
    access: {
      modes: ["버스"],
      carFree: true,
      howToGet: "공항 · 제주버스터미널에서 급행 151번을 타면 '오설록' 정류장에 바로 내려요. 자주 다니지 않으니 시간표를 꼭 확인하세요.",
      walkTip: "올레 14-1코스가 오설록 녹차밭에서 끝나요.",
      olle: ["14-1"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("오설록 티뮤지엄"),
  },
  {
    id: "moseulpo-port",
    name: "모슬포항 식당가",
    kind: "식당",
    area: "서귀포시 대정읍 하모리",
    description: "겨울이면 대방어회를 내는 식당이 늘어서는 항구. 방어축제가 열리고, 가파도 청보리밭에 가는 배도 이 근처(운진항)에서 떠요.",
    specialtyIds: ["yellowtail", "barley"],
    at: [148, 0.97],
    access: {
      modes: ["버스", "배", "도보"],
      carFree: true,
      howToGet: "'모슬포항' · '하모체육공원' 쪽 정류장에 급행 151번 등 여러 버스가 서요. 가파도 배는 가까운 운진항(모슬포 남항)에서 떠요.",
      walkTip: "대정오일시장까지 걸어갈 만해요. 올레 10코스가 끝나고 11코스가 시작하는 곳이고, 가파도에는 10-1코스가 있어요.",
      olle: ["10", "11", "10-1"],
      marketDays: [],
    },
    mapUrl: kakaoMapSearch("모슬포항"),
  },
  {
    id: "daejeong-market",
    name: "대정오일시장",
    kind: "시장",
    area: "서귀포시 대정읍 하모리",
    description: "모슬포에 서는 오일장. 초여름이면 대정 햇마늘이 쏟아져 나와요.",
    specialtyIds: ["garlic", "yellowtail"],
    at: [158, 0.86],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "'하모3리' · '방어축제의거리 입구' 정류장에서 가까워요. 서쪽을 도는 202번이 자주 다녀요.",
      walkTip: "모슬포항 식당가까지 걸어갈 수 있어요. 장은 오후 2시쯤 일찍 파해요. 31일이 있는 달은 31일에 장이 서고 다음 날 1일은 쉬어요.",
      olle: ["10", "11"],
      marketDays: [1, 6],
    },
    mapUrl: kakaoMapSearch("대정오일시장"),
  },
  {
    id: "hallim-market",
    name: "한림민속오일시장",
    kind: "시장",
    area: "제주시 한림읍 한림리",
    description: "서쪽 마을들의 오일장. 한림항이 가까워 해산물이 나오고, 겨울에는 브로콜리·양배추 같은 월동채소가 나와요.",
    specialtyIds: ["broccoli", "cactus"],
    at: [198, 0.9],
    access: {
      modes: ["버스", "도보"],
      carFree: true,
      howToGet: "'한림오일시장' 정류장에 291번 등이 서요. 급행 102 · 202번은 '한림환승정류장' 에 서서 1km쯤 걸어야 해요.",
      walkTip: "한림항까지 1km 남짓이에요. 올레 14코스가 끝나고 15코스가 시작하는 곳이에요.",
      olle: ["14", "15-A", "15-B"],
      marketDays: [4, 9],
    },
    mapUrl: kakaoMapSearch("한림민속오일시장"),
  },
];
