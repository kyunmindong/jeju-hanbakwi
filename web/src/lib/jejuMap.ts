// 그린 제주 지도(SVG)의 모양을 계산합니다.
// 실제 해안선 자료 대신, 동서로 긴 타원에 물결을 조금 더해 섬 모양을 흉내 냅니다.
// 지역은 한라산(가운데)에서 바깥으로 뻗는 구불구불한 경계로 나누고, 섬 모양으로 잘라 냅니다.
// 진짜 행정 경계가 아니라 "어느 쪽에 있는지" 알려 주는 그림 지도입니다.

// cx · rx: 섬을 왼쪽으로 조금 옮기고 줄여, 동쪽 끝 우도(와 우도 핀)가 안쪽 테두리선에 걸리지 않게.
export const MAP = { width: 800, height: 380, cx: 392, cy: 192, rx: 350, ry: 148, tilt: -7 };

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

// ── 구불구불한 경계 ──
// 직선으로 자르면 도면 같아서, 경계선마다 옆으로 살짝 흔들리는 물결을 줍니다(진짜 지도의 경계처럼).
// 같은 각도의 경계는 언제나 같은 모양이라, 이웃한 두 구역이 같은 선을 나눠 써서 틈이나 겹침이 생기지 않습니다.
// 무작위 대신 각도에서 계산한 값만 써서, 새로 그려도 모양이 바뀌지 않습니다.

const BORDER_REACH = 1.4; // 섬 밖까지 넉넉히(그린 뒤 섬 모양으로 잘라 씀)
const BORDER_STEP = 0.05;

/** 경계선이 옆으로 흔들리는 정도(도). s = 가운데에서 떨어진 정도(0 = 한라산, 1 = 해안). */
function borderSwing(deg: number, s: number): number {
  const phase = (((deg % 360) + 360) % 360) * 0.37; // 경계마다 다른 물결
  // 이름이 놓이는 높이(s = 0.66, labelPoint)에서는 거의 곧게: 좁은 구역(서귀포 등)의 이름 위로 옆 구역이 넘어오지 않게.
  const calm = Math.min(1, 0.25 + 1.5 * Math.abs(s - 0.66));
  return calm * (3 * Math.sin(5.5 * s + phase) + 1.2 * Math.sin(13 * s + 2 * phase));
}

/** 한라산에서 바깥으로 뻗는 구불구불한 경계선 위의 점들 (가운데 → 바깥) */
export function borderLine(deg: number): [number, number][] {
  const points: [number, number][] = [];
  for (let s = 0; s <= BORDER_REACH + 1e-9; s += BORDER_STEP) points.push(mapPoint(deg + borderSwing(deg, s), s));
  return points;
}

/** [시작 각도, 끝 각도] 구역. 시작 경계를 따라 나갔다가, 섬 밖을 돌아, 끝 경계를 따라 돌아옵니다. */
export function wedgePath([from, to]: [number, number]): string {
  const end = to <= from ? to + 360 : to; // 345 → 25 처럼 동쪽(0도)을 지나는 구역
  const outer: [number, number][] = [];
  for (let deg = from + 5; deg < end; deg += 5) outer.push(mapPoint(deg, BORDER_REACH));
  return toPath([...borderLine(from), ...outer, ...borderLine(end).reverse()]);
}

/** 한라산 구역: 정확한 타원 대신 둘레가 조금씩 들고 나는 모양 */
export function hallaPath(): string {
  const points: [number, number][] = [];
  for (let deg = 0; deg < 360; deg += 6) {
    const t = rad(deg);
    const r = 1 + 0.07 * Math.sin(3 * t + 0.4) + 0.04 * Math.sin(5 * t + 1.1) + 0.02 * Math.sin(9 * t);
    points.push([round(MAP.cx + HALLA.rx * r * Math.cos(t)), round(MAP.cy + HALLA.ry * r * Math.sin(t))]);
  }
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

/** 한라산 구역 크기 (가운데, hallaPath 가 이 크기를 기준으로 둘레를 흔듭니다) */
export const HALLA = { rx: 78, ry: 46 };

/** 그림 지도 위 지역 이름을 줄로 나눕니다. 짧으면 한 줄, 길면 "·" 에서, 그래도 길면 띄어쓰기에서 끊습니다.
 *  영어처럼 이름이 길어지면 옆 구역 이름과 겹쳐서(예: "Seogwipo Downtown·Jungmun") 끊고, 세 줄 이상이거나 긴 줄이 남으면 글자도 줄입니다. */
export function mapLabelLines(name: string, maxLength = 10): { lines: string[]; size: "md" | "sm" } {
  if (name.length <= maxLength) return { lines: [name], size: "md" };
  const lines = name
    .split(/\s*[·・]\s*/) // 일본어는 가운뎃점이 전각(・)
    .filter(Boolean)
    .flatMap((part) => (part.length > 12 ? packWords(part.split(/\s+/), 12) : [part]));
  const longest = Math.max(...lines.map((l) => l.length));
  return { lines, size: lines.length > 2 || longest > 12 ? "sm" : "md" };
}

/** 낱말을 한 줄에 limit 글자까지 차례로 채웁니다("Jeju City Center" → "Jeju City" / "Center", 세 줄로 흩어지지 않게). */
function packWords(words: string[], limit: number): string[] {
  const lines: string[] = [];
  for (const word of words) {
    const last = lines.length - 1;
    if (last >= 0 && lines[last].length + 1 + word.length <= limit) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** 이 구역에서 한 줄에 둘 이름 길이. 좁은 구역(25도 이하, 서귀포·남원)은 이름이 옆 구역으로 넘치지 않게 짧게 끊습니다. */
export function labelMaxLength(angles: [number, number] | null): number {
  if (!angles) return 10;
  const width = (angles[1] - angles[0] + 360) % 360;
  return width <= 25 ? 6 : 10;
}

/** 지역 이름 아래 작은 특산물 줄. 다 적으면 너무 길 때는 첫 이름 + 나머지 개수("Carrots +2"),
 *  그래도 길면 옆 구역과 겹치므로 그리지 않습니다(null). 특산물은 옆 목록과 상세에도 나옵니다. */
export function mapSubLabel(names: string[], max = 24): string | null {
  const text = names.join(" · ");
  if (text.length <= max) return text;
  const short = `${names[0]} +${names.length - 1}`;
  return short.length <= max ? short : null;
}
