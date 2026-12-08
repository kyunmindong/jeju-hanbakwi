// 특산물 상세: 사진(맛·느낌) · 소개 다음에 배우는 순서대로 다섯 단계를 보여 줍니다.
// ① 어디서 날까(지역 · 제철) → ② 왜 거기서 날까(지역의 자연환경) → ③ 어떻게 써 왔을까(제주의 생활과 역사)
// → ④ 요즘은 어떻게 즐길까(음식 · 가공 특산품) → ⑤ 더 알아보기(체험 · 직접 만나 보는 곳 · 성분 참고).
// 단계 제목은 첫 화면의 "이렇게 배워요"와 같은 차례이되, 특산물 종류에 맞춰 물음을 바꿉니다(기르는 것 · 잡는 것 · 가축 · 음식).
// 데이터가 없는 단계는 지어내지 않고 "정보 준비 중"으로 둡니다. 판매 화면이 아니라 주문·담기 기능은 없습니다.
import { Clock, MapPin, X } from "lucide-react";
import type { ReactNode } from "react";
import { ProductPhoto } from "./ProductPhoto";
import { EnvironmentList } from "./RegionLife";
import { PIN } from "./placeStyle";
import { AsOf, ChangeNote } from "./Freshness";
import { SeasonBar, SeasonTag } from "./SeasonTag";
import { SpecialtyPhoto } from "./SpecialtyPhoto";
import { environmentFor } from "@/lib/guide";
import { priceText, shortName, stepGroupOf } from "@/lib/i18n";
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

/** 단계 번호 테두리 색: 어디서 · 왜(자연) = 밭담 이끼, 어떻게 써 왔나(전통) = 갈옷 감물, 요즘 = 이번 달 계절색.
 *  작은 숫자는 대비를 지키려고 먹색 그대로 둡니다. */
const STEP_TONE: Record<number, string> = { 1: "border-moss", 2: "border-moss", 3: "border-gam", 4: "border-season" };

