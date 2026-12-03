import { describe, expect, it } from "vitest";
import { TAB_ANCHOR, TABS, tabFromHash } from "./tabs";

describe("주소 # 로 탭 고르기", () => {
  it("화면 안의 자리가 있는 탭으로 간다(상세 · 장소 안내는 지도 탭, 축제는 제철 탭, 만날 곳은 특산물 탭)", () => {
    expect(tabFromHash("#map")).toBe("map");
    expect(tabFromHash("#detail")).toBe("map");
    expect(tabFromHash("#map-view")).toBe("map");
    expect(tabFromHash("#season")).toBe("season");
    expect(tabFromHash("#calendar")).toBe("season");
    expect(tabFromHash("#all")).toBe("explore");
    expect(tabFromHash("#places")).toBe("explore");
    expect(tabFromHash("#quiz")).toBe("quiz");
  });

  it("모르는 # 이나 빈 # 은 null(하던 탭을 그대로)", () => {
    expect(tabFromHash("")).toBeNull();
    expect(tabFromHash("#")).toBeNull();
    expect(tabFromHash("#nope")).toBeNull();
  });

  it("탭마다 첫 자리는 그 탭으로 돌아온다", () => {
    for (const tab of TABS) expect(tabFromHash(`#${TAB_ANCHOR[tab]}`)).toBe(tab);
  });
});
