// 사이트 검색(components/SiteSearch.tsx)의 문구. i18n.ts 가 길어 memberText.ts 처럼 따로 둡니다.
import type { Lang } from "./i18n";

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type SearchText = {
  label: string;
  placeholder: string;
  clear: string;
  specialties: string;
  places: string;
  events: string;
  none: (q: string) => string;
  count: (n: number) => string;
  /** 거르기 */
  filters: string;
  inSeason: (month: number) => string;
  allRegions: string;
  allKinds: string;
  reset: string;
  /** 종류 보기 버튼 */
  all: string;
  noneFiltered: string;
  more: (n: number) => string;
};

export const SEARCH_TEXT: Record<Lang, SearchText> = {
  ko: {
    label: "특산물 · 장소 · 축제 검색",
    placeholder: "예: 감귤, 동문시장, 우도",
    clear: "지우기",
    specialties: "특산물",
    places: "만날 곳",
    events: "축제",
    none: (q) => `'${q}' 와(과) 맞는 것이 없어요. 다른 말로 찾아 보세요.`,
    count: (n) => `${n}개 찾음`,
    filters: "거르기",
    inSeason: (m) => `${m}월 제철`,
    allRegions: "모든 지역",
    allKinds: "모든 장소 종류",
    reset: "거르기 풀기",
    all: "전체",
    noneFiltered: "고른 조건에 맞는 것이 없어요. 거르기를 줄여 보세요.",
    more: (n) => `${n}개 더 보기`,
  },
  en: {
    label: "Search specialties, places and festivals",
    placeholder: "e.g. tangerine, market, Udo",
    clear: "Clear",
    specialties: "Specialties",
    places: "Places",
    events: "Festivals",
    none: (q) => `Nothing matches '${q}'. Try other words.`,
    count: (n) => `${n} found`,
    filters: "Filters",
    inSeason: (m) => `In season in ${EN_MONTHS[m - 1]}`,
    allRegions: "All regions",
    allKinds: "All place types",
    reset: "Clear filters",
    all: "All",
    noneFiltered: "Nothing matches these filters. Try removing some.",
    more: (n) => `Show ${n} more`,
  },
  ja: {
    label: "特産物・スポット・祭りを検索",
    placeholder: "例: みかん、市場、牛島",
    clear: "消す",
    specialties: "特産物",
    places: "スポット",
    events: "祭り",
    none: (q) => `「${q}」に合うものがありません。別の言葉で探してみてください。`,
    count: (n) => `${n}件`,
    filters: "絞り込み",
    inSeason: (m) => `${m}月が旬`,
    allRegions: "すべての地域",
    allKinds: "すべての種類",
    reset: "絞り込みを解除",
    all: "すべて",
    noneFiltered: "条件に合うものがありません。絞り込みを減らしてみてください。",
    more: (n) => `あと${n}件を見る`,
  },
  zh: {
    label: "搜索特产、地点和节庆",
    placeholder: "例如：柑橘、市场、牛岛",
    clear: "清除",
    specialties: "特产",
    places: "地点",
    events: "节庆",
    none: (q) => `没有与"${q}"相符的结果，请换个词试试。`,
    count: (n) => `找到 ${n} 个`,
    filters: "筛选",
    inSeason: (m) => `${m}月当季`,
    allRegions: "全部地区",
    allKinds: "全部地点类型",
    reset: "清除筛选",
    all: "全部",
    noneFiltered: "没有符合条件的结果，请减少筛选条件。",
    more: (n) => `再看 ${n} 个`,
  },
};
