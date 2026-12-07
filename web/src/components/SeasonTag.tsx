// 특산물 이름 옆에 붙이는 제철 표시. "제철 12월~3월" 처럼 언제부터 언제까지인지 적고,
// 지금이 제철이면 색을 채워 바로 눈에 띄게 합니다. 일 년 내내 나는 것은 "연중".
import { isInSeason } from "@/lib/guide";
import { formatSeasonIn } from "@/lib/i18n";
import { useLang } from "@/hooks/useLang";
import { SEASON_CLASS, seasonOf } from "@/lib/season";

type Props = { months: number[]; month: number; tone?: "light" | "dark" };

export function SeasonTag({ months, month, tone = "light" }: Props) {
  const { lang, t } = useLang();
  // 일 년 내내 나는 것(오메기떡 · 흑돼지 등)은 "제철"이 아니라 "연중"으로, 강조하지 않음
  const yearRound = months.length >= 12;
  const now = !yearRound && isInSeason(months, month);
  // 지금이 제철이면 그 달의 계절색 이름표(곳간 항아리 이름표 모양), 아니면 옅은 테두리 알약
  const style = now
    ? `nametag border-transparent ${SEASON_CLASS[seasonOf(month)].tag}`
    : `rounded-pill ${tone === "dark" ? "border-sand/40 text-sand/70" : "border-line text-muted"}`;
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap border px-2 py-0.5 text-[11px] font-medium ${style}`}
      title={now ? t.season.nowTitle : undefined}
    >
      {yearRound ? t.season.yearTag : t.season.tag(formatSeasonIn(months, lang))}
      {now && <span className="sr-only">{t.season.nowSr}</span>}
    </span>
  );
}

/** 1월~12월 막대. 제철인 달을 그 달의 계절색으로 채우고 이번 달에 표시를 해서 "언제부터 언제까지"를 그림으로 보여 줍니다. */
export function SeasonBar({ months, month }: { months: number[]; month: number }) {
  const { lang, t } = useLang();
  return (
    <div aria-label={t.season.barAria(formatSeasonIn(months, lang), month)} role="img" className="space-y-1">
      <div className="grid grid-cols-12 gap-0.5">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
          <div
            key={m}
            className={`h-2 rounded-sm ${months.includes(m) ? SEASON_CLASS[seasonOf(m)].bar : "bg-line"} ${m === month ? "ring-2 ring-primary ring-offset-1 ring-offset-sand" : ""}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-12 gap-0.5 text-center text-[10px] text-muted">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
          <span key={m} className={m === month ? "font-semibold text-primary" : ""}>
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}
