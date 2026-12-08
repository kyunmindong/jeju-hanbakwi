"use client";

// "내 퀴즈 기록" 카드: 숫자 넷(푼 문제 · 맞힌 문제 · 정답률 · 만점 판)과 배지 여섯 개.
// 아직 못 받은 배지는 흐리게, 받는 조건과 진행도(예: 4 / 10)를 함께 보여 줍니다.
// 맨 위 안내 상자: 기본은 "이 기기에만 저장"(눈에 띄게), 회원은 동의하고 계정에 저장을 켜고 끌 수 있습니다(hooks/useQuizAccount.ts).
import { Cloud, Smartphone } from "lucide-react";
import type { QuizAccount } from "@/hooks/useQuizAccount";
import { useLang } from "@/hooks/useLang";
import { badgeStatus, type QuizRecord } from "@/lib/quizRecord";
import { QUIZ_RECORD_TEXT } from "@/lib/quizRecordText";

type Props = { record: QuizRecord; onClear: () => void; account: QuizAccount };

export function QuizRecordCard({ record, onClear, account }: Props) {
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
      </div>

      {/* 어디에 저장되는지: 기기에만(주황 테두리) · 계정에도(초록 테두리) */}
      <div
        data-testid="quiz-storage"
        data-linked={account.linked}
        className={`flex gap-3 rounded-card border-2 px-4 py-3 ${account.linked ? "border-secondary bg-secondary/10" : "border-primary/60 bg-primary/5"}`}
      >
        {account.linked ? <Cloud size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-secondary" /> : <Smartphone size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />}
        <div className={`min-w-0 space-y-2 text-sm ${ko}`}>
          <p className="font-semibold">{account.linked ? r.linkedTitle : r.deviceTitle}</p>
          <p className="text-muted">{account.linked ? r.linkedBody : r.deviceBody}</p>
          {!account.isMember && <p className="text-muted">{r.guestHint}</p>}
          {account.isMember && !account.linked && (
            <>
              <p className="text-xs leading-relaxed">{r.linkConsent}</p>
              <button
                type="button"
                disabled={account.busy}
                onClick={() => account.link(record)}
                className="rounded-pill bg-ink px-4 py-1.5 text-sm text-sand hover:bg-primary disabled:opacity-50"
              >
                {r.link}
              </button>
            </>
          )}
          {account.linked && (
            <button
              type="button"
              disabled={account.busy}
              onClick={() => {
                if (window.confirm(r.unlinkAsk)) account.unlink();
              }}
              className="border-b border-line pb-0.5 text-xs text-muted hover:border-primary hover:text-primary disabled:opacity-50"
            >
              {r.unlink}
            </button>
          )}
          {account.failed && (
            <p role="status" className="text-xs text-primary">
              {r.syncFailed}
            </p>
          )}
        </div>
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
                className={`flex items-start gap-3 rounded-card border px-3 py-3 ${b.earned ? "border-onggi/30 bg-linen" : "border-line opacity-60"}`}
              >
                {/* 곳간 도장: 받은 배지는 옹기색 둥근 도장을 살짝 기울여 손으로 찍은 듯이 */}
                <span
                  className={`grid h-11 w-11 shrink-0 -rotate-6 place-items-center rounded-full border-2 text-xl leading-none ${b.earned ? "border-onggi" : "border-dashed border-line grayscale"}`}
                  aria-hidden="true"
                >
                  {t.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className={`block text-xs text-muted ${ko}`}>{t.how}</span>
                  <span className={`block text-xs ${b.earned ? "font-semibold text-onggi" : "text-secondary"}`}>{b.earned ? r.earned : r.progress(b.value, b.goal)}</span>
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
