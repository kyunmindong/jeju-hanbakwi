// 그린 제주 지도(SVG)의 모양을 계산합니다.
// 실제 해안선 자료 대신, 동서로 긴 타원에 물결을 조금 더해 섬 모양을 흉내 냅니다.
// 지역은 한라산(가운데)에서 바깥으로 뻗는 부채꼴로 나누고, 섬 모양으로 잘라 냅니다.
// 진짜 행정 경계가 아니라 "어느 쪽에 있는지" 알려 주는 그림 지도입니다.

export const MAP = { width: 800, height: 380, cx: 400, cy: 192, rx: 360, ry: 148, tilt: -7 };

const rad = (deg: number) => (deg * Math.PI) / 180;

/** 섬 둘레가 매끈한 타원처럼 보이지 않게 곳에 따라 반지름을 조금씩 바꿉니다. */
function wobble(t: number): number {
  return 1 + 0.035 * Math.sin(3 * t + 0.6) + 0.025 * Math.sin(7 * t + 1.3) + 0.012 * Math.sin(13 * t);
}

/** 섬 기준 각도(도)와 크기 배율로 지도 위 점을 구합니다. 섬이 동북쪽으로 살짝 들린 모양이라 기울입니다. */
export function mapPoint(deg: number, scale = 1): [number, number] {
  const t = rad(deg);
  const x = MAP.rx * Math.cos(t) * scale;
  const y = MAP.ry * Math.sin(t) * scale;
  const a = rad(MAP.tilt);
  return [
    round(MAP.cx + x * Math.cos(a) - y * Math.sin(a)),
    round(MAP.cy + x * Math.sin(a) + y * Math.cos(a)),
  ];
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}

function toPath(points: [number, number][]): string {
  return `M${points.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
}

/** 섬 둘레 */
export function islandPath(): string {
  const points: [number, number][] = [];
  for (let deg = 0; deg < 360; deg += 4) points.push(mapPoint(deg, wobble(rad(deg))));
  return toPath(points);
}

/** [시작 각도, 끝 각도] 부채꼴. 섬 밖까지 넉넉히 그린 뒤 섬 모양으로 잘라 씁니다. */
export function wedgePath([from, to]: [number, number]): string {
  const end = to <= from ? to + 360 : to; // 345 → 25 처럼 동쪽(0도)을 지나는 구역
  const points: [number, number][] = [[MAP.cx, MAP.cy]];
  for (let deg = from; deg < end; deg += 5) points.push(mapPoint(deg, 1.4));
  points.push(mapPoint(end, 1.4));
  return toPath(points);
}

/** 구역 이름을 놓을 자리: 부채꼴 가운데 방향, 해안과 한라산 사이쯤 */
export function labelPoint(angles: [number, number] | null): [number, number] {
  if (!angles) return [MAP.cx, MAP.cy];
  const [from, to] = angles;
  const end = to <= from ? to + 360 : to;
  return mapPoint((from + end) / 2, 0.66);
}

/** 우도 자리 (성산 바로 앞 동북쪽 바다) */
export const UDO = { at: mapPoint(352, 1.1), r: 13 };

/** 한라산 구역 (가운데 타원) */
export const HALLA = { rx: 78, ry: 46 };

/** 그림 지도 위 지역 이름을 줄로 나눕니다. 짧으면 한 줄, 길면 "·" 에서, 그래도 길면 띄어쓰기에서 끊습니다.
 *  영어처럼 이름이 길어지면 옆 구역 이름과 겹쳐서(예: "Seogwipo Downtown·Jungmun") 끊고, 세 줄 이상이거나 긴 줄이 남으면 글자도 줄입니다. */
export function mapLabelLines(name: string): { lines: string[]; size: "md" | "sm" } {
  if (name.length <= 10) return { lines: [name], size: "md" };
  const lines = name
    .split(/\s*·\s*/)
    .filter(Boolean)
    .flatMap((part) => (part.length > 12 ? part.split(/\s+/) : [part]));
  const longest = Math.max(...lines.map((l) => l.length));
  return { lines, size: lines.length > 2 || longest > 12 ? "sm" : "md" };
}

/** 지역 이름 아래 작은 특산물 줄. 너무 길면 옆 구역과 겹치므로 그리지 않습니다(null). 특산물은 옆 목록과 상세에도 나옵니다. */
export function mapSubLabel(names: string[], max = 24): string | null {
  const text = names.join(" · ");
  return text.length <= max ? text : null;
}
