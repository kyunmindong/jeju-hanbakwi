"use client";

// 퀴즈 탭: 섞은 덱에서 3문제씩, 보기 3개. 답을 고르면 맞고 틀린 까닭을 한두 문장으로 보여 주고 그 특산물 상세로 바로 갈 수 있게 합니다.
// 판이 끝나면 점수보다 "이번에 새로 알게 된 것"(풀이)을 먼저 보여 주고, 덱을 다 풀면 몇 문제 중 몇 개를 맞혔는지와 다시 풀기를 안내합니다.
// 푼 기록과 배지는 이 기기에 쌓고(lib/quizRecord.ts) 아래 "내 퀴즈 기록" 카드로 보여 주며, 판이 끝날 때 새로 받은 배지를 알려 줍니다.
// 판이 끝나면 틀린 문제만 다시 풀 수 있고, 답 · 풀이마다 그 특산물이 나는 지역을 지도에서 바로 볼 수 있습니다.
// 기록은 기본으로 이 기기에만, 회원이 동의하고 켜면 계정에도 저장합니다(hooks/useQuizAccount.ts).
// 상태 바꾸기는 lib/quizDeck.ts 의 함수로만 하고, 글은 문제 id 로 그때그때 그 언어로 만듭니다(풀다가 언어를 바꿔도 같은 문제).
import { Check, MapPin, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useQuizAccount } from "@/hooks/useQuizAccount";
import { advance, choose, deckIds, deckPhase, makeDeckQuestion, playNextRound, resetScore, retryWrong, startDeck, wrongIds, type DeckState } from "@/lib/quizDeck";
import { clearRecord, dayKey, emptyRecord, loadRecord, newBadges, recordAnswer, recordRound, saveRecord, type BadgeId, type QuizRecord } from "@/lib/quizRecord";
import { QUIZ_RECORD_TEXT } from "@/lib/quizRecordText";
import { QuizRecordCard } from "./QuizRecordCard";
import type { Region } from "@/lib/specialties";

type Props = { regions: Region[]; onSelectSpecialty: (id: string) => void; onSelectRegion: (regionId: string) => void };

const newSeed = () => Math.floor(Math.random() * 1_000_000);