/** 배우는 단계 하나: 번호 · 질문 제목 · 내용. 화면 읽기 프로그램도 "1 어디서 날까" 처럼 차례를 읽습니다. */
function Step({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  const id = `step-${n}-title`;
  return (
    <li>
      <section className="space-y-5" aria-labelledby={id}>
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
          <h4 id={id} className="flex scroll-mt-28 items-baseline gap-3 font-serif text-2xl xl:scroll-mt-20">
            <span className={`flex h-7 w-7 shrink-0 translate-y-[-2px] items-center justify-center self-center rounded-pill border-2 font-sans text-sm font-semibold ${STEP_TONE[n] ?? "border-ink"}`}>
              {n}
            </span>
            {title}
          </h4>
          {aside}
        </div>
        {children}
      </section>
    </li>
  );
}

function Pending() {
  const { t } = useLang();
  return <p className="text-sm text-muted">{t.detail.pending}</p>;
}

export function SpecialtyDetail({ region, specialty, places, month, onSelectPlace, onClose }: Props) {
  const { lang, t } = useLang();
  const [where, why, use, today] = t.detail.steps[stepGroupOf(specialty.category, specialty.id)];
  const { linked: envLinked, others: envOthers } = environmentFor(region, specialty.id);
  return (
    <article className="space-y-12 border-t border-line pt-10" aria-labelledby="specialty-title">
      <SpecialtyPhoto specialty={specialty} />

      <header className="max-w-3xl space-y-4">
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
        <p className="text-lg leading-relaxed">{specialty.story}</p>
      </header>

      <ol className="space-y-14">
        <Step n={1} title={where}>
          <dl className="grid gap-8 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="text-xs text-muted">{t.detail.whereLabel}</dt>
              <dd className="font-serif text-2xl">
                {region.name} <span className="text-base text-muted">· {region.city}</span>
              </dd>
              <dd className="text-sm leading-relaxed text-muted">{region.summary}</dd>
            </div>
            <div className="space-y-2">
              <dt className="text-xs text-muted">{t.detail.seasonLegend}</dt>
              <dd>
                <SeasonBar months={specialty.seasonMonths} month={month} />
              </dd>
              <dd>
                <ChangeNote kind="season" />
              </dd>
            </div>
          </dl>
        </Step>

        <Step n={2} title={why}>
          {region.environment.length === 0 ? (
            <Pending />
          ) : (
            <div className="max-w-3xl space-y-3">
              {/* 이 특산물을 직접 말하는 환경 글을 먼저, 지역의 나머지 글은 접어 둠(지역 설명을 그대로 되풀이하지 않게) */}
              {envLinked.length > 0 ? (
                <>
                  <EnvironmentList items={envLinked} />
                  {envOthers.length > 0 && (
                    <details className="group text-sm">
                      <summary className="cursor-pointer text-xs text-muted hover:text-primary">{t.detail.whyMore(region.name)}</summary>
                      <div className="mt-3 opacity-80">
                        <EnvironmentList items={envOthers} />
                      </div>
                    </details>
                  )}
                </>
              ) : (
                <>
                  <EnvironmentList items={region.environment} />
                  <p className="text-[11px] text-muted">{t.detail.whyNote(region.name)}</p>
                </>
              )}
            </div>
          )}
        </Step>

        <Step n={3} title={use}>
          {specialty.history.trim() === "" ? <Pending /> : <p className="max-w-3xl font-serif text-lg leading-relaxed">{specialty.history}</p>}
        </Step>

        <Step n={4} title={today}>
          <p className="text-sm text-muted">{t.detail.productsTitle(shortName(specialty.name), specialty.products.length)}</p>
          {specialty.products.length === 0 ? (
            <Pending />
          ) : (
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {specialty.products.map((p) => (
                <li key={p.id} className="space-y-3">
                  <ProductPhoto productId={p.id} category={specialty.category} />
                  <p className="font-serif text-xl">{p.name}</p>
                  <p className="text-sm leading-relaxed">{p.description}</p>
                  <p className="border-l-2 border-gam/50 pl-3 text-sm leading-relaxed text-muted">{p.history}</p>
                </li>
              ))}
            </ul>
          )}
        </Step>

        <Step n={5} title={t.detail.more}>
          <div className="grid gap-10 lg:grid-cols-2">
            {/* 체험 */}
            <section className="space-y-4" aria-labelledby="exp-title">
              <h5 id="exp-title" className="font-serif text-xl">
                {t.detail.experience}
              </h5>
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
                        <p>{priceText(e.price, lang)}</p>
                        <p className="flex items-center gap-1 sm:justify-end">
                          <Clock size={14} aria-hidden="true" />
                          {e.duration}
                        </p>
                        <div className="sm:flex sm:justify-end">
                          <AsOf date={e.checked_on} sourceUrl={e.source_url} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {specialty.experiences.length > 0 && <ChangeNote kind="experience" />}
            </section>

            {/* 직접 만나 보는 곳: 배운 재료를 실제로 보고 맛보는 방법 */}
            <section className="space-y-4" aria-labelledby="where-title">
              <h5 id="where-title" className="scroll-mt-28 font-serif text-xl xl:scroll-mt-20">
                {t.detail.places}
              </h5>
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

          <a href="#quiz" className="inline-block border-b border-ink pb-0.5 text-sm hover:border-primary hover:text-primary">
            {t.detail.quizLink}
          </a>

          {/* 성분은 배우는 흐름의 중심이 아니라 참고 정보라, 접어 두고 "치료 효과가 아님" 안내를 함께 둡니다. */}
          <details className="group max-w-3xl border-t border-line pt-4">
            <summary className="cursor-pointer text-sm font-semibold hover:text-primary">{t.detail.nutrientsMore}</summary>
            <div className="mt-4 space-y-5">
              <div className="space-y-2">
                <p className="text-xs text-muted">{t.detail.nutrients}</p>
                <NutrientList items={specialty.nutrients} />
              </div>
              {specialty.products
                .filter((p) => p.nutrients.length > 0)
                .map((p) => (
                  <div key={p.id} className="space-y-1">
                    <p className="text-xs text-muted">{p.name}</p>
                    <NutrientList items={p.nutrients} compact />
                  </div>
                ))}
              <p className="text-[11px] text-muted">{t.detail.nutrientNote}</p>
            </div>
          </details>
        </Step>
      </ol>
    </article>
  );
}
