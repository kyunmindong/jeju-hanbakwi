// 모든 특산물: 분류별 묶음과 개수. 지도를 거치지 않고 바로 고를 수 있게 합니다.
import { SeasonTag } from "./SeasonTag";
import { countByCategory } from "@/lib/guide";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = { regions: Region[]; month: number; onSelectSpecialty: (id: string) => void };

export function AllSpecialties({ regions, month, onSelectSpecialty }: Props) {
  const all = regions.flatMap((region) => region.specialties.map((specialty) => ({ region, specialty })));
  const total = all.length;
  const { t } = useLang();

  return (
    <section id="all" className="scroll-mt-28 md:scroll-mt-16 space-y-8" aria-labelledby="all-title">
      <div className="flex items-baseline justify-between border-b border-ink pb-3">
        <h2 id="all-title" className="font-serif text-3xl">
          {t.all.title}
        </h2>
        <span className="text-sm text-muted">{t.all.count(total)}</span>
      </div>
      <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        {countByCategory(regions).map(({ category, count }) => (
          // min-w-0: 한 줄 칸(휴대폰)에서 긴 이름이 칸을 화면보다 0.x px 넓히지 않게 합니다.
          <div key={category} className="min-w-0">
            <h3 className="flex items-baseline justify-between border-b border-line pb-2 text-sm font-semibold">
              {t.categories[category]}
              <span className="font-normal text-muted">{count}</span>
            </h3>
            <ul>
              {all
                .filter((x) => x.specialty.category === category)
                .map(({ region, specialty }) => (
                  <li key={specialty.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSpecialty(specialty.id)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:text-primary"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg [overflow-wrap:anywhere]">{specialty.name}</span>
                        <SeasonTag months={specialty.seasonMonths} month={month} />
                      </span>
                      <span className="text-xs text-muted">{region.name}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
