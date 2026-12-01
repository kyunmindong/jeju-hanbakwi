// 지역별 색. 지역을 고르면 지도 아래 이름 버튼과 그림 지도의 구역이 그 지역의 색으로 칠해집니다.
// 색은 그 지역의 대표 특산물에서 따왔습니다(구좌 당근 → 당근 주황, 안덕 녹차 → 찻잎 초록 …). 값은 globals.css.
// Tailwind 는 클래스 이름을 글자 그대로 찾아 만들므로, `bg-region-${id}` 처럼 이어 붙이지 않고 여기 다 적어 둡니다.
export type RegionStyle = { bg: string; border: string; fill: string; hoverBorder: string };

export const REGION_STYLE: Record<string, RegionStyle> = {
  "jeju-city": { bg: "bg-region-jeju-city", border: "border-region-jeju-city", fill: "fill-region-jeju-city", hoverBorder: "hover:border-region-jeju-city" },
  gujwa: { bg: "bg-region-gujwa", border: "border-region-gujwa", fill: "fill-region-gujwa", hoverBorder: "hover:border-region-gujwa" },
  seongsan: { bg: "bg-region-seongsan", border: "border-region-seongsan", fill: "fill-region-seongsan", hoverBorder: "hover:border-region-seongsan" },
  pyoseon: { bg: "bg-region-pyoseon", border: "border-region-pyoseon", fill: "fill-region-pyoseon", hoverBorder: "hover:border-region-pyoseon" },
  namwon: { bg: "bg-region-namwon", border: "border-region-namwon", fill: "fill-region-namwon", hoverBorder: "hover:border-region-namwon" },
  seogwipo: { bg: "bg-region-seogwipo", border: "border-region-seogwipo", fill: "fill-region-seogwipo", hoverBorder: "hover:border-region-seogwipo" },
  andeok: { bg: "bg-region-andeok", border: "border-region-andeok", fill: "fill-region-andeok", hoverBorder: "hover:border-region-andeok" },
  daejeong: { bg: "bg-region-daejeong", border: "border-region-daejeong", fill: "fill-region-daejeong", hoverBorder: "hover:border-region-daejeong" },
  west: { bg: "bg-region-west", border: "border-region-west", fill: "fill-region-west", hoverBorder: "hover:border-region-west" },
  halla: { bg: "bg-region-halla", border: "border-region-halla", fill: "fill-region-halla", hoverBorder: "hover:border-region-halla" },
};

/** 목록에 없는 지역(새로 더한 지역 등)은 기본 강조색(primary)으로 칠합니다. */
const FALLBACK: RegionStyle = { bg: "bg-primary", border: "border-primary", fill: "fill-primary", hoverBorder: "hover:border-primary" };

export function regionStyle(id: string): RegionStyle {
  return REGION_STYLE[id] ?? FALLBACK;
}
