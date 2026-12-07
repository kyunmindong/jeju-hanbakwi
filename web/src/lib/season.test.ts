import { describe, expect, it } from "vitest";
import { SEASON_CLASS, kstMonth, seasonOf } from "./season";

describe("계절", () => {
  it("달마다 계절이 맞다", () => {
    expect([1, 2, 3, 5, 6, 8, 9, 11, 12].map(seasonOf)).toEqual(["winter", "winter", "spring", "spring", "summer", "summer", "autumn", "autumn", "winter"]);
  });
  it("범위를 벗어난 달도 계절로 바꾼다", () => {
    expect(seasonOf(13)).toBe("winter");
    expect(seasonOf(0)).toBe("winter");
    expect(seasonOf(15)).toBe("spring");
  });
  it("한국 시간으로 달을 센다 (UTC 2월 28일 20시 = 한국 3월 1일)", () => {
    expect(kstMonth(new Date("2026-02-28T20:00:00Z"))).toBe(3);
    expect(kstMonth(new Date("2026-02-28T10:00:00Z"))).toBe(2);
  });
  it("계절마다 이름표 · 막대 색 class 가 다르다", () => {
    expect(SEASON_CLASS[seasonOf(12)].tag).toBe("bg-winter-tint text-winter-deep");
    expect(new Set(Object.values(SEASON_CLASS).map((c) => c.bar)).size).toBe(4);
  });
});
