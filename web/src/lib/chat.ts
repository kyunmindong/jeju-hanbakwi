// 특산물 학습 안내자(챗봇)의 순수 함수: 서버 응답 읽기 · 서버로 보낼 대화 고르기 · 대화 속 퀴즈.
// 화면 없이 테스트하려고 여기 모았습니다. 서버 부르기는 lib/api.ts, 상태는 hooks/useChat.ts.
import { makeQuestion, seededRandom, type QuizKind, type QuizQuestion } from "./quiz";
import type { Region } from "./specialties";

export type ChatLevel = "easy" | "deep";

/** 서버가 준 화면 동작 (docs/api.md 의 /guide/chat 표) */
export type GuideAction =
  | { type: "select_region"; id: string }
  | { type: "open_specialty"; id: string }
  | { type: "open_place"; id: string }
  | { type: "filter_places"; kind: string | null; carFree: boolean }
  | { type: "show_season"; month: number }
  | { type: "start_quiz"; specialtyId: string | null; quizKind: QuizKind | null };

/** 대화 속 퀴즈: 문제와, 사용자가 고른 보기(id) */
export type ChatQuiz = { question: QuizQuestion; chosen: string | null };

export type ChatMessage =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; actions: GuideAction[] }
  | { role: "quiz"; quiz: ChatQuiz };

const QUIZ_KINDS: QuizKind[] = ["environment", "nutrient", "season"];
const MAX_TURNS = 12;

type RawAction = Record<string, unknown>;

/** 서버 응답의 actions 를 화면용으로. 서버는 빈 칸을 빼고 보내므로(exclude_none) 없는 칸은 null/거짓으로 읽습니다. */
export function toGuideActions(raw: unknown): GuideAction[] {
  if (!Array.isArray(raw)) return [];
  const out: GuideAction[] = [];
  for (const a of raw as RawAction[]) {
    const id = typeof a?.id === "string" ? a.id : null;
    switch (a?.type) {
      case "select_region":
      case "open_specialty":
      case "open_place":
        if (id) out.push({ type: a.type, id });
        break;
      case "filter_places":
        out.push({ type: "filter_places", kind: typeof a.kind === "string" ? a.kind : null, carFree: a.car_free === true });
        break;
      case "show_season":
        if (typeof a.month === "number" && a.month >= 1 && a.month <= 12) out.push({ type: "show_season", month: a.month });
        break;
      case "start_quiz":
        out.push({
          type: "start_quiz",
          specialtyId: typeof a.specialty_id === "string" ? a.specialty_id : null,
          quizKind: QUIZ_KINDS.includes(a.quiz_kind as QuizKind) ? (a.quiz_kind as QuizKind) : null,
        });
        break;
    }
  }
  return out;
}

/** 답이 올 때 화면에 바로 적용할 동작: 종류마다 첫 번째만(상세를 셋 열라 하면 첫 번째만 열고, 나머지는 버튼으로 남김). */
export function actionsToApply(actions: GuideAction[]): GuideAction[] {
  return actions.filter((a, i) => actions.findIndex((b) => b.type === a.type) === i);
}

/** 서버로 보낼 대화: 퀴즈 칸은 빼고 글만, 최근 12개, 안내자 답은 2000자까지. 마지막은 사용자 글이어야 합니다. */
export function historyForServer(messages: ChatMessage[]): { role: "user" | "assistant"; text: string }[] {
  const texts = messages
    .filter((m): m is Exclude<ChatMessage, { role: "quiz" }> => m.role !== "quiz")
    .map((m) => ({ role: m.role, text: m.role === "assistant" ? m.text.slice(0, 2000) : m.text.slice(0, 500) }))
    .filter((m) => m.text.trim().length > 0);
  const recent = texts.slice(-MAX_TURNS);
  // 앞쪽이 안내자 답으로 시작해도 서버는 받지만, 마지막은 반드시 사용자 글
  return recent.length > 0 && recent[recent.length - 1].role === "user" ? recent : [];
}

/** 보기 글 (환경 맞히기의 보기는 바람 · 흙 같은 값이라 그 언어 이름으로 바꾸는 함수를 받습니다) */
export function optionLabel(q: QuizQuestion, id: string, factorName: (f: string) => string): string {
  const o = q.options.find((x) => x.id === id);
  if (!o) return "";
  return q.kind === "environment" ? factorName(o.label) : o.label;
}

/** 힌트 · 해설을 부탁할 때 서버에 보내는 지금 퀴즈(docs/api.md 의 quiz). 고르기 전이면 chosen 은 null. */
export function quizForServer(quiz: ChatQuiz, ask: string, factorName: (f: string) => string) {
  const q = quiz.question;
  return {
    question: ask,
    options: q.options.map((o) => optionLabel(q, o.id, factorName)),
    answer: optionLabel(q, q.answerId, factorName),
    explain: q.explain,
    specialty_id: q.specialtyId,
    chosen: quiz.chosen ? optionLabel(q, quiz.chosen, factorName) : null,
  };
}

/** 대화에서 낼 퀴즈 한 문제. 특산물을 정하면 그 특산물에 대한 문제를 찾고(종류를 돌려 가며), 없으면 아무 문제나.
 *  문제는 lib/quiz.ts 의 모호하지 않은 규칙 그대로 만듭니다(Gemini 가 문제를 짓지 않게). */
export function chatQuestion(regions: Region[], specialtyId: string | null, kind: QuizKind | null, seed: number): QuizQuestion | null {
  const kinds = kind ? [kind] : QUIZ_KINDS;
  if (specialtyId) {
    for (let i = 0; i < 400; i++) {
      const k = kinds[i % kinds.length];
      const q = makeQuestion(regions, k, seededRandom(seed + i));
      if (q && q.specialtyId === specialtyId) return q;
    }
  }
  for (let i = 0; i < kinds.length * 3; i++) {
    const q = makeQuestion(regions, kinds[i % kinds.length], seededRandom(seed + i));
    if (q) return q;
  }
  return null;
}

/** 서버 오류 번호 → 화면 안내의 종류 */
export function chatErrorKind(status: number | null, hasKey = false): "notReady" | "tooFast" | "failed" | "needKey" | "badKey" | "keyLimited" {
  if (status === 503) return "notReady";
  if (status === 401 || status === 402) return "needKey"; // 오늘 무료를 다 씀 → 본인 키
  if (status === 400) return "badKey";
  if (status === 429) return hasKey ? "keyLimited" : "tooFast";
  return "failed";
}
