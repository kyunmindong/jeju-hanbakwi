"use client";

// 특산물 학습 안내자(챗봇) "곳간이": 오른쪽 아래 버튼으로 여는 대화 창. 곳간이 그림은 public/gotgani.png.
// 답은 서버(/guide/chat)가 사이트 자료로만 만들고, 화면 동작(지역 고르기 · 상세 열기 · 거르기 …)은 onAction 으로 지도 화면에 적용합니다.
// 퀴즈 문제는 lib/quiz.ts 규칙으로 만들고, 안내자에게는 힌트 · 해설만 부탁합니다.
// 기기마다 하루 무료 3번, 그 뒤는 본인 Gemini 키(이 기기에만 저장)로 묻습니다.
import { Check, KeyRound, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useChat } from "@/hooks/useChat";
import { useLang } from "@/hooks/useLang";
import { actionsToApply, type ChatQuiz, type GuideAction } from "@/lib/chat";
import { findPlace, findRegion, findSpecialty } from "@/lib/guide";
import { FREE_PER_DAY, maskKey } from "@/lib/guideAccess";
import { PLACE_KINDS, type Place, type PlaceKind } from "@/lib/places";
import type { EnvFactor } from "@/lib/regionStories";
import type { Region } from "@/lib/specialties";

type Props = {
  regions: Region[];
  places: Place[];
  month: number;
  /** scroll: 버튼을 눌렀을 때는 그 자리로 옮겨 보여 주고, 답이 올 때 바로 적용할 때는 옮기지 않습니다. */
  onAction: (action: GuideAction, scroll: boolean) => void;
};

