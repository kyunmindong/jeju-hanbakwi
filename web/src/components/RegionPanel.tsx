// 지도 옆 설명: 고른 지역의 소개와 특산물 목록. 아직 고르지 않았으면 안내를 보여 줍니다.
import { ArrowRight } from "lucide-react";
import { RegionLife } from "./RegionLife";
import { SeasonTag } from "./SeasonTag";
import type { RegionFact } from "@/lib/guide";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = {
  region: Region | null;
  selectedSpecialtyId: string | null;
  onSelectSpecialty: (id: string) => void;
  month: number;
  facts: RegionFact[];
};

export function RegionPanel({ region, selectedSpecialtyId, onSelectSpecialty, month, facts }: Props) {
  const { t } = useLang();
  if (!region) {
    return (
      <div className="flex h-full flex-col justify-center gap-3 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
        <p className="text-xs uppercase tracking-widest text-muted">{t.region.guide}</p>
        <p className="font-serif text-2xl leading-snug">{t.region.pickPrompt}</p>
        <p className="text-sm text-muted">{t.region.pickBody}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-muted">{region.city}</p>
        <h3 className="font-serif text-3xl">{region.name}</h3>
        <p className="text-sm leading-relaxed text-muted">{region.summary}</p>
      </div>

      {/* 공공데이터로 본 숫자. 자료에 없는 지역(한라산 등)은 이 칸을 그리지 않습니다. */}
      {facts.length > 0 && (
        <section aria-label={t.region.publicData} className="space-y-2 bg-surface p-4">
          <p className="text-[11px] uppercase tracking-widest text-muted">{t.region.publicData}</p>
          <dl className="grid gap-4 sm:grid-cols-2">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs text-muted">{f.label}</dt>
                <dd className="font-serif text-2xl">{f.value}</dd>
                {f.note && <dd className="text-[11px] text-muted">{f.note}</dd>}
                <dd className="mt-1 text-[11px] leading-snug text-muted">{f.source}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[11px] text-muted">{t.region.source}</p>
        </section>
      )}

      <ul className="divide-y divide-line border-y border-line">
        {region.specialties.map((s) => {
          const selected = s.id === selectedSpecialtyId;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onSelectSpecialty(s.id)}
                aria-pressed={selected}
                className={`flex w-full items-center gap-3 py-4 text-left transition-colors hover:text-primary ${selected ? "text-primary" : ""}`}
              >
                <span className="flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-lg">{s.name}</span>
                    <SeasonTag months={s.seasonMonths} month={month} />
                  </span>
                  <span className="block text-xs text-muted">
                    {t.region.summary(t.categories[s.category], s.products.length, s.experiences.length > 0)}
                  </span>
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <RegionLife region={region} />
    </div>
  );
}
