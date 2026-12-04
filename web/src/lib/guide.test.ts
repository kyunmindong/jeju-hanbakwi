import { describe, expect, it } from "vitest";
import { lifeOf } from "./regionStories";
import {
  categoryGroups,
  countByCategory,
  findPlace,
  findRegion,
  findSpecialty,
  formatPrice,
  formatSeason,
  inSeason,
  isInSeason,
  placesFor,
  environmentFor,
  placeInRegion,
  placesForRegion,
  placesOfKind,
  regionFacts,
} from "./guide";
import { MAP, mapPoint } from "./jejuMap";
import { PLACES, PLACE_KINDS } from "./places";
import { CITRUS_BY_REGION, FACILITIES_BY_REGION } from "./publicData";
import { REGIONS } from "./specialties";

const SPECIALTIES = REGIONS.flatMap((r) => r.specialties);

describe("formatPrice", () => {
  it("천 단위 쉼표와 '원'을 붙인다", () => {
    expect(formatPrice(15000)).toBe("15,000원");
    expect(formatPrice(0)).toBe("0원");
  });
});

describe("formatSeason", () => {
  it("이어진 달은 물결표로 묶는다", () => {
    expect(formatSeason([4, 5])).toBe("4월~5월");
  });
  it("해를 넘어가는 제철(12→1월)도 한 묶음이다", () => {
    expect(formatSeason([12, 1, 2, 3])).toBe("12월~3월");
  });
  it("끊긴 달은 나눠 적는다", () => {
    expect(formatSeason([3, 4, 10, 11])).toBe("3월~4월 · 10월~11월");
  });
  it("한 달, 일 년 내내, 빈 값", () => {
    expect(formatSeason([5])).toBe("5월");
    expect(formatSeason([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe("일 년 내내");
    expect(formatSeason([])).toBe("");
  });
});

describe("isInSeason", () => {
  it("제철 달이면 true, 아니면 false", () => {
    expect(isInSeason([12, 1, 2], 1)).toBe(true);
    expect(isInSeason([12, 1, 2], 6)).toBe(false);
  });
});

describe("찾기", () => {
  it("지역 id 로 지역을, 없으면 null", () => {
    expect(findRegion(REGIONS, "gujwa")?.name).toBe("구좌·조천");
    expect(findRegion(REGIONS, null)).toBeNull();
    expect(findRegion(REGIONS, "nope")).toBeNull();
  });
  it("특산물 id 로 특산물과 그 지역을 함께 찾는다", () => {
    const found = findSpecialty(REGIONS, "carrot");
    expect(found?.region.id).toBe("gujwa");
    expect(found?.specialty.name).toBe("구좌 당근");
    expect(findSpecialty(REGIONS, "nope")).toBeNull();
  });
});

describe("특산물 데이터 약속", () => {
  it("특산물·가공 특산품 id 가 겹치지 않는다", () => {
    const ids = [...SPECIALTIES.map((s) => s.id), ...SPECIALTIES.flatMap((s) => s.products.map((p) => p.id))];
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("모든 특산물에 역사·성분 설명과 가공 특산품이 있다", () => {
    for (const s of SPECIALTIES) {
      expect(s.history.length, s.id).toBeGreaterThan(20);
      expect(s.nutrients.length, s.id).toBeGreaterThan(0);
      expect(s.products.length, s.id).toBeGreaterThan(0);
    }
  });
  it("모든 가공 특산품에도 만드는 법·역사·성분이 있다", () => {
    for (const p of SPECIALTIES.flatMap((s) => s.products)) {
      expect(p.description, p.id).not.toBe("");
      expect(p.history, p.id).not.toBe("");
      expect(p.nutrients.length, p.id).toBeGreaterThan(0);
    }
  });
  it("제철 달은 1~12 사이", () => {
    for (const s of SPECIALTIES) {
      for (const m of s.seasonMonths) expect(m >= 1 && m <= 12).toBe(true);
    }
  });
});

describe("countByCategory", () => {
  it("분류별 개수의 합이 전체 특산물 수와 같다", () => {
    const counts = countByCategory(REGIONS);
    expect(counts.reduce((n, c) => n + c.count, 0)).toBe(SPECIALTIES.length);
  });
});

describe("categoryGroups", () => {
  it("한 가지뿐인 분류는 맨 뒤 묶음 하나로 모으고, 개수 합은 그대로", () => {
    const groups = categoryGroups(REGIONS);
    expect(groups.reduce((n, g) => n + g.count, 0)).toBe(SPECIALTIES.length);
    const last = groups[groups.length - 1];
    expect(last.categories.length).toBeGreaterThan(1);
    expect(last.count).toBe(last.categories.length);
    for (const g of groups.slice(0, -1)) expect(g.count, g.categories.join()).toBeGreaterThan(1);
  });

  it("모든 분류가 한 가지씩이면 합치지 않는다", () => {
    const first = SPECIALTIES[0];
    const other = SPECIALTIES.find((s) => s.category !== first.category)!;
    const one = [
      { ...REGIONS[0], specialties: [first] },
      { ...REGIONS[1], specialties: [other] },
    ];
    expect(categoryGroups(one).map((g) => g.categories.length)).toEqual([1, 1]);
  });
});

describe("inSeason", () => {
  it("12월에는 당근·감귤이 제철이고, 일 년 내내 나는 오메기떡은 빠진다", () => {
    const ids = inSeason(REGIONS, 12).map((x) => x.specialty.id);
    expect(ids).toContain("carrot");
    expect(ids).toContain("tangerine");
    expect(ids).not.toContain("omegi");
  });
});

describe("만날 수 있는 곳 데이터 약속", () => {
  it("장소 id 가 겹치지 않고, 종류는 정해진 네 가지 중 하나", () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) expect(PLACE_KINDS).toContain(p.kind);
  });
  it("장소에 적힌 특산물은 모두 실제로 있는 특산물", () => {
    for (const p of PLACES) {
      for (const id of p.specialtyIds) expect(findSpecialty(REGIONS, id), `${p.id} → ${id}`).not.toBeNull();
    }
  });
  it("모든 특산물을 적어도 한 곳에서 만날 수 있다", () => {
    for (const s of SPECIALTIES) expect(placesFor(PLACES, s.id).length, s.id).toBeGreaterThan(0);
  });
  it("장소 핀은 지도 그림 안에 들어온다", () => {
    for (const p of PLACES) {
      const [x, y] = mapPoint(p.at[0], p.at[1]);
      expect(x > 0 && x < MAP.width && y > 0 && y < MAP.height, p.id).toBe(true);
    }
  });
});

describe("장소 거르기", () => {
  it("특산물로 찾기", () => {
    expect(placesFor(PLACES, "green-tea").map((p) => p.id)).toEqual(["osulloc"]);
  });
  it("지역으로 찾기: 그 지역 특산물을 만날 수 있는 곳", () => {
    const ids = placesForRegion(PLACES, findRegion(REGIONS, "daejeong")!).map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["moseulpo-port", "daejeong-market"]));
  });
  it("지역으로 찾기: 다른 지역에 있는 곳은 특산물이 같아도 빼기(제주시내 → 서귀포 올레시장 안 켜짐)", () => {
    const ids = placesForRegion(PLACES, findRegion(REGIONS, "jeju-city")!).map((p) => p.id);
    expect(ids).toContain("dongmun-market");
    expect(ids).not.toContain("olle-market");
  });
  it("모든 장소는 그린 지도에서 정확히 한 지역 안에 있다", () => {
    for (const p of PLACES) expect(REGIONS.filter((r) => placeInRegion(p, r)).length, p.id).toBe(1);
  });
  it("종류로 거르기, null 이면 전부", () => {
    expect(placesOfKind(PLACES, "카페").every((p) => p.kind === "카페")).toBe(true);
    expect(placesOfKind(PLACES, null)).toHaveLength(PLACES.length);
  });
  it("id 로 찾기", () => {
    expect(findPlace(PLACES, "osulloc")?.name).toBe("오설록 티뮤지엄");
    expect(findPlace(PLACES, null)).toBeNull();
  });
});

describe("regionFacts (공공데이터)", () => {
  const citrus = { namwon: { tons: 127474, farms: 6010 } };
  it("감귤 생산량과 가공시설 수를 읽기 좋게 바꾼다", () => {
    const facts = regionFacts("namwon", citrus, 2022, { namwon: 14 });
    expect(facts.map((f) => f.value)).toEqual(["127,474톤", "14곳"]);
    expect(facts[0].label).toBe("2022년 감귤 생산량");
  });
  it("숫자마다 자기 기준 · 단위 · 출처만 붙는다 (가공시설 숫자에 감귤 자료를 섞지 않음)", () => {
    const [tons, fac] = regionFacts("namwon", citrus, 2022, { namwon: 14 });
    expect(tons.source).toContain("기준 연도 2022년");
    expect(tons.source).toContain("단위 톤");
    expect(tons.source).toContain("서귀포시 감귤 생산 정보");
    expect(fac.source).toContain("기준일 2022-11-03");
    expect(fac.source).toContain("단위 곳");
    expect(fac.source).toContain("농산물가공시설 현황");
    expect(fac.source).not.toContain("감귤");
    // 제주시내처럼 감귤 자료가 없는 곳은 가공시설 숫자와 그 출처만
    const city = regionFacts("jeju-city", citrus, 2022, { "jeju-city": 64 });
    expect(city.map((f) => f.source).join(" ")).not.toContain("감귤");
  });
  it("자료에 없는 지역은 빈 목록", () => {
    expect(regionFacts("halla", citrus, 2022, {})).toEqual([]);
  });
  it("실제 공공데이터의 가공시설은 모두 지도의 지역에 들어간다", () => {
    const total = Object.values(FACILITIES_BY_REGION).reduce((a, b) => a + b, 0);
    expect(total).toBe(241);
    for (const id of Object.keys(FACILITIES_BY_REGION)) expect(REGIONS.some((r) => r.id === id)).toBe(true);
    for (const id of Object.keys(CITRUS_BY_REGION)) expect(REGIONS.some((r) => r.id === id)).toBe(true);
  });
});

describe("특산물 20개", () => {
  it("약 20개의 특산물이 있고 모두 맛·느낌 낱말을 가진다", () => {
    const all = REGIONS.flatMap((r) => r.specialties);
    expect(all.length).toBe(20);
    for (const s of all) expect(s.feel.length).toBeGreaterThan(0);
  });
});

// 특산물 상세는 ① 어디서 → ② 왜 거기서 → ③ 어떻게 써 왔나 → ④ 요즘은 어떻게 즐기나 순서입니다.
// 빈 단계는 "정보 준비 중"으로 보이므로, 지금 원본 데이터에는 빈 단계가 없는지 지킵니다.
describe("배우는 단계를 채울 데이터", () => {
  it("모든 특산물에 지역 · 제철 · 자연환경 · 역사 · 특산품이 있다", () => {
    for (const r of REGIONS) {
      expect(lifeOf(r.id).environment.length, r.id).toBeGreaterThan(0);
      for (const s of r.specialties) {
        expect(s.seasonMonths.length, s.id).toBeGreaterThan(0);
        expect(s.history.trim(), s.id).not.toBe("");
        expect(s.products.length, s.id).toBeGreaterThan(0);
      }
    }
  });
});

describe("상세 ② 왜 거기서", () => {
  it("이 특산물을 직접 말하는 환경 글을 먼저, 나머지는 따로(겹치지 않고 합치면 전부)", () => {
    const gujwa = findRegion(REGIONS, "gujwa")!;
    const { linked, others } = environmentFor(gujwa, "carrot");
    expect(linked.map((e) => e.factor)).toEqual(["흙"]);
    expect(linked.length + others.length).toBe(gujwa.environment.length);
    expect(others.some((e) => linked.includes(e))).toBe(false);
  });
  it("이어진 글이 없으면 linked 는 비고 others 가 전부", () => {
    const city = findRegion(REGIONS, "jeju-city")!;
    const { linked, others } = environmentFor(city, "black-pork");
    expect(linked).toEqual([]);
    expect(others).toHaveLength(city.environment.length);
  });
});
