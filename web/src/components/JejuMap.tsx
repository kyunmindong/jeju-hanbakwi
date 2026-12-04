"use client";

// 그린 제주 지도. 지역(부채꼴 구역)을 누르면 그 지역을, 핀을 누르면 그 장소를 고릅니다.
// 모양 계산은 lib/jejuMap.ts 에 있고, 여기서는 그리기와 누르기만 합니다.
import type { KeyboardEvent } from "react";
import { PIN } from "./placeStyle";
import { regionStyle } from "./regionStyle";
import { MAP, UDO, hallaPath, islandPath, labelMaxLength, labelPoint, mapLabelLines, mapPoint, mapSubLabel, wedgePath } from "@/lib/jejuMap";
import type { Place, PlaceKind } from "@/lib/places";
import { shortName } from "@/lib/i18n";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = {
  regions: Region[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  places: Place[];
  highlightedPlaceIds: string[];
  selectedPlaceId: string | null;
  kind: PlaceKind | null;
  onSelectPlace: (id: string) => void;
};

const ISLAND = islandPath();
const HALLA_PATH = hallaPath(); // 모양이 늘 같으니 한 번만 계산

/** Enter·스페이스로도 누를 수 있게 (지도 조각은 button 이 아니라 SVG 라서 직접 붙입니다) */
function pressKeys(action: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault(); // 스페이스로 페이지가 내려가지 않게
      action();
    }
  };
}

