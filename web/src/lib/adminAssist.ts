// 관리자 AI 제안을 사람이 읽기 쉽게: 칸 이름 · 값 · 종류 · 할 일을 한국어로. 화면은 components/admin/AdminAssist.tsx.
import type { AssistChange } from "./api";

export const KIND_LABEL: Record<AssistChange["kind"], string> = { events: "축제", places: "만날 곳", specialties: "특산물" };
export const OP_LABEL: Record<AssistChange["op"], string> = { create: "추가", update: "수정", delete: "삭제" };

const FIELD_LABEL: Record<string, string> = {
  name: "이름",
  months: "열리는 달",
  region_id: "지역",
  place_id: "지도 장소",
  venue: "열리는 곳",
  summary: "소개",
  specialty_ids: "특산물",
  has_experience: "체험 있음",
  experience: "체험 내용",
  schedule: "열리는 때",
  last_start: "최근 시작한 날",
  last_end: "최근 끝난 날",
  official_url: "공식 홈페이지",
  source_url: "확인한 안내 쪽",
  checked_on: "확인한 날",
  kind: "종류",
  area: "동네",
  description: "소개",
  map_angle: "지도 각도",
  map_distance: "지도 거리",
  modes: "가는 방법",
  car_free: "차 없이",
  how_to_get: "가는 길",
  walk_tip: "걸어서 이어 가기",
  olle: "올레 코스",
  market_days: "오일장 날(끝자리)",
  map_url: "카카오맵 링크",
  story: "한 줄 소개",
  history: "역사",
  season_months: "제철 달",
};

export function fieldLabel(field: string): string {
  return FIELD_LABEL[field] ?? field;
}

const ID_FIELDS = new Set(["region_id", "place_id", "specialty_ids"]);

/** 값 하나를 한 줄 글로. 달 목록은 "4월 · 5월", 빈 값은 "(비움)". names 를 주면 지역 · 장소 · 특산물 id 를 이름으로 */
export function formatValue(field: string, value: unknown, names: Record<string, string> = {}): string {
  const named = (v: unknown) => (ID_FIELDS.has(field) && typeof v === "string" && names[v] ? names[v] : String(v));
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) return "(비움)";
  if (typeof value === "boolean") return value ? "예" : "아니요";
  if (Array.isArray(value)) {
    if (field === "months" || field === "season_months") return value.map((m) => `${m}월`).join(" · ");
    return value.map(named).join(" · ");
  }
  return named(value);
}

/** 적용할 수 있는 제안만 */
export function applicable(changes: AssistChange[]): AssistChange[] {
  return changes.filter((c) => !c.problem);
}
