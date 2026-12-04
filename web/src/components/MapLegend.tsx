// 지도 핀 범례 겸 거르기. 종류를 누르면 그 종류의 핀만 보이고, 다시 누르면 전부 보입니다.
import { PIN } from "./placeStyle";
import { PLACE_KINDS, type PlaceKind } from "@/lib/places";
import { useLang } from "@/hooks/useLang";

type Props = { kind: PlaceKind | null; onChange: (kind: PlaceKind | null) => void };

export function MapLegend({ kind, onChange }: Props) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs" role="group" aria-label={t.map.legendAria}>
      {/* 휴대폰에서는 제목을 한 줄로 따로 두어, 버튼 네 개가 한 줄에 들어가게(마지막 하나만 남는 줄바꿈 방지) */}
      <span className="basis-full text-muted sm:basis-auto">{t.map.legend}</span>
      {PLACE_KINDS.map((k) => {
        const active = kind === k;
        return (
          <button
            key={k}
            type="button"
            onClick={() => onChange(active ? null : k)}
            aria-pressed={active}
            // 글자처럼 보이지 않게 처음부터 테두리 · 바탕이 있는 버튼으로(누르면 거르는 단추라는 것이 보이게)
            className={`flex min-h-9 items-center gap-1.5 rounded-pill border px-2.5 py-1.5 sm:px-3 transition-colors ${
              active
                ? "border-ink bg-ink text-white"
                : `border-line bg-surface hover:border-ink ${kind ? "text-muted" : ""}`
            }`}
          >
            <span className={`h-3 w-3 rounded-pill ${PIN[k].bg} ring-2 ring-white`} aria-hidden="true" />
            {t.kinds[k]}
          </button>
        );
      })}
    </div>
  );
}
