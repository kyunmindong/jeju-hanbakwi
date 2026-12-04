import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND } from "./brand";

describe("공유 미리보기(OG)", () => {
  it("배포 주소는 https 이고, 미리보기 그림 파일이 있다", () => {
    expect(BRAND.url).toMatch(/^https:\/\/[^/]+$/);
    expect(existsSync(path.join(process.cwd(), "public", BRAND.ogImage))).toBe(true);
  });
});
