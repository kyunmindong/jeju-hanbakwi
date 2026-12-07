"use client";

// 사이트 검색: 특산물 · 만날 곳 · 축제를 한 칸에서 찾고, 고르면 지도 탭의 그 자리(상세 · 장소 · 지역)로 옮겨 줍니다.
// 찾는 계산은 lib/search.ts, 문구는 lib/searchText.ts.
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLang } from "@/hooks/useLang";
import type { FestivalEvent } from "@/lib/events";
import type { Place } from "@/lib/places";
import { searchAll, type SearchHit } from "@/lib/search";
import { SEARCH_TEXT } from "@/lib/searchText";
import type { Region } from "@/lib/specialties";

type Props = {
  regions: Region[];
  places: Place[];
  events: FestivalEvent[];
  onSelectSpecialty: (id: string) => void;
  onSelectPlace: (id: string) => void;
  onSelectEvent: (regionId: string, placeId: string | null) => void;
};

export function SiteSearch({ regions, places, events, onSelectSpecialty, onSelectPlace, onSelectEvent }: Props) {
  const { lang, t } = useLang();
  const s = SEARCH_TEXT[lang];
  const [q, setQ] = useState("");
  const result = useMemo(() => searchAll(q, { regions, places, events }, t), [q, regions, places, events, t]);
  const total = result.specialties.length + result.places.length + result.events.length;
  const asked = q.trim();

  // 고르면 검색을 닫고 그 자리로
  const pick = (go: () => void) => () => {
    setQ("");
    go();
  };

  return (
    <div className="relative" role="search">
      <label className="relative block">
        <span className="sr-only">{s.label}</span>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
          placeholder={`${s.label} — ${s.placeholder}`}
          className="w-full rounded-pill border border-line bg-surface py-3 pl-11 pr-11 text-sm focus:border-primary"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label={s.clear} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-pill p-1 text-muted hover:text-ink">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </label>

      {asked && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-card border border-line bg-surface p-4 shadow-lg">
          <p role="status" className="sr-only">
            {s.count(total)}
          </p>
          {total === 0 ? (
            <p className="text-sm text-muted">{s.none(asked)}</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              <Group title={s.specialties} hits={result.specialties} onPick={(h) => pick(() => onSelectSpecialty(h.id))} />
              <Group title={s.places} hits={result.places} onPick={(h) => pick(() => onSelectPlace(h.id))} />
              <Group
                title={s.events}
                hits={result.events}
                onPick={(h) => {
                  const ev = result.events.find((e) => e.id === h.id);
                  return pick(() => ev && onSelectEvent(ev.regionId, ev.placeId));
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ title, hits, onPick }: { title: string; hits: SearchHit[]; onPick: (h: SearchHit) => () => void }) {
  if (hits.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{title}</h3>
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
    </section>
  );
}
