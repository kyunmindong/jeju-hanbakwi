// 장소 종류별 핀 색. 지도·범례·목록이 같은 색을 쓰도록 한 곳에 둡니다. (색 값은 globals.css)
import type { PlaceKind } from "@/lib/places";

export const PIN: Record<PlaceKind, { fill: string; bg: string; text: string }> = {
  시장: { fill: "fill-pin-market", bg: "bg-pin-market", text: "text-pin-market" },
  식당: { fill: "fill-pin-food", bg: "bg-pin-food", text: "text-pin-food" },
  카페: { fill: "fill-pin-cafe", bg: "bg-pin-cafe", text: "text-pin-cafe" },
  "체험·전시": { fill: "fill-pin-visit", bg: "bg-pin-visit", text: "text-pin-visit" },
};
