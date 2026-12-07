import { describe, expect, it } from "vitest";
import { editedLabel, emptyEvent, eventBody, eventToForm, isoDay, toggle } from "./adminForm";
import { toMemberInfo, type AdminRow } from "./api";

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
