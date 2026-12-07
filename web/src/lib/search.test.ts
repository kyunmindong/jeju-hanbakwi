import { describe, expect, it } from "vitest";
import { EVENTS } from "./events";
import { MESSAGES } from "./i18n";
import { PLACES } from "./places";
import { matchesAll, searchAll, searchWords } from "./search";
import { REGIONS } from "./specialties";

const DATA = { regions: REGIONS, places: PLACES, events: EVENTS };
const KO = MESSAGES.ko;

describe("searchWords · matchesAll", () => {
  it("띄어 쓴 낱말로 나누고 소문자로", () => {
    expect(searchWords("  Jeju  귤 ")).toEqual(["jeju", "귤"]);
    expect(searchWords("   ")).toEqual([]);
  });
  it("모든 낱말이 들어 있어야 맞음", () => {
    expect(matchesAll(["우도", "축제"], ["우도 소라축제", null])).toBe(true);
    expect(matchesAll(["우도", "겨울"], ["우도 소라축제"])).toBe(false);
  });
});

describe("searchAll", () => {
  it("빈 검색어는 아무것도 찾지 않습니다", () => {
    expect(searchAll(" ", DATA, KO)).toEqual({ specialties: [], places: [], events: [] });
  });

  it("특산물 · 장소 · 축제를 함께 찾습니다", () => {
    const r = searchAll("오메기떡", DATA, KO);
    expect(r.specialties.map((s) => s.name)).toContain("오메기떡");
    expect(r.specialties[0].sub).toContain("전통 음식");
    expect(searchAll("동문", DATA, KO).places.map((p) => p.id)).toContain(PLACES.find((p) => p.name === "동문재래시장")!.id);
    const ev = searchAll("소라축제", DATA, KO).events;
    expect(ev.map((e) => e.name)).toEqual(["우도 소라축제"]);
    expect(ev[0].regionId).toBe(EVENTS[0].regionId);
  });

  it("분류 이름 · 장소 종류로도 찾습니다", () => {
    expect(searchAll("시장", DATA, KO).places.length).toBeGreaterThan(0);
    const fruit = searchAll("과일", DATA, KO).specialties;
    expect(fruit.length).toBeGreaterThan(0);
    expect(fruit.every((s) => s.sub.startsWith("과일"))).toBe(true);
  });

  it("묶음마다 limit 개까지, 없으면 빈 목록", () => {
    expect(searchAll("제주", DATA, KO, 2).specialties.length).toBeLessThanOrEqual(2);
    expect(searchAll("없는낱말xyz", DATA, KO)).toEqual({ specialties: [], places: [], events: [] });
  });

  it("영어 화면은 영어 분류 이름으로 찾습니다", () => {
    expect(searchAll("fruit", DATA, MESSAGES.en).specialties.length).toBeGreaterThan(0);
  });
});
