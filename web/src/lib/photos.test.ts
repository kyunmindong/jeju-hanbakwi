import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HERO_PHOTO, SPECIALTY_PHOTOS } from "./photos";
import { REGIONS } from "./specialties";

const specialtyIds = new Set(REGIONS.flatMap((r) => r.specialties).map((s) => s.id));
const entries = Object.entries(SPECIALTY_PHOTOS);

describe("특산물 사진", () => {
  it("모든 사진이 있는 특산물을 가리킨다 (id 오타 방지)", () => {
    for (const [id] of entries) expect(specialtyIds.has(id), id).toBe(true);
  });

  it("사진 파일이 public 폴더에 실제로 있다", () => {
    for (const [id, photo] of entries) {
      expect(photo.src, id).toBe(`/photos/specialties/${id}.jpg`);
      expect(existsSync(path.join(process.cwd(), "public", photo.src)), photo.src).toBe(true);
    }
  });

  it("저작권 걱정 없는 사진만 쓰고, 출처를 빠짐없이 적었다", () => {
    for (const [id, photo] of entries) {
      expect(["CC0", "퍼블릭 도메인"], id).toContain(photo.license);
      expect(photo.author.trim(), id).not.toBe("");
      expect(photo.alt.trim(), id).not.toBe("");
      expect(photo.page.startsWith("https://commons.wikimedia.org/wiki/File:"), id).toBe(true);
    }
  });

  it("첫 화면 배경 사진도 파일이 있고 저작권 걱정이 없다", () => {
    expect(existsSync(path.join(process.cwd(), "public", HERO_PHOTO.src))).toBe(true);
    expect(["CC0", "퍼블릭 도메인"]).toContain(HERO_PHOTO.license);
    expect(HERO_PHOTO.page.startsWith("https://commons.wikimedia.org/wiki/File:")).toBe(true);
  });
});
