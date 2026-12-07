// 서버(api)를 부르는 곳은 이 파일 하나입니다. 화면·훅은 fetch 를 직접 쓰지 않고 여기 함수만 부릅니다.
// 서버는 DB 에서 꺼낸 그대로 snake_case(season_months)로 주고, 화면은 camelCase(seasonMonths)를 씁니다.
// 그 이름 바꾸기를 아래 순수 함수(toRegion, toPlace)로 떼어 두어 서버 없이 테스트합니다.
import { toGuideActions, type ChatLevel, type GuideAction, type quizForServer } from "./chat";
import type { FestivalEvent } from "./events";
import type { Lang } from "./i18n";
import type { Place, PlaceKind, TravelMode } from "./places";
import type { RegionEnvironment, RegionStory } from "./regionStories";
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
  // 새로 더한 칸은 옛 서버가 주지 않을 수 있어 선택(?)으로 두고 빈 목록으로 채웁니다.
  environment?: RegionEnvironment[];
  stories?: RegionStory[];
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
  modes?: string[];
  car_free?: boolean;
  how_to_get?: string;
  walk_tip?: string;
  olle?: string[];
  market_days?: number[];
  map_url?: string;
  checked_on?: string | null;
  source_url?: string;
};

export type ApiEvent = {
  id: string;
  name: string;
  months: number[];
  region_id: string | null;
  place_id: string | null;
  venue: string;
  summary: string;
  specialty_ids: string[];
  has_experience: boolean;
  experience: string;
  schedule: string;
  last_start: string | null;
  last_end: string | null;
  official_url: string;
  source_url: string;
  checked_on: string;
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
    environment: r.environment ?? [],
    stories: r.stories ?? [],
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
    access: {
      modes: (p.modes ?? []) as TravelMode[],
      carFree: p.car_free ?? false,
      howToGet: p.how_to_get ?? "",
      walkTip: p.walk_tip ?? "",
      olle: p.olle ?? [],
      marketDays: p.market_days ?? [],
    },
    mapUrl: p.map_url ?? "",
    checkedOn: p.checked_on ?? null,
    sourceUrl: p.source_url ?? "",
  };
}

export function toEvent(e: ApiEvent): FestivalEvent {
  return {
    id: e.id,
    name: e.name,
    months: e.months,
    regionId: e.region_id ?? "",
    placeId: e.place_id,
    venue: e.venue,
    summary: e.summary,
    specialtyIds: e.specialty_ids,
    hasExperience: e.has_experience,
    experience: e.experience,
    schedule: e.schedule,
    lastStart: e.last_start,
    lastEnd: e.last_end,
    officialUrl: e.official_url,
    sourceUrl: e.source_url ?? "",
    checkedOn: e.checked_on,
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

/** 축제 달력. 특산물 안내와 따로 불러, 축제를 못 받아도 지도·특산물 화면은 그대로 보이게 합니다. */
export async function fetchEvents(lang: Lang = "ko"): Promise<FestivalEvent[]> {
  const data = await getJson<{ items: ApiEvent[] }>(`/events?lang=${lang}`);
  return data.items.map(toEvent);
}

// ── 특산물 학습 안내자(챗봇) ──

/** 서버가 오류 번호와 함께 실패했을 때 (화면이 503 · 429 를 구분해 안내합니다) */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
    /** 서버가 준 한국어 설명({detail}). 회원 주소처럼 이유를 알려 주는 곳에서만 채워집니다. */
    readonly detail: string = "",
  ) {
    super(`${path} → ${status}`);
  }
}

export type GuideChatRequest = {
  messages: { role: "user" | "assistant"; text: string }[];
  level: ChatLevel;
  month: number;
  quiz: ReturnType<typeof quizForServer> | null;
};
export type GuideChatResult = { reply: string; level: ChatLevel; actions: GuideAction[] };

/** 누구 몫으로 묻나: 기기 번호(하루 무료 횟수) · 본인 Gemini 키(있으면 무료 횟수를 쓰지 않음). lib/guideAccess.ts */
export type GuideAccess = { deviceId: string; userKey: string | null };

function accessHeaders(access?: GuideAccess): Record<string, string> {
  const headers: Record<string, string> = {};
  if (access?.deviceId) headers["X-Device-Id"] = access.deviceId;
  if (access?.userKey) headers["X-Gemini-Key"] = access.userKey;
  return headers;
}

/** 안내자에게 묻기. 화면은 Gemini 를 직접 부르지 않고 이 서버 주소만 부릅니다(본인 키도 서버를 거쳐 그 요청에만 쓰임). */
export async function postGuideChat(body: GuideChatRequest, lang: Lang = "ko", access?: GuideAccess): Promise<GuideChatResult> {
  const path = `/guide/chat?lang=${lang}`;
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...accessHeaders(access) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(res.status, path);
  const data = (await res.json()) as { reply?: string; level?: string; actions?: unknown };
  return {
    reply: data.reply ?? "",
    level: data.level === "deep" ? "deep" : "easy",
    actions: toGuideActions(data.actions),
  };
}

