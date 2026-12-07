// 지역마다 특산물이 잘 자라거나 잡히는 까닭(자연환경)과, 해녀 · 오일장처럼 생활과 이어지는 이야기의 원본.
// 화면은 서버(/regions 의 environment · stories)에서 받습니다. 여기는 DB 에 넣을 원본입니다(scripts/build-seed-sql.mjs).
// 숫자와 연도는 널리 확인된 것만 적었습니다. 고친 뒤에는 번역(content/*.json)도 같은 차례로 고쳐 주세요.

/** 까닭의 종류. 화면이 이 값으로 그림과 이름(언어별)을 고릅니다. */
export type EnvFactor = "바람" | "흙" | "바다" | "지형" | "햇볕" | "물";
export const ENV_FACTORS: EnvFactor[] = ["바람", "흙", "바다", "지형", "햇볕", "물"];

/** specialties: 이 설명 글이 이름으로 직접 말하는 특산물 id. 퀴즈의 "환경 맞히기"가 씁니다.
 *  글에 이름이 나오지 않으면 비워 둡니다(지역 전체의 환경을 특정 특산물의 까닭으로 지어 붙이지 않으려고). */
export type RegionEnvironment = { factor: EnvFactor; text: string; specialties?: string[] };
export type RegionStory = { title: string; text: string };
export type RegionLife = { environment: RegionEnvironment[]; stories: RegionStory[] };

