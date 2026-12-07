// 자료의 최신성 표시: "자료 기준일 · 확인한 곳" 한 줄, 또는 눈에 띄는 "바뀔 수 있어요" 안내 상자.
import { CalendarCheck, ExternalLink, Info } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { asOfLabel, FRESH_TEXT } from "@/lib/freshText";
import { safeHref } from "@/lib/safeUrl";

/** 기준일 · 확인한 곳 한 줄 */
export function AsOf({ date, sourceUrl }: { date: string | null | undefined; sourceUrl?: string }) {
  const { lang, t } = useLang();
  const f = FRESH_TEXT[lang];
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
      <CalendarCheck size={12} aria-hidden="true" />
      <span>{asOfLabel(f, date)}</span>
      {sourceUrl && (
        <a href={safeHref(sourceUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline hover:text-primary">
          {f.source}
          <ExternalLink size={10} aria-hidden="true" />
          <span className="sr-only">({t.place.newTab})</span>
        </a>
      )}
    </p>
  );
}

/** "해마다 바뀔 수 있어요" 같은 안내를 아이콘과 함께 눈에 띄게 */
export function ChangeNote({ kind }: { kind: "place" | "experience" | "season" | "festival" }) {
  const { lang } = useLang();
  return (
    <p role="note" className="flex items-start gap-2 rounded-card border border-cat-fruit/40 bg-cat-fruit/10 px-3 py-2 text-xs leading-relaxed text-ink">
      <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-cat-fruit" />
      <span>{FRESH_TEXT[lang][kind]}</span>
    </p>
  );
}