export type GuideUsage = { limit: number; used: number; left: number };

/** 이 기기의 오늘 남은 무료 횟수 */
export async function fetchGuideUsage(deviceId: string): Promise<GuideUsage> {
  const path = "/guide/usage";
  const res = await fetch(`${API_URL}${path}`, { headers: accessHeaders({ deviceId, userKey: null }) });
  if (!res.ok) throw new ApiError(res.status, path);
  const data = (await res.json()) as Partial<GuideUsage>;
  const limit = Number(data.limit) || 0;
  const left = Math.max(0, Math.min(limit, Number(data.left) || 0));
  return { limit, used: limit - left, left };
}

// ── 회원 (사이트 회원 가입, docs/api.md "회원") ──
// 회원 토큰은 Authorization: Bearer 로 보냅니다. 실패하면 서버의 {detail} 을 ApiError.detail 에 담아 화면이 그대로 보여 줍니다.

export type PrivacySection = { heading: string; lines: string[] };
export type PrivacyPart = { title: string; sections: PrivacySection[] };
/** 개인정보 처리방침(policy)과 수집 · 이용 동의서(consent). 한국어 원문, version 은 가입할 때 그대로 돌려보냅니다. */
export type PrivacyDoc = { version: string; policy: PrivacyPart; consent: PrivacyPart };

/** isAdmin: 관리자이면 머리말에 '관리' 메뉴가 보입니다(docs/api.md "관리자"). 옛 서버는 칸이 없어 false. */
export type Member = { loginId: string; nickname: string; joinedAt: string; isAdmin: boolean };
export type MemberInfo = Member & { privacyVersion: string; privacyAgreedAt: string };
export type SignupRequest = { loginId: string; nickname: string; password: string; over14: boolean; agreePrivacy: boolean; privacyVersion: string };

type ApiMember = { login_id: string; nickname: string; joined_at: string; is_admin?: boolean };
type ApiMemberMe = ApiMember & { privacy_version: string; privacy_agreed_at: string };

export function toMember(m: ApiMember): Member {
  return { loginId: m.login_id, nickname: m.nickname, joinedAt: m.joined_at, isAdmin: m.is_admin === true };
}

export function toMemberInfo(m: ApiMemberMe): MemberInfo {
  return { ...toMember(m), privacyVersion: m.privacy_version, privacyAgreedAt: m.privacy_agreed_at };
}

/** 오류 응답에서 {detail: "한국어 설명"} 을 꺼냅니다. 모양이 다르면 "" */
async function readDetail(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    return typeof data.detail === "string" ? data.detail : "";
  } catch {
    return "";
  }
}

async function memberCall(path: string, init: { method?: string; token?: string | null; body?: unknown } = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers["Authorization"] = `Bearer ${init.token}`;
  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) throw new ApiError(res.status, path, await readDetail(res));
  return res;
}

export async function fetchPrivacy(): Promise<PrivacyDoc> {
  return (await memberCall("/members/privacy")).json() as Promise<PrivacyDoc>;
}

/** 가입하면 바로 로그인됩니다: 회원 토큰과 회원 정보를 돌려줍니다. */
export async function postSignup(req: SignupRequest): Promise<{ token: string; member: Member }> {
  const res = await memberCall("/members/signup", {
    method: "POST",
    body: {
      login_id: req.loginId,
      nickname: req.nickname,
      password: req.password,
      over_14: req.over14,
      agree_privacy: req.agreePrivacy,
      privacy_version: req.privacyVersion,
    },
  });
  const data = (await res.json()) as { token: string; member: ApiMember };
  return { token: data.token, member: toMember(data.member) };
}

export async function postLogin(loginId: string, password: string): Promise<{ token: string; member: Member }> {
  const res = await memberCall("/members/login", { method: "POST", body: { login_id: loginId, password } });
  const data = (await res.json()) as { token: string; member: ApiMember };
  return { token: data.token, member: toMember(data.member) };
}

export async function fetchMe(token: string): Promise<MemberInfo> {
  const res = await memberCall("/members/me", { token });
  return toMemberInfo((await res.json()) as ApiMemberMe);
}

export async function postLogout(token: string): Promise<void> {
  await memberCall("/members/logout", { method: "POST", token });
}

/** 회원 탈퇴. 비밀번호가 틀리면 401(지우지 않음). */
export async function deleteMe(token: string, password: string): Promise<void> {
  await memberCall("/members/me", { method: "DELETE", token, body: { password } });
}

// ── 퀴즈 기록 계정 저장 (선택, docs/api.md "퀴즈 기록 계정 연결") ──
export type QuizRecordView = { linked: boolean; record: unknown; agreed_at: string | null; updated_at: string | null };

export async function fetchQuizRecord(token: string): Promise<QuizRecordView> {
  return (await memberCall("/members/me/quiz-record", { token })).json() as Promise<QuizRecordView>;
}

