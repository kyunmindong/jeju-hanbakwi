"use client";

// "이달의 제철" 어두운 띠. 6개씩 보이고 '더 보기'(ListMore)로 늘립니다. 이번 달에 나는 특산물을 보여 주고, 누르면 상세로 갑니다.
import { ListMore } from "./ListMore";
import { SeasonTag } from "./SeasonTag";
import { usePaged } from "@/hooks/usePaged";
import { inSeason } from "@/lib/guide";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";
import { FRESH_TEXT } from "@/lib/freshText";

/** thisMonth: 오늘의 달. month 가 그와 다르면(안내자가 다른 달을 고름) "지금이 제철" 대신 그 달 제목과 "이번 달로 돌아가기"를 보여 줍니다. */
type Props = { regions: Region[]; month: number; onSelectSpecialty: (id: string) => void; thisMonth?: number; onBackToNow?: () => void };

export function SeasonBand({ regions, month, onSelectSpecialty, thisMonth = month, onBackToNow }: Props) {
  const items = inSeason(regions, month);
  const { lang, t } = useLang();
  const paged = usePaged(items, 6, `${lang}|${month}`);

  return (
    <section id="season" className="-mx-4 md:mx-0 scroll-mt-28 xl:scroll-mt-16 bg-basalt px-4 py-14 text-sand md:rounded-card md:px-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs uppercase tracking-widest text-season-tint">{t.season.monthOf(month)}</p>
          <h2 className="font-serif text-3xl">{month === thisMonth ? t.season.title : t.season.pickedTitle(month)}</h2>
          <p className="text-sm text-sand/70">{month === thisMonth ? t.season.body : t.season.pickedBody}</p>
          <p className="text-xs text-sand/60">{FRESH_TEXT[lang].season}</p>
          {month !== thisMonth && onBackToNow && (
            <button type="button" onClick={onBackToNow} className="border-b border-sand/60 text-sm hover:border-cat-fruit hover:text-cat-fruit">
              {t.season.backToNow}
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-sand/70 lg:col-span-8">{t.season.none}</p>
        ) : (
          <div className="lg:col-span-8">
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {paged.items.map(({ region, specialty }) => (
              <li key={specialty.id} className="border-b border-sand/20">
                <button
                  type="button"
                  onClick={() => onSelectSpecialty(specialty.id)}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left hover:text-season-tint"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl">{specialty.name}</span>
                    <SeasonTag months={specialty.seasonMonths} month={thisMonth} tone="dark" />
                  </span>
                  <span className="text-xs text-sand/60">{region.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <ListMore shown={paged.shown} total={paged.total} size={paged.size} onMore={paged.more} tone="dark" />
          </div>
        )}
      </div>
    </section>
  );
}