export function DeckQuiz({ regions, onSelectSpecialty, onSelectRegion }: Props) {
  const { lang, t } = useLang();
  const d = t.deck;
  const month = useMemo(() => new Date().getMonth() + 1, []);
  const ids = useMemo(() => deckIds(regions, month), [regions, month]);
  const [state, setState] = useState<DeckState>(() => startDeck(ids, newSeed()));
  // 퀴즈 탭은 브라우저에서만 그려지므로(덱을 Math.random 으로 섞음) 처음부터 이 기기의 기록을 읽습니다.
  const [record, setRecord] = useState<QuizRecord>(() => loadRecord());
  /** 이번 판을 시작할 때의 기록(판이 끝나면 새로 받은 배지를 견줌) */
  const [roundStart, setRoundStart] = useState<QuizRecord>(record);
  const [fresh, setFresh] = useState<BadgeId[]>([]);
  const rt = QUIZ_RECORD_TEXT[lang];
  const phase = deckPhase(state);
  const ask = (id: string) => makeDeckQuestion(id, regions, lang, month, state.seed);
  const question = phase === "question" ? ask(state.round[state.index]) : null;
  const ko = lang === "ko" ? "break-keep" : "";
  // "자세히 보기"에는 정답 글(문장일 수 있음)이 아니라 특산물 이름을 씁니다.
  const nameOf = (id: string) => regions.flatMap((r) => r.specialties).find((s) => s.id === id)?.name ?? "";
  const regionOf = (id: string) => regions.find((r) => r.specialties.some((s) => s.id === id));
  // 계정에 저장한 기록과 합쳐질 때: 화면 · 기기에 반영하고, 새 배지 비교 기준도 맞춥니다(합친 것을 "새로 받음"으로 보이지 않게).
  const account = useQuizAccount((merged) => {
    setRecord(merged);
    saveRecord(merged);
    setRoundStart(merged);
  });
  const wrong = wrongIds(state);

  function pick(i: number) {
    if (!question) return;
    if (state.chosen !== null) return;
    const right = question.options[i] === question.answer;
    setState((s) => choose(s, i, right));
    keep(recordAnswer(record, { type: question.type, specialtyId: question.specialtyId, right, day: dayKey(new Date()) }));
  }

  function keep(next: QuizRecord) {
    setRecord(next);
    saveRecord(next);
    account.push(next);
  }

  /** 다음 문제로. 판의 마지막 문제였으면 판을 기록하고 새 배지를 견줍니다. */
  function goNext() {
    if (state.chosen === null) return;
    if (state.index + 1 >= state.round.length) {
      const done = recordRound(record, state.picks);
      keep(done);
      setFresh(newBadges(roundStart, done));
    }
    setState(advance);
  }

  /** 새 판을 시작할 때: 지난 판의 새 배지 알림을 지우고 지금 기록을 기준으로. */
  function beginRound(next: DeckState) {
    setState(next);
    setRoundStart(record);
    setFresh([]);
  }

  function forget() {
    clearRecord();
    const empty = emptyRecord();
    account.push(empty); // 계정에 저장 중이면 서버 기록도 비움
    setRecord(empty);
    setRoundStart(empty);
    setFresh([]);
    setState(resetScore); // 위쪽 "지금까지 n문제 중 m개"도 함께 비움
  }

  const scoreLine = state.total > 0 && <p className="text-sm text-muted">{d.totalScore(state.correct, state.total)}</p>;

  return (
    <section id="quiz" className="scroll-mt-28 xl:scroll-mt-16 space-y-6" aria-labelledby="quiz-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink pb-3">
        <h2 id="quiz-title" className="font-serif text-3xl">
          {d.title}
        </h2>
        {phase === "question" && scoreLine}
      </div>
      <p className={`max-w-3xl text-sm leading-relaxed text-muted ${ko}`}>{d.body}</p>

      {ids.length === 0 ? (
        <p className="text-sm text-muted">{d.empty}</p>
      ) : phase === "question" && question ? (
        <div className="max-w-3xl space-y-5 rounded-card bg-surface p-5 md:p-8">
          <p className="flex flex-wrap items-center gap-x-3 text-xs font-semibold text-secondary">
            <span>{d.progress(state.index + 1, state.round.length)}</span>
            <span className="rounded-pill border border-secondary px-2 py-0.5">{d.types[question.type]}</span>
          </p>
          <p className={`font-serif text-2xl leading-snug ${ko}`}>{question.question}</p>
          <ul className="grid gap-3" aria-label={d.optionsAria}>
            {question.options.map((o, i) => {
              const isAnswer = o === question.answer;
              const picked = i === state.chosen;
              // 고른 뒤: 정답은 초록 테두리, 틀리게 고른 것은 붉은 테두리. 색만이 아니라 그림(✓ ✕)도 함께.
              const look = state.chosen === null ? "border-line hover:border-primary" : isAnswer ? "border-secondary bg-secondary/10" : picked ? "border-primary" : "border-line opacity-60";
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    disabled={state.chosen !== null}
                    aria-pressed={picked}
                    className={`flex w-full items-center justify-between gap-2 rounded-card border px-4 py-3 text-left font-serif text-lg ${ko} ${look}`}
                  >
                    {o}
                    {state.chosen !== null && isAnswer && <Check size={18} className="shrink-0 text-secondary" aria-hidden="true" />}
                    {picked && !isAnswer && <X size={18} className="shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>

          <div aria-live="polite" className="min-h-6">
            {state.chosen !== null && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {(() => {
                  const right = question.options[state.chosen] === question.answer;
                  return <p className={`w-full font-semibold ${right ? "text-secondary" : "text-primary"}`}>{right ? d.correct : d.wrong(question.answer)}</p>;
                })()}
                <p className={`w-full border-l-2 border-secondary pl-3 text-sm leading-relaxed ${ko}`}>{question.explain}</p>
                <button type="button" onClick={() => onSelectSpecialty(question.specialtyId)} className="border-b border-ink pb-0.5 text-sm hover:border-primary hover:text-primary">
                  {d.open(nameOf(question.specialtyId))}
                </button>
                <RegionLink region={regionOf(question.specialtyId)} label={rt.goRegion} onSelect={onSelectRegion} />
                <button type="button" onClick={goNext} className="rounded-pill bg-ink px-4 py-2 text-sm text-sand hover:bg-primary">
                  {state.index + 1 < state.round.length ? d.next : d.seeResult}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-3xl space-y-5 rounded-card bg-surface p-5 md:p-8" aria-live="polite">
          <h3 className="font-serif text-2xl">{d.roundTitle}</h3>
          <ul className="space-y-4">
            {state.picks.map((p) => {
              const q = ask(p.id);
              if (!q) return null;
              return (
                <li key={p.id} className="border-l-2 border-secondary pl-3 text-sm leading-relaxed">
                  <p className={`font-semibold ${ko}`}>
                    {p.right ? <Check size={14} className="mr-1 inline text-secondary" aria-label={d.correct} /> : <X size={14} className="mr-1 inline text-primary" aria-label={d.wrong(q.answer)} />}
                    {q.answer}
                  </p>
                  <p className={ko}>{q.explain}</p>
                  <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    <button type="button" onClick={() => onSelectSpecialty(q.specialtyId)} className="border-b border-ink pb-0.5 text-xs hover:border-primary hover:text-primary">
                      {d.open(nameOf(q.specialtyId))}
                    </button>
                    <RegionLink region={regionOf(q.specialtyId)} label={rt.goRegion} onSelect={onSelectRegion} small />
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-sm">{d.roundScore(state.picks.filter((p) => p.right).length, state.picks.length)}</p>
          {fresh.length > 0 && (
            <div className="rounded-card border border-secondary bg-secondary/10 px-4 py-3" data-testid="new-badges">
              <p className="font-semibold text-secondary">{rt.newBadge}</p>
              <p className="mt-1 text-sm">{fresh.map((id) => `${rt.badges[id].icon} ${rt.badges[id].name}`).join(" · ")}</p>
            </div>
          )}
          {phase === "result" ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {scoreLine}
              <button type="button" onClick={() => beginRound(playNextRound(state))} className="rounded-pill bg-ink px-4 py-2 text-sm text-sand hover:bg-primary">
                {d.nextRound}
              </button>
              {wrong.length > 0 && (
                <button type="button" onClick={() => beginRound(retryWrong(state))} className="rounded-pill border border-ink px-4 py-2 text-sm hover:border-primary hover:text-primary">
                  {rt.retryWrong(wrong.length)}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 border-t border-line pt-4">
              <p className="font-serif text-xl">{d.doneTitle}</p>
              <p className={`text-sm ${ko}`}>{d.doneBody(state.correct, state.total)}</p>
              <button type="button" onClick={() => beginRound(startDeck(ids, newSeed()))} className="rounded-pill bg-ink px-4 py-2 text-sm text-sand hover:bg-primary">
                {d.again}
              </button>
              {wrong.length > 0 && (
                <button type="button" onClick={() => beginRound(retryWrong(state))} className="rounded-pill border border-ink px-4 py-2 text-sm hover:border-primary hover:text-primary">
                  {rt.retryWrong(wrong.length)}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {ids.length > 0 && <QuizRecordCard record={record} onClear={forget} account={account} />}
    </section>
  );
}

/** "○○ 지도에서 보기": 그 특산물이 나는 지역을 지도 탭에서 엽니다. */
function RegionLink({ region, label, onSelect, small = false }: { region: Region | undefined; label: (name: string) => string; onSelect: (id: string) => void; small?: boolean }) {
  if (!region) return null;
  return (
    <button type="button" onClick={() => onSelect(region.id)} className={`inline-flex items-center gap-1 border-b border-ink pb-0.5 hover:border-primary hover:text-primary ${small ? "text-xs" : "text-sm"}`}>
      <MapPin size={small ? 12 : 14} aria-hidden="true" />
      {label(region.name)}
    </button>
  );
}
