// 사이트 검색: 이미 받아 둔 특산물 · 만날 곳 · 축제에서 찾습니다(서버를 더 부르지 않음). 화면은 components/SiteSearch.tsx.
// 낱말을 띄어 쓰면 모두 들어 있는 것만 찾고, 대소문자는 가리지 않습니다(관리자 검색과 같은 규칙, docs/api.md "관리자").
// 지금 고른 언어의 글(이름 · 소개 · 분류 이름 · 지역 이름)에서 찾습니다.
import type { FestivalEvent } from "./events";
import type { Place, PlaceKind } from "./places";
import type { Category, Region } from "./specialties";

export type SearchLabels = { categories: Record<Category, string>; kinds: Record<PlaceKind, string> };

export type SearchHit = { id: string; name: string; sub: string };
export type SearchResult = {
  specialties: (SearchHit & { regionId: string })[];
  places: SearchHit[];
  events: (SearchHit & { regionId: string; placeId: string | null })[];
};

const EMPTY: SearchResult = { specialties: [], places: [], events: [] };

/** 검색어를 낱말로 나눕니다. 빈 검색어는 [] */
export function searchWords(q: string): string[] {
  return q.toLowerCase().split(/\s+/).filter(Boolean);
}

/** 여러 글 칸을 합쳐 모든 낱말이 들어 있는지 */
export function matchesAll(words: string[], fields: (string | undefined | null)[]): boolean {
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => text.includes(w));
}

/** 묶음마다 limit 개까지. 검색어가 비면 아무것도 찾지 않습니다. */
export function searchAll(
  q: string,
  data: { regions: Region[]; places: Place[]; events: FestivalEvent[] },
  labels: SearchLabels,
  limit = 8,
): SearchResult {
  const words = searchWords(q);
  if (words.length === 0) return EMPTY;
  const regionName = (id: string) => data.regions.find((r) => r.id === id)?.name ?? "";

  const specialties = data.regions
    .flatMap((r) => r.specialties.map((s) => ({ s, r })))
    .filter(({ s, r }) => matchesAll(words, [s.name, s.story, s.history, labels.categories[s.category], r.name, ...s.feel]))
    .slice(0, limit)
    .map(({ s, r }) => ({ id: s.id, name: s.name, sub: `${labels.categories[s.category]} · ${r.name}`, regionId: r.id }));

  const places = data.places
    .filter((p) => matchesAll(words, [p.name, labels.kinds[p.kind], p.area, p.description]))
    .slice(0, limit)
    .map((p) => ({ id: p.id, name: p.name, sub: `${labels.kinds[p.kind]} · ${p.area}` }));

  const events = data.events
    .filter((e) => matchesAll(words, [e.name, e.venue, e.summary, e.schedule, regionName(e.regionId)]))
    .slice(0, limit)
    .map((e) => ({ id: e.id, name: e.name, sub: `${e.schedule} · ${e.venue}`, regionId: e.regionId, placeId: e.placeId }));

  return { specialties, places, events };
}