export function JejuMap({ regions, selectedId, onSelect, places, highlightedPlaceIds, selectedPlaceId, kind, onSelectPlace }: Props) {
  const { t } = useLang();
  // 한라산은 가운데 위에 겹쳐 그려야 하므로 맨 마지막에 그립니다.
  const ordered = [...regions].sort((a, b) => Number(a.angles === null) - Number(b.angles === null));
  const anyHighlighted = highlightedPlaceIds.length > 0;
  // 큰 핀(이름 표시)은 작은 핀 위에 오도록 나중에 그립니다.
  const visiblePlaces = places
    .filter((p) => !kind || p.kind === kind)
    .sort((a, b) => Number(highlightedPlaceIds.includes(a.id)) - Number(highlightedPlaceIds.includes(b.id)));

  return (
    // 액자처럼: 바깥 테두리와 미색 여백(매트) 안에 지도를 넣고, 지도 안쪽에 가는 선을 한 줄 더 둘러 옛 인쇄 지도 느낌을 냅니다.
    <div className="rounded-card border border-muted/40 bg-surface p-1.5 shadow-sm">
      <svg
        viewBox={`0 0 ${MAP.width} ${MAP.height}`}
        className="block h-auto w-full rounded-[4px] bg-sea"
        role="group"
        aria-label={t.map.aria}
      >
        <defs>
          <clipPath id="island">
            <path d={ISLAND} />
          </clipPath>
        </defs>

        {/* 안쪽 테두리: 가장자리에서 조금 들어온 가는 선. 섬·핀보다 먼저(뒤에) 그리고, 누르기를 막지 않게 pointer-events-none */}
        <rect
          x={10}
          y={10}
          width={MAP.width - 20}
          height={MAP.height - 20}
          rx={3}
          fill="none"
          className="pointer-events-none stroke-muted/60"
          strokeWidth={1}
        />

        {/* 방위 표시 */}
        <text x={MAP.width - 28} y={30} textAnchor="middle" className="fill-muted text-[13px]">
          N
        </text>
        <path d={`M${MAP.width - 28} 36 l-5 14 h10 z`} className="fill-muted" />

        {ordered.map((region) => {
          const selected = region.id === selectedId;
          // 고른 구역은 그 지역의 색으로 (지도 아래 이름 버튼과 같은 색)
          const fill = selected
            ? regionStyle(region.id).fill
            : region.angles
              ? "fill-land group-hover:fill-land-hover"
              : "fill-forest group-hover:fill-land-hover";
          return (
            <g
              key={region.id}
              role="button"
              tabIndex={0}
              aria-label={`${region.name}: ${region.specialties.map((s) => s.name).join(", ")}`}
              aria-pressed={selected}
              className="group cursor-pointer outline-none"
              onClick={() => onSelect(region.id)}
              onKeyDown={pressKeys(() => onSelect(region.id))}
            >
              {region.angles ? (
                <path
                  d={wedgePath(region.angles)}
                  clipPath="url(#island)"
                  className={`${fill} stroke-sand transition-colors group-focus-visible:stroke-secondary`}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d={HALLA_PATH}
                  className={`${fill} stroke-sand transition-colors group-focus-visible:stroke-secondary`}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
              )}
              {region.id === "seongsan" && (
                <circle cx={UDO.at[0]} cy={UDO.at[1]} r={UDO.r} className={`${fill} transition-colors`} />
              )}
            </g>
          );
        })}

        {/* 지역 이름은 모든 구역을 그린 뒤에 그려야 옆 구역에 가려지지 않습니다. */}
        {ordered.map((region) => {
          const selected = region.id === selectedId;
          const [lx, ly] = labelPoint(region.angles);
          const label = mapLabelLines(shortName(region.name), labelMaxLength(region.angles));
          const sub = mapSubLabel(region.specialties.map((sp) => shortName(sp.name)));
          const lineHeight = label.size === "sm" ? 15 : 19;
          // 여러 줄이면 위로 올려 가운데를 맞추고, 특산물 줄은 마지막 이름 줄 아래에 붙입니다.
          const top = ly - 4 - ((label.lines.length - 1) * lineHeight) / 2;
          return (
            <g key={`label-${region.id}`} className="pointer-events-none" aria-hidden="true">
              <text
                x={lx}
                y={top}
                textAnchor="middle"
                className={`font-serif ${label.size === "sm" ? "text-[13.5px]" : "text-[17px]"} font-semibold ${selected ? "fill-white" : "fill-ink"}`}
              >
                {label.lines.map((line, i) => (
                  <tspan key={line} x={lx} dy={i === 0 ? 0 : lineHeight}>
                    {line}
                  </tspan>
                ))}
              </text>
              {sub && (
                <text
                  x={lx}
                  y={top + (label.lines.length - 1) * lineHeight + (label.size === "sm" ? 15 : 20)}
                  textAnchor="middle"
                  className={`${label.size === "sm" ? "text-[9px]" : "text-[11px]"} ${selected ? "fill-white" : "fill-muted"}`}
                >
                  {sub}
                </text>
              )}
            </g>
          );
        })}

        {/* 섬 테두리는 구역 위에 한 번 더 그려 해안선을 또렷하게 */}
        <path d={ISLAND} fill="none" className="pointer-events-none stroke-muted/50" strokeWidth={1.5} />

        {/* 만날 수 있는 곳 핀. 고른 지역·특산물과 관련된 곳은 크게, 이름까지 보여 줍니다. */}
        {visiblePlaces.map((place) => {
          const [x, y] = mapPoint(place.at[0], place.at[1]);
          // 지역 이름과 겹치지 않게, 남쪽 해안의 핀만 이름을 아래(바다 쪽)에 답니다. 안쪽 핀과 북쪽 핀은 위.
          const below = Math.sin((place.at[0] * Math.PI) / 180) > 0 && place.at[1] >= 0.8;
          const big = highlightedPlaceIds.includes(place.id) || place.id === selectedPlaceId;
          const selected = place.id === selectedPlaceId;
          return (
            <g
              key={place.id}
              role="button"
              tabIndex={0}
              aria-label={`${t.kinds[place.kind]} ${place.name}`}
              aria-pressed={selected}
              className={`cursor-pointer outline-none transition-opacity ${anyHighlighted && !big ? "opacity-40" : ""}`}
              onClick={() => onSelectPlace(place.id)}
              onKeyDown={pressKeys(() => onSelectPlace(place.id))}
            >
              {/* 눈에 보이는 점보다 넓게 눌리도록 투명한 원을 깝니다(손가락으로 누르기 쉽게). */}
              <circle cx={x} cy={y} r={16} fill="transparent" />
              {selected && <circle cx={x} cy={y} r={16} className="fill-none stroke-ink" strokeWidth={2} />}
              <circle cx={x} cy={y} r={big ? 10 : 7} className={`${PIN[place.kind].fill} stroke-white`} strokeWidth={2} />
              {big && (
                <text
                  x={x}
                  y={below ? y + 26 : y - 16}
                  textAnchor="middle"
                  className="pointer-events-none fill-ink stroke-sand text-[13.5px] font-semibold"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {place.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
