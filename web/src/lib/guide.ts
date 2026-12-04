// 특산물 안내 화면에서 쓰는 계산. 화면과 떼어 두어야 화면 없이 테스트할 수 있습니다.
import { MESSAGES, type Messages } from "./i18n";
import type { Place, PlaceKind } from "./places";
import type { Category, Region, Specialty } from "./specialties";

/** 15000 → "15,000원" */
export function formatPrice(won: number): string {
  return `${won.toLocaleString("ko-KR")}원`;
}

/** [12, 1, 2] → "12월~2월", [5] → "5월", 1~12월 모두 → "일 년 내내" */
export function formatSeason(months: number[]): string {
  if (months.length >= 12) return "일 년 내내";
  if (months.length === 0) return "";
  if (months.length === 1) return `${months[0]}월`;
  // 달이 이어지지 않으면(예: 3,4,10,11) 끊긴 곳마다 나눠서 적습니다.
  const runs: number[][] = [];
  for (const m of months) {
    const last = runs.at(-1);
    if (last && (last.at(-1)! % 12) + 1 === m) last.push(m);
    else runs.push([m]);
  }
  // "언제부터 언제까지"가 바로 읽히도록 양쪽 모두에 '월'을 붙입니다.
  return runs.map((r) => (r.length === 1 ? `${r[0]}월` : `${r[0]}월~${r.at(-1)}월`)).join(" · ");
}

/** 지금 달이 제철인지. 일 년 내내 나는 것도 제철로 봅니다. */
export function isInSeason(months: number[], month: number): boolean {
  return months.includes(month);
}

export function findRegion(regions: Region[], id: string | null): Region | null {
  return regions.find((r) => r.id === id) ?? null;
}

/** 특산물 id 로 그 특산물과 속한 지역을 함께 찾습니다. (특산물을 눌렀을 때 지도의 지역도 함께 고르려고) */
export function findSpecialty(regions: Region[], id: string): { region: Region; specialty: Specialty } | null {
  for (const region of regions) {
    const specialty = region.specialties.find((s) => s.id === id);
    if (specialty) return { region, specialty };
  }
  return null;
}

/** 분류별 특산물 개수. 분류 목록에 "과일 2" 처럼 보여 줍니다. */
export function countByCategory(regions: Region[]): { category: Category; count: number }[] {
  const counts = new Map<Category, number>();
  for (const s of regions.flatMap((r) => r.specialties)) {
    counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
  }
  return [...counts].map(([category, count]) => ({ category, count }));
}

/** '모든 특산물' 화면의 묶음. 한 가지뿐인 분류(예: 차 · 축산물 · 전통 음식)는 묶음 하나로 모아,
 *  한 줄짜리 칸이 여럿 생기지 않게 합니다. 데이터의 분류는 그대로이고 보여 주는 묶음만 합칩니다.
 *  모든 분류가 한 가지씩이면(묶을 기준이 없으면) 그대로 둡니다. */
export function categoryGroups(regions: Region[]): { categories: Category[]; count: number }[] {
  const counts = countByCategory(regions);
  const singles = counts.filter((c) => c.count === 1);
  if (singles.length < 2 || singles.length === counts.length) return counts.map((c) => ({ categories: [c.category], count: c.count }));
  return [
    ...counts.filter((c) => c.count > 1).map((c) => ({ categories: [c.category], count: c.count })),
    { categories: singles.map((c) => c.category), count: singles.length },
  ];
}

/** 이번 달이 제철인 특산물 (일 년 내내 나는 것은 빼서 '제철'의 의미를 살립니다) */
export function inSeason(regions: Region[], month: number): { region: Region; specialty: Specialty }[] {
  return regions.flatMap((region) =>
    region.specialties
      .filter((s) => s.seasonMonths.length < 12 && s.seasonMonths.includes(month))
      .map((specialty) => ({ region, specialty })),
  );
}

/** 상세 ② "왜 거기서": 이 특산물을 이름으로 말하는 환경 글(linked)과 지역의 나머지 글(others) */
export function environmentFor(region: Region, specialtyId: string): { linked: Region["environment"]; others: Region["environment"] } {
  const linked = region.environment.filter((e) => e.specialties?.includes(specialtyId));
  return { linked, others: region.environment.filter((e) => !linked.includes(e)) };
}

// ── 만날 수 있는 곳 ──

export function findPlace(places: Place[], id: string | null): Place | null {
  return places.find((p) => p.id === id) ?? null;
}

/** 이 특산물을 만날 수 있는 곳들 */
export function placesFor(places: Place[], specialtyId: string): Place[] {
  return places.filter((p) => p.specialtyIds.includes(specialtyId));
}

/** 그린 지도에서 한라산(가운데 원)으로 보는 거리. 해안까지를 1 로 봅니다. */
const HALLA_REACH = 0.35;

/** 장소가 그린 지도에서 이 지역 구역 안에 있는지 (각도 구역, 한라산은 가운데 원) */
export function placeInRegion(place: Place, region: Region): boolean {
  const [deg, dist] = place.at;
  if (!region.angles) return dist < HALLA_REACH;
  if (dist < HALLA_REACH) return false;
  const [from, to] = region.angles;
  const d = ((deg % 360) + 360) % 360;
  return from < to ? d >= from && d < to : d >= from || d < to; // 345 → 25 처럼 동쪽(0도)을 지나는 구역
}

/** 이 지역 안에 있으면서 이 지역 특산물을 하나라도 만날 수 있는 곳들 (지역을 고르면 지도에서 함께 표시).
 * 다른 지역에 있는 곳은 빼서, 지역 경계가 잘못된 것처럼 보이지 않게 합니다. */
export function placesForRegion(places: Place[], region: Region): Place[] {
  const ids = new Set(region.specialties.map((s) => s.id));
  return places.filter((p) => placeInRegion(p, region) && p.specialtyIds.some((id) => ids.has(id)));
}

/** 종류로 거르기. null 이면 전부 */
export function placesOfKind(places: Place[], kind: PlaceKind | null): Place[] {
  return kind ? places.filter((p) => p.kind === kind) : places;
}

// ── 공공데이터로 본 지역 ──

/** source: 그 숫자 하나의 기준(연도 · 날짜) · 단위 · 출처. 여러 자료를 한 줄에 몰아 적지 않고 숫자 옆에 둡니다. */
export type RegionFact = { label: string; value: string; note?: string; source: string };

/** 지역 id 로 공공데이터 숫자를 "라벨 · 값" 줄로 바꿉니다. 자료에 없는 지역은 빈 목록. */
export function regionFacts(
  regionId: string,
  citrus: Record<string, { tons: number; farms: number }>,
  citrusYear: number,
  facilities: Record<string, number>,
  t: Messages["facts"] = MESSAGES.ko.facts, // 라벨·단위를 그 언어로 (기본 한국어)
): RegionFact[] {
  const facts: RegionFact[] = [];
  const c = citrus[regionId];
  if (c) {
    facts.push({ label: t.citrusLabel(citrusYear), value: t.tons(c.tons), note: t.citrusNote, source: t.citrusSource(citrusYear) });
  }
  const f = facilities[regionId];
  if (f) facts.push({ label: t.facilitiesLabel, value: t.facilitiesValue(f), note: t.facilitiesNote, source: t.facilitiesSource });
  return facts;
}
