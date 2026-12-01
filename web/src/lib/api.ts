// 서버(api)를 부르는 곳은 이 파일 하나입니다. 화면·훅은 fetch 를 직접 쓰지 않고 여기 함수만 부릅니다.
// 서버는 DB 에서 꺼낸 그대로 snake_case(season_months)로 주고, 화면은 camelCase(seasonMonths)를 씁니다.
// 그 이름 바꾸기를 아래 순수 함수(toRegion, toPlace)로 떼어 두어 서버 없이 테스트합니다.
import type { Lang } from "./i18n";
import type { Place, PlaceKind } from "./places";
import type { Category, Region, Specialty } from "./specialties";

// 배포한 웹은 Vercel 환경변수의 서버 주소를, 내 PC 에서는 로컬 서버(8000)를 부릅니다.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

// ── 서버가 주는 모양 (docs/api.md 의 "제주 곳간") ──

type ApiSpecialty = {
  id: string;
  name: string;
  category: string;
  feel: string[];
  season_months: number[];
  story: string;
  history: string;
  nutrients: Specialty["nutrients"];
  products: Specialty["products"];
  experiences: Specialty["experiences"];
};

export type ApiRegion = {
  id: string;
  name: string;
  city: string;
  summary: string;
  angles: number[] | null;
  citrus_tons: number | null;
  citrus_farms: number | null;
  facilities: number | null;
  specialties: ApiSpecialty[];
};

export type ApiPlace = {
  id: string;
  name: string;
  kind: string;
  area: string;
  description: string;
  specialty_ids: string[];
  at: number[];
};

/** 공공데이터 숫자: 지역 id → 감귤 생산량·농가 수 / 가공시설 수. 자료가 없는 지역은 빠집니다. */
export type PublicNumbers = {
  citrus: Record<string, { tons: number; farms: number }>;
  facilities: Record<string, number>;
};

export type GuideData = { regions: Region[]; places: Place[] } & PublicNumbers;

// ── 이름 바꾸기 (순수 함수) ──

function toSpecialty(s: ApiSpecialty): Specialty {
  return {
    id: s.id,
    name: s.name,
    category: s.category as Category,
    feel: s.feel,
    seasonMonths: s.season_months,
    story: s.story,
    history: s.history,
    nutrients: s.nutrients,
    products: s.products,
    experiences: s.experiences,
  };
}

export function toRegion(r: ApiRegion): Region {
  return {
    id: r.id,
    name: r.name,
    city: r.city as Region["city"],
    summary: r.summary,
    // 각도는 [시작, 끝] 두 개만 뜻이 있습니다. 모양이 다르면 가운데 원(한라산)처럼 그립니다.
    angles: r.angles?.length === 2 ? [r.angles[0], r.angles[1]] : null,
    specialties: r.specialties.map(toSpecialty),
  };
}

export function toPlace(p: ApiPlace): Place {
  return {
    id: p.id,
    name: p.name,
    kind: p.kind as PlaceKind,
    area: p.area,
    description: p.description,
    specialtyIds: p.specialty_ids,
    at: [p.at[0], p.at[1]],
  };
}

/** 지역마다 붙어 오는 공공데이터 숫자를, 화면이 쓰던 "지역 id → 숫자" 표로 모읍니다. */
export function toPublicNumbers(regions: ApiRegion[]): PublicNumbers {
  const citrus: PublicNumbers["citrus"] = {};
  const facilities: PublicNumbers["facilities"] = {};
  for (const r of regions) {
    if (r.citrus_tons != null) citrus[r.id] = { tons: r.citrus_tons, farms: r.citrus_farms ?? 0 };
    if (r.facilities != null) facilities[r.id] = r.facilities;
  }
  return { citrus, facilities };
}

// ── 서버 부르기 ──

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

/** 특산물 안내 화면에 필요한 것을 한 번에: 지역(+특산물·공공데이터)과 만나는 곳. 둘을 함께 부릅니다.
 *  lang 을 주면 서버가 그 언어로 번역한 글을 줍니다(docs/api.md "언어"). id·분류·숫자는 언어와 상관없이 같습니다. */
export async function fetchGuideData(lang: Lang = "ko"): Promise<GuideData> {
  const query = `?lang=${lang}`;
  const [regions, places] = await Promise.all([
    getJson<{ items: ApiRegion[] }>(`/regions${query}`),
    getJson<{ items: ApiPlace[] }>(`/places${query}`),
  ]);
  return {
    regions: regions.items.map(toRegion),
    places: places.items.map(toPlace),
    ...toPublicNumbers(regions.items),
  };
}
