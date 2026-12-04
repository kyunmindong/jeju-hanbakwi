import { describe, expect, it } from "vitest";
import { EVENTS, type FestivalEvent } from "./events";
import { PLACES, kakaoMapSearch } from "./places";
import { REGIONS } from "./specialties";
import { ENV_FACTORS } from "./regionStories";
import {
  eventCountsByMonth,
  eventsInMonth,
  experiencesInMonth,
  isMarketDay,
  isPast,
  marketDaysLabel,
  nextMarketDay,
  parseDay,
  placesWithoutCar,
  nextFestivalMonth,
} from "./travel";
import { MESSAGES } from "./i18n";

const ymd = (d: Date | null) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : null;

describe("오일장 날", () => {
  const on = (y: number, m: number, d: number, days: number[]) => isMarketDay(new Date(y, m - 1, d), days);

  it("끝자리로 장날을 고른다", () => {
    expect([2, 7, 12, 17, 22, 27].every((d) => on(2026, 12, d, [2, 7]))).toBe(true);
    expect(on(2026, 12, 3, [2, 7])).toBe(false);
    expect([5, 10, 15, 20, 25, 30].every((d) => on(2026, 11, d, [5, 0]))).toBe(true);
  });

  it("1·6일장은 31일에 서고 다음 날 1일은 쉰다 (30일까지인 달 다음의 1일은 선다)", () => {
    expect(on(2026, 12, 31, [1, 6])).toBe(true);
    expect(on(2027, 1, 1, [1, 6])).toBe(false);
    expect(on(2026, 12, 1, [1, 6])).toBe(true); // 11월은 30일까지
    expect(on(2026, 12, 31, [2, 7])).toBe(false);
  });

  it("오늘이 장날이면 오늘, 아니면 다음 장날", () => {
    expect(ymd(nextMarketDay(new Date(2026, 11, 2), [2, 7]))).toBe("2026-12-02");
    expect(ymd(nextMarketDay(new Date(2026, 11, 3), [2, 7]))).toBe("2026-12-07");
  });

  it("달을 넘어간다", () => {
    expect(ymd(nextMarketDay(new Date(2026, 11, 27), [1, 6]))).toBe("2026-12-31");
    expect(ymd(nextMarketDay(new Date(2027, 0, 1), [1, 6]))).toBe("2027-01-06");
    expect(ymd(nextMarketDay(new Date(2026, 11, 28), [4, 9]))).toBe("2026-12-29");
    expect(ymd(nextMarketDay(new Date(2026, 11, 30), [4, 9]))).toBe("2027-01-04");
  });

  it("장날 이름: 끝자리 0 은 10일로", () => {
    expect(marketDaysLabel([5, 0])).toBe("5·10");
    expect(marketDaysLabel([2, 7])).toBe("2·7");
  });

  it("오일장이 아니면 null", () => {
    expect(nextMarketDay(new Date(2026, 11, 2), [])).toBeNull();
  });
});

describe("차 없이 갈 수 있는 곳", () => {
  it("켜면 carFree 인 곳만, 끄면 모두", () => {
    const all = placesWithoutCar(PLACES, false);
    const carFree = placesWithoutCar(PLACES, true);
    expect(all).toHaveLength(PLACES.length);
    expect(carFree.length).toBeGreaterThan(0);
    expect(carFree.length).toBeLessThan(PLACES.length);
    expect(carFree.every((p) => p.access.carFree)).toBe(true);
  });
});

