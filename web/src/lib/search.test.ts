import { describe, expect, it } from "vitest";
import { EVENTS } from "./events";
import { MESSAGES } from "./i18n";
import { PLACES } from "./places";
import { hasFilters, matchesAll, NO_FILTERS, searchAll, searchWords } from "./search";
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
    expect(searchAll(" ", DATA, KO)).toEqual({ specialties: [], places: [], events: [], totals: { specialties: 0, places: 0, events: 0 } });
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
    expect(searchAll("없는낱말xyz", DATA, KO)).toEqual({ specialties: [], places: [], events: [], totals: { specialties: 0, places: 0, events: 0 } });
  });

  it("영어 화면은 영어 분류 이름으로 찾습니다", () => {
    expect(searchAll("fruit", DATA, MESSAGES.en).specialties.length).toBeGreaterThan(0);
  });
});

describe("거르기 (제철 달 · 지역 · 장소 종류)", () => {
  const all = REGIONS.flatMap((r) => r.specialties.map((s) => ({ s, r })));

  it("검색어 없이 거르기만 해도 목록, 아무것도 없으면 빈 결과", () => {
    expect(hasFilters(NO_FILTERS)).toBe(false);
    const r = searchAll("", DATA, KO, 100, { ...NO_FILTERS, month: 12 });
    expect(r.totals.specialties).toBe(all.filter(({ s }) => s.seasonMonths.includes(12)).length);
    expect(r.specialties.every((h) => all.find(({ s }) => s.id === h.id)!.s.seasonMonths.includes(12))).toBe(true);
    expect(r.events.every((h) => EVENTS.find((e) => e.id === h.id)!.months.includes(12))).toBe(true);
  });

  it("지역: 그 지역 특산물 · 축제, 그 지역 특산물을 만날 수 있는 곳", () => {
    const region = REGIONS.find((r) => r.specialties.length > 0)!;
    const ids = new Set(region.specialties.map((s) => s.id));
    const r = searchAll("", DATA, KO, 100, { ...NO_FILTERS, regionId: region.id });
    expect(r.specialties.every((h) => h.regionId === region.id)).toBe(true);
    expect(r.totals.specialties).toBe(region.specialties.length);
    expect(r.places.every((h) => PLACES.find((p) => p.id === h.id)!.specialtyIds.some((id) => ids.has(id)))).toBe(true);
    expect(r.events.every((h) => h.regionId === region.id)).toBe(true);
  });

  it("장소 종류를 고르면 그 종류의 만날 곳만, 검색어와 함께 쓰면 둘 다 맞아야", () => {
    const r = searchAll("", DATA, KO, 100, { ...NO_FILTERS, kind: "시장" });
    expect(r.totals.specialties + r.totals.events).toBe(0);
    expect(r.totals.places).toBe(PLACES.filter((p) => p.kind === "시장").length);
    expect(r.places.every((h) => h.sub.startsWith("시장"))).toBe(true);
    expect(searchAll("동문", DATA, KO, 100, { ...NO_FILTERS, kind: "카페" }).totals.places).toBe(0);
  });

  it("totals 는 limit 로 자르기 전 전체 개수", () => {
    const r = searchAll("", DATA, KO, 2, { ...NO_FILTERS, kind: "시장" });
    expect(r.places.length).toBeLessThanOrEqual(2);
    expect(r.totals.places).toBe(PLACES.filter((p) => p.kind === "시장").length);
  });
});
