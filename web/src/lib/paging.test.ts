import { describe, expect, it } from "vitest";
import { LIST_TEXT, listStatus, visibleCount } from "./paging";

describe("visibleCount", () => {
  it("처음엔 size 개, 더 보기마다 size 개씩, 전체를 넘지 않음", () => {
    expect(visibleCount(13, 8, 1)).toBe(8);
    expect(visibleCount(13, 8, 2)).toBe(13);
    expect(visibleCount(13, 8, 5)).toBe(13);
    expect(visibleCount(3, 8, 1)).toBe(3);
    expect(visibleCount(0, 8, 1)).toBe(0);
    expect(visibleCount(20, 6, 0)).toBe(6); // 0 쪽은 1 쪽으로
  });
});

describe("listStatus", () => {
  const ko = LIST_TEXT.ko;
  it("일부만 보이면 '전체 N개 중 M개 표시'", () => {
    expect(listStatus(ko, 8, 13, 8)).toBe("전체 13개 중 8개 표시");
  });
  it("더 보기로 다 보이면 '모두 표시'", () => {
    expect(listStatus(ko, 13, 13, 8)).toBe("전체 13개 모두 표시");
  });
  it("한 쪽에 다 들어가는 목록은 아무것도 보이지 않음", () => {
    expect(listStatus(ko, 5, 5, 8)).toBe("");
    expect(listStatus(ko, 8, 8, 8)).toBe("");
  });
  it("네 언어 모두 숫자를 넣어 줌", () => {
    for (const tx of Object.values(LIST_TEXT)) {
      expect(tx.shownOf(8, 13)).toMatch(/8[\s\S]*13|13[\s\S]*8/);
      expect(tx.allShown(13)).toContain("13");
      expect(tx.more(5)).toContain("5");
    }
    expect(LIST_TEXT.en.shownOf(8, 13)).toBe("Showing 8 of 13");
  });
});
