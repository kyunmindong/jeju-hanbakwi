// 관리 화면의 폼 ↔ 서버 칸 바꾸기. 화면 없이 테스트할 수 있게 계산만 여기 둡니다(lib/adminForm.test.ts).
// 서버(docs/api.md "관리자")가 칸을 다시 검사하므로, 여기서는 모양만 맞추고 틀린 값은 서버의 한국어 설명을 보여 줍니다.
import type { AdminRow } from "./api";

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : []);

/** 목록에 값이 있으면 빼고, 없으면 넣습니다(체크 상자 · 달 버튼). 숫자는 차례대로 정렬합니다. */
export function toggle<T extends string | number>(list: T[], value: T): T[] {
  const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
  return typeof value === "number" ? ([...next].sort((a, b) => Number(a) - Number(b)) as T[]) : next;
}

/** "2026-12-07 15:30 · gotgan_admin 고침" 처럼. 고친 적 없으면 "" */
export function editedLabel(row: Pick<AdminRow, "updated_at" | "updated_by">): string {
  if (!row.updated_at) return "";
  const d = new Date(row.updated_at);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const when = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return row.updated_by ? `${when} · ${row.updated_by} 고침` : `${when} 고침`;
}

/** 오늘 날짜를 'YYYY-MM-DD' 로 (확인한 날의 기본값) */
export function isoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ── 축제 ──

export type EventForm = {
  id: string;
  name: string;
  months: number[];
  regionId: string;
  placeId: string;
  venue: string;
  summary: string;
  specialtyIds: string[];
  hasExperience: boolean;
  experience: string;
  schedule: string;
  lastStart: string;
  lastEnd: string;
  officialUrl: string;
  sourceUrl: string;
  checkedOn: string;
};

export function emptyEvent(today: Date): EventForm {
  return {
    id: "",
    name: "",
    months: [],
    regionId: "",
    placeId: "",
    venue: "",
    summary: "",
    specialtyIds: [],
    hasExperience: false,
    experience: "",
    schedule: "",
    lastStart: "",
    lastEnd: "",
    officialUrl: "",
    sourceUrl: "",
    checkedOn: isoDay(today),
  };
}

export function eventToForm(row: AdminRow): EventForm {
  return {
    id: row.id,
    name: str(row.name),
    months: nums(row.months),
    regionId: str(row.region_id),
    placeId: str(row.place_id),
    venue: str(row.venue),
    summary: str(row.summary),
    specialtyIds: strs(row.specialty_ids),
    hasExperience: row.has_experience === true,
    experience: str(row.experience),
    schedule: str(row.schedule),
    lastStart: str(row.last_start),
    lastEnd: str(row.last_end),
    officialUrl: str(row.official_url),
    sourceUrl: str(row.source_url),
    checkedOn: str(row.checked_on),
  };
}

/** 서버로 보낼 몸통. 빈 칸(장소 · 날짜)은 null 로 보냅니다. 체험이 없으면 체험 내용은 비웁니다. */
export function eventBody(f: EventForm): Record<string, unknown> {
  return {
    id: f.id.trim().toLowerCase(),
    name: f.name,
    months: f.months,
    region_id: f.regionId || null,
    place_id: f.placeId || null,
    venue: f.venue,
    summary: f.summary,
    specialty_ids: f.specialtyIds,
    has_experience: f.hasExperience,
    experience: f.hasExperience ? f.experience : "",
    schedule: f.schedule,
    last_start: f.lastStart || null,
    last_end: f.lastEnd || null,
    official_url: f.officialUrl,
    source_url: f.sourceUrl,
    checked_on: f.checkedOn || null,
  };
}

// ── 만날 곳 ──
// 지도 자리는 섬 가운데(한라산)에서 본 각도(0 = 동쪽, 90 = 남쪽)와 거리(0 = 가운데, 1 = 해안)로 적습니다.

export const PLACE_KINDS = ["시장", "식당", "카페", "체험·전시"] as const;
export const PLACE_MODES = ["버스", "도보", "배", "차"] as const;

