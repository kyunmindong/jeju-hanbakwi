import { describe, expect, it } from "vitest";
import { currentStep, MAP_STEPS_TEXT, suggestStart } from "./mapSteps";
import { LANGS } from "./i18n";
import type { Region, Specialty } from "./specialties";

const sp = (id: string, months: number[]): Specialty => ({ id, name: id.toUpperCase(), seasonMonths: months }) as unknown as Specialty;
const regions = [
  { id: "gujwa", specialties: [sp("carrot", [12, 1, 2]), sp("omegi", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])] },
  { id: "namwon", specialties: [sp("tangerine", [11, 12, 1])] },
] as unknown as Region[];

describe("지도 단계 안내", () => {
  it("고른 것에 따라 지금 단계", () => {
    expect(currentStep(null, null)).toBe(1);
    expect(currentStep("gujwa", null)).toBe(2);
    expect(currentStep("gujwa", "carrot")).toBe(3);
  });

  it("추천 시작점은 이번 달 제철(사철 특산물은 빼고), 없으면 첫 특산물", () => {
    const dec = suggestStart(regions, 12);
    expect(["carrot", "tangerine"]).toContain(dec?.specialtyId);
    expect(suggestStart(regions, 12)).toEqual(dec); // 같은 달이면 늘 같은 추천
    expect(suggestStart(regions, 6)).toEqual({ regionId: "gujwa", specialtyId: "carrot", name: "CARROT" });
    expect(suggestStart([], 6)).toBeNull();
  });

  it("4개 언어 모두 단계 넷 · 도움말 셋", () => {
    for (const { code } of LANGS) {
      expect(MAP_STEPS_TEXT[code].steps).toHaveLength(4);
      expect(MAP_STEPS_TEXT[code].hints).toHaveLength(3);
      expect(MAP_STEPS_TEXT[code].start("x")).toContain("x");
    }
  });
});