export function ChatGuide({ regions, places, month, onAction }: Props) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [keyOpen, setKeyOpen] = useState(false);
  const [keyText, setKeyText] = useState("");
  const [keyInvalid, setKeyInvalid] = useState(false);
  const chat = useChat({ lang, t, regions, month, onActions: (actions) => actionsToApply(actions).forEach((a) => onAction(a, false)) });
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const c = t.chat;
  const keep = lang === "ko" ? "break-keep" : "";

  // 새 말이 오면 아래로 내립니다.
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [open, chat.messages, chat.pending, chat.error]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || chat.pending) return;
    chat.send(text);
    setText("");
  }

  function openChat() {
    setOpen(true);
    void chat.refreshUsage();
  }

  function saveKey(e: FormEvent) {
    e.preventDefault();
    if (!chat.saveKey(keyText)) {
      setKeyInvalid(true);
      return;
    }
    setKeyText("");
    setKeyInvalid(false);
    setKeyOpen(false);
  }

  // 버튼으로 동작을 고르면 그 자리로 옮기고, 휴대폰에서는 창이 화면을 덮으므로 닫습니다.
  function run(a: GuideAction) {
    onAction(a, true);
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  }

  function actionLabel(a: GuideAction): string | null {
    switch (a.type) {
      case "select_region": {
        const r = findRegion(regions, a.id);
        return r ? c.showRegion(r.name) : null;
      }
      case "open_specialty": {
        const s = findSpecialty(regions, a.id)?.specialty;
        return s ? c.openSpecialty(s.name) : null;
      }
      case "open_place": {
        const p = findPlace(places, a.id);
        return p ? c.openPlace(p.name) : null;
      }
      case "filter_places": {
        const kind = PLACE_KINDS.includes(a.kind as PlaceKind) ? t.kinds[a.kind as PlaceKind] : null;
        return c.filterPlaces(kind, a.carFree);
      }
      case "show_season":
        return c.showSeason(a.month);
      default:
        return null;
    }
  }

  if (!open) {
    return (
      <button
        ref={openButtonRef}
        type="button"
        onClick={openChat}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-pill bg-ink py-1.5 pl-1.5 pr-5 text-sm font-medium text-sand shadow-lg hover:bg-primary"
      >
        <GotganiFace size={40} />
        {c.open}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="chat-title"
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[85svh] flex-col rounded-t-card border border-line bg-surface text-ink shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[min(640px,85svh)] sm:w-[400px] sm:rounded-card"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 id="chat-title" className="flex items-center gap-2 font-serif text-xl">
          <GotganiFace size={36} />
          {c.title}
        </h2>
        <div className="flex items-center gap-1">
          <div className="flex rounded-pill border border-line p-0.5" role="group" aria-label={c.levelAria}>
            {(["easy", "deep"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => chat.setLevel(l)}
                aria-pressed={chat.level === l}
                className={`rounded-pill px-3 py-1 text-xs ${chat.level === l ? "bg-ink text-sand" : "text-muted hover:text-ink"}`}
              >
                {c.level[l]}
              </button>
            ))}
          </div>
          {chat.messages.length > 0 && (
            <button type="button" onClick={chat.reset} className="rounded-pill p-2 text-muted hover:text-ink" aria-label={c.reset} title={c.reset}>
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={close} className="rounded-pill p-2 text-muted hover:text-ink" aria-label={c.close} title={c.close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className={`border-b border-line bg-sand px-4 py-2 text-xs leading-relaxed text-muted ${keep}`}>{c.notice}</p>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2 text-xs">
        <span className="text-muted" aria-live="polite">
          {chat.userKey ? c.key.using(maskKey(chat.userKey)) : chat.freeLeft !== null ? c.key.freeLeft(chat.freeLeft, FREE_PER_DAY) : ""}
        </span>
        <button
          type="button"
          onClick={() => setKeyOpen((v) => !v)}
          aria-expanded={keyOpen}
          aria-controls="chat-key"
          className="inline-flex shrink-0 items-center gap-1 border-b border-ink hover:border-primary hover:text-primary"
        >
          <KeyRound size={14} aria-hidden="true" />
          {chat.userKey ? c.key.change : c.key.add}
        </button>
      </div>
      {keyOpen && (
        <div id="chat-key" className="space-y-2 border-b border-line bg-sand px-4 py-3 text-xs">
          <p className="font-semibold">{c.key.title}</p>
          <p className={`leading-relaxed text-muted ${keep}`}>{c.key.why}</p>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="inline-block border-b border-ink hover:border-primary hover:text-primary">
            {c.key.get}
          </a>
          <form onSubmit={saveKey} className="flex items-center gap-2">
            <label htmlFor="chat-key-input" className="sr-only">
              {c.key.label}
            </label>
            <input
              id="chat-key-input"
              type="password"
              value={keyText}
              onChange={(e) => {
                setKeyText(e.target.value);
                setKeyInvalid(false);
              }}
              placeholder={c.key.label}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={keyInvalid}
              aria-describedby={keyInvalid ? "chat-key-error" : undefined}
              className="min-w-0 flex-1 rounded-pill border border-line bg-surface px-3 py-1.5 text-base outline-none focus:border-primary sm:text-xs"
            />
            <button type="submit" disabled={!keyText.trim()} className="rounded-pill bg-ink px-3 py-1.5 text-sand hover:bg-primary disabled:opacity-40">
              {c.key.save}
            </button>
          </form>
          {keyInvalid && (
            <p id="chat-key-error" className={`text-primary ${keep}`} role="alert">
              {c.key.invalid}
            </p>
          )}
          <p className={`text-muted ${keep}`}>{c.key.shared}</p>
          {chat.userKey && (
            <button type="button" onClick={chat.clearKey} className="border-b border-ink hover:border-primary hover:text-primary">
              {c.key.remove}
            </button>
          )}
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log" aria-live="polite">
        {chat.messages.length === 0 && (
          <div className="space-y-3">
            <p className={`text-sm leading-relaxed ${keep}`}>{c.intro}</p>
            <ul className="flex flex-wrap gap-2" aria-label={c.examplesAria}>
              {c.examples.map((ex) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => chat.send(ex)}
                    className="rounded-pill border border-line bg-sand px-3 py-1.5 text-left text-xs hover:border-primary hover:text-primary"
                  >
                    {ex}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {chat.messages.map((m, i) => {
          if (m.role === "user") {
            return (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-line rounded-card bg-ink px-3 py-2 text-sm text-sand">
                  <span className="sr-only">{c.you}: </span>
                  {m.text}
                </p>
              </div>
            );
          }
          if (m.role === "assistant") {
            const buttons = m.actions.map((a) => ({ a, label: actionLabel(a) })).filter((b): b is { a: GuideAction; label: string } => b.label !== null);
            return (
              <div key={i} className="space-y-2">
                <div className="flex items-start gap-2">
                  <GotganiFace size={28} />
                  <p className={`max-w-[85%] whitespace-pre-line rounded-card border border-line bg-sand px-3 py-2 text-sm leading-relaxed ${keep}`}>
                    <span className="sr-only">{c.guide}: </span>
                    {m.text}
                  </p>
                </div>
                {buttons.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {buttons.map(({ a, label }, j) => (
                      <button key={j} type="button" onClick={() => run(a)} className="rounded-pill border border-secondary px-3 py-1 text-xs text-secondary hover:bg-secondary hover:text-sand">
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          return (
            <ChatQuizCard
              key={i}
              quiz={m.quiz}
              regions={regions}
              disabled={chat.pending}
              onChoose={(id) => chat.choose(i, id)}
              onAsk={(q) => chat.send(q)}
              onNext={() => chat.nextQuiz(m.quiz.question.specialtyId)}
              onOpen={() => run({ type: "open_specialty", id: m.quiz.question.specialtyId })}
            />
          );
        })}

        {chat.pending && (
          <p className="text-sm text-muted" role="status">
            {c.thinking}
          </p>
        )}
        {chat.error && (
          <div className="space-y-2 rounded-card border border-primary/40 px-3 py-2 text-sm" role="alert">
            <p className={keep}>{c.errors[chat.error]}</p>
            {chat.error === "needKey" || chat.error === "badKey" ? (
              <button type="button" onClick={() => setKeyOpen(true)} className="border-b border-ink text-xs hover:border-primary hover:text-primary">
                {chat.userKey ? c.key.change : c.key.add}
              </button>
            ) : (
              chat.error !== "notReady" && (
                <button type="button" onClick={chat.retry} className="border-b border-ink text-xs hover:border-primary hover:text-primary">
                  {c.retry}
                </button>
              )
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-line px-3 py-3">
        <label htmlFor="chat-input" className="sr-only">
          {c.placeholder}
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder={c.placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 rounded-pill border border-line bg-sand px-4 py-2 text-base outline-none focus:border-primary sm:text-sm"
        />
        <button
          type="submit"
          disabled={chat.pending || !text.trim()}
          className="inline-flex items-center justify-center rounded-pill bg-ink p-2.5 text-sand hover:bg-primary disabled:opacity-40"
          aria-label={c.send}
          title={c.send}
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

type QuizProps = {
  quiz: ChatQuiz;
  regions: Region[];
  disabled: boolean;
  onChoose: (optionId: string) => void;
  onAsk: (text: string) => void;
  onNext: () => void;
  onOpen: () => void;
};

/** 대화 속 퀴즈 한 문제: 보기 고르기 → 맞았는지 · 풀이 → 특산물 보러 가기. 고르기 전에는 힌트, 고른 뒤에는 "왜?"를 안내자에게 묻습니다. */
function ChatQuizCard({ quiz, regions, disabled, onChoose, onAsk, onNext, onOpen }: QuizProps) {
  const { lang, t } = useLang();
  const q = quiz.question;
  const label = (o: { label: string }) => (q.kind === "environment" ? (t.life.factors[o.label as EnvFactor] ?? o.label) : o.label);
  const answer = q.options.find((o) => o.id === q.answerId);
  const right = quiz.chosen === q.answerId;
  const name = findSpecialty(regions, q.specialtyId)?.specialty.name;
  const keep = lang === "ko" ? "break-keep" : "";

  return (
    <div className="space-y-3 rounded-card border border-line p-3">
      <p className="text-xs font-semibold text-secondary">{t.chat.quizTitle}</p>
      <p className={`font-serif text-lg leading-snug ${keep}`}>{t.quiz.ask[q.kind](q.subject)}</p>
      <ul className="grid gap-2" aria-label={t.quiz.optionsAria}>
        {q.options.map((o) => {
          const isAnswer = o.id === q.answerId;
          const picked = o.id === quiz.chosen;
          const state = quiz.chosen === null ? "border-line hover:border-primary" : isAnswer ? "border-secondary bg-secondary/10" : picked ? "border-primary" : "border-line opacity-60";
          return (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => onChoose(o.id)}
                disabled={quiz.chosen !== null}
                aria-pressed={picked}
                className={`flex w-full items-center justify-between gap-2 rounded-card border px-3 py-2 text-left text-sm ${state}`}
              >
                {label(o)}
                {quiz.chosen !== null && isAnswer && <Check size={16} className="shrink-0 text-secondary" aria-hidden="true" />}
                {picked && !isAnswer && <X size={16} className="shrink-0 text-primary" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {quiz.chosen !== null && answer && (
        <div className="space-y-2 text-sm">
          <p className={`font-semibold ${right ? "text-secondary" : "text-primary"}`}>{right ? t.quiz.correct : t.quiz.wrong(label(answer))}</p>
          {q.explain && (
            <div className="border-l-2 border-secondary pl-3 leading-relaxed">
              <p className="text-xs font-semibold text-secondary">{t.quiz.explain}</p>
              <p className={keep}>{q.explain}</p>
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAsk(quiz.chosen === null ? t.chat.hint : t.chat.why)}
          className="rounded-pill border border-line px-3 py-1 hover:border-primary hover:text-primary disabled:opacity-40"
        >
          {quiz.chosen === null ? t.chat.hint : t.chat.why}
        </button>
        {name && (
          <button type="button" onClick={onOpen} className="rounded-pill border border-secondary px-3 py-1 text-secondary hover:bg-secondary hover:text-sand">
            {t.chat.openSpecialty(name)}
          </button>
        )}
        {quiz.chosen !== null && (
          <button type="button" onClick={onNext} className="rounded-pill bg-ink px-3 py-1 text-sand hover:bg-primary">
            {t.quiz.next}
          </button>
        )}
      </div>
    </div>
  );
}

/** 곳간이 얼굴(꾸밈 그림 · 이름은 옆 글로 읽힘) */
function GotganiFace({ size }: { size: number }) {
  return (
    <img
      src="/gotgani.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      data-testid="gotgani-face"
      className="shrink-0 rounded-full border border-line bg-white"
      style={{ width: size, height: size }}
    />
  );
}
