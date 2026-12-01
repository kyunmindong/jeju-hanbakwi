// 여러 곳에서 반복해서 쓰는 Tailwind 클래스 묶음. 칩 모양을 바꾸려면 여기만 고치세요.

import { regionStyle } from "./regionStyle";

/** 칩(지역 선택). 평소엔 흰 바탕, 고르면 그 지역의 색으로 채워집니다(색은 regionStyle.ts). */
export function chip(selected: boolean, regionId: string) {
  const color = regionStyle(regionId);
  return `inline-flex shrink-0 items-center rounded-pill border px-4 py-2 text-sm font-medium transition-colors ${
    selected ? `${color.border} ${color.bg} text-white` : `border-line bg-surface text-ink ${color.hoverBorder}`
  }`;
}
