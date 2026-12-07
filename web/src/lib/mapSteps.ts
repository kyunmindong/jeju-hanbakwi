// 지도 단계 안내: "지역 고르기 → 특산물 고르기 → 자연 · 생활 이야기 → 만날 수 있는 곳"
// 처음 온 사람이 어디부터 누를지 망설이지 않게, 지금 몇 단계인지와 추천 시작점(이달의 제철)을 보여 줍니다.
import { inSeason } from "./guide";
import type { Lang } from "./i18n";
import type { Region } from "./specialties";

/** 지금 단계(1~4). 1: 지역을 아직 안 고름, 2: 지역만 고름, 3: 특산물을 열어 이야기를 볼 차례. (4 는 버튼으로 옮겨 감) */
export function currentStep(regionId: string | null, specialtyId: string | null): 1 | 2 | 3 {
  if (!regionId) return 1;
  if (!specialtyId) return 2;
  return 3;
}

/** 추천 시작점: 이번 달 제철인 특산물 하나(없으면 첫 지역의 첫 특산물). 날마다 같은 것이 나오게 달로 고릅니다. */
export function suggestStart(regions: Region[], month: number): { regionId: string; specialtyId: string; name: string } | null {
  const seasonal = inSeason(regions, month);
  if (seasonal.length > 0) {
    const pick = seasonal[month % seasonal.length];
    return { regionId: pick.region.id, specialtyId: pick.specialty.id, name: pick.specialty.name };
  }
  const first = regions.find((r) => r.specialties.length > 0);
  return first ? { regionId: first.id, specialtyId: first.specialties[0].id, name: first.specialties[0].name } : null;
}

export type MapStepsText = {
  title: string;
  steps: [string, string, string, string];
  hints: [string, string, string];
  start: (name: string) => string;
  story: string;
  places: string;
};

export const MAP_STEPS_TEXT: Record<Lang, MapStepsText> = {
  ko: {
    title: "이렇게 둘러보세요",
    steps: ["지역 고르기", "특산물 고르기", "자연 · 생활 이야기", "만날 수 있는 곳"],
    hints: ["지도나 아래 이름에서 지역을 하나 골라 보세요.", "오른쪽 지역 설명에서 특산물을 하나 눌러 보세요.", "왜 거기서 나는지, 어떻게 먹고 써 왔는지 읽어 보세요."],
    start: (name) => `처음이라면: 이달의 제철 '${name}'로 시작`,
    story: "이야기 보기",
    places: "만날 곳 보기",
  },
  en: {
    title: "How to explore",
    steps: ["Pick a region", "Pick a specialty", "Nature & daily life", "Where to find it"],
    hints: ["Pick a region on the map or from the names below.", "Tap a specialty in the region panel.", "Read why it grows there and how people have used it."],
    start: (name) => `New here? Start with ${name}, in season now`,
    story: "Read the story",
    places: "See where to go",
  },
  ja: {
    title: "こんな順で見てみましょう",
    steps: ["地域を選ぶ", "特産物を選ぶ", "自然と暮らしの話", "出会える場所"],
    hints: ["地図か下の名前から地域を一つ選んでください。", "右の地域説明から特産物を一つ押してください。", "なぜそこで採れるのか、どう食べ使ってきたのかを読んでみましょう。"],
    start: (name) => `はじめての方は：今月が旬の「${name}」から`,
    story: "話を見る",
    places: "出会える場所を見る",
  },
  zh: {
    title: "这样逛一逛",
    steps: ["选择地区", "选择特产", "自然与生活故事", "可以去的地方"],
    hints: ["在地图或下方名称中选一个地区。", "在右侧地区介绍里点一个特产。", "读一读它为什么产在那里、人们如何食用和利用它。"],
    start: (name) => `第一次来？从本月当季的「${name}」开始`,
    story: "看故事",
    places: "看可以去的地方",
  },
};
