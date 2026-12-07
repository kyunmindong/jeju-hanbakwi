import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmed, deletable, joinedDay } from "./adminMembers";
import { adminDeleteMember, adminList, type AdminMember } from "./api";

const fan: AdminMember = { id: "6f1c-uuid", login_id: "jeju_fan", nickname: "귤사랑", joined_at: "2026-12-04T15:30:00+00:00", privacy_version: "2026-12-04", privacy_agreed_at: "2026-12-04T15:30:00+00:00", is_admin: false };

describe("회원 관리 규칙", () => {
  it("나 자신과 관리자는 지울 수 없음", () => {
    expect(deletable(fan, "gotgan_admin")).toBe(true);
    expect(deletable(fan, "jeju_fan")).toBe(false);
    expect(deletable({ ...fan, is_admin: true }, "gotgan_admin")).toBe(false);
  });
  it("아이디를 똑같이 적어야 지우기 단추가 켜짐", () => {
    expect(confirmed("", fan)).toBe(false);
    expect(confirmed("jeju_fa", fan)).toBe(false);
    expect(confirmed(" JEJU_FAN ", fan)).toBe(true);
    expect(confirmed("귤사랑", fan)).toBe(false);
  });
  it("가입일은 한국 날짜로", () => {
    expect(joinedDay("2026-12-04T15:30:00+00:00")).toBe("2026.12.05");
    expect(joinedDay("broken")).toBe("");
  });
});

describe("회원 관리 주소", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("목록은 GET /admin/members, 지우기는 DELETE /admin/members/{id}", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [fan], next_cursor: null, total: 1 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const page = await adminList("members", "tok", "귤");
    expect(page.total).toBe(1);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/admin\/members\?limit=10&q=%EA%B7%A4$/);
    await adminDeleteMember("tok", fan.id);
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toMatch(/\/admin\/members\/6f1c-uuid$/);
    expect(init.method).toBe("DELETE");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });
});
