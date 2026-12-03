"use client";

// 학습 안내자(챗봇) 대화 상태: 주고받은 말 · 설명 수준 · 기다리는 중 · 오류.
// 서버 부르기는 lib/api.ts(postGuideChat), 고르기 · 자르기 같은 순수 함수는 lib/chat.ts 에 있습니다.
// 대화는 이 페이지를 연 동안만 들고 있고 저장하지 않습니다.
// 기기마다 하루 무료 횟수가 있고, 다 쓰면 본인 Gemini 키(이 기기에만 저장, lib/guideAccess.ts)로 계속 묻습니다.
import { useRef, useState } from "react";
import { ApiError, fetchGuideUsage, postGuideChat } from "@/lib/api";
import { clearUserKey, getDeviceId, loadUserKey, saveUserKey } from "@/lib/guideAccess";
import { chatErrorKind, chatQuestion, historyForServer, quizForServer, type ChatLevel, type ChatMessage, type ChatQuiz, type GuideAction } from "@/lib/chat";
import type { Lang, Messages } from "@/lib/i18n";
import type { QuizKind } from "@/lib/quiz";
import type { EnvFactor } from "@/lib/regionStories";
import type { Region } from "@/lib/specialties";

type Options = {
  lang: Lang;
  t: Messages;
  regions: Region[];
  month: number;
  /** 안내자가 보낸 화면 동작(지역 고르기 · 상세 열기 · 거르기 …)을 화면에 적용합니다. */
  onActions: (actions: GuideAction[]) => void;
};

export type ChatErrorKind = ReturnType<typeof chatErrorKind>;

/** 퀴즈 칸이 이만큼 안쪽(최근 말)에 있을 때만 "지금 풀고 있는 퀴즈"로 서버에 알려 줍니다. */
const QUIZ_RECENT = 6;

