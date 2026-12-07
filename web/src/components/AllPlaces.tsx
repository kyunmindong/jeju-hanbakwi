"use client";

// 만날 수 있는 곳 전체 목록. 8곳씩 보이고 '더 보기'(ListMore)로 늘립니다. 범례와 같은 종류 거르기와 "차 없이 갈 수 있는 곳만" 거르기를 쓰고, 누르면 지도에서 그 핀을 고릅니다.
import { ListMore } from "./ListMore";
import { MapLegend } from "./MapLegend";
import { usePaged } from "@/hooks/usePaged";
import { AsOf } from "./Freshness";
import { PlaceAccess } from "./PlaceAccess";
import { PIN } from "./placeStyle";
import { placesOfKind } from "@/lib/guide";
import { placesWithoutCar } from "@/lib/travel";
import type { Place, PlaceKind } from "@/lib/places";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = {
  places: Place[];
  regions: Region[];
  kind: PlaceKind | null;
  onChangeKind: (kind: PlaceKind | null) => void;
  carFreeOnly: boolean;
  onChangeCarFree: (on: boolean) => void;
  today: Date;
  onSelectPlace: (id: string) => void;
};

export function AllPlaces({ places, regions, kind, onChangeKind, carFreeOnly, onChangeCarFree, today, onSelectPlace }: Props) {
  const { lang, t } = useLang();
  const shown = placesWithoutCar(placesOfKind(places, kind), carFreeOnly);
  const paged = usePaged(shown, 8, `${lang}|${kind ?? ""}|${carFreeOnly}`);
  const nameOf = (id: string) => regions.flatMap((r) => r.specialties).find((s) => s.id === id)?.name ?? id;

  return (
    <section id="places" className="scroll-mt-28 xl:scroll-mt-16 space-y-6" aria-labelledby="places-title">
      <div className="flex items-baseline justify-between border-b border-ink pb-3">
        <h2 id="places-title" className="font-serif text-3xl">
          {t.places.title}
        </h2>
        <span className="text-sm text-muted">{t.places.count(shown.length)}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MapLegend kind={kind} onChange={onChangeKind} />
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={carFreeOnly} onChange={(e) => onChangeCarFree(e.target.checked)} className="h-4 w-4 accent-secondary" />
          {t.travel.carFreeOnly}
        </label>
      </div>
      <ul className="grid gap-x-10 md:grid-cols-2">
        {paged.items.map((p) => (
          <li key={p.id} className="border-b border-line">
            <button type="button" onClick={() => onSelectPlace(p.id)} className="w-full space-y-1 py-4 text-left hover:text-primary">
              <span className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-pill ${PIN[p.kind].bg}`} aria-hidden="true" />
                <span className="font-serif text-lg">{p.name}</span>
                <span className="text-xs text-muted">
                  {t.kinds[p.kind]} · {p.area}
                </span>
              </span>
              <span className="block text-sm text-muted">{p.description}</span>
              <span className="block text-xs text-secondary">{p.specialtyIds.map(nameOf).join(" · ")}</span>
              <PlaceAccess access={p.access} today={today} compact />
              <AsOf date={p.checkedOn} sourceUrl={p.sourceUrl} />
            </button>
          </li>
        ))}
      </ul>
      <ListMore shown={paged.shown} total={paged.total} size={paged.size} onMore={paged.more} />
      <p className="text-xs text-muted">{t.places.note}</p>
    </section>
  );
}
