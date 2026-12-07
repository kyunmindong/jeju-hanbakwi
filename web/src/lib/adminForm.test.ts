import { afterEach, describe, expect, it, vi } from "vitest";
import { editedLabel, emptyEvent, emptyPlace, eventBody, eventToForm, isoDay, placeBody, placeToForm, specialtyBody, specialtyToForm, toggle } from "./adminForm";
import { adminList, toMemberInfo, type AdminRow } from "./api";

const ROW: AdminRow = {
  id: "bangeo-festival",
  name: "방어축제",
  months: [11],
  region_id: "seongsan-udo",
  place_id: null,
  venue: "모슬포항",
  summary: "겨울 방어를 맛봐요.",
  specialty_ids: ["bangeo"],
  has_experience: true,
  experience: "맨손 잡기",
  schedule: "해마다 11월",
  last_start: "2026-11-20",
  last_end: "2026-11-23",
  official_url: "",
  source_url: "https://example.org",
  checked_on: "2026-12-02",
  updated_at: null,
  updated_by: "",
};

describe("toggle", () => {
  it("넣고 빼며, 숫자는 정렬합니다", () => {
    expect(toggle([12, 1], 3)).toEqual([1, 3, 12]);
    expect(toggle([1, 3], 3)).toEqual([1]);
    expect(toggle(["a"], "b")).toEqual(["a", "b"]);
    expect(toggle(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("editedLabel · isoDay", () => {
  it("고친 적 없으면 빈 글", () => {
    expect(editedLabel({ updated_at: null, updated_by: "" })).toBe("");
    expect(editedLabel({ updated_at: "아님", updated_by: "x" })).toBe("");
  });
  it("고친 때와 사람을 보여 줍니다", () => {
    const at = new Date(2026, 11, 7, 9, 5).toISOString();
    expect(editedLabel({ updated_at: at, updated_by: "gotgan_admin" })).toBe("2026-12-07 09:05 · gotgan_admin 고침");
    expect(editedLabel({ updated_at: at, updated_by: "" })).toBe("2026-12-07 09:05 고침");
  });
  it("isoDay", () => {
    expect(isoDay(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("축제 폼", () => {
  it("새 축제는 비어 있고 확인한 날만 오늘", () => {
    const f = emptyEvent(new Date(2026, 11, 7));
    expect(f.checkedOn).toBe("2026-12-07");
    expect(f.months).toEqual([]);
    expect(eventBody(f)).toMatchObject({ region_id: null, place_id: null, last_start: null, last_end: null });
  });

  it("서버 줄 → 폼 → 몸통이 같은 값을 돌려줍니다", () => {
    const body = eventBody(eventToForm(ROW));
    const { updated_at, updated_by, ...rest } = ROW;
    void updated_at;
    void updated_by;
    expect(body).toEqual(rest);
  });

  it("id 는 소문자로 다듬고, 체험이 없으면 체험 내용을 비웁니다", () => {
    const f = { ...eventToForm(ROW), id: " Bangeo-Festival ", hasExperience: false };
    const body = eventBody(f);
    expect(body.id).toBe("bangeo-festival");
    expect(body.experience).toBe("");
  });

  it("모양이 틀린 칸은 빈 값으로 받습니다", () => {
    const f = eventToForm({ ...ROW, months: ["11"], specialty_ids: [1, "bangeo"], venue: null });
    expect(f.months).toEqual([]);
    expect(f.specialtyIds).toEqual(["bangeo"]);
    expect(f.venue).toBe("");
  });
});

describe("회원 관리자 표시", () => {
  const me = { login_id: "a_b", nickname: "닉", joined_at: "2026-12-04", privacy_version: "v", privacy_agreed_at: "t" };
  it("is_admin 이 true 일 때만 관리자", () => {
    expect(toMemberInfo({ ...me, is_admin: true }).isAdmin).toBe(true);
    expect(toMemberInfo({ ...me, is_admin: false }).isAdmin).toBe(false);
    expect(toMemberInfo(me).isAdmin).toBe(false); // 옛 서버
  });
});

const PLACE: AdminRow = {
  id: "dongmun-market",
  name: "동문시장",
  kind: "시장",
  area: "제주시 일도1동",
  description: "귤과 갈치를 팔아요.",
  specialty_ids: ["citrus"],
  map_angle: 270,
  map_distance: 0.95,
  modes: ["버스", "도보"],
  car_free: true,
  how_to_get: "버스",
  walk_tip: "",
  olle: ["17", "18"],
  market_days: [],
  map_url: "https://map.kakao.com/x",
  checked_on: "2026-12-02",
  source_url: "",
  updated_at: null,
  updated_by: "",
};

describe("만날 곳 폼", () => {
  it("서버 줄 → 폼 → 몸통이 같은 값을 돌려줍니다", () => {
    const f = placeToForm(PLACE);
    expect(f.olle).toBe("17, 18");
    expect(f.mapAngle).toBe("270");
    const { updated_at, updated_by, ...rest } = PLACE;
    void updated_at;
    void updated_by;
    expect(placeBody(f)).toEqual(rest);
  });

  it("올레는 쉼표 · 띄어쓰기로 나누고, 숫자 칸은 비면 null · 숫자가 아니면 글자 그대로", () => {
    const body = placeBody({ ...emptyPlace(), olle: " 1,1-1  21 ", mapAngle: "", mapDistance: "멀리" });
    expect(body.olle).toEqual(["1", "1-1", "21"]);
    expect(body.map_angle).toBeNull();
    expect(body.map_distance).toBe("멀리");
  });
});

describe("특산물 폼", () => {
  it("소개 · 역사 · 제철 달만 보냅니다", () => {
    const row: AdminRow = { id: "omegi", name: "오메기떡", category: "전통 음식", story: "차조 떡", history: "", season_months: [1, 2], updated_at: null, updated_by: "" };
    const f = specialtyToForm(row);
    expect(specialtyBody({ ...f, story: "새 소개" })).toEqual({ story: "새 소개", history: "", season_months: [1, 2] });
  });

  it("체험이 있으면 비용 · 기준일 · 확인한 곳을 같은 차례로 함께 보냅니다", () => {
    const row: AdminRow = {
      id: "omegi", name: "오메기떡", story: "차조 떡", history: "", season_months: [1], updated_at: null, updated_by: "",
      experiences: [{ name: "오메기떡 빚기", price: 25000, duration: "1시간 30분", description: "", checked_on: "2026-12-02", source_url: "" }],
    };
    const f = specialtyToForm(row);
    expect(f.experiences[0]).toEqual({ name: "오메기떡 빚기", duration: "1시간 30분", price: "25000", checkedOn: "2026-12-02", sourceUrl: "" });
    const body = specialtyBody({ ...f, experiences: [{ ...f.experiences[0], price: "30000", checkedOn: "2026-12-08" }] });
    expect(body.experiences).toEqual([{ price: 30000, checked_on: "2026-12-08", source_url: "" }]);
  });

  it("새 장소의 자료 기준일은 오늘", () => {
    expect(emptyPlace(new Date(2026, 11, 8)).checkedOn).toBe("2026-12-08");
  });
});

describe("관리 목록 쪽 나눔 (커서)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("검색어 · 커서 · limit 을 보내고 next_cursor 를 nextCursor 로 받습니다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [ROW], next_cursor: "abc" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const page = await adminList("events", "tok", " 방어 ", "cur-1", 5);
    expect(page).toEqual({ items: [ROW], nextCursor: "abc", total: 1 });
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toMatch(/\/admin\/events$/);
    expect(url.searchParams.get("q")).toBe("방어");
    expect(url.searchParams.get("cursor")).toBe("cur-1");
    expect(url.searchParams.get("limit")).toBe("5");
  });

  it("첫 쪽은 커서 없이, 마지막 쪽이면 nextCursor 가 null", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [], next_cursor: null }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await adminList("places", "tok")).nextCursor).toBeNull();
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.has("cursor")).toBe(false);
    expect(url.searchParams.has("q")).toBe(false);
    expect(url.searchParams.get("limit")).toBe("10");
  });
});