export type PlaceForm = {
  id: string;
  name: string;
  kind: string;
  area: string;
  description: string;
  specialtyIds: string[];
  mapAngle: string;
  mapDistance: string;
  modes: string[];
  carFree: boolean;
  howToGet: string;
  walkTip: string;
  olle: string; // "1, 1-1" 처럼 쉼표로
  marketDays: number[]; // 오일장 날의 끝자리 0~9
  mapUrl: string;
  checkedOn: string; // 자료 기준일 YYYY-MM-DD
  sourceUrl: string; // 확인한 곳
};

export function emptyPlace(today: Date = new Date()): PlaceForm {
  return {
    id: "",
    name: "",
    kind: "시장",
    area: "",
    description: "",
    specialtyIds: [],
    mapAngle: "",
    mapDistance: "",
    modes: [],
    carFree: false,
    howToGet: "",
    walkTip: "",
    olle: "",
    marketDays: [],
    mapUrl: "",
    checkedOn: isoDay(today),
    sourceUrl: "",
  };
}

export function placeToForm(row: AdminRow): PlaceForm {
  const num = (v: unknown) => (typeof v === "number" ? String(v) : "");
  return {
    id: row.id,
    name: str(row.name),
    kind: str(row.kind),
    area: str(row.area),
    description: str(row.description),
    specialtyIds: strs(row.specialty_ids),
    mapAngle: num(row.map_angle),
    mapDistance: num(row.map_distance),
    modes: strs(row.modes),
    carFree: row.car_free === true,
    howToGet: str(row.how_to_get),
    walkTip: str(row.walk_tip),
    olle: strs(row.olle).join(", "),
    marketDays: nums(row.market_days),
    mapUrl: str(row.map_url),
    checkedOn: str(row.checked_on),
    sourceUrl: str(row.source_url),
  };
}

/** 숫자 칸: 비었으면 null, 숫자가 아니면 글자 그대로 보내 서버가 한국어로 알려 주게 합니다. */
function numberOrRaw(v: string): number | string | null {
  const t = v.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : t;
}

export function placeBody(f: PlaceForm): Record<string, unknown> {
  return {
    id: f.id.trim().toLowerCase(),
    name: f.name,
    kind: f.kind,
    area: f.area,
    description: f.description,
    specialty_ids: f.specialtyIds,
    map_angle: numberOrRaw(f.mapAngle),
    map_distance: numberOrRaw(f.mapDistance),
    modes: f.modes,
    car_free: f.carFree,
    how_to_get: f.howToGet,
    walk_tip: f.walkTip,
    olle: f.olle
      .split(/[,，、\s]+/)
      .map((o) => o.trim())
      .filter(Boolean),
    market_days: f.marketDays,
    map_url: f.mapUrl,
    checked_on: f.checkedOn,
    source_url: f.sourceUrl,
  };
}

// ── 특산물 (소개 · 역사 · 제철 달만) ──

/** 체험은 비용 · 자료 기준일 · 확인한 곳만 고칩니다(이름 · 시간은 보기만). */
export type ExperienceForm = { name: string; duration: string; price: string; checkedOn: string; sourceUrl: string };
export type SpecialtyForm = { id: string; name: string; story: string; history: string; seasonMonths: number[]; experiences: ExperienceForm[] };

export function specialtyToForm(row: AdminRow): SpecialtyForm {
  const list = Array.isArray(row.experiences) ? (row.experiences as Record<string, unknown>[]) : [];
  return {
    id: row.id,
    name: str(row.name),
    story: str(row.story),
    history: str(row.history),
    seasonMonths: nums(row.season_months),
    experiences: list.map((e) => ({
      name: str(e.name),
      duration: str(e.duration),
      price: typeof e.price === "number" ? String(e.price) : "",
      checkedOn: str(e.checked_on),
      sourceUrl: str(e.source_url),
    })),
  };
}

export function specialtyBody(f: SpecialtyForm): Record<string, unknown> {
  const body: Record<string, unknown> = { story: f.story, history: f.history, season_months: f.seasonMonths };
  if (f.experiences.length > 0) {
    body.experiences = f.experiences.map((e) => ({ price: numberOrRaw(e.price), checked_on: e.checkedOn, source_url: e.sourceUrl }));
  }
  return body;
}