/** 켤 때와 문제를 풀 때마다 부릅니다. agree 는 화면에서 동의 글을 보여 주고 누른 뒤에만 true. */
export async function putQuizRecord(token: string, record: unknown): Promise<QuizRecordView> {
  return (await memberCall("/members/me/quiz-record", { method: "PUT", token, body: { agree: true, record } })).json() as Promise<QuizRecordView>;
}

/** 연결 끊기: 서버의 퀴즈 기록을 바로 지웁니다(이 기기의 기록은 남음). */
export async function deleteQuizRecord(token: string): Promise<void> {
  await memberCall("/members/me/quiz-record", { method: "DELETE", token });
}

// ── 관리자 (docs/api.md "관리자") ──
// 한국어 원문만 주고받습니다. 서버가 관리자인지 확인하고(401 · 403), 틀린 칸은 400 과 한국어 설명({detail})을 줍니다.

/** 관리 화면이 다루는 묶음: 축제 · 만날 곳은 추가 · 수정 · 삭제, 특산물은 수정만 */
export type AdminKind = "events" | "places" | "specialties";

/** 관리 목록의 한 줄. 서버 칸 이름(snake_case) 그대로 두고 폼이 lib/adminForm.ts 로 바꿉니다. */
export type AdminRow = Record<string, unknown> & { id: string; name: string; updated_at: string | null; updated_by: string };

/** 관리 목록 한 쪽. nextCursor 가 있으면 그 값으로 다음 쪽을 받습니다(docs/api.md "쪽 나눔", 커서 방식). */
/** 관리 화면의 한 쪽 줄 수. 지금 자료(축제 11 · 장소 13 · 특산물 20)에서도 쪽 나눔이 실제로 쓰이도록 10 줄. */
export const ADMIN_PAGE_SIZE = 10;

export type AdminPage = { items: AdminRow[]; nextCursor: string | null; total: number };

export async function adminList(kind: AdminListKind, token: string, q = "", cursor: string | null = null, limit = ADMIN_PAGE_SIZE): Promise<AdminPage> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (q.trim()) params.set("q", q.trim());
  if (cursor) params.set("cursor", cursor);
  const res = await memberCall(`/admin/${kind}?${params}`, { token });
  const data = (await res.json()) as { items: AdminRow[]; next_cursor?: string | null; total?: number };
  return { items: data.items, nextCursor: data.next_cursor ?? null, total: data.total ?? data.items.length };
}

export async function adminCreate(kind: Exclude<AdminKind, "specialties">, token: string, body: Record<string, unknown>): Promise<AdminRow> {
  const res = await memberCall(`/admin/${kind}`, { method: "POST", token, body });
  return (await res.json()) as AdminRow;
}

export async function adminUpdate(kind: AdminKind, token: string, id: string, body: Record<string, unknown>): Promise<AdminRow> {
  const res = await memberCall(`/admin/${kind}/${encodeURIComponent(id)}`, { method: "PUT", token, body });
  return (await res.json()) as AdminRow;
}

export async function adminDelete(kind: Exclude<AdminKind, "specialties">, token: string, id: string): Promise<void> {
  await memberCall(`/admin/${kind}/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

// ── 회원 관리 (docs/api.md "GET /admin/members") ──
// 목록은 adminList("members", …) 로 받습니다. 지우기는 탈퇴와 같은 완전 삭제라 되돌릴 수 없습니다.

/** 관리 목록 주소: 축제 · 만날 곳 · 특산물 · 회원 */
export type AdminListKind = AdminKind | "members";
export type AdminMember = { id: string; login_id: string; nickname: string; joined_at: string; privacy_version: string; privacy_agreed_at: string; is_admin: boolean };

export async function adminDeleteMember(token: string, id: string): Promise<void> {
  await memberCall(`/admin/members/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

// ── 관리자 AI 도우미 (docs/api.md "POST /admin/assist") ──
// AI 는 제안만 만들고, 적용은 화면이 위의 adminCreate · adminUpdate · adminDelete 로 합니다(서버가 다시 검사).

export type AssistChange = {
  op: "create" | "update" | "delete";
  kind: AdminKind;
  id: string;
  name: string;
  reason: string;
  body: Record<string, unknown> | null;
  changed: { field: string; before: unknown; after: unknown }[];
  problem: string;
};
export type AssistResult = { reply: string; changes: AssistChange[] };

export async function adminAssist(token: string, message: string): Promise<AssistResult> {
  const res = await memberCall("/admin/assist", { method: "POST", token, body: { message } });
  return (await res.json()) as AssistResult;
}

/** 제안 하나를 적용합니다: create → POST, update → PUT, delete → DELETE */
export async function applyAssistChange(token: string, c: AssistChange): Promise<void> {
  if (c.op === "delete") {
    if (c.kind === "specialties") throw new Error("특산물은 지울 수 없어요");
    await adminDelete(c.kind, token, c.id);
  } else if (c.op === "create") {
    if (c.kind === "specialties" || !c.body) throw new Error("추가할 수 없는 제안이에요");
    await adminCreate(c.kind, token, c.body);
  } else {
    if (!c.body) throw new Error("고칠 내용이 없어요");
    await adminUpdate(c.kind, token, c.id, c.body);
  }
}
