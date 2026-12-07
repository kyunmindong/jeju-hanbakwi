// 축제 달력: 열두 달 중 하나를 고르면 그 달의 특산물 축제와, 그 달이 제철인 특산물의 체험을 보여 줍니다.
// 축제마다 날짜 · 장소 · 주제 특산물 · 체험 여부 · 공식 링크 · 확인한 날을 함께 적고,
// 주제 특산물은 상세로, "지도에서 보기"는 지도의 지역(과 장소 핀)으로 이어집니다.
// 축제는 4개씩, 체험은 6개씩 보이고 '더 보기'(ListMore)로 늘립니다.
import { ChangeNote } from "./Freshness";
import { asOfLabel, FRESH_TEXT } from "@/lib/freshText";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import { useEvents } from "@/hooks/useEvents";
import { usePaged } from "@/hooks/usePaged";
import { ListMore } from "./ListMore";
import { useLang } from "@/hooks/useLang";
import type { FestivalEvent } from "@/lib/events";
import { priceText } from "@/lib/i18n";
import type { Region } from "@/lib/specialties";
import { eventCountsByMonth, eventsInMonth, experiencesInMonth, isPast, nextFestivalMonth, parseDay } from "@/lib/travel";
import { safeHref } from "@/lib/safeUrl";

type Props = {
  regions: Region[];
  today: Date;
  onSelectSpecialty: (id: string) => void;
  onShowOnMap: (regionId: string, placeId: string | null) => void;
};

