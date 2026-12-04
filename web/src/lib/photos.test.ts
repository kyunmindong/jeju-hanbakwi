import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HERO_PHOTOS, PRODUCT_PHOTOS, SPECIALTY_PHOTOS, type Photo } from "./photos";
import { REGIONS } from "./specialties";

const specialties = REGIONS.flatMap((r) => r.specialties);
const specialtyIds = new Set(specialties.map((s) => s.id));
const productIds = new Set(specialties.flatMap((s) => s.products).map((p) => p.id));

// 쓸 수 있는 라이선스: 권리 포기·퍼블릭 도메인, 또는 저작자 표시(BY)·동일조건(SA). 비영리(NC)·변경금지(ND)는 안 됩니다.
const ALLOWED = /^(CC0|퍼블릭 도메인|CC BY(-SA)? \d\.\d( KR)?)$/;

function checkPhoto(id: string, photo: Photo, folder: string) {
  expect(photo.src, id).toBe(`/photos/${folder}/${id}.jpg`);
  expect(existsSync(path.join(process.cwd(), "public", photo.src)), photo.src).toBe(true);
  expect(photo.license, id).toMatch(ALLOWED);
  expect(photo.author.trim(), id).not.toBe("");
  expect(photo.alt.trim(), id).not.toBe("");
  expect(photo.page.startsWith("https://commons.wikimedia.org/wiki/File:"), id).toBe(true);
}

describe("특산물 사진", () => {
  it("모든 사진이 있는 특산물을 가리킨다 (id 오타 방지)", () => {
    for (const id of Object.keys(SPECIALTY_PHOTOS)) expect(specialtyIds.has(id), id).toBe(true);
  });

  it("파일이 있고, 쓸 수 있는 라이선스이며, 출처를 빠짐없이 적었다", () => {
    for (const [id, photo] of Object.entries(SPECIALTY_PHOTOS)) checkPhoto(id, photo, "specialties");
  });
});

describe("특산품 사진", () => {
  it("모든 사진이 있는 특산품을 가리킨다 (id 오타 방지)", () => {
    for (const id of Object.keys(PRODUCT_PHOTOS)) expect(productIds.has(id), id).toBe(true);
  });

  it("파일이 있고, 쓸 수 있는 라이선스이며, 출처를 빠짐없이 적었다", () => {
    for (const [id, photo] of Object.entries(PRODUCT_PHOTOS)) checkPhoto(id, photo, "products");
  });

  it("특산품 40가지 모두 사진이 있다(분류 그림으로 빠지는 것이 없음)", () => {
    for (const id of productIds) expect(PRODUCT_PHOTOS[id], id).toBeDefined();
  });

  it("비영리(NC)·변경금지(ND) 라이선스는 하나도 없다", () => {
    for (const photo of [...Object.values(SPECIALTY_PHOTOS), ...Object.values(PRODUCT_PHOTOS)]) {
      expect(photo.license).not.toMatch(/NC|ND/);
    }
  });
});

describe("첫 화면 배경 사진", () => {
  it("여러 장이 차례로 바뀌고, 모두 파일이 있고 쓸 수 있는 라이선스이며 출처를 적었다", () => {
    expect(HERO_PHOTOS.length).toBeGreaterThanOrEqual(5);
    expect(HERO_PHOTOS[0].src).toBe("/photos/hero/tangerine-tree.jpg"); // 첫 장은 지금처럼 감귤
    expect(new Set(HERO_PHOTOS.map((p) => p.src)).size).toBe(HERO_PHOTOS.length);
    for (const p of HERO_PHOTOS) {
      expect(existsSync(path.join(process.cwd(), "public", p.src)), p.src).toBe(true);
      expect(p.license, p.src).toMatch(ALLOWED);
      expect(p.author.trim(), p.src).not.toBe("");
      expect(p.alt, p.src).toBe(""); // 꾸밈용 배경
      expect(p.page.startsWith("https://commons.wikimedia.org/wiki/File:"), p.src).toBe(true);
    }
  });
});
