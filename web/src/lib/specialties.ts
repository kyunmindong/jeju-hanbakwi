// 제주 지역별 특산물의 모양(type)과 원본 데이터.
// 화면은 이 데이터를 직접 쓰지 않고 서버(lib/api.ts → /regions)에서 받습니다.
// 여기 REGIONS 는 DB 에 넣을 원본입니다. 고친 뒤 scripts/build-seed-sql.mjs 로 supabase/seed_gotgan.sql 을 다시 만드세요.
// 수업용 소개 자료입니다. 성분 설명은 일반적인 영양 정보이며 치료 효과를 뜻하지 않습니다.

// scripts/*.mjs 가 이 파일을 Node 로 바로 읽으므로, 값을 가져오는 import 는 .ts 까지 적습니다(tsconfig 의 allowImportingTsExtensions).
import { lifeOf, type RegionEnvironment, type RegionStory } from "./regionStories.ts";

export type Category = "과일" | "채소" | "곡물" | "수산물" | "축산물" | "임산물" | "차" | "전통 음식";

/** 몸에 좋은 성분 하나와 그 성분이 하는 일 */
export type Nutrient = { name: string; effect: string };

/** 특산물을 활용·가공해서 만든 특산품 (음식·음료·말린 것 등) */
export type MadeProduct = {
  id: string;
  name: string;
  description: string; // 무엇으로 어떻게 만드는지
  history: string; // 제주의 생활·역사와 어떤 관련이 있는지
  nutrients: Nutrient[];
};

export type Experience = {
  name: string;
  price: number; // 1인 참고 비용(예시)
  duration: string;
  description: string;
  /** 자료 기준일 YYYY-MM-DD (옛 서버는 주지 않음) */
  checked_on?: string | null;
  /** 확인한 곳 (없으면 "") */
  source_url?: string;
};

export type Specialty = {
  id: string;
  name: string;
  category: Category;
  feel: string[]; // 맛과 느낌을 짧은 낱말로 (사진과 함께 보여 줘요)
  seasonMonths: number[]; // 제철 달 (1~12)
  story: string; // 한 줄 소개
  history: string; // 제주의 역사와의 관련
  nutrients: Nutrient[];
  products: MadeProduct[];
  experiences: Experience[];
};

export type Region = {
  id: string;
  name: string;
  city: "제주시" | "서귀포시" | "서귀포시 성산읍 · 제주시 우도면"; // 성산·우도처럼 두 시에 걸친 구역은 함께 적어요
  summary: string;
  // 지도 위 구역: 섬 가운데(한라산)에서 본 방향을 각도로 적습니다. 0 = 동쪽, 90 = 남쪽.
  // 한라산 구역만 가운데 원이라 각도가 없습니다.
  angles: [number, number] | null;
  environment: RegionEnvironment[]; // 특산물이 잘 자라는 까닭 (regionStories.ts)
  stories: RegionStory[]; // 지역 생활과 이어지는 이야기
  specialties: Specialty[];
};

