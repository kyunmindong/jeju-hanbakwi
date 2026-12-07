import { describe, expect, it } from "vitest";
import { safeHref } from "./safeUrl";

describe("safeHref", () => {
  it("http(s) 주소만 통과", () => {
    expect(safeHref("https://www.visitjeju.net/kr")).toBe("https://www.visitjeju.net/kr");
    expect(safeHref("http://example.org/a?b=1")).toBe("http://example.org/a?b=1");
  });
  it("javascript: · data: · 상대 주소 · 빈 값은 막는다", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref(" JavaScript:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBeUndefined();
    expect(safeHref("/admin")).toBeUndefined();
    expect(safeHref("")).toBeUndefined();
    expect(safeHref(null)).toBeUndefined();
  });
});
