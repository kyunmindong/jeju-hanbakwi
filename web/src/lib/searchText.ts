// 사이트 검색(components/SiteSearch.tsx)의 문구. i18n.ts 가 길어 memberText.ts 처럼 따로 둡니다.
import type { Lang } from "./i18n";

export type SearchText = {
  label: string;
  placeholder: string;
  clear: string;
  specialties: string;
  places: string;
  events: string;
  none: (q: string) => string;
  count: (n: number) => string;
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
  },
};
