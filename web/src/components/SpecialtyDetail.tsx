// 특산물 상세: 사진(맛·느낌) → 소개 → 제주의 역사 → 몸에 좋은 성분 → 가공 특산품 → 체험 → 만날 수 있는 곳.
// 판매 화면이 아니라 소개 화면이라 주문·담기 기능은 두지 않습니다.
import { Clock, Landmark, MapPin, Sparkles, X } from "lucide-react";
import { ProductPhoto } from "./ProductPhoto";
import { PIN } from "./placeStyle";
import { SeasonBar, SeasonTag } from "./SeasonTag";
import { SpecialtyPhoto } from "./SpecialtyPhoto";
import { formatWon, shortName } from "@/lib/i18n";
import type { Place } from "@/lib/places";
import type { Nutrient, Region, Specialty } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = {
  region: Region;
  specialty: Specialty;
  places: Place[];
  month: number;
  onSelectPlace: (id: string) => void;
  onClose: () => void;
};

function NutrientList({ items, compact = false }: { items: Nutrient[]; compact?: boolean }) {
  return (
    <ul className={compact ? "space-y-1" : "space-y-3"}>
      {items.map((n) => (
        <li key={n.name} className={compact ? "text-xs" : "text-sm"}>
          <span className="font-semibold text-secondary">{n.name}</span>
          <span className="text-muted"> — {n.effect}</span>
        </li>
      ))}
    </ul>
  );
}

export function SpecialtyDetail({ region, specialty, places, month, onSelectPlace, onClose }: Props) {
  const { lang, t } = useLang();
  return (
    <article className="space-y-12 border-t border-line pt-10" aria-labelledby="specialty-title">
      <SpecialtyPhoto specialty={specialty} />

      {/* 소개: 왼쪽 이름·제철, 오른쪽 역사·성분 (참고 페이지의 편집형 좌우 배치) */}
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs uppercase tracking-widest text-muted">
              {region.name} · {t.categories[specialty.category]}
            </p>
            <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label={t.detail.close}>
              <X size={18} />
            </button>
          </div>
          <h3 id="specialty-title" className="flex flex-wrap items-center gap-3">
            <span className="font-serif text-4xl">{specialty.name}</span>
            <SeasonTag months={specialty.seasonMonths} month={month} />
          </h3>
          <p className="leading-relaxed">{specialty.story}</p>
          <div className="space-y-2 pt-2">
            <p className="text-xs text-muted">{t.detail.seasonLegend}</p>
            <SeasonBar months={specialty.seasonMonths} month={month} />
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
          <section className="space-y-3" aria-labelledby="history-title">
            <h4 id="history-title" className="flex items-center gap-2 text-sm font-semibold">
              <Landmark size={16} aria-hidden="true" />
              {t.detail.history}
            </h4>
            <p className="font-serif text-lg leading-relaxed">{specialty.history}</p>
          </section>
          <section className="space-y-3" aria-labelledby="nutrient-title">
            <h4 id="nutrient-title" className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={16} aria-hidden="true" />
              {t.detail.nutrients}
            </h4>
            <NutrientList items={specialty.nutrients} />
            <p className="text-[11px] text-muted">{t.detail.nutrientNote}</p>
          </section>
        </div>
      </div>

      {/* 가공 특산품 */}
      <section className="space-y-5" aria-labelledby="products-title">
        <div className="flex items-baseline justify-between border-b border-line pb-2">
          <h4 id="products-title" className="font-serif text-2xl">
            {t.detail.productsTitle(shortName(specialty.name))}
          </h4>
          <span className="text-sm text-muted">{t.detail.count(specialty.products.length)}</span>
        </div>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {specialty.products.map((p) => (
            <li key={p.id} className="space-y-3">
              <ProductPhoto productId={p.id} category={specialty.category} />
              <p className="font-serif text-xl">{p.name}</p>
              <p className="text-sm leading-relaxed">{p.description}</p>
              <p className="border-l-2 border-line pl-3 text-sm leading-relaxed text-muted">{p.history}</p>
              <NutrientList items={p.nutrients} compact />
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* 체험 */}
        <section className="space-y-4" aria-labelledby="exp-title">
          <h4 id="exp-title" className="border-b border-line pb-2 font-serif text-2xl">
            {t.detail.experience}
          </h4>
          {specialty.experiences.length === 0 ? (
            <p className="text-sm text-muted">{t.detail.noExperience}</p>
          ) : (
            <ul className="divide-y divide-line">
              {specialty.experiences.map((e) => (
                <li key={e.name} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto] sm:gap-6">
                  <div>
                    <p className="font-serif text-lg">{e.name}</p>
                    <p className="text-sm text-muted">{e.description}</p>
                  </div>
                  <div className="text-sm text-muted sm:text-right">
                    <p>{t.detail.price(formatWon(e.price, lang))}</p>
                    <p className="flex items-center gap-1 sm:justify-end">
                      <Clock size={14} aria-hidden="true" />
                      {e.duration}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 만날 수 있는 곳 */}
        <section className="space-y-4" aria-labelledby="where-title">
          <h4 id="where-title" className="border-b border-line pb-2 font-serif text-2xl">
            {t.detail.places}
          </h4>
          {places.length === 0 ? (
            <p className="text-sm text-muted">{t.detail.noPlaces}</p>
          ) : (
            <ul className="divide-y divide-line">
              {places.map((pl) => (
                <li key={pl.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPlace(pl.id)}
                    className="flex w-full items-start gap-3 py-3 text-left hover:text-primary"
                  >
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-pill ${PIN[pl.kind].bg}`} aria-hidden="true" />
                    <span className="flex-1">
                      <span className="block font-serif text-lg">{pl.name}</span>
                      <span className="block text-xs text-muted">
                        {t.kinds[pl.kind]} · {pl.area}
                      </span>
                    </span>
                    <MapPin size={16} className="mt-1 text-muted" aria-label={t.detail.viewOnMap} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted">{t.detail.pinNote}</p>
        </section>
      </div>
    </article>
  );
}
