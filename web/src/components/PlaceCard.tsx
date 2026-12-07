// 지도에서 핀을 누르면 나오는 장소 안내. 여기서 만날 수 있는 특산물을 누르면 상세로 갑니다.
// 우리 지도는 그림이라, 정확한 자리는 "카카오맵에서 보기"로 카카오맵 검색을 새 창에 엽니다.
import { ExternalLink, MapPin, X } from "lucide-react";
import { AsOf, ChangeNote } from "./Freshness";
import { PlaceAccess } from "./PlaceAccess";
import { PIN } from "./placeStyle";
import type { Place } from "@/lib/places";
import type { Region } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";
import { safeHref } from "@/lib/safeUrl";

type Props = {
  place: Place;
  regions: Region[];
  today: Date;
  onSelectSpecialty: (id: string) => void;
  onClose: () => void;
};

export function PlaceCard({ place, regions, today, onSelectSpecialty, onClose }: Props) {
  const { t } = useLang();
  const specialties = regions.flatMap((r) => r.specialties).filter((s) => place.specialtyIds.includes(s.id));

  return (
    <div className="space-y-3 rounded-card border border-line bg-surface p-4" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className={`mt-1 h-3 w-3 shrink-0 rounded-pill ${PIN[place.kind].bg}`} aria-hidden="true" />
        <div className="flex-1">
          <p className={`text-xs font-semibold ${PIN[place.kind].text}`}>{t.kinds[place.kind]}</p>
          <p className="font-serif text-xl">{place.name}</p>
          <p className="flex items-center gap-1 text-xs text-muted">
            <MapPin size={12} aria-hidden="true" />
            {place.area}
          </p>
        </div>
        <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label={t.place.close}>
          <X size={18} />
        </button>
      </div>
      <p className="text-sm leading-relaxed">{place.description}</p>
      {place.mapUrl && (
        <a
          href={safeHref(place.mapUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="relative inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary"
        >
          <MapPin size={14} aria-hidden="true" />
          {t.place.kakaoMap}
          <ExternalLink size={12} aria-hidden="true" />
          <span className="sr-only">({t.place.newTab})</span>
        </a>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs text-muted">{t.place.specialties}</span>
        {specialties.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelectSpecialty(s.id)}
            className="rounded-pill border border-line px-3 py-1 hover:border-primary hover:text-primary"
          >
            {s.name}
          </button>
        ))}
      </div>
      <PlaceAccess access={place.access} today={today} />
      <AsOf date={place.checkedOn} sourceUrl={place.sourceUrl} />
      <ChangeNote kind="place" />
    </div>
  );
}
