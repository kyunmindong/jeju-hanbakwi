import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REGION_STYLE, regionStyle } from "./regionStyle";
import { REGIONS } from "@/lib/specialties";

const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

describe("지역 색", () => {
  it("모든 지역에 색이 있고, 그 색이 globals.css 에 정의되어 있다", () => {
    for (const r of REGIONS) {
      expect(REGION_STYLE[r.id], r.id).toBeDefined();
      expect(css, r.id).toContain(`--color-region-${r.id}:`);
    }
  });

  it("지역마다 다른 색이다", () => {
    const colors = REGIONS.map((r) => css.match(new RegExp(`--color-region-${r.id}: (#[0-9a-f]{6})`))?.[1]);
    expect(new Set(colors).size).toBe(REGIONS.length);
  });

  it("목록에 없는 지역은 기본 강조색", () => {
    expect(regionStyle("no-such-region").bg).toBe("bg-primary");
  });
});