const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const REGIONS: Region[] = [
  {
    id: "jeju-city",
    name: "제주시내",
    city: "제주시",
    summary: "공항과 재래시장이 있는 섬의 관문. 제주 사람들의 잔칫상 음식이 모여 있어요.",
    angles: [240, 290],
    ...lifeOf("jeju-city"),
    specialties: [
      {
        id: "omegi",
        name: "오메기떡",
        category: "전통 음식",
        feel: ["쫀득함", "구수함"],
        seasonMonths: ALL_YEAR,
        story: "차조 가루 반죽을 빚어 삶고 팥고물을 묻힌 떡이에요.",
        history:
          "화산섬이라 물이 쉽게 빠져 논농사가 어려웠던 제주에서는 쌀 대신 조·보리·메밀을 길렀어요. '오메기'는 차조 가루로 빚던 떡을 가리키는 제주말로, 원래는 술을 빚으려고 만들던 떡이었어요.",
        nutrients: [
          { name: "식이섬유 (차조)", effect: "쌀보다 거칠어 천천히 소화되고 오래 든든해요." },
          { name: "베타카로틴 (쑥)", effect: "몸에서 비타민 A 로 바뀌어 눈과 피부 건강을 도와요." },
        ],
        products: [
          {
            id: "omegi-sul",
            name: "오메기술",
            description: "오메기떡을 누룩과 함께 발효시켜 빚은 제주 전통 술이에요.",
            history: "집집마다 제사와 잔치에 쓰려고 빚던 술로, 빚는 기술이 제주도 무형문화재로 이어지고 있어요.",
            nutrients: [{ name: "유기산", effect: "발효하면서 생긴 새콤한 맛을 내요. (술이라 어른만, 적당히)" }],
          },
          {
            id: "omegi-dessert",
            name: "오메기떡 디저트",
            description: "작게 빚은 오메기떡에 견과류·녹차·한라봉 고물을 묻혀 낸 요즘식 떡이에요.",
            history: "잔칫날 떡이 시장 간식이 되었고, 지금은 여행 선물로도 인기 있는 제주 떡이 되었어요.",
            nutrients: [{ name: "단백질 (팥)", effect: "팥고물이 곡물에 부족한 단백질을 채워 줘요." }],
          },
        ],
        experiences: [
          { name: "오메기떡 빚기", price: 25000, duration: "1시간 30분", description: "차조 반죽을 빚고 팥고물을 묻혀 직접 만든 떡을 가져가요." },
        ],
      },
      {
        id: "black-pork",
        name: "흑돼지",
        category: "축산물",
        feel: ["고소함", "쫄깃함"],
        seasonMonths: ALL_YEAR,
        story: "털이 검은 제주 재래 돼지예요. 지방이 고소하고 살이 쫄깃해요.",
        history:
          "제주 사람들은 오래전부터 집 뒤의 '돗통시'(돼지우리와 뒷간을 합친 곳)에서 흑돼지를 길렀어요. 2015년에는 '제주 흑돼지'가 천연기념물로 지정되어 보호받고 있어요.",
        nutrients: [
          { name: "단백질", effect: "근육과 몸을 만드는 재료예요." },
          { name: "비타민 B1", effect: "먹은 음식을 에너지로 바꾸는 데 필요해 피로를 덜어 줘요." },
        ],
        products: [
          {
            id: "dombe",
            name: "돔베고기",
            description: "통으로 삶은 돼지고기를 도마('돔베') 위에서 바로 썰어 내는 제주식 수육이에요.",
            history: "잔칫날 돼지를 잡아 삶아서 도마째 나눠 먹던 데서 이름이 붙었어요.",
            nutrients: [{ name: "단백질", effect: "삶아서 기름이 빠져 담백하게 단백질을 먹을 수 있어요." }],
          },
          {
            id: "momguk",
            name: "몸국",
            description: "돼지고기와 뼈를 삶은 국물에 바다풀 모자반('몸')을 넣고 걸쭉하게 끓인 국이에요.",
            history: "잔치나 장례 때 돼지를 잡으면 그 국물로 끓여 온 마을이 나눠 먹던 음식이에요.",
            nutrients: [{ name: "알긴산 (모자반)", effect: "바다풀의 식이섬유로 장 운동을 도와요." }],
          },
        ],
        experiences: [],
      },
    ],
  },
  {
    id: "gujwa",
    name: "구좌·조천",
    city: "제주시",
    summary: "검은 흙의 밭과 해녀의 바다가 맞닿은 동북쪽 마을들.",
    angles: [290, 345],
    ...lifeOf("gujwa"),
    specialties: [
      {
        id: "carrot",
        name: "구좌 당근",
        category: "채소",
        feel: ["아삭함", "단맛", "신선함"],
        seasonMonths: [12, 1, 2, 3],
        story: "화산재가 섞인 검은 흙에서 겨울을 나며 자라 단맛이 진한 당근이에요.",
        history:
          "구좌 일대는 화산재가 쌓인 가벼운 흙(화산회토)이라 뿌리가 곧게 뻗기 좋고, 겨울에도 땅이 잘 얼지 않아요. 이런 땅과 날씨 덕분에 우리나라 겨울 당근을 대표하는 산지가 되었어요.",
        nutrients: [
          { name: "베타카로틴", effect: "몸에서 비타민 A 로 바뀌어 눈 건강을 도와요. 기름과 함께 먹으면 더 잘 흡수돼요." },
          { name: "식이섬유", effect: "장 운동을 도와요." },
        ],
        products: [
          {
            id: "carrot-juice",
            name: "당근 착즙 주스",
            description: "물이나 설탕 없이 당근만 그대로 짜낸 주스예요.",
            history: "당근 밭 사이로 카페가 들어서면서, 그 자리에서 짜낸 당근 주스가 구좌의 대표 메뉴가 되었어요.",
            nutrients: [{ name: "베타카로틴", effect: "한 잔에 당근 여러 개 분량이 들어 있어요." }],
          },
          {
            id: "carrot-cake",
            name: "당근 케이크",
            description: "갈아 넣은 당근과 견과류로 촉촉하게 구운 케이크예요.",
            history: "당근 산지의 카페들이 지역 농산물로 만든 디저트를 내놓으며 알려졌어요.",
            nutrients: [{ name: "베타카로틴", effect: "버터·기름과 함께 구워 흡수가 잘 돼요." }],
          },
        ],
        experiences: [
          { name: "당근 밭 수확", price: 15000, duration: "1시간", description: "밭에서 직접 뽑은 당근을 한 봉지 담아 가요. 12~3월에만 열려요." },
        ],
      },
      {
        id: "abalone",
        name: "해녀 전복·소라",
        category: "수산물",
        feel: ["바다 내음", "쫄깃함", "신선함"],
        seasonMonths: [3, 4, 5, 6, 10, 11],
        story: "해녀가 숨을 참고 바다에 들어가 손으로 따는 해산물이에요.",
        history:
          "제주 해녀는 산소통 없이 숨을 참고 물질을 해요. 조선시대에는 전복을 나라에 바치는 진상품으로 거두었고, 제주 해녀 문화는 2016년 유네스코 인류무형문화유산에 올랐어요.",
        nutrients: [
          { name: "타우린", effect: "피로를 푸는 데 도움을 줘요." },
          { name: "단백질", effect: "기름기가 적은 좋은 단백질이에요." },
        ],
        products: [
          {
            id: "abalone-porridge",
            name: "전복죽",
            description: "전복 살과 내장을 함께 넣어 초록빛이 도는 죽이에요.",
            history: "귀한 전복을 아픈 사람이 기운을 차리도록 끓여 주던 보양식이에요.",
            nutrients: [{ name: "단백질", effect: "죽이라 소화가 잘 돼 기운 없을 때 먹기 좋아요." }],
          },
          {
            id: "conch-skewer",
            name: "소라 구이·물회",
            description: "소라를 껍데기째 굽거나, 얇게 썰어 된장 푼 찬 국물에 말아 먹어요.",
            history: "해녀들이 물질을 마치고 바로 먹던 바닷가 음식이 식당 메뉴가 되었어요.",
            nutrients: [{ name: "철분", effect: "피를 만드는 데 필요한 무기질이에요." }],
          },
        ],
        experiences: [
          { name: "해녀 이야기와 바릇잡이", price: 30000, duration: "2시간", description: "해녀에게 물질 이야기를 듣고 얕은 바닷가에서 보말을 잡아요." },
        ],
      },
    ],
  },
  {
    id: "seongsan",
    name: "성산·우도",
    city: "서귀포시 성산읍 · 제주시 우도면",
    summary: "해가 뜨는 동쪽 끝. 소가 누운 모양의 섬 우도가 바로 앞에 있어요.",
    angles: [345, 25],
    ...lifeOf("seongsan"),
    specialties: [
      {
        id: "peanut",
        name: "우도 땅콩",
        category: "채소",
        feel: ["고소함", "바삭함"],
        seasonMonths: [9, 10, 11],
        story: "알이 작고 껍질이 얇아 고소함이 진한 우도의 땅콩이에요.",
        history:
          "작은 섬 우도는 오래전부터 알이 작은 땅콩을 길러 온 곳이에요. 돌이 많은 밭에서 자란 작고 둥근 땅콩이 '우도 땅콩'으로 이름났어요.",
        nutrients: [
          { name: "불포화지방산", effect: "몸에 좋은 지방으로 혈관 건강을 도와요." },
          { name: "비타민 E", effect: "몸속 산화를 막는 항산화 성분이에요." },
        ],
        products: [
          {
            id: "peanut-icecream",
            name: "땅콩 아이스크림",
            description: "우유 아이스크림 위에 볶아 간 우도 땅콩을 듬뿍 올려요.",
            history: "우도를 찾는 여행객이 늘면서 섬 땅콩으로 만든 아이스크림이 우도의 대표 간식이 되었어요.",
            nutrients: [{ name: "불포화지방산", effect: "땅콩 가루에 고소한 좋은 지방이 들어 있어요." }],
          },
          {
            id: "peanut-roasted",
            name: "볶은 우도 땅콩",
            description: "껍질째 볶아 바로 까 먹는 땅콩이에요.",
            history: "섬 집집마다 가을에 거둔 땅콩을 볶아 두고 겨울 주전부리로 먹었어요.",
            nutrients: [{ name: "비타민 E", effect: "볶아도 잘 남아 있는 항산화 성분이에요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "radish",
        name: "월동무",
        category: "채소",
        feel: ["시원함", "아삭함"],
        seasonMonths: [12, 1, 2, 3],
        story: "따뜻한 제주 겨울에 밭에서 그대로 겨울을 나는 무예요.",
        history:
          "제주는 겨울에도 영하로 잘 내려가지 않아, 다른 지방에서 밭농사를 쉬는 겨울에 무를 길러요. 이렇게 겨울을 나는 '월동채소'가 겨울철 전국 밥상에 올라가요.",
        nutrients: [
          { name: "아밀레이스 (소화 효소)", effect: "녹말 소화를 도와요. 열에 약해 생으로 먹을 때 더 많이 남아요." },
          { name: "비타민 C", effect: "겨울철 감기 예방에 도움을 줘요." },
        ],
        products: [
          {
            id: "radish-dried",
            name: "무말랭이",
            description: "썬 무를 겨울 햇볕과 바람에 말려 꼬들꼬들하게 만든 거예요.",
            history: "채소가 귀한 계절에 먹으려고 말려 두던 저장 음식이에요.",
            nutrients: [{ name: "칼슘·식이섬유", effect: "물기가 빠져 같은 무게에 영양이 더 많이 모여요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "agar-seaweed",
        name: "우뭇가사리",
        category: "수산물",
        feel: ["탱글함", "시원함"],
        seasonMonths: [4, 5, 6],
        story: "우도 바다에서 해녀가 따는 붉은 바닷말. 끓이면 탱글한 우무가 돼요.",
        history:
          "봄이면 우도 해녀들이 물질로 우뭇가사리를 따서 바닷가에 널어 말렸어요. 우뭇가사리는 값이 좋아 섬 살림에 큰 보탬이 됐어요.",
        nutrients: [
          { name: "식이섬유 (한천)", effect: "물을 머금어 부풀어서 배부르고 장 운동을 도와요." },
          { name: "칼슘", effect: "뼈와 이를 튼튼하게 하는 데 필요해요." },
        ],
        products: [
          {
            id: "umu",
            name: "우무",
            description: "말린 우뭇가사리를 오래 끓여 걸러 굳힌 묵이에요. 여름에 냉국으로 먹어요.",
            history: "더운 여름 밭일을 마치고 시원하게 먹던 제주 여름 음식이에요.",
            nutrients: [{ name: "식이섬유", effect: "열량이 낮아 가볍게 먹기 좋아요." }],
          },
          {
            id: "umu-pudding",
            name: "우뭇가사리 푸딩",
            description: "우무로 굳혀 탱글하게 만든 디저트예요. 우도의 카페에서 맛볼 수 있어요.",
            history: "해녀가 따던 바닷말을 요즘 입맛에 맞게 다시 살려 낸 우도의 새 특산품이에요.",
            nutrients: [{ name: "한천", effect: "젤라틴 대신 바닷말로 굳혀요." }],
          },
        ],
        experiences: [
          { name: "우무 만들기", price: 20000, duration: "1시간", description: "말린 우뭇가사리를 끓여 굳혀 우무를 만들어요." },
        ],
      },
    ],
  },
  {
    id: "pyoseon",
    name: "표선",
    city: "서귀포시",
    summary: "넓은 백사장과 너른 들판. 가을이면 메밀꽃이 하얗게 피어요.",
    angles: [25, 55],
    ...lifeOf("pyoseon"),
    specialties: [
      {
        id: "buckwheat",
        name: "메밀",
        category: "곡물",
        feel: ["구수함", "담백함"],
        seasonMonths: [10, 11],
        story: "제주는 우리나라에서 메밀을 가장 많이 기르는 곳이에요.",
        history:
          "메밀은 거친 화산 땅에서도 짧은 기간에 잘 자라 흉년을 견디게 해 준 곡식이었어요. 제주 신화 '세경본풀이'에는 농사의 신 자청비가 하늘에서 메밀 씨를 가져왔다는 이야기가 전해져요.",
        nutrients: [
          { name: "루틴", effect: "혈관을 튼튼하게 하는 데 도움을 줘요." },
          { name: "식이섬유", effect: "포만감을 주고 장 운동을 도와요." },
        ],
        products: [
          {
            id: "bingtteok",
            name: "빙떡",
            description: "메밀 반죽을 얇게 부쳐 삶은 무채를 넣고 돌돌 말아 먹는 떡이에요.",
            history: "제사와 잔치 때 빠지지 않던 제주 음식으로, 담백해서 손님상에 꼭 올렸어요.",
            nutrients: [{ name: "루틴", effect: "메밀의 좋은 성분을 담백하게 먹을 수 있어요." }],
          },
          {
            id: "buckwheat-tea",
            name: "메밀차",
            description: "볶은 메밀 낟알을 뜨거운 물에 우려 구수하게 마셔요.",
            history: "메밀을 많이 거두는 제주에서 숭늉처럼 마시던 곡물차예요.",
            nutrients: [{ name: "루틴", effect: "물에 잘 우러나는 성분이라 차로 마시기 좋아요." }],
          },
        ],
        experiences: [
          { name: "빙떡 부치기", price: 20000, duration: "1시간", description: "메밀 반죽을 얇게 부쳐 무채를 말아 먹는 제주 전통 음식을 만들어요." },
        ],
      },
      {
        id: "okdom",
        name: "옥돔",
        category: "수산물",
        feel: ["담백함", "부드러움"],
        seasonMonths: [10, 11, 12, 1, 2, 3],
        story: "붉은 몸빛에 살이 희고 부드러운, 제주 바다를 대표하는 생선이에요.",
        history:
          "옥돔은 제주 사람들이 제사상과 귀한 손님상에 꼭 올리던 귀한 생선이에요. 그냥 '생선'이라고 부를 만큼 귀하게 여겼다는 이야기도 전해져요.",
        nutrients: [
          { name: "단백질", effect: "기름기가 적은 흰살이라 담백하게 단백질을 채울 수 있어요." },
          { name: "칼륨", effect: "몸속 소금기(나트륨)를 내보내는 데 도움을 줘요." },
        ],
        products: [
          {
            id: "dried-okdom",
            name: "옥돔 반건조",
            description: "배를 갈라 소금을 살짝 뿌리고 바닷바람에 꾸덕하게 말린 옥돔이에요.",
            history: "냉장고가 없던 시절, 잡은 생선을 오래 두고 먹으려고 햇볕과 바람에 말리던 방식이에요.",
            nutrients: [{ name: "단백질", effect: "물기가 빠져 같은 무게에 단백질이 더 많이 들어 있어요." }],
          },
          {
            id: "okdom-guk",
            name: "옥돔국",
            description: "옥돔과 무를 넣고 맑게 끓인 국이에요.",
            history: "산모와 아픈 사람에게 기운 내라고 끓여 주던 제주 집밥이에요.",
            nutrients: [{ name: "칼륨 (무)", effect: "무와 함께 끓여 시원하고 부담 없이 먹을 수 있어요." }],
          },
        ],
        experiences: [
          { name: "옥돔 손질·굽기 배우기", price: 30000, duration: "1시간", description: "반건조 옥돔을 손질해 노릇하게 굽는 법을 배워요." },
        ],
      },
    ],
  },
  {
    id: "namwon",
    name: "남원",
    city: "서귀포시",
    summary: "햇볕이 가장 잘 드는 남쪽 비탈. 귤밭이 끝없이 이어져요.",
    angles: [55, 80],
    ...lifeOf("namwon"),
    specialties: [
      {
        id: "tangerine",
        name: "노지 감귤",
        category: "과일",
        feel: ["새콤달콤", "상큼함"],
        seasonMonths: [10, 11, 12, 1],
        story: "바닷바람과 남쪽 햇볕을 받고 자란 귤. 껍질이 얇고 새콤달콤해요.",
        history:
          "조선시대 제주 귤은 임금에게 바치는 귀한 진상품이었어요. 1960~70년대에는 귤나무 몇 그루로 자식을 대학에 보낼 수 있다고 해서 '대학나무'라고 불렸어요.",
        nutrients: [
          { name: "비타민 C", effect: "감기 예방과 피부 건강을 도와요. 귤 두세 개면 하루 권장량에 가까워요." },
          { name: "헤스페리딘", effect: "껍질과 하얀 속껍질에 많고, 혈관 건강에 도움을 줘요." },
        ],
        products: [
          {
            id: "jinpi-tea",
            name: "진피차",
            description: "귤껍질을 깨끗이 씻어 말린 뒤 뜨거운 물에 우린 차예요.",
            history: "말린 귤껍질 '진피'는 오래전부터 한약재로 써 왔어요.",
            nutrients: [{ name: "헤스페리딘", effect: "과육보다 껍질에 훨씬 많이 들어 있어요." }],
          },
          {
            id: "tangerine-chip",
            name: "귤 말랭이",
            description: "얇게 썬 귤을 설탕 없이 말린 간식이에요.",
            history: "모양이 고르지 않아 팔기 어려운 귤을 버리지 않으려고 만들기 시작했어요.",
            nutrients: [{ name: "식이섬유", effect: "속껍질째 말려 섬유질이 그대로 남아요." }],
          },
          {
            id: "tangerine-chocolate",
            name: "감귤 초콜릿",
            description: "감귤 가루나 과즙을 넣어 만든 초콜릿이에요.",
            history: "제주 여행 선물로 널리 알려진 과자예요.",
            nutrients: [{ name: "비타민 C", effect: "감귤 가루에 조금 들어 있지만, 단 과자라 조금씩 먹어요." }],
          },
        ],
        experiences: [
          { name: "귤 따기", price: 10000, duration: "1시간", description: "귤밭에서 직접 따 먹고, 1kg 을 담아 가요. 10~1월에만 열려요." },
        ],
      },
    ],
  },
  {
    id: "seogwipo",
    name: "서귀포 시내·중문",
    city: "서귀포시",
    summary: "폭포와 항구가 있는 남쪽 도시. 만감류와 은갈치가 유명해요.",
    angles: [80, 105],
    ...lifeOf("seogwipo"),
    specialties: [
      {
        id: "hallabong",
        name: "한라봉·천혜향",
        category: "과일",
        feel: ["달콤함", "풍부한 과즙"],
        seasonMonths: [1, 2, 3, 4],
        story: "꼭지가 볼록 솟은 한라봉과 향이 진한 천혜향이에요.",
        history:
          "1990년 무렵 제주에 들어와 기르기 시작했고, 꼭지가 볼록 솟은 모양이 한라산을 닮았다고 '한라봉'이라고 불러요. 겨울 귤 다음에 나와 봄까지 이어지는 과일이에요.",
        nutrients: [
          { name: "비타민 C", effect: "한 개로 하루 권장량을 채울 만큼 많아요." },
          { name: "구연산", effect: "새콤한 맛을 내고 피로 회복을 도와요." },
        ],
        products: [
          {
            id: "hallabong-syrup",
            name: "한라봉 청",
            description: "껍질째 썬 한라봉을 설탕에 재워 차나 에이드로 타 먹어요.",
            history: "제철이 짧은 과일을 일 년 내내 즐기려고 담그기 시작했어요.",
            nutrients: [{ name: "비타민 C", effect: "껍질째 담가 향 성분까지 함께 우러나요. 설탕이 많아 조금씩." }],
          },
          {
            id: "hallabong-juice",
            name: "한라봉 주스",
            description: "한라봉 과육을 그대로 짜낸 주스예요.",
            history: "서귀포 카페와 시장에서 제철에만 내놓는 계절 음료예요.",
            nutrients: [{ name: "구연산", effect: "새콤한 맛이 입맛을 돋워요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "hairtail",
        name: "은갈치",
        category: "수산물",
        feel: ["부드러움", "고소함"],
        seasonMonths: [7, 8, 9, 10],
        story: "낚시로 한 마리씩 잡아 은빛 비늘이 그대로 살아 있는 갈치예요.",
        history:
          "제주 앞바다는 따뜻한 물이 흘러 갈치가 많이 모여요. 밤바다에 불을 밝히고 낚시로 한 마리씩 잡는 갈치 배는 제주 여름밤의 풍경이에요.",
        nutrients: [
          { name: "DHA·EPA (오메가3)", effect: "뇌와 혈관 건강에 도움을 주는 좋은 지방이에요." },
          { name: "단백질", effect: "살이 부드러워 아이와 어르신도 먹기 좋아요." },
        ],
        products: [
          {
            id: "galchi-guk",
            name: "갈치국",
            description: "싱싱한 갈치에 늙은 호박과 배추를 넣어 맑게 끓인 국이에요.",
            history: "비린내 없이 맑게 끓일 수 있을 만큼 싱싱한 갈치를 구하기 쉬웠던 제주에서 이어져 온 향토 음식이에요.",
            nutrients: [{ name: "DHA·EPA", effect: "국물에 녹아 나와 국물까지 먹으면 좋아요." }],
          },
          {
            id: "galchi-jorim",
            name: "갈치조림",
            description: "두툼한 갈치 토막을 무와 함께 매콤하게 졸인 음식이에요.",
            history: "서귀포 항구 근처 식당들이 통갈치 요리로 이름을 알렸어요.",
            nutrients: [{ name: "단백질", effect: "무와 함께 졸여 소화가 잘 돼요." }],
          },
        ],
        experiences: [],
      },
    ],
  },
  {
    id: "andeok",
    name: "안덕",
    city: "서귀포시",
    summary: "중산간 너른 들판에 차밭이 펼쳐진 서남쪽 마을.",
    angles: [105, 135],
    ...lifeOf("andeok"),
    specialties: [
      {
        id: "green-tea",
        name: "녹차",
        category: "차",
        feel: ["은은한 향", "쌉싸름함"],
        seasonMonths: [4, 5],
        story: "화산 토양과 안개 낀 날씨 덕분에 향이 부드러운 찻잎이에요.",
        history:
          "1979년 무렵부터 한라산 서남쪽 중산간의 거친 들판을 일궈 큰 차밭이 만들어졌어요. 안개와 비가 잦은 날씨가 차나무 기르기에 알맞아 지금은 제주를 대표하는 차 산지가 되었어요.",
        nutrients: [
          { name: "카테킨", effect: "몸속 산화를 막는 항산화 성분이에요." },
          { name: "테아닌", effect: "마음을 차분하게 하는 데 도움을 줘요." },
        ],
        products: [
          {
            id: "matcha-latte",
            name: "말차 라테",
            description: "찻잎을 곱게 간 말차를 우유에 풀어 만든 음료예요.",
            history: "차밭 옆 카페가 생기며 제주 녹차를 맛보는 가장 쉬운 방법이 되었어요.",
            nutrients: [{ name: "카테킨", effect: "잎을 통째로 갈아 먹어 우린 차보다 더 많이 먹게 돼요." }],
          },
          {
            id: "green-tea-roll",
            name: "녹차 롤케이크",
            description: "말차를 넣은 시트에 크림을 말아 만든 케이크예요.",
            history: "제주 녹차를 알리는 디저트로 여행객들이 즐겨 찾아요.",
            nutrients: [{ name: "테아닌", effect: "말차의 쌉쌀한 맛이 단맛을 잡아 줘요." }],
          },
        ],
        experiences: [
          { name: "찻잎 따고 덖기", price: 30000, duration: "2시간", description: "차밭에서 찻잎을 따고 무쇠솥에 덖어 내 차를 만들어요. 4~5월에만 열려요." },
        ],
      },
    ],
  },
  {
    id: "daejeong",
    name: "대정·모슬포",
    city: "서귀포시",
    summary: "바람이 센 서남쪽 끝. 겨울 방어와 마늘밭으로 이름난 곳이에요.",
    angles: [135, 170],
    ...lifeOf("daejeong"),
    specialties: [
      {
        id: "yellowtail",
        name: "모슬포 방어",
        category: "수산물",
        feel: ["고소한 기름기", "신선함"],
        seasonMonths: [11, 12, 1, 2],
        story: "거센 물살을 헤엄쳐 살이 단단하게 오른 겨울 방어예요.",
        history:
          "겨울이면 방어 떼가 마라도 근처의 거센 물살로 모여들어 모슬포 어민들이 잡아 왔어요. 해마다 겨울 모슬포항에서 '최남단 방어축제'가 열려요.",
        nutrients: [
          { name: "DHA·EPA (오메가3)", effect: "겨울에 기름이 올라 더 많이 들어 있어요." },
          { name: "비타민 D", effect: "뼈를 튼튼하게 하는 데 필요해요." },
        ],
        products: [
          {
            id: "yellowtail-sashimi",
            name: "대방어회",
            description: "큰 방어를 뱃살·등살 등 부위별로 썰어 내는 회예요.",
            history: "겨울 모슬포항 식당가의 대표 메뉴로, 방어축제 때면 항구가 붐벼요.",
            nutrients: [{ name: "DHA·EPA", effect: "익히지 않아 좋은 지방이 그대로 남아요." }],
          },
          {
            id: "yellowtail-jiri",
            name: "방어 맑은탕",
            description: "회를 뜨고 남은 머리와 뼈로 끓인 맑은 국이에요.",
            history: "잡은 생선을 남김없이 먹던 어촌의 지혜가 담긴 음식이에요.",
            nutrients: [{ name: "콜라겐", effect: "뼈와 껍질에서 국물로 우러나요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "garlic",
        name: "대정 마늘",
        category: "채소",
        feel: ["알싸함", "깊은 향"],
        seasonMonths: [5, 6],
        story: "바닷바람을 맞고 자라 알이 단단하고 매운맛이 깔끔한 마늘이에요.",
        history:
          "바람이 세고 겨울이 따뜻한 대정 들판은 가을에 심어 초여름에 거두는 마늘 농사에 알맞아, 제주에서 손꼽히는 마늘 산지가 되었어요.",
        nutrients: [
          { name: "알리신", effect: "마늘의 매운 성분으로 살균 작용을 하고 비타민 B1 흡수를 도와요." },
        ],
        products: [
          {
            id: "black-garlic",
            name: "흑마늘",
            description: "통마늘을 따뜻한 곳에서 오래 숙성해 검고 달게 만든 거예요.",
            history: "매운 생마늘을 먹기 쉽게 하려고 산지 농가들이 만들기 시작했어요.",
            nutrients: [{ name: "S-알릴시스테인", effect: "숙성하는 동안 늘어나는 항산화 성분이에요." }],
          },
          {
            id: "garlic-pickle",
            name: "마늘 장아찌",
            description: "햇마늘을 간장이나 식초에 절여 오래 두고 먹는 반찬이에요.",
            history: "초여름에 한꺼번에 거둔 마늘을 일 년 내내 먹으려고 담갔어요.",
            nutrients: [{ name: "알리신", effect: "절이면 매운맛은 줄고 마늘 향은 남아요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "barley",
        name: "청보리",
        category: "곡물",
        feel: ["구수함", "싱그러움"],
        seasonMonths: [4, 5],
        story: "봄이면 가파도의 너른 들판이 초록 보리밭으로 물결쳐요.",
        history:
          "논이 거의 없던 제주에서 보리는 쌀을 대신한 주식이었어요. 겨울을 나고 봄에 거두는 보리는 '보릿고개'를 넘게 해 준 곡식이었고, 바람 많은 가파도는 지금도 섬의 절반 넘게가 보리밭이에요.",
        nutrients: [
          { name: "베타글루칸", effect: "물에 녹는 식이섬유로 혈당이 천천히 오르게 도와요." },
          { name: "비타민 B1", effect: "먹은 탄수화물을 힘(에너지)으로 바꾸는 데 필요해요." },
        ],
        products: [
          {
            id: "bori-ppang",
            name: "보리빵",
            description: "보리 가루에 막걸리를 넣어 부풀려 찐 빵이에요. 쫀득하고 구수해요.",
            history: "밀가루가 귀하던 시절 보리로 만들어 먹던 간식이 제주 곳곳의 보리빵집으로 이어졌어요.",
            nutrients: [{ name: "식이섬유", effect: "밀가루 빵보다 거칠어 천천히 소화돼요." }],
          },
          {
            id: "bori-misu",
            name: "보리 미숫가루",
            description: "보리를 볶아 곱게 간 가루예요. 물이나 우유에 타 마셔요.",
            history: "밭에 나갈 때 들고 가 허기를 달래던 든든한 한 끼였어요.",
            nutrients: [{ name: "비타민 B1", effect: "볶아도 남아 있어 간편하게 챙길 수 있어요." }],
          },
        ],
        experiences: [
          { name: "가파도 청보리 축제 걷기", price: 0, duration: "2시간", description: "4~5월 축제 기간에 보리밭 사이 길을 걸어요. (배삯은 따로)" },
        ],
      },
    ],
  },
  {
    id: "west",
    name: "애월·한림·한경",
    city: "제주시",
    summary: "노을이 지는 서쪽 해안. 겨울에도 밭이 초록빛인 월동채소 마을이에요.",
    angles: [170, 240],
    ...lifeOf("west"),
    specialties: [
      {
        id: "broccoli",
        name: "브로콜리·양배추",
        category: "채소",
        feel: ["아삭함", "싱그러움"],
        seasonMonths: [12, 1, 2, 3],
        story: "눈이 드문 서쪽 들판에서 겨울을 나는 채소예요. 추위를 견디며 단맛이 들어요.",
        history:
          "따뜻한 제주의 겨울을 이용한 월동채소 농사가 늘면서, 서쪽 들판은 한겨울에도 초록빛 채소밭이 되었어요. 겨울철 전국에 나가는 브로콜리와 양배추 가운데 제주에서 나는 몫이 커요.",
        nutrients: [
          { name: "설포라판 (브로콜리)", effect: "몸속 해로운 물질을 내보내는 일을 돕는 항산화 성분이에요." },
          { name: "비타민 U (양배추)", effect: "위 점막을 보호하는 데 도움을 줘요." },
        ],
        products: [
          {
            id: "cabbage-juice",
            name: "양배추즙",
            description: "양배추를 쪄서 짜낸 즙을 한 번 먹을 만큼씩 담은 거예요.",
            history: "모양이 고르지 않은 양배추도 버리지 않고 쓰려고 산지에서 만들어요.",
            nutrients: [{ name: "비타민 U", effect: "날로 많이 먹기 어려운 양배추를 쉽게 먹을 수 있어요." }],
          },
          {
            id: "broccoli-soup",
            name: "브로콜리 수프",
            description: "브로콜리를 삶아 곱게 갈아 우유와 끓인 수프예요.",
            history: "서쪽 해안 카페들이 동네 밭 채소로 만든 겨울 메뉴예요.",
            nutrients: [{ name: "설포라판", effect: "잘게 갈면 더 잘 만들어지는 성분이에요." }],
          },
        ],
        experiences: [
          { name: "밭에서 채소 꾸러미 만들기", price: 18000, duration: "1시간", description: "밭에서 브로콜리와 양배추를 골라 내 꾸러미를 만들어요." },
        ],
      },
      {
        id: "cactus",
        name: "백년초",
        category: "과일",
        feel: ["새콤함", "선명한 빛깔"],
        seasonMonths: [10, 11, 12],
        story: "한림 월령리 바닷가 선인장에 열리는 보랏빛 열매예요.",
        history:
          "언제 어떻게 들어왔는지는 정확히 알 수 없지만, 먼 바다에서 씨앗이 해류를 타고 월령리 바닷가로 밀려왔다는 이야기가 전해져요. 마을 사람들이 돌담에 옮겨 심어 가꾸었고, 이 군락은 천연기념물로 지정되어 있어요.",
        nutrients: [
          { name: "베타레인 (붉은 색소)", effect: "몸의 산화를 막는 항산화 성분이에요." },
          { name: "비타민 C", effect: "면역력과 피부 건강을 도와요." },
        ],
        products: [
          {
            id: "cactus-juice",
            name: "백년초 주스",
            description: "열매의 가시를 다듬고 갈아 만든 진한 보랏빛 음료예요.",
            history: "마을 담장의 선인장 열매를 버리지 않고 팔 수 있게 만들며 마을 특산품이 됐어요.",
            nutrients: [{ name: "베타레인", effect: "열매 색 그대로 항산화 성분을 담아요." }],
          },
          {
            id: "cactus-chocolate",
            name: "백년초 초콜릿",
            description: "백년초 가루를 넣어 분홍빛을 낸 초콜릿이에요. 제주 대표 기념품이에요.",
            history: "제주 관광이 늘며 귤 초콜릿과 함께 '제주에서만 사는 선물'로 자리 잡았어요.",
            nutrients: [{ name: "단맛 주의", effect: "설탕이 많은 간식이라 조금씩 즐겨요." }],
          },
        ],
        experiences: [
          { name: "월령리 선인장 군락 산책", price: 0, duration: "40분", description: "바닷가 바위틈에 자라는 선인장 군락 사이 길을 걸어요." },
        ],
      },
    ],
  },
  {
    id: "halla",
    name: "한라산 중산간",
    city: "제주시",
    summary: "섬 한가운데 산자락. 숲과 오름 사이에서 버섯과 고사리가 자라요.",
    angles: null,
    ...lifeOf("halla"),
    specialties: [
      {
        id: "shiitake",
        name: "표고버섯",
        category: "임산물",
        feel: ["깊은 향", "감칠맛"],
        seasonMonths: [3, 4, 10, 11],
        story: "참나무 원목에 종균을 심어 숲 그늘에서 기른 표고예요.",
        history:
          "한라산 자락의 숲은 표고가 자라기 좋은 그늘과 습기를 갖췄어요. 지금도 숲 그늘에서 참나무 원목에 종균을 심어 기르는 방식이 이어지고 있어요.",
        nutrients: [
          { name: "에르고스테롤", effect: "햇볕에 말리면 비타민 D 로 바뀌어 뼈 건강을 도와요." },
          { name: "구아닐산", effect: "감칠맛을 내서 소금을 덜 넣어도 맛있어요." },
        ],
        products: [
          {
            id: "shiitake-dried",
            name: "건표고",
            description: "생표고를 햇볕과 바람에 말려 향을 진하게 만든 거예요.",
            history: "먼 육지까지 오래 두고 보내기 위해 말리는 방식이 이어졌어요.",
            nutrients: [{ name: "비타민 D", effect: "햇볕에 말리는 동안 늘어나요." }],
          },
          {
            id: "shiitake-powder",
            name: "표고 가루",
            description: "말린 표고를 곱게 갈아 국물 요리에 넣는 천연 조미료예요.",
            history: "부서진 말린 표고도 버리지 않고 쓰려고 갈아 두던 데서 시작했어요.",
            nutrients: [{ name: "구아닐산", effect: "한 숟가락으로 국물 감칠맛이 살아나요." }],
          },
        ],
        experiences: [],
      },
      {
        id: "bracken",
        name: "고사리",
        category: "임산물",
        feel: ["쫄깃함", "향긋함"],
        seasonMonths: [4, 5],
        story: "봄비가 내린 뒤 들판에서 돋는 고사리예요.",
        history:
          "제주에서는 제사상에 꼭 오르는 귀한 나물이에요. 봄비가 잦은 4~5월을 '고사리 장마'라고 부르며, 온 가족이 들판에 나가 고사리를 꺾었어요.",
        nutrients: [
          { name: "식이섬유", effect: "장 운동을 돕고 포만감을 줘요." },
          { name: "칼륨", effect: "몸속 나트륨을 내보내는 데 도움을 줘요." },
        ],
        products: [
          {
            id: "gosari-yukgaejang",
            name: "고사리 육개장",
            description: "돼지고기 육수에 고사리를 결이 안 보일 만큼 풀어 걸쭉하게 끓인 제주식 육개장이에요.",
            history: "잔치와 제사 때 쓰고 남은 돼지고기와 고사리로 끓이던 데서 나온 제주 향토 음식이에요.",
            nutrients: [{ name: "식이섬유", effect: "고사리를 잘게 풀어 국물과 함께 먹어요." }],
          },
          {
            id: "gosari-dried",
            name: "말린 고사리",
            description: "꺾은 고사리를 삶아 햇볕에 말려 일 년 내내 먹는 나물이에요.",
            history: "봄에 꺾어 말려 두었다가 제사 때마다 불려서 썼어요.",
            nutrients: [{ name: "칼륨", effect: "말려도 남아 있는 무기질이에요." }],
          },
        ],
        experiences: [
          { name: "고사리 꺾기", price: 12000, duration: "2시간", description: "봄 들판에서 고사리를 꺾고 삶는 법을 배워요. 4~5월에만 열려요." },
        ],
      },
    ],
  },
];
