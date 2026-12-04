"use client";

// "내 퀴즈 기록" 카드: 숫자 넷(푼 문제 · 맞힌 문제 · 정답률 · 만점 판)과 배지 여섯 개.
// 아직 못 받은 배지는 흐리게, 받는 조건과 진행도(예: 4 / 10)를 함께 보여 줍니다. 기록은 이 기기에만 있습니다(lib/quizRecord.ts).
import { useLang } from "@/hooks/useLang";
import { badgeStatus, type QuizRecord } from "@/lib/quizRecord";
import { QUIZ_RECORD_TEXT } from "@/lib/quizRecordText";

type Props = { record: QuizRecord; onClear: () => void };

export function QuizRecordCard({ record, onClear }: Props) {
  const { lang } = useLang();
  const r = QUIZ_RECORD_TEXT[lang];
  const ko = lang === "ko" ? "break-keep" : "";
  const rate = record.answered > 0 ? `${Math.round((record.correct / record.answered) * 100)}%` : "–";
  const stats = [
    { label: r.answered, value: String(record.answered) },
    { label: r.correct, value: String(record.correct) },
    { label: r.rate, value: rate },
    { label: r.perfect, value: String(record.perfect) },
  ];

  return (
    <section className="max-w-3xl space-y-5 rounded-card border border-line p-5 md:p-8" aria-labelledby="quiz-record-title" data-testid="quiz-record">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id="quiz-record-title" className="font-serif text-2xl">
          {r.title}
        </h3>
        <p className={`text-xs text-muted ${ko}`}>{r.note}</p>
      </div>

      {record.answered === 0 ? (
        <p className={`text-sm text-muted ${ko}`}>{r.empty}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-card bg-surface px-3 py-2">
              <dt className="text-xs text-muted">{s.label}</dt>
              <dd className="font-serif text-2xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-secondary">{r.badgesTitle}</h4>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {badgeStatus(record).map((b) => {
            const t = r.badges[b.id];
            return (
              <li
                key={b.id}
                data-badge={b.id}
                data-earned={b.earned}
                className={`flex items-start gap-3 rounded-card border px-3 py-3 ${b.earned ? "border-secondary bg-secondary/10" : "border-line opacity-60"}`}
              >
                <span className={`text-2xl leading-none ${b.earned ? "" : "grayscale"}`} aria-hidden="true">
                  {t.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className={`block text-xs text-muted ${ko}`}>{t.how}</span>
                  <span className="block text-xs text-secondary">{b.earned ? r.earned : r.progress(b.value, b.goal)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {record.answered > 0 && (
        <button
          type="button"
          onClick={() => {
            if (window.confirm(r.clearAsk)) onClear();
          }}
          className="border-b border-line pb-0.5 text-xs text-muted hover:border-primary hover:text-primary"
        >
          {r.clear}
        </button>
      )}
    </section>
  );
}