export function useChat({ lang, t, regions, month, onActions }: Options) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [level, setLevel] = useState<ChatLevel>("easy");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ChatErrorKind | null>(null);
  // 본인 키(이 기기에 저장해 둔 것). 대화 창은 브라우저에서만 그려지므로 처음 값을 바로 읽습니다.
  const [userKey, setUserKey] = useState<string | null>(() => (typeof window === "undefined" ? null : loadUserKey()));
  // 오늘 남은 무료 횟수(모르면 null)
  const [freeLeft, setFreeLeft] = useState<number | null>(null);
  // 퀴즈 문제를 고르는 씨앗: 방문마다 다르게, 낼 때마다 1씩
  const [seedBase] = useState(() => Math.floor(Math.random() * 1_000_000));
  const quizCount = useRef(0);
  // "새 대화"를 누른 뒤 늦게 온 답은 버립니다.
  const generation = useRef(0);

  const factorName = (f: string) => t.life.factors[f as EnvFactor] ?? f;

  function withQuiz(list: ChatMessage[], specialtyId: string | null, kind: QuizKind | null): ChatMessage[] {
    const question = chatQuestion(regions, specialtyId, kind, seedBase + quizCount.current);
    quizCount.current += 1;
    return question ? [...list, { role: "quiz", quiz: { question, chosen: null } }] : list;
  }

  function currentQuiz(list: ChatMessage[]): ChatQuiz | null {
    const recent = list.slice(-QUIZ_RECENT).reverse();
    const hit = recent.find((m): m is Extract<ChatMessage, { role: "quiz" }> => m.role === "quiz");
    return hit?.quiz ?? null;
  }

  async function ask(list: ChatMessage[], lvl: ChatLevel, key: string | null = userKey) {
    const history = historyForServer(list);
    if (history.length === 0) return;
    const gen = generation.current;
    const quiz = currentQuiz(list);
    setPending(true);
    setError(null);
    try {
      const res = await postGuideChat(
        {
          messages: history,
          level: lvl,
          month,
          quiz: quiz ? quizForServer(quiz, t.quiz.ask[quiz.question.kind](quiz.question.subject), factorName) : null,
        },
        lang,
        { deviceId: getDeviceId(), userKey: key },
      );
      if (gen !== generation.current) return;
      if (!key) setFreeLeft((left) => (left === null ? null : Math.max(0, left - 1)));
      setLevel(res.level);
      // 퀴즈 내기는 버튼이 아니라 대화 속 문제 칸으로 바로 보여 줍니다(한 번에 한 문제).
      let next: ChatMessage[] = [...list, { role: "assistant", text: res.reply, actions: res.actions.filter((a) => a.type !== "start_quiz") }];
      const start = res.actions.find((a) => a.type === "start_quiz");
      if (start) next = withQuiz(next, start.specialtyId, start.quizKind);
      setMessages(next);
      onActions(res.actions);
    } catch (e) {
      if (gen !== generation.current) return;
      const kind = chatErrorKind(e instanceof ApiError ? e.status : null, key !== null);
      setError(kind);
      if (kind === "needKey") setFreeLeft(0);
    } finally {
      if (gen === generation.current) setPending(false);
    }
  }

  /** 답을 못 받은 마지막 질문이 있으면 다시 묻습니다(키를 넣은 직후). */
  function retryWith(key: string | null) {
    if (!pending && messages.at(-1)?.role === "user") void ask(messages, level, key);
  }

  return {
    messages,
    level,
    pending,
    error,
    userKey,
    freeLeft,
    /** 오늘 남은 무료 횟수를 서버에 묻습니다(대화 창을 열 때). 못 받으면 모르는 채로 둡니다. */
    async refreshUsage() {
      try {
        setFreeLeft((await fetchGuideUsage(getDeviceId())).left);
      } catch {
        // 남은 횟수는 안내일 뿐이라, 못 받아도 대화는 그대로 씁니다
      }
    },
    /** 본인 키를 이 기기에 저장합니다. 모양이 아니면 false. 키가 없어 못 받은 질문이 있으면 바로 다시 묻습니다. */
    saveKey(raw: string): boolean {
      const key = saveUserKey(raw);
      if (!key) return false;
      setUserKey(key);
      if (error === "needKey" || error === "badKey" || error === "keyLimited") retryWith(key);
      return true;
    },
    /** 본인 키를 이 기기에서 지웁니다(다시 무료 횟수로). */
    clearKey() {
      clearUserKey();
      setUserKey(null);
      // 지운 키에 대한 안내(틀린 키 · 키 한도)는 더 맞지 않으므로 거둡니다.
      if (error === "badKey" || error === "keyLimited") setError(null);
    },
    /** 사용자 글을 보내고 답을 기다립니다. */
    send(text: string) {
      const trimmed = text.trim().slice(0, 500);
      if (!trimmed || pending) return;
      const list: ChatMessage[] = [...messages, { role: "user", text: trimmed }];
      setMessages(list);
      void ask(list, level);
    },
    /** 오류 뒤 "다시 시도": 마지막 사용자 글로 다시 묻습니다. */
    retry() {
      if (!pending) void ask(messages, level);
    },
    /** 설명 수준을 바꿉니다(다음 답부터). */
    setLevel,
    /** 대화 속 퀴즈에서 보기를 고릅니다(한 번만). */
    choose(index: number, optionId: string) {
      setMessages((list) =>
        list.map((m, i) => (i === index && m.role === "quiz" && m.quiz.chosen === null ? { role: "quiz", quiz: { ...m.quiz, chosen: optionId } } : m)),
      );
    },
    /** 같은 특산물(없으면 아무것)로 다음 문제를 냅니다. */
    nextQuiz(specialtyId: string | null) {
      setMessages((list) => withQuiz(list, specialtyId, null));
    },
    /** 대화를 비우고 처음부터 */
    reset() {
      generation.current += 1;
      setMessages([]);
      setError(null);
      setPending(false);
      setLevel("easy");
    },
  };
}
