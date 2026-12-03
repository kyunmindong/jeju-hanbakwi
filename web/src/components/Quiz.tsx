"use client";

// 배운 것 확인하기: 지역 맞히기 · 재료 맞히기 · 제철 맞히기. 문제는 lib/quiz.ts 가 지금 데이터로만 만듭니다.
// 문제는 "씨앗" 숫자로 정해서, 언어를 바꿔도 같은 문제가 그 언어 이름으로 다시 나옵니다.
import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { QUIZ_KINDS, makeQuestion, seededRandom, type QuizKind } from "@/lib/quiz";
import type { Region } from "@/lib/specialties";

type Props = { regions: Region[]; onSelectSpecialty: (id: string) => void };

export function Quiz({ regions, onSelectSpecialty }: Props) {
  const { lang, t } = useLang();
  const [kind, setKind] = useState<QuizKind>("region");
  // 처음 문제는 방문할 때마다 다르게, 그다음부터는 1씩 늘려 새 문제를 냅니다.
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const question = useMemo(() => makeQuestion(regions, kind, seededRandom(seed)), [regions, kind, seed]);

  function choose(id: string) {
    if (!question || chosen) return;
    setChosen(id);
    setScore((s) => ({ correct: s.correct + (id === question.answerId ? 1 : 0), total: s.total + 1 }));
  }
  function next() {
    setChosen(null);
    setSeed((s) => s + 1);
  }
  function changeKind(k: QuizKind) {
    setKind(k);
    next();
  }

  const answer = question?.options.find((o) => o.id === question.answerId);
  const right = chosen !== null && chosen === question?.answerId;

  return (
    <section id="quiz" className="scroll-mt-28 xl:scroll-mt-16 space-y-6" aria-labelledby="quiz-title">
      <div className="flex items-baseline justify-between border-b border-ink pb-3">
        <h2 id="quiz-title" className="font-serif text-3xl">
          {t.quiz.title}
        </h2>
        {score.total > 0 && <span className="text-sm text-muted">{t.quiz.score(score.correct, score.total)}</span>}
      </div>
      <p className="max-w-3xl text-sm leading-relaxed text-muted">{t.quiz.body}</p>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t.quiz.kindsAria}>
        {QUIZ_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => changeKind(k)}
            aria-pressed={k === kind}
            className={`inline-flex items-center rounded-pill border px-4 py-2 text-sm font-medium transition-colors ${k === kind ? "border-ink bg-ink text-sand" : "border-line bg-surface text-ink hover:border-ink"}`}
          >
            {t.quiz.kinds[k]}
          </button>
        ))}
      </div>

      {!question ? (
        <p className="text-sm text-muted">{t.quiz.none}</p>
      ) : (
        <div className="max-w-3xl space-y-5 rounded-card bg-surface p-5 md:p-8">
          {/* 한국어만 낱말 단위 줄바꿈 (일본어 · 중국어는 띄어쓰기가 없어 넘치므로 제외, 첫 화면과 같은 까닭) */}
          <p className={`font-serif text-2xl leading-snug ${lang === "ko" ? "break-keep" : ""}`}>{t.quiz.ask[question.kind](question.subject)}</p>
          <ul className="grid gap-3 sm:grid-cols-3" aria-label={t.quiz.optionsAria}>
            {question.options.map((o) => {
              const isAnswer = o.id === question.answerId;
              const picked = o.id === chosen;
              // 고른 뒤: 정답은 초록 테두리, 틀리게 고른 것은 붉은 테두리. 색만이 아니라 그림(✓ ✕)도 함께 붙입니다.
              const state = chosen === null ? "border-line hover:border-primary" : isAnswer ? "border-secondary bg-secondary/10" : picked ? "border-primary" : "border-line opacity-60";
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => choose(o.id)}
                    disabled={chosen !== null}
                    aria-pressed={picked}
                    className={`flex w-full items-center justify-between gap-2 rounded-card border px-4 py-3 text-left font-serif text-lg ${state}`}
                  >
                    {o.label}
                    {chosen !== null && isAnswer && <Check size={18} className="shrink-0 text-secondary" aria-hidden="true" />}
                    {picked && !isAnswer && <X size={18} className="shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* 결과는 화면 읽기 프로그램에도 바로 읽히게 aria-live 로 둡니다. */}
          <div aria-live="polite" className="min-h-6">
            {chosen !== null && answer && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <p className={`font-semibold ${right ? "text-secondary" : "text-primary"}`}>{right ? t.quiz.correct : t.quiz.wrong(answer.label)}</p>
                <button type="button" onClick={() => onSelectSpecialty(question.specialtyId)} className="border-b border-ink pb-0.5 text-sm hover:border-primary hover:text-primary">
                  {t.quiz.learn}
                </button>
                <button type="button" onClick={next} className="rounded-pill bg-ink px-4 py-2 text-sm text-sand hover:bg-primary">
                  {t.quiz.next}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
