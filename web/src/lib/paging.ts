// 목록 나눠 보이기: 처음에는 size 개만 보이고 '더 보기'로 size 개씩 늘립니다. "전체 N개 중 M개 표시" 문구도 여기서 정합니다.
// 공개 목록(제철 · 축제 · 특산물 · 만날 곳)은 지도에 모든 핀을 그리려고 이미 다 받아 둔 자료를 나눠 보입니다(서버를 더 부르지 않음).
// 관리 목록은 서버의 커서 쪽 나눔(docs/api.md "쪽 나눔")으로 받고, 같은 문구 · 버튼(components/ListMore.tsx)을 씁니다.
import type { Lang } from "./i18n";

/** 지금 보일 개수: 처음 size, '더 보기'를 누를 때마다 size 씩 더. total 을 넘지 않습니다. */
export function visibleCount(total: number, size: number, pages: number): number {
  return Math.max(0, Math.min(total, size * Math.max(1, pages)));
}

export type ListText = {
  shownOf: (shown: number, total: number) => string;
  allShown: (total: number) => string;
  more: (n: number) => string;
  loading: string;
};

export const LIST_TEXT: Record<Lang, ListText> = {
  ko: {
    shownOf: (shown, total) => `전체 ${total}개 중 ${shown}개 표시`,
    allShown: (total) => `전체 ${total}개 모두 표시`,
    more: (n) => `${n}개 더 보기`,
    loading: "불러오는 중…",
  },
  en: {
    shownOf: (shown, total) => `Showing ${shown} of ${total}`,
    allShown: (total) => `Showing all ${total}`,
    more: (n) => `Show ${n} more`,
    loading: "Loading…",
  },
  ja: {
    shownOf: (shown, total) => `全${total}件中${shown}件を表示`,
    allShown: (total) => `全${total}件を表示`,
    more: (n) => `あと${n}件を見る`,
    loading: "読み込み中…",
  },
  zh: {
    shownOf: (shown, total) => `共 ${total} 个，显示 ${shown} 个`,
    allShown: (total) => `已显示全部 ${total} 个`,
    more: (n) => `再显示 ${n} 个`,
    loading: "加载中…",
  },
};

/** 아래 줄에 보일 글. 한 쪽에 다 들어가는 목록이면 "" (아무것도 보이지 않음) */
export function listStatus(text: ListText, shown: number, total: number, size: number): string {
  if (total <= size) return "";
  return shown < total ? text.shownOf(shown, total) : text.allShown(total);
}