export const REGION_LIFE: Record<string, RegionLife> = {
  "jeju-city": {
    environment: [
      { factor: "물", text: "화산섬의 땅은 빗물이 금방 스며들어 논이 드물었어요. 그래서 쌀 대신 조 · 보리 · 메밀로 떡과 술을 빚었어요." },
      { factor: "바다", text: "땅속으로 스며든 빗물은 바닷가에서 '용천수'로 다시 솟아요. 사람들은 물이 솟는 바닷가에 모여 살았고, 원도심의 산지천도 이 물이 모여 흐르는 내예요." },
    ],
    stories: [
      { title: "잔칫날의 돼지와 몸국", text: "혼례 같은 큰일이 있으면 마을 사람들이 함께 돼지를 잡아 나눴어요. 고기를 삶은 국물에 모자반(몸)을 넣고 끓인 몸국은 손님을 대접하던 잔치 음식이에요." },
      { title: "항구 옆 상설 시장", text: "동문시장은 제주항 가까이에 있어, 배로 들어온 물건과 섬의 먹을거리가 모이던 곳이에요. 지금도 귤 · 옥돔 · 오메기떡을 한자리에서 볼 수 있어요." },
    ],
  },
  gujwa: {
    environment: [
      { factor: "흙", text: "화산재가 쌓인 가볍고 검은 흙(화산회토)은 부드럽고 물이 잘 빠져, 당근 뿌리가 곧고 길게 자라요.", specialties: ["carrot"] },
      { factor: "바람", text: "겨울 북서풍이 센 곳이라, 밭마다 현무암을 쌓은 밭담이 바람과 흙날림을 막아 줘요. 제주 밭담은 세계중요농업유산으로 지정되었어요." },
      { factor: "바다", text: "바닷가에 넓고 얕은 바위 바다가 펼쳐져 해조류가 잘 자라고, 해조류를 먹는 전복 · 소라가 많이 살아요.", specialties: ["abalone"] },
    ],
    stories: [
      { title: "해녀의 마을", text: "구좌의 바닷가 마을에는 지금도 해녀가 많아요. 물질을 마친 해녀들은 '불턱'이라는 돌담 안에 모여 불을 쬐며 이야기를 나눴어요. 하도리에는 제주해녀박물관이 있어요." },
      { title: "해녀 항일운동", text: "1932년 1월, 구좌 일대의 해녀들은 해녀어업조합이 해산물을 억지로 싸게 사들이는 것에 맞서 함께 일어났어요. 해녀박물관 뜰에 그 운동을 기리는 기념탑이 서 있어요." },
    ],
  },
  seongsan: {
    environment: [
      { factor: "흙", text: "우도의 밭은 물이 잘 빠지는 땅이에요. 물을 많이 먹지 않는 땅콩이 이런 땅에서 잘 자라요.", specialties: ["peanut"] },
      { factor: "물", text: "냇물이 없는 작은 섬 우도는 예전에 빗물을 받아 쓸 만큼 물이 귀했어요. 그래서 가뭄에 강한 곡식과 땅콩을 길렀어요.", specialties: ["peanut"] },
      { factor: "햇볕", text: "겨울에도 땅이 잘 얼지 않아, 무를 밭에 둔 채 겨울을 나게 해요. 성산 일대는 겨울 무(월동무)를 많이 기르는 곳이에요.", specialties: ["radish"] },
    ],
    stories: [
      { title: "섬 속의 섬, 우도", text: "성산 앞바다의 우도는 소가 누운 모양이라 붙은 이름이에요. 해녀들이 봄이면 우뭇가사리를 따서 바닷가에 널어 말리는 풍경을 볼 수 있어요." },
      { title: "일출봉 아래 물질", text: "성산일출봉은 바닷속에서 화산이 터져 생긴 봉우리예요. 봉우리 아래 바닷가에서는 해녀들이 물질하는 모습을 볼 수 있어요." },
    ],
  },
  pyoseon: {
    environment: [
      { factor: "흙", text: "메밀은 거친 화산 땅에서도 짧은 기간에 자라 거둘 수 있어요. 지금 제주는 우리나라 메밀밭의 대부분을 차지하는, 메밀을 가장 많이 기르는 곳이에요.", specialties: ["buckwheat"] },
      { factor: "바다", text: "남쪽 바다에는 따뜻한 물이 흘러, 깊은 모랫바닥에 사는 옥돔이 가까운 바다에서 잡혀요.", specialties: ["okdom"] },
    ],
    stories: [
      { title: "성읍 마을", text: "성읍은 조선시대 정의현의 관청이 있던 고을이에요. 초가집과 돌담, 옛 성곽이 남아 있어 제주의 옛 마을 모습을 볼 수 있어요." },
      { title: "바닷바람에 말린 옥돔", text: "잡은 옥돔은 배를 갈라 소금을 치고 바닷바람에 반쯤 말려 두고 먹었어요. 말린 옥돔은 제사상과 귀한 손님상에 올랐어요." },
    ],
  },
  namwon: {
    environment: [
      { factor: "지형", text: "한라산이 겨울 북서풍을 막아 주는 남쪽 비탈이라, 섬의 북쪽보다 따뜻해요." },
      { factor: "햇볕", text: "남쪽을 향한 비탈이라 해가 오래 들어, 귤이 달게 익어요.", specialties: ["tangerine"] },
      { factor: "바람", text: "귤밭 둘레에는 삼나무를 촘촘히 심어 바닷바람을 막는 방풍림을 만들었어요. 귤밭이 나무 울타리로 나뉘어 보이는 까닭이에요.", specialties: ["tangerine"] },
    ],
    stories: [
      { title: "수눌음", text: "귤을 따는 늦가을이면 이웃끼리 일손을 빌려주고 나중에 갚았어요. 이런 제주의 품앗이를 '수눌음'이라고 해요." },
    ],
  },
  seogwipo: {
    environment: [
      { factor: "햇볕", text: "섬의 남쪽이라 겨울에도 따뜻해서, 추위에 약한 한라봉 · 천혜향 같은 만감류를 기르기 좋아요.", specialties: ["hallabong"] },
      { factor: "바다", text: "따뜻한 물이 흐르는 앞바다에 갈치 떼가 모여요. 여름밤에는 불을 밝힌 갈치잡이 배가 바다에 떠 있어요.", specialties: ["hairtail"] },
      { factor: "물", text: "한라산에 내린 비가 땅속과 계곡을 따라 흘러 바닷가 절벽에서 폭포로 떨어져요. 정방폭포는 바다로 바로 떨어지는 폭포예요." },
    ],
    stories: [
      { title: "피란 화가 이중섭", text: "화가 이중섭은 1951년 서귀포로 피란 와 1년 가까이 살며, 바닷가의 게와 아이들을 그렸어요. 매일올레시장 가까이에 그가 살던 집과 이중섭거리가 있어요." },
    ],
  },
  andeok: {
    environment: [
      { factor: "흙", text: "화산재 흙은 조금 산성을 띠는데, 차나무는 이런 흙을 좋아해요.", specialties: ["green-tea"] },
      { factor: "물", text: "바다에서 조금 올라간 중산간이라 안개와 비가 잦아, 찻잎이 촉촉하고 부드럽게 자라요.", specialties: ["green-tea"] },
      { factor: "지형", text: "용암이 굳은 돌 위에 숲이 자란 '곶자왈'이 이어져요. 돌 틈으로 빗물이 땅속에 스며들어, 제주의 지하수를 채워 줘요." },
    ],
    stories: [
      { title: "곶자왈 사람들", text: "농사짓기 어려운 돌투성이 곶자왈은 예전에 마을 사람들이 땔감을 하고 숯을 굽던 숲이었어요. 지금은 보호하는 숲이 되어 숲길을 걸을 수 있어요." },
    ],
  },
  daejeong: {
    environment: [
      { factor: "바람", text: "섬의 서남쪽 끝이라 바람이 아주 세요. 모슬포라는 이름은 '모래가 있는 포구'라는 뜻의 제주말 '모살개'에서 왔어요." },
      { factor: "바다", text: "마라도와 가파도 사이는 물살이 빠르고 먹이가 많아, 겨울이면 방어 떼가 모여들어요.", specialties: ["yellowtail"] },
      { factor: "햇볕", text: "겨울이 따뜻해 가을에 심은 마늘과 보리가 밭에서 겨울을 나고, 초여름 전에 거둘 수 있어요.", specialties: ["garlic", "barley"] },
    ],
    stories: [
      { title: "추사 김정희의 유배지", text: "조선시대 대정은 멀리 귀양을 보내던 곳이었어요. 추사 김정희가 이곳에서 8년 남짓 지내며 '세한도'를 그렸고, 유배지 곁에 추사관이 있어요." },
      { title: "청보리 섬 가파도", text: "모슬포 앞바다의 가파도는 낮고 평평한 섬이라, 봄이면 섬 대부분이 바람에 일렁이는 청보리밭이 돼요." },
    ],
  },
  west: {
    environment: [
      { factor: "햇볕", text: "겨울에도 땅이 얼지 않을 만큼 따뜻해, 다른 지방 밭이 쉬는 한겨울에 브로콜리 · 양배추가 자라요.", specialties: ["broccoli"] },
      { factor: "바다", text: "월령리 바닷가 바위틈에는 선인장(백년초)이 자라요. 먼 바다에서 씨앗이 해류를 타고 밀려왔다고 전해져요.", specialties: ["cactus"] },
      { factor: "바람", text: "겨울 북서풍을 정면으로 받는 해안이라, 한경 바닷가에는 바람으로 전기를 만드는 풍력발전기가 늘어서 있어요." },
    ],
    stories: [
      { title: "선인장 돌담 마을", text: "월령리 사람들은 뱀과 쥐가 집에 들어오지 못하게 돌담에 선인장을 심었다고 전해져요. 그 선인장 열매가 백년초예요." },
      { title: "이시돌 목장", text: "1954년 한림에 온 아일랜드 출신 맥그린치 신부는 돼지 기르기를 퍼뜨렸고, 1961년 중산간 들판을 일궈 이시돌 목장을 세워 마을 살림을 도왔어요." },
    ],
  },
  halla: {
    environment: [
      { factor: "지형", text: "한라산 둘레의 중산간에는 360개가 넘는 오름(작은 화산)이 솟아 있고, 그 사이로 숲과 너른 풀밭이 이어져요." },
      { factor: "물", text: "숲 그늘이 짙고 습기가 많아, 참나무 원목에 기르는 표고버섯이 잘 자라요.", specialties: ["shiitake"] },
      { factor: "햇볕", text: "봄비가 잦고 해가 드는 너른 풀밭에서 고사리가 쑥쑥 올라와요.", specialties: ["bracken"] },
    ],
    stories: [
      { title: "말을 기르던 목장, 테우리", text: "조선시대 중산간은 나라의 말을 기르던 목장이었어요. 말과 소를 돌보는 사람을 제주말로 '테우리'라고 불러요." },
    ],
  },
};

/** 원본(specialties.ts)에서 지역에 붙일 때 씁니다. 적어 두지 않은 지역은 빈 목록. */
export function lifeOf(regionId: string): RegionLife {
  return REGION_LIFE[regionId] ?? { environment: [], stories: [] };
}
