import { describe, expect, it } from "vitest";
import { MAP, islandPath, labelPoint, mapPoint, wedgePath, mapLabelLines, mapSubLabel } from "./jejuMap";
import { REGIONS } from "./specialties";

describe("mapPoint", () => {
  it("배율 0 이면 섬 가운데(한라산)", () => {
    expect(mapPoint(90, 0)).toEqual([MAP.cx, MAP.cy]);
  });
  it("동쪽(0도)은 가운데보다 오른쪽, 서쪽(180도)은 왼쪽, 남쪽(90도)은 아래", () => {
    expect(mapPoint(0)[0]).toBeGreaterThan(MAP.cx);
    expect(mapPoint(180)[0]).toBeLessThan(MAP.cx);
    expect(mapPoint(90)[1]).toBeGreaterThan(MAP.cy);
  });
  it("섬 둘레의 점은 그림 안에 들어온다", () => {
    for (let deg = 0; deg < 360; deg += 10) {
      const [x, y] = mapPoint(deg, 1.05);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(MAP.height);
    }
  });
});

describe("경로", () => {
  it("섬과 부채꼴 경로는 닫힌 모양이다", () => {
    expect(islandPath()).toMatch(/^M.* Z$/);
    expect(wedgePath([0, 30])).toMatch(/^M400 192 L.* Z$/);
  });
  it("동쪽(0도)을 지나는 구역도 그려진다", () => {
    // 345 → 25 를 거꾸로(345 → -335) 그리지 않고 40도만큼만 그리는지: 점 개수로 확인
    const points = wedgePath([345, 25]).split(" L").length;
    expect(points).toBeLessThan(15);
  });
});

describe("지역 구역", () => {
  it("한라산 말고 나머지 구역 각도를 이으면 빈틈 없이 한 바퀴(360도)", () => {
    const spans = REGIONS.flatMap((r) => (r.angles ? [r.angles] : []));
    const total = spans.reduce((sum, [from, to]) => sum + ((to - from + 360) % 360), 0);
    expect(total).toBe(360);
  });
  it("이름 자리는 섬 안쪽", () => {
    for (const r of REGIONS) {
      const [x, y] = labelPoint(r.angles);
      expect(x).toBeGreaterThan(MAP.cx - MAP.rx);
      expect(x).toBeLessThan(MAP.cx + MAP.rx);
      expect(y).toBeGreaterThan(MAP.cy - MAP.ry - 30);
      expect(y).toBeLessThan(MAP.cy + MAP.ry + 30);
    }
  });
});

describe("그림 지도 지역 이름 줄 나누기", () => {
  it("짧은 이름은 한 줄, 보통 글씨", () => {
    expect(mapLabelLines("안덕")).toEqual({ lines: ["안덕"], size: "md" });
    expect(mapLabelLines("서귀포 시내·중문")).toEqual({ lines: ["서귀포 시내·중문"], size: "md" });
  });

  it("긴 이름은 · 에서, 그래도 길면 띄어쓰기에서 끊고, 세 줄이면 작은 글씨", () => {
    expect(mapLabelLines("Seogwipo Downtown·Jungmun")).toEqual({ lines: ["Seogwipo", "Downtown", "Jungmun"], size: "sm" });
    expect(mapLabelLines("Gujwa·Jocheon")).toEqual({ lines: ["Gujwa", "Jocheon"], size: "md" });
  });
});

describe("그림 지도 특산물 줄", () => {
  it("짧으면 · 로 잇고, 길면 그리지 않는다", () => {
    expect(mapSubLabel(["모슬포 방어", "대정 마늘", "청보리"])).toBe("모슬포 방어 · 대정 마늘 · 청보리");
    expect(mapSubLabel(["Hallabong·Cheonhyehyang", "Silver Hairtail"])).toBeNull();
  });
});
