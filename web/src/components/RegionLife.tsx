// 지역 설명 아래: 특산물이 이 지역에서 잘 자라는 까닭(바람 · 흙 · 바다 · 지형 · 햇볕 · 물)과 생활 이야기.
// 까닭의 종류마다 그림을 붙여, 글을 다 읽지 않아도 "이 동네는 바람과 흙" 처럼 한눈에 보이게 합니다.
import { Droplets, Layers, Mountain, Sun, Waves, Wind, type LucideIcon } from "lucide-react";
import type { EnvFactor } from "@/lib/regionStories";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

const FACTOR_ICON: Record<EnvFactor, LucideIcon> = { 바람: Wind, 흙: Layers, 바다: Waves, 지형: Mountain, 햇볕: Sun, 물: Droplets };

/** 자연환경 목록. 지역 설명과 특산물 상세의 "왜 거기서 날까" 단계가 함께 씁니다. */
export function EnvironmentList({ items }: { items: Region["environment"] }) {
  const { t } = useLang();
  return (
    <ul className="space-y-3">
      {items.map((e) => {
        const Icon = FACTOR_ICON[e.factor] ?? Layers;
        return (
          <li key={e.factor + e.text} className="flex gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-sand text-secondary">
              <Icon size={16} aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed">
              <span className="mr-1 font-semibold text-secondary">{t.life.factors[e.factor] ?? e.factor}</span>
              {e.text}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function RegionLife({ region }: { region: Region }) {
  const { t } = useLang();
  if (region.environment.length === 0 && region.stories.length === 0) return null;

  return (
    <div className="space-y-5">
      {region.environment.length > 0 && (
        <section aria-labelledby={`why-${region.id}`} className="space-y-3">
          <h4 id={`why-${region.id}`} className="font-serif text-xl">
            {t.life.why}
          </h4>
          <EnvironmentList items={region.environment} />
        </section>
      )}
      {region.stories.length > 0 && (
        <section aria-labelledby={`stories-${region.id}`} className="space-y-3">
          <h4 id={`stories-${region.id}`} className="font-serif text-xl">
            {t.life.stories}
          </h4>
          {region.stories.map((s) => (
            <article key={s.title} className="border-l-2 border-primary/40 pl-3">
              <p className="font-semibold">{s.title}</p>
              <p className="text-sm leading-relaxed text-muted">{s.text}</p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
