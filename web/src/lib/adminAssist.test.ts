import { afterEach, describe, expect, it, vi } from "vitest";
import { applicable, fieldLabel, formatValue } from "./adminAssist";
import { adminAssist, applyAssistChange, type AssistChange } from "./api";

const base: AssistChange = { op: "update", kind: "events", id: "udo-sora-festival", name: "우도 소라축제", reason: "", body: { name: "우도 소라축제" }, changed: [], problem: "" };

describe("제안 글로 보이기", () => {
  it("칸 이름은 한국어로, 모르는 칸은 그대로", () => {
    expect(fieldLabel("last_start")).toBe("최근 시작한 날");
    expect(fieldLabel("season_months")).toBe("제철 달");
    expect(fieldLabel("mystery")).toBe("mystery");
  });
  it("값: 달 · 목록 · 참거짓 · 빈 값", () => {
    expect(formatValue("months", [4, 5])).toBe("4월 · 5월");
    expect(formatValue("modes", ["버스", "도보"])).toBe("버스 · 도보");
    expect(formatValue("car_free", true)).toBe("예");
    expect(formatValue("place_id", null)).toBe("(비움)");
    expect(formatValue("specialty_ids", [])).toBe("(비움)");
    expect(formatValue("map_angle", 45)).toBe("45");
    const names = { "gujwa-carrot": "구좌 당근", "jeju-city": "제주시내" };
    expect(formatValue("specialty_ids", ["gujwa-carrot", "unknown"], names)).toBe("구좌 당근 · unknown");
    expect(formatValue("region_id", "jeju-city", names)).toBe("제주시내");
    expect(formatValue("name", "jeju-city", names)).toBe("jeju-city"); // id 칸이 아니면 그대로
  });
  it("문제가 있는 제안은 적용 목록에서 뺌", () => {
    expect(applicable([base, { ...base, id: "x", problem: "없는 id 예요" }]).map((c) => c.id)).toEqual(["udo-sora-festival"]);
  });
});

describe("AI 에게 묻고 적용하기", () => {
  afterEach(() => vi.unstubAllGlobals());
  const ok = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });

  it("제안 받기는 POST /admin/assist 에 message 를 보냄", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ reply: "제안이에요", changes: [base] }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await adminAssist("tok", "날짜 바꿔 줘");
    expect(res.changes[0].id).toBe("udo-sora-festival");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/admin\/assist$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ message: "날짜 바꿔 줘" });
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it.each([
    ["update", "PUT", /\/admin\/events\/udo-sora-festival$/],
    ["create", "POST", /\/admin\/events$/],
    ["delete", "DELETE", /\/admin\/events\/udo-sora-festival$/],
  ] as const)("%s 는 %s 로 기존 관리 주소를 부름", async (op, method, path) => {
    const fetchMock = vi.fn().mockResolvedValue(op === "delete" ? new Response(null, { status: 204 }) : ok({ id: "udo-sora-festival", name: "x", updated_at: null, updated_by: "" }));
    vi.stubGlobal("fetch", fetchMock);
    await applyAssistChange("tok", { ...base, op });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(path);
    expect(init.method).toBe(method);
  });

  it("특산물 추가 · 삭제 제안은 서버를 부르지 않고 막음", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(applyAssistChange("tok", { ...base, kind: "specialties", op: "delete" })).rejects.toThrow();
    await expect(applyAssistChange("tok", { ...base, kind: "specialties", op: "create" })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
