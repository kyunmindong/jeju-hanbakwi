// 사이트 검색: 이미 받아 둔 특산물 · 만날 곳 · 축제에서 찾습니다(서버를 더 부르지 않음). 화면은 components/SiteSearch.tsx.
// 낱말을 띄어 쓰면 모두 들어 있는 것만 찾고, 대소문자는 가리지 않습니다(관리자 검색과 같은 규칙, docs/api.md "관리자").
// 지금 고른 언어의 글(이름 · 소개 · 분류 이름 · 지역 이름)에서 찾습니다.
// 거르기(filters): 제철 달 · 지역 · 장소 종류. 검색어 없이 거르기만 해도 목록을 보여 줍니다.
//   - 제철 달: 그 달이 제철인 특산물, 그 특산물을 만날 수 있는 곳, 그 달에 열리는 축제
//   - 지역: 그 지역 특산물, 그 지역 특산물을 만날 수 있는 곳, 그 지역 축제 (장소는 정확한 좌표가 없어 특산물로 이어 봅니다)
//   - 장소 종류: 만날 곳만 찾습니다(고르면 특산물 · 축제는 빼고 그 종류의 장소만)
import type { FestivalEvent } from "./events";
import type { Place, PlaceKind } from "./places";
import type { Category, Region } from "./specialties";

export type SearchLabels = { categories: Record<Category, string>; kinds: Record<PlaceKind, string> };

export type SearchHit = { id: string; name: string; sub: string };
export type SearchResult = {
  specialties: (SearchHit & { regionId: string })[];
  places: SearchHit[];
  events: (SearchHit & { regionId: string; placeId: string | null })[];
  /** 묶음마다 맞은 전체 개수(limit 로 자르기 전) */
  totals: { specialties: number; places: number; events: number };
};

export type SearchFilters = { month: number | null; regionId: string | null; kind: PlaceKind | null };
export const NO_FILTERS: SearchFilters = { month: null, regionId: null, kind: null };

const EMPTY: SearchResult = { specialties: [], places: [], events: [], totals: { specialties: 0, places: 0, events: 0 } };

/** 거르기를 하나라도 골랐는지 */
export function hasFilters(f: SearchFilters): boolean {
  return f.month !== null || f.regionId !== null || f.kind !== null;
}

/** 검색어를 낱말로 나눕니다. 빈 검색어는 [] */
export function searchWords(q: string): string[] {
  return q.toLowerCase().split(/\s+/).filter(Boolean);
}

/** 여러 글 칸을 합쳐 모든 낱말이 들어 있는지 */
export function matchesAll(words: string[], fields: (string | undefined | null)[]): boolean {
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => text.includes(w));
}

/** 묶음마다 limit 개까지(totals 는 전체 개수). 검색어도 거르기도 없으면 아무것도 찾지 않습니다. */
export function searchAll(
  q: string,
  data: { regions: Region[]; places: Place[]; events: FestivalEvent[] },
  labels: SearchLabels,
  limit = 8,
  filters: SearchFilters = NO_FILTERS,
): SearchResult {
  const words = searchWords(q);
  if (words.length === 0 && !hasFilters(filters)) return EMPTY;
  const regionName = (id: string) => data.regions.find((r) => r.id === id)?.name ?? "";
  const all = data.regions.flatMap((r) => r.specialties.map((s) => ({ s, r })));
  // 장소를 거를 때 쓰는 특산물 묶음: 그 달 제철 · 그 지역 특산물
  const seasonalIds = filters.month === null ? null : new Set(all.filter(({ s }) => s.seasonMonths.includes(filters.month!)).map(({ s }) => s.id));
  const regionIds = filters.regionId === null ? null : new Set(all.filter(({ r }) => r.id === filters.regionId).map(({ s }) => s.id));
  const meets = (ids: string[], set: Set<string> | null) => set === null || ids.some((id) => set.has(id));

  const placesOnly = filters.kind !== null;
  const specialtyHits = all
    .filter(() => !placesOnly)
    .filter(({ s }) => filters.month === null || s.seasonMonths.includes(filters.month))
    .filter(({ r }) => filters.regionId === null || r.id === filters.regionId)
    .filter(({ s, r }) => matchesAll(words, [s.name, s.story, s.history, labels.categories[s.category], r.name, ...s.feel]));

  const placeHits = data.places
    .filter((p) => filters.kind === null || p.kind === filters.kind)
    .filter((p) => meets(p.specialtyIds, seasonalIds) && meets(p.specialtyIds, regionIds))
    .filter((p) => matchesAll(words, [p.name, labels.kinds[p.kind], p.area, p.description]));

  const eventHits = data.events
    .filter(() => !placesOnly)
    .filter((e) => filters.month === null || e.months.includes(filters.month))
    .filter((e) => filters.regionId === null || e.regionId === filters.regionId)
    .filter((e) => matchesAll(words, [e.name, e.venue, e.summary, e.schedule, regionName(e.regionId)]));

  return {
    specialties: specialtyHits
      .slice(0, limit)
      .map(({ s, r }) => ({ id: s.id, name: s.name, sub: `${labels.categories[s.category]} · ${r.name}`, regionId: r.id })),
    places: placeHits.slice(0, limit).map((p) => ({ id: p.id, name: p.name, sub: `${labels.kinds[p.kind]} · ${p.area}` })),
    events: eventHits
      .slice(0, limit)
      .map((e) => ({ id: e.id, name: e.name, sub: `${e.schedule} · ${e.venue}`, regionId: e.regionId, placeId: e.placeId })),
    totals: { specialties: specialtyHits.length, places: placeHits.length, events: eventHits.length },
  };
}
