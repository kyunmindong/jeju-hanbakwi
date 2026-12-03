// "이달의 제철" 어두운 띠. 이번 달에 나는 특산물을 보여 주고, 누르면 상세로 갑니다.
import { SeasonTag } from "./SeasonTag";
import { inSeason } from "@/lib/guide";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";

type Props = { regions: Region[]; month: number; onSelectSpecialty: (id: string) => void };

export function SeasonBand({ regions, month, onSelectSpecialty }: Props) {
  const items = inSeason(regions, month);
  const { t } = useLang();

  return (
    <section id="season" className="-mx-4 scroll-mt-28 xl:scroll-mt-16 bg-basalt px-4 py-14 text-sand md:rounded-card md:px-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs uppercase tracking-widest text-sand/60">{t.season.monthOf(month)}</p>
          <h2 className="font-serif text-3xl">{t.season.title}</h2>
          <p className="text-sm text-sand/70">{t.season.body}</p>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-sand/70 lg:col-span-8">{t.season.none}</p>
        ) : (
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
            {items.map(({ region, specialty }) => (
              <li key={specialty.id} className="border-b border-sand/20">
                <button
                  type="button"
                  onClick={() => onSelectSpecialty(specialty.id)}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left hover:text-cat-fruit"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl">{specialty.name}</span>
                    <SeasonTag months={specialty.seasonMonths} month={month} tone="dark" />
                  </span>
                  <span className="text-xs text-sand/60">{region.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
