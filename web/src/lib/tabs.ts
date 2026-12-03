// 화면 탭: 지도 · 제철과 축제 · 모든 특산물과 만날 곳 · 퀴즈.
// 지금 탭은 주소의 # 으로 정합니다(#season 이면 제철 탭). 그래서 머리말 메뉴 · 뒤로 가기 · 주소 공유가 그대로 됩니다.

export type Tab = "map" | "season" | "explore" | "quiz";
export const TABS: Tab[] = ["map", "season", "explore", "quiz"];

/** 탭마다 처음 보여 줄 자리(# 이름) */
export const TAB_ANCHOR: Record<Tab, string> = { map: "map", season: "season", explore: "all", quiz: "quiz" };

/** 화면 안의 자리(# 이름)가 어느 탭에 있는지 */
const ANCHOR_TAB: Record<string, Tab> = {
  map: "map",
  "map-view": "map",
  detail: "map",
  season: "season",
  calendar: "season",
  all: "explore",
  places: "explore",
  quiz: "quiz",
};

/** "#places" → "explore". 모르는 # 이면 null(지금 탭을 그대로 둠). */
export function tabFromHash(hash: string): Tab | null {
  return ANCHOR_TAB[decodeURIComponent(hash.replace(/^#/, ""))] ?? null;
}
