// 달 → 계절 (디자인 컨셉 "열두 달 곳간"). 화면의 계절색(--color-season)을 고르는 데 씁니다.
export type Season = "spring" | "summer" | "autumn" | "winter";

/** 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울. 범위를 벗어난 값은 12로 나눈 나머지로 맞춥니다. */
export function seasonOf(month: number): Season {
  const m = ((((Math.round(month) - 1) % 12) + 12) % 12) + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

/** 계절별 Tailwind 색 이름 (class 이름은 글자 그대로 있어야 Tailwind 가 만들어 줍니다) */
export const SEASON_CLASS: Record<Season, { tag: string; bar: string }> = {
  spring: { tag: "bg-spring-tint text-spring-deep", bar: "bg-spring" },
  summer: { tag: "bg-summer-tint text-summer-deep", bar: "bg-summer" },
  autumn: { tag: "bg-autumn-tint text-autumn-deep", bar: "bg-autumn" },
  winter: { tag: "bg-winter-tint text-winter-deep", bar: "bg-winter" },
};

/** 한국 시간 기준 오늘의 달 (1~12). 해외에서 열어도 제주의 철을 따릅니다. */
export function kstMonth(now: Date = new Date()): number {
  return new Date(now.getTime() + 9 * 3600_000).getUTCMonth() + 1;
}