export function FestivalCalendar({ regions, today, onSelectSpecialty, onShowOnMap }: Props) {
  const { lang, t } = useLang();
  const cal = useEvents(lang, today.getMonth() + 1);
  const counts = eventCountsByMonth(cal.events);
  const festivals = eventsInMonth(cal.events, cal.month);
  const experiences = experiencesInMonth(regions, cal.month);
  const next = festivals.length === 0 ? nextFestivalMonth(counts, cal.month) : null;
  const festivalPage = usePaged(festivals, 4, `${lang}|${cal.month}`);
  const experiencePage = usePaged(experiences, 6, `${lang}|${cal.month}`);

  return (
    <section id="calendar" className="scroll-mt-28 xl:scroll-mt-16 space-y-6" aria-labelledby="calendar-title">
      <div className="space-y-2 border-b border-ink pb-3">
        <h2 id="calendar-title" className="font-serif text-3xl">
          {t.calendar.title}
        </h2>
        <p className="text-sm text-muted">{t.calendar.body}</p>
      </div>

      {/* 열두 달. 축제가 있는 달은 점 개수로 표시합니다. 휴대폰에서는 옆으로 밀어 봅니다. */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-12 sm:px-0" role="group" aria-label={t.calendar.monthsAria}>
        {counts.map((n, i) => {
          const m = i + 1;
          const active = m === cal.month;
          return (
            <button
              key={m}
              type="button"
              onClick={() => cal.setMonth(m)}
              aria-pressed={active}
              // relative: 안의 sr-only(절대 위치) 글이 옆으로 미는 줄 밖으로 빠져 화면을 넓히지 않게 이 버튼 안에 묶습니다.
              className={`relative flex min-w-14 shrink-0 flex-col items-center gap-1 rounded-card border px-2 py-2 text-sm transition-colors ${
                active ? "border-basalt bg-basalt text-sand" : "border-line bg-surface hover:border-primary"
              }`}
            >
              {t.season.month(m)}
              <span className="flex h-1.5 gap-0.5" aria-hidden="true">
                {Array.from({ length: n }, (_, k) => (
                  <span key={k} className={`h-1.5 w-1.5 rounded-pill ${active ? "bg-cat-fruit" : "bg-primary"}`} />
                ))}
              </span>
              {n > 0 && <span className="sr-only">{t.calendar.count(n)}</span>}
            </button>
          );
        })}
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h3 className="font-serif text-2xl">{t.calendar.festivals(cal.month)}</h3>
          <ChangeNote kind="festival" />
          {cal.status === "loading" && <p className="text-sm text-muted" role="status">{t.load.wait}</p>}
          {cal.status === "error" && (
            <div className="space-y-2 rounded-card border border-line bg-surface p-4" role="alert">
              <p className="text-sm">{t.load.errorTitle}</p>
              <button type="button" onClick={cal.retry} className="rounded-pill bg-primary px-4 py-1.5 text-sm text-white hover:bg-primary-dark">
                {t.load.retry}
              </button>
            </div>
          )}
          {cal.status === "ready" && festivals.length === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-muted">{t.calendar.none}</p>
              {/* 빈 달에서 멈추지 않게, 다음으로 축제가 있는 달로 바로 옮겨 가는 버튼 */}
              {next !== null && (
                <button
                  type="button"
                  onClick={() => cal.setMonth(next)}
                  className="rounded-pill border border-line bg-surface px-4 py-1.5 text-sm hover:border-primary hover:text-primary"
                >
                  {t.calendar.nextFestival(next)} →
                </button>
              )}
            </div>
          )}
          {festivalPage.items.map((e) => (
            <FestivalCard key={e.id} event={e} regions={regions} today={today} onSelectSpecialty={onSelectSpecialty} onShowOnMap={onShowOnMap} />
          ))}
          <ListMore shown={festivalPage.shown} total={festivalPage.total} size={festivalPage.size} onMore={festivalPage.more} />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h3 className="font-serif text-2xl">{t.calendar.experiences}</h3>
          {experiences.length > 0 && <ChangeNote kind="experience" />}
          {experiences.length === 0 ? (
            <p className="text-sm text-muted">{t.calendar.noExperiences}</p>
          ) : (
            <>
            <ul className="divide-y divide-line border-y border-line">
              {experiencePage.items.map(({ region, specialty, experience }) => (
                <li key={specialty.id + experience.name}>
                  <button type="button" onClick={() => onSelectSpecialty(specialty.id)} className="w-full space-y-1 py-3 text-left hover:text-primary">
                    <span className="block font-semibold">{experience.name}</span>
                    <span className="block text-xs text-muted">
                      {specialty.name} · {region.name} · {experience.duration} · {priceText(experience.price, lang)}
                    </span>
                    <span className="block text-xs text-muted">{asOfLabel(FRESH_TEXT[lang], experience.checked_on)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <ListMore shown={experiencePage.shown} total={experiencePage.total} size={experiencePage.size} onMore={experiencePage.more} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

type CardProps = { event: FestivalEvent; regions: Region[]; today: Date } & Pick<Props, "onSelectSpecialty" | "onShowOnMap">;

function FestivalCard({ event: e, regions, today, onSelectSpecialty, onShowOnMap }: CardProps) {
  const { t } = useLang();
  const region = regions.find((r) => r.id === e.regionId);
  const themes = regions.flatMap((r) => r.specialties).filter((s) => e.specialtyIds.includes(s.id));
  const start = parseDay(e.lastStart);
  const end = parseDay(e.lastEnd);
  const year = (start ?? end)?.getFullYear();
  const dates = [start, end].filter((d): d is Date => d !== null).map(t.formatDay).join(" – ");
  const link = "inline-flex items-center gap-1 underline-offset-2 hover:underline";

  return (
    <article className="space-y-3 rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="font-serif text-xl">{e.name}</h4>
        <span className={`rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${e.hasExperience ? "bg-secondary text-white" : "border border-line text-muted"}`}>
          {e.hasExperience ? t.calendar.experienceYes : t.calendar.experienceNo}
        </span>
      </div>

      <dl className="grid gap-1 text-sm">
        <div className="flex gap-2">
          <dt className="sr-only">{t.calendar.usually}</dt>
          <dd className="flex items-start gap-1">
            <CalendarDays size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
            <span>
              {dates ? `${t.calendar.lastDates}: ${year} · ${dates}` : t.calendar.noDates}
              <span className="block text-xs text-muted">{e.schedule}</span>
            </span>
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="sr-only">{t.calendar.venue}</dt>
          <dd className="flex items-start gap-1">
            <MapPin size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
            <span>
              {e.venue}
              {region && <span className="text-muted"> · {region.name}</span>}
            </span>
          </dd>
        </div>
      </dl>
      {isPast(e, today) && <p className="text-xs text-primary">{t.calendar.past}</p>}

      <p className="text-sm leading-relaxed text-muted">{e.summary}</p>
      {e.experience && <p className="bg-sand p-3 text-sm">{e.experience}</p>}

      {themes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs text-muted">{t.calendar.themes}</span>
          {themes.map((s) => (
            <button key={s.id} type="button" onClick={() => onSelectSpecialty(s.id)} className="rounded-pill border border-line px-3 py-1 hover:border-primary hover:text-primary">
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-xs">
        {e.officialUrl && (
          <a href={safeHref(e.officialUrl)} target="_blank" rel="noopener noreferrer" className={`${link} font-semibold text-primary`}>
            {t.calendar.official}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
        {e.sourceUrl && (
          <a href={safeHref(e.sourceUrl)} target="_blank" rel="noopener noreferrer" className={`${link} text-secondary`}>
            {t.calendar.source}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
        {region && (
          <button type="button" onClick={() => onShowOnMap(e.regionId, e.placeId)} className={`${link} text-ink`}>
            <MapPin size={12} aria-hidden="true" />
            {t.calendar.showOnMap}
          </button>
        )}
        <span className="ml-auto text-muted">{t.calendar.checked(e.checkedOn)}</span>
      </div>
    </article>
  );
}
