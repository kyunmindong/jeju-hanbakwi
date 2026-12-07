"use client";

// 사이트 검색: 특산물 · 만날 곳 · 축제를 한 칸에서 찾고, 고르면 지도 탭의 그 자리(상세 · 장소 · 지역)로 옮겨 줍니다.
// 아래 거르기(이번 달 제철 · 지역 · 장소 종류)로 좁힐 수 있고, 검색어 없이 거르기만 해도 목록이 나옵니다.
// 결과는 종류별로 나눠 보여 주고, 위 버튼(전체 · 특산물 n · 만날 곳 n · 축제 n)으로 한 종류만 볼 수 있습니다.
// 찾는 계산은 lib/search.ts, 문구는 lib/searchText.ts.
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLang } from "@/hooks/useLang";
import type { FestivalEvent } from "@/lib/events";
import { PLACE_KINDS, type Place, type PlaceKind } from "@/lib/places";
import { hasFilters, NO_FILTERS, searchAll, type SearchFilters, type SearchHit } from "@/lib/search";
import { SEARCH_TEXT } from "@/lib/searchText";
import type { Region } from "@/lib/specialties";

type Props = {
  regions: Region[];
  places: Place[];
  events: FestivalEvent[];
  /** 이번 달(거르기 "n월 제철"에 씀) */
  month: number;
  onSelectSpecialty: (id: string) => void;
  onSelectPlace: (id: string) => void;
  onSelectEvent: (regionId: string, placeId: string | null) => void;
};

type Group = "all" | "specialties" | "places" | "events";
/** 전체 보기에서 묶음마다 처음 보여 줄 수 */
const PREVIEW = 6;

export function SiteSearch({ regions, places, events, month, onSelectSpecialty, onSelectPlace, onSelectEvent }: Props) {
  const { lang, t } = useLang();
  const s = SEARCH_TEXT[lang];
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(NO_FILTERS);
  const [group, setGroup] = useState<Group>("all");
  // 한 종류만 볼 때는 다 보여 주고, 전체 보기에서는 묶음마다 PREVIEW 개
  const result = useMemo(() => searchAll(q, { regions, places, events }, t, 100, filters), [q, regions, places, events, t, filters]);
  const total = result.totals.specialties + result.totals.places + result.totals.events;
  const asked = q.trim();
  const filtered = hasFilters(filters);
  const open = asked !== "" || filtered;

  const set = (patch: Partial<SearchFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const reset = () => {
    setQ("");
    setFilters(NO_FILTERS);
    setGroup("all");
  };
  // 고르면 검색을 닫고 그 자리로
  const pick = (go: () => void) => () => {
    reset();
    go();
  };

  const select = "rounded-pill border border-line bg-surface px-3 py-1.5 text-sm hover:border-primary";
  const tabs: { id: Group; label: string; n: number }[] = [
    { id: "all", label: s.all, n: total },
    { id: "specialties", label: s.specialties, n: result.totals.specialties },
    { id: "places", label: s.places, n: result.totals.places },
    { id: "events", label: s.events, n: result.totals.events },
  ];
  const show = (g: Exclude<Group, "all">) => group === "all" || group === g;
  const limit = group === "all" ? PREVIEW : 100;

  return (
    <div className="relative space-y-2" role="search">
      <label className="relative block">
        <span className="sr-only">{s.label}</span>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && reset()}
          placeholder={`${s.label} — ${s.placeholder}`}
          className="w-full rounded-pill border border-line bg-surface py-3 pl-11 pr-11 text-sm focus:border-primary"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label={s.clear} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-pill p-1 text-muted hover:text-ink">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </label>

      {/* 거르기: 이번 달 제철 · 지역 · 장소 종류 */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={s.filters}>
        <SlidersHorizontal size={14} aria-hidden="true" className="text-muted" />
        <button
          type="button"
          aria-pressed={filters.month !== null}
          onClick={() => set({ month: filters.month === null ? month : null })}
          className={`rounded-pill border px-3 py-1.5 text-sm ${filters.month !== null ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-primary"}`}
        >
          {s.inSeason(month)}
        </button>
        <label>
          <span className="sr-only">{s.allRegions}</span>
          <select className={select} value={filters.regionId ?? ""} onChange={(e) => set({ regionId: e.target.value || null })}>
            <option value="">{s.allRegions}</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{s.allKinds}</span>
          <select className={select} value={filters.kind ?? ""} onChange={(e) => set({ kind: (e.target.value || null) as PlaceKind | null })}>
            <option value="">{s.allKinds}</option>
            {PLACE_KINDS.map((k) => (
              <option key={k} value={k}>
                {t.kinds[k]}
              </option>
            ))}
          </select>
        </label>
        {(filtered || asked) && (
          <button type="button" onClick={reset} className="text-sm text-muted underline hover:text-primary">
            {s.reset}
          </button>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-card border border-line bg-surface p-4 shadow-lg">
          <p role="status" className="sr-only">
            {s.count(total)}
          </p>
          {total === 0 ? (
            <p className="text-sm text-muted">{asked ? s.none(asked) : s.noneFiltered}</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label={s.label}>
                {tabs.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    aria-pressed={group === tb.id}
                    disabled={tb.n === 0}
                    onClick={() => setGroup(tb.id)}
                    className={`rounded-pill border px-3 py-1 text-xs disabled:opacity-40 ${group === tb.id ? "border-ink bg-ink text-white" : "border-line hover:border-primary"}`}
                  >
                    {tb.label} {tb.n}
                  </button>
                ))}
              </div>
              <div className={`grid gap-5 ${group === "all" ? "md:grid-cols-3" : ""}`}>
                {show("specialties") && (
                  <Results title={s.specialties} hits={result.specialties.slice(0, limit)} total={result.totals.specialties} more={s.more} onMore={() => setGroup("specialties")} onPick={(h) => pick(() => onSelectSpecialty(h.id))} />
                )}
                {show("places") && (
                  <Results title={s.places} hits={result.places.slice(0, limit)} total={result.totals.places} more={s.more} onMore={() => setGroup("places")} onPick={(h) => pick(() => onSelectPlace(h.id))} />
                )}
                {show("events") && (
                  <Results
                    title={s.events}
                    hits={result.events.slice(0, limit)}
                    total={result.totals.events}
                    more={s.more}
                    onMore={() => setGroup("events")}
                    onPick={(h) => {
                      const ev = result.events.find((e) => e.id === h.id);
                      return pick(() => ev && onSelectEvent(ev.regionId, ev.placeId));
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type ResultsProps = { title: string; hits: SearchHit[]; total: number; more: (n: number) => string; onMore: () => void; onPick: (h: SearchHit) => () => void };

function Results({ title, hits, total, more, onMore, onPick }: ResultsProps) {
  if (hits.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
        {title} <span className="normal-case">{total}</span>
      </h3>
      <ul>
        {hits.map((h) => (
          <li key={h.id}>
            <button type="button" onClick={onPick(h)} className="w-full rounded-card px-2 py-1.5 text-left hover:bg-sand/40">
              <span className="block text-sm">{h.name}</span>
              <span className="block truncate text-xs text-muted">{h.sub}</span>
            </button>
          </li>
        ))}
      </ul>
      {total > hits.length && (
        <button type="button" onClick={onMore} className="mt-1 px-2 text-xs text-primary underline">
          {more(total - hits.length)}
        </button>
      )}
    </section>
  );
}