describe("원본 데이터의 약속", () => {
  const specialtyIds = new Set(REGIONS.flatMap((r) => r.specialties.map((s) => s.id)));
  const placeIds = new Set(PLACES.map((p) => p.id));
  const regionIds = new Set(REGIONS.map((r) => r.id));

  it("모든 장소에 가는 길이 있고, 오일장은 장날이 있다", () => {
    for (const p of PLACES) {
      expect(p.access.modes.length, p.id).toBeGreaterThan(0);
      expect(p.access.howToGet, p.id).not.toBe("");
      expect(p.access.marketDays.length > 0, p.id).toBe(p.name.includes("오일"));
    }
  });

  it("모든 장소에 카카오맵 검색 링크가 있고, 장소마다 다르다", () => {
    for (const p of PLACES) {
      expect(p.mapUrl.startsWith("https://map.kakao.com/link/search/"), p.id).toBe(true);
    }
    expect(new Set(PLACES.map((p) => p.mapUrl)).size).toBe(PLACES.length);
    expect(kakaoMapSearch("서귀포 보롬왓")).toBe("https://map.kakao.com/link/search/%EC%84%9C%EA%B7%80%ED%8F%AC%20%EB%B3%B4%EB%A1%AC%EC%99%93");
  });

  it("모든 지역에 잘 자라는 까닭과 이야기가 있고, 까닭은 정해진 종류만", () => {
    for (const r of REGIONS) {
      expect(r.environment.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.stories.length, r.id).toBeGreaterThanOrEqual(1);
      expect(r.environment.every((e) => ENV_FACTORS.includes(e.factor)), r.id).toBe(true);
    }
  });

  it("축제는 있는 지역 · 장소 · 특산물만 가리키고, 확인한 날과 링크가 있다", () => {
    for (const e of EVENTS) {
      expect(regionIds.has(e.regionId), e.id).toBe(true);
      if (e.placeId) expect(placeIds.has(e.placeId), e.id).toBe(true);
      expect(e.specialtyIds.every((id) => specialtyIds.has(id)), e.id).toBe(true);
      expect(e.months.every((m) => m >= 1 && m <= 12) && e.months.length > 0, e.id).toBe(true);
      expect(parseDay(e.checkedOn), e.id).not.toBeNull();
      expect(e.officialUrl || e.sourceUrl, e.id).not.toBe("");
      expect(e.hasExperience || e.experience === "", e.id).toBe(true);
    }
  });

  it("축제는 한 해의 차례(첫 달 순)로 놓여 있다", () => {
    const firstMonths = EVENTS.map((e) => Math.min(...e.months));
    expect(firstMonths).toEqual([...firstMonths].sort((a, b) => a - b));
  });
});

describe("달력", () => {
  const ev = (id: string, months: number[], lastEnd: string | null = null): FestivalEvent => ({
    id, name: id, months, regionId: "x", placeId: null, venue: "", summary: "", specialtyIds: [], hasExperience: false,
    experience: "", schedule: "", lastStart: null, lastEnd, officialUrl: "u", sourceUrl: "", checkedOn: "2026-12-02",
  });

  it("그 달의 축제와 달마다의 개수", () => {
    const events = [ev("a", [4]), ev("b", [4, 5]), ev("c", [11])];
    expect(eventsInMonth(events, 4).map((e) => e.id)).toEqual(["a", "b"]);
    expect(eventsInMonth(events, 7)).toEqual([]);
    expect(eventCountsByMonth(events)).toEqual([0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 1, 0]);
  });

  it("그 달이 제철인 특산물의 체험만 (12월엔 당근 밭 수확, 5월엔 없음)", () => {
    const december = experiencesInMonth(REGIONS, 12).map((x) => x.specialty.id);
    expect(december).toContain("carrot");
    expect(december).not.toContain("bracken");
    expect(experiencesInMonth(REGIONS, 12).every((x) => x.specialty.seasonMonths.includes(12))).toBe(true);
  });

  it("확인한 회차가 지났는지 (끝난 날 다음 날부터 지남)", () => {
    const today = new Date(2026, 11, 2);
    expect(isPast(ev("a", [11], "2026-11-22"), today)).toBe(true);
    expect(isPast(ev("b", [12], "2026-12-02"), today)).toBe(false);
    expect(isPast(ev("c", [12], null), today)).toBe(false);
  });

  it("날짜 글자를 그날로 (잘못된 모양은 null)", () => {
    expect(ymd(parseDay("2026-04-18"))).toBe("2026-04-18");
    expect(parseDay("4월 18일")).toBeNull();
    expect(parseDay(null)).toBeNull();
  });
});

describe("nextFestivalMonth", () => {
  it("고른 달 다음으로 축제가 있는 달, 해를 넘겨 돌고, 하나도 없으면 null", () => {
    const counts = [0, 0, 0, 2, 1, 0, 0, 0, 0, 1, 0, 0];
    expect(nextFestivalMonth(counts, 1)).toBe(4);
    expect(nextFestivalMonth(counts, 6)).toBe(10);
    expect(nextFestivalMonth(counts, 11)).toBe(4); // 12월 → 다음 해 4월
    expect(nextFestivalMonth(counts, 4)).toBe(5);
    expect(nextFestivalMonth(Array(12).fill(0), 3)).toBeNull();
  });

  it("버튼 글은 4개 언어 모두 그 달을 말한다", () => {
    for (const lang of ["ko", "en", "ja", "zh"] as const) expect(MESSAGES[lang].calendar.nextFestival(4)).toMatch(/4|Apr/);
  });
});
