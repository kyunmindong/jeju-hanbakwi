// 지도 핀 범례 겸 거르기. 종류를 누르면 그 종류의 핀만 보이고, 다시 누르면 전부 보입니다.
import { PIN } from "./placeStyle";
import { PLACE_KINDS, type PlaceKind } from "@/lib/places";

type Props = { kind: PlaceKind | null; onChange: (kind: PlaceKind | null) => void };

export function MapLegend({ kind, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs" role="group" aria-label="핀 종류 거르기">
      <span className="text-muted">만날 수 있는 곳</span>
      {PLACE_KINDS.map((k) => {
        const active = kind === k;
        return (
          <button
            key={k}
            type="button"
            onClick={() => onChange(active ? null : k)}
            aria-pressed={active}
            className={`flex items-center gap-1.5 rounded-pill border px-2.5 py-1 transition-colors ${
              active ? "border-ink bg-ink text-white" : kind ? "border-transparent text-muted" : "border-transparent hover:border-line"
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-pill ${PIN[k].bg}`} aria-hidden="true" />
            {k}
          </button>
        );
      })}
    </div>
  );
}
