import { describe, expect, it } from "vitest";
import { HeaderFade } from "./headerFade";

describe("HeaderFade", () => {
  it("맨 위 근처에서는 늘 보인다", () => {
    const h = new HeaderFade();
    expect(h.update(30)).toBe(false);
    expect(h.visible).toBe(true);
  });

  it("아래로 내리면 사라지고, 위로 올리면 다시 나타난다", () => {
    const h = new HeaderFade();
    expect(h.update(200)).toBe(true);
    expect(h.visible).toBe(false);
    expect(h.update(300)).toBe(false); // 계속 내려도 그대로
    expect(h.update(280)).toBe(true); // 12 넘게 올리면 다시
    expect(h.visible).toBe(true);
  });

  it("조금 떨리는 정도로는 바뀌지 않는다", () => {
    const h = new HeaderFade();
    h.update(200);
    expect(h.update(195)).toBe(false);
    expect(h.update(203)).toBe(false);
    expect(h.visible).toBe(false);
  });

  it("천천히 조금씩 내려도 쌓이면 사라진다", () => {
    const h = new HeaderFade();
    h.update(60);
    for (let y = 62; y <= 80; y += 2) h.update(y);
    expect(h.visible).toBe(false);
  });

  it("다시 맨 위로 오면 보인다", () => {
    const h = new HeaderFade();
    h.update(400);
    h.update(10);
    expect(h.visible).toBe(true);
  });
});
