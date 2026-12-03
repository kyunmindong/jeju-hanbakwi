"use client";

// 학습 안내자(챗봇) 대화 상태: 주고받은 말 · 설명 수준 · 기다리는 중 · 오류.
// 서버 부르기는 lib/api.ts(postGuideChat), 고르기 · 자르기 같은 순수 함수는 lib/chat.ts 에 있습니다.
// 대화는 이 페이지를 연 동안만 들고 있고 저장하지 않습니다.
import { useRef, useState } from "react";
import { ApiError, postGuideChat } from "@/lib/api";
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

  async function ask(list: ChatMessage[], lvl: ChatLevel) {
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
      );
      if (gen !== generation.current) return;
      setLevel(res.level);
      // 퀴즈 내기는 버튼이 아니라 대화 속 문제 칸으로 바로 보여 줍니다(한 번에 한 문제).
      let next: ChatMessage[] = [...list, { role: "assistant", text: res.reply, actions: res.actions.filter((a) => a.type !== "start_quiz") }];
      const start = res.actions.find((a) => a.type === "start_quiz");
      if (start) next = withQuiz(next, start.specialtyId, start.quizKind);
      setMessages(next);
      onActions(res.actions);
    } catch (e) {
      if (gen === generation.current) setError(chatErrorKind(e instanceof ApiError ? e.status : null));
    } finally {
      if (gen === generation.current) setPending(false);
    }
  }

  return {
    messages,
    level,
    pending,
    error,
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
