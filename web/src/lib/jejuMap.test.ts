import { describe, expect, it } from "vitest";
import { HALLA, MAP, UDO, borderLine, hallaPath, islandPath, labelMaxLength, labelPoint, mapPoint, wedgePath, mapLabelLines, mapSubLabel } from "./jejuMap";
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
    expect(wedgePath([0, 30])).toMatch(/^M392 192 L.* Z$/);
  });
  it("동쪽(0도)을 지나는 구역도 그려진다", () => {
    // 345 → 25 를 거꾸로(345 → -335) 그리지 않고 40도만큼만 그리는지: 점 개수로 확인
    // (경계선 두 개 각 29점 + 바깥 둘레 몇 점. 거꾸로 돌면 바깥 둘레만 60점이 넘습니다)
    const points = wedgePath([345, 25]).split(" L").length;
    expect(points).toBeLessThan(80);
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

  it("좁은 구역(25도 이하)은 짧게 끊어 옆 구역으로 넘치지 않게", () => {
    expect(labelMaxLength([80, 105])).toBe(6);
    expect(labelMaxLength([240, 290])).toBe(10);
    expect(mapLabelLines("서귀포 시내·중문", 6)).toEqual({ lines: ["서귀포 시내", "중문"], size: "md" });
    expect(mapLabelLines("남원", 6)).toEqual({ lines: ["남원"], size: "md" });
  });

  it("긴 이름은 · 에서, 그래도 길면 띄어쓰기에서 끊고, 세 줄이면 작은 글씨", () => {
    expect(mapLabelLines("Seogwipo Downtown·Jungmun")).toEqual({ lines: ["Seogwipo", "Downtown", "Jungmun"], size: "sm" });
    expect(mapLabelLines("Gujwa·Jocheon")).toEqual({ lines: ["Gujwa", "Jocheon"], size: "md" });
    // 띄어 쓴 긴 이름은 낱말을 한 줄에 채워 두 줄로(세 줄로 흩어지지 않게)
    expect(mapLabelLines("Jeju City Center")).toEqual({ lines: ["Jeju City", "Center"], size: "md" });
  });
});

describe("그림 지도 특산물 줄", () => {
  it("짧으면 · 로 잇고, 길면 그리지 않는다", () => {
    expect(mapSubLabel(["모슬포 방어", "대정 마늘", "청보리"])).toBe("모슬포 방어 · 대정 마늘 · 청보리");
    expect(mapSubLabel(["Hallabong·Cheonhyehyang", "Silver Hairtail"])).toBeNull();
    // 다 적으면 길 때는 첫 이름 + 나머지 개수
    expect(mapSubLabel(["Gujwa Carrots", "Abalone", "Turban Shell"])).toBe("Gujwa Carrots +2");
  });
});

describe("구불구불한 경계", () => {
  const dist = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => Math.hypot(x1 - x2, y1 - y2);

  it("이웃한 두 구역이 같은 경계선을 쓴다 (0도를 지나는 구역의 끝 경계도)", () => {
    // [345, 25] 구역의 끝 경계는 385도로 계산되지만, [25, 60] 구역의 시작 경계(25도)와 같은 선이어야 틈이 없습니다
    const a = borderLine(385);
    const b = borderLine(25);
    expect(a.length).toBe(b.length);
    a.forEach((p, i) => expect(dist(p, b[i])).toBeLessThan(0.2));
  });

  it("직선이 아니라 조금 구불구불하다 (가운데와 끝을 잇는 직선에서 벗어난 점이 있다)", () => {
    const line = borderLine(60);
    const [a, b] = [line[0], line[20]]; // 가운데 → 해안 근처
    const off = line.slice(1, 20).map(([x, y]) => Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / dist(a, b));
    expect(Math.max(...off)).toBeGreaterThan(3);
  });

  it("흔들려도 원래 방향에서 크게 벗어나지 않는다 (해안 근처에서 8도 안)", () => {
    for (const deg of [0, 45, 115, 200, 300]) {
      const coast = borderLine(deg)[20]; // s = 1.0
      const straight = mapPoint(deg, 1);
      expect(dist(coast, straight), String(deg)).toBeLessThan(MAP.rx * Math.sin((8 * Math.PI) / 180));
    }
  });

  it("지역 이름 자리 둘레는 직선일 때만큼 비어 있다 (이름 위로 옆 구역이 넘어오지 않게, 90% 이상)", () => {
    for (const r of REGIONS) {
      if (!r.angles) continue;
      const label = labelPoint(r.angles);
      let wavy = Infinity;
      let straight = Infinity;
      for (const deg of r.angles) {
        for (const p of borderLine(deg)) wavy = Math.min(wavy, dist(p, label));
        for (let s = 0; s <= 1.4; s += 0.05) straight = Math.min(straight, dist(mapPoint(deg, s), label));
      }
      expect(wavy, r.id).toBeGreaterThan(straight * 0.9);
    }
  });

  it("우도 · 우도 핀과 섬 둘레의 핀이 지도 안쪽 테두리선(가장자리 10) 안에 들어온다", () => {
    expect(UDO.at[0] + UDO.r).toBeLessThan(MAP.width - 10);
    expect(mapPoint(352, 1.1)[0] + 10).toBeLessThan(MAP.width - 10); // 우도 항구 카페 핀(반지름 10)
    for (let deg = 0; deg < 360; deg += 10) {
      const [x, y] = mapPoint(deg, 1);
      expect(x - 10, String(deg)).toBeGreaterThan(10);
      expect(x + 10, String(deg)).toBeLessThan(MAP.width - 10);
      expect(y, String(deg)).toBeGreaterThan(10);
      expect(y, String(deg)).toBeLessThan(MAP.height - 10);
    }
  });

  it("한라산 구역은 닫힌 모양이고, 원래 크기에서 10% 넘게 벗어나지 않는다", () => {
    const path = hallaPath();
    expect(path).toMatch(/^M.* Z$/);
    const xs = path.replace(/[MZ]/g, "").split(" L").map((p) => Number(p.trim().split(" ")[0]));
    expect(Math.max(...xs) - MAP.cx).toBeLessThan(HALLA.rx * 1.1);
    expect(MAP.cx - Math.min(...xs)).toBeGreaterThan(HALLA.rx * 0.9);
  });
});
