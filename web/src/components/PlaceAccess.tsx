// 장소의 가는 길. 차 없이 다니는 여행자를 위해 버스 · 걷기 · 배를 그림으로 구분하고,
// 오일장이면 다음 장날을 계산해 보여 줍니다. compact 는 목록 한 줄용(그림과 장날만).
import { Bus, CalendarDays, Car, Footprints, Route, Ship, type LucideIcon } from "lucide-react";
import type { PlaceAccess as Access, TravelMode } from "@/lib/places";
import { marketDaysLabel, nextMarketDay } from "@/lib/travel";
import { useLang } from "@/hooks/useLang";

const MODE_ICON: Record<TravelMode, LucideIcon> = { 버스: Bus, 도보: Footprints, 배: Ship, 차: Car };

type Props = { access: Access; today: Date; compact?: boolean };

export function PlaceAccess({ access, today, compact = false }: Props) {
  const { t } = useLang();
  const next = nextMarketDay(today, access.marketDays);
  const isToday = next !== null && next.getDate() === today.getDate() && next.getMonth() === today.getMonth();

  const modes = (
    <span className="flex flex-wrap items-center gap-1.5">
      {access.carFree && (
        <span className="rounded-pill bg-secondary px-2 py-0.5 text-[11px] font-medium text-white">{t.travel.carFree}</span>
      )}
      {access.modes.map((m) => {
        const Icon = MODE_ICON[m];
        return (
          <span key={m} className="inline-flex items-center gap-1 rounded-pill border border-line px-2 py-0.5 text-[11px] text-ink">
            <Icon size={12} aria-hidden="true" />
            {t.travel.modes[m]}
          </span>
        );
      })}
    </span>
  );

  const market = next && (
    <span className="inline-flex items-center gap-1 text-[11px] text-primary">
      <CalendarDays size={12} aria-hidden="true" />
      {t.travel.marketDays(marketDaysLabel(access.marketDays))} ·{" "}
      {isToday ? t.travel.todayMarket : t.travel.nextMarket(t.formatDay(next))}
    </span>
  );

  if (compact) {
    return (
      <span className="flex flex-wrap items-center gap-2">
        {modes}
        {market}
      </span>
    );
  }

  return (
    <section className="space-y-2 border-t border-line pt-3" aria-label={t.travel.title}>
      <p className="text-xs font-semibold text-muted">{t.travel.title}</p>
      {modes}
      {access.howToGet && <p className="text-sm leading-relaxed">{access.howToGet}</p>}
      {market && <p>{market}</p>}
      {(access.walkTip || access.olle.length > 0) && (
        <div className="space-y-1 bg-sand p-3 text-sm">
          <p className="flex items-center gap-1 text-xs font-semibold text-secondary">
            <Route size={14} aria-hidden="true" />
            {t.travel.walk}
          </p>
          {access.walkTip && <p className="leading-relaxed">{access.walkTip}</p>}
          {access.olle.length > 0 && (
            <p className="text-xs text-muted">{access.olle.map((c) => t.travel.olle(c)).join(" · ")}</p>
          )}
        </div>
      )}
      <p className="text-[11px] text-muted">{t.travel.note}</p>
    </section>
  );
}
