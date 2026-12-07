import { describe, expect, it } from "vitest";
import { asOfLabel, FRESH_TEXT } from "./freshText";
import { toPlace, type ApiPlace } from "./api";
import { LANGS } from "./i18n";

describe("자료 기준일", () => {
  it("날짜가 있으면 기준일, 없으면 '확인 중'", () => {
    expect(asOfLabel(FRESH_TEXT.ko, "2026-12-02")).toBe("자료 기준일 2026-12-02");
    expect(asOfLabel(FRESH_TEXT.en, "2026-12-02")).toBe("Data as of 2026-12-02");
    expect(asOfLabel(FRESH_TEXT.ko, null)).toBe("기준일 확인 중");
    expect(asOfLabel(FRESH_TEXT.ko, undefined)).toBe("기준일 확인 중");
  });

  it("4개 언어 모두 안내 글이 있음", () => {
    for (const { code } of LANGS) {
      const f = FRESH_TEXT[code];
      for (const k of ["place", "experience", "season", "festival", "source", "noDate"] as const) expect(f[k].length).toBeGreaterThan(0);
    }
  });

  it("장소의 checked_on · source_url 을 받고, 옛 서버(칸 없음)는 null · 빈칸", () => {
    const base: ApiPlace = { id: "x", name: "x", kind: "시장", area: "", description: "", specialty_ids: [], at: [0, 0.5] };
    expect(toPlace({ ...base, checked_on: "2026-12-02", source_url: "https://a.org" })).toMatchObject({ checkedOn: "2026-12-02", sourceUrl: "https://a.org" });
    expect(toPlace(base)).toMatchObject({ checkedOn: null, sourceUrl: "" });
  });
});
