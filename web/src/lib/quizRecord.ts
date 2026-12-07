// 퀴즈 기록과 배지. 회원이 아니어도 쓸 수 있게 이 기기(localStorage)에 저장합니다.
// 회원이 "계정에 저장"을 켰을 때만 서버에도 같은 기록을 둡니다(lib/api.ts quiz-record, 켤 때 mergeRecords 로 합침).
// 기록: 푼 문제 · 맞힌 문제 · 끝낸 판 · 만점 판 · 유형별로 맞힌 수 · 맞힌 특산물 · 푼 날.
// 배지 여섯 개는 모두 이 기록에서 계산합니다(따로 저장하지 않음). 앱(app/lib/quiz_record.dart)과 같은 규칙입니다.
import type { KeyStore } from "./guideAccess";
import { DECK_TYPES, type DeckType, type Pick } from "./quizDeck";

const KEY = "jeju-gotgan-quiz-record";
/** 푼 날은 최근 이만큼만 기억합니다(배지에는 3일이면 충분) */
const MAX_DAYS = 60;

export type QuizRecord = {
  answered: number;
  correct: number;
  rounds: number;
  perfect: number;
  byType: Record<DeckType, number>;
  /** 맞힌 특산물 id (겹치지 않게) */
  learned: string[];
  /** 푼 날 YYYY-MM-DD (겹치지 않게) */
  days: string[];
};

export type BadgeId = "first" | "perfect" | "allTypes" | "expert" | "steady" | "days";
export type BadgeStatus = { id: BadgeId; value: number; goal: number; earned: boolean };

const BADGES: { id: BadgeId; goal: number; value: (r: QuizRecord) => number }[] = [
  { id: "first", goal: 1, value: (r) => r.rounds },
  { id: "perfect", goal: 1, value: (r) => r.perfect },
  { id: "allTypes", goal: 4, value: (r) => DECK_TYPES.filter((t) => r.byType[t] > 0).length },
  { id: "expert", goal: 10, value: (r) => r.learned.length },
  { id: "steady", goal: 30, value: (r) => r.answered },
  { id: "days", goal: 3, value: (r) => r.days.length },
];

export function emptyRecord(): QuizRecord {
  return { answered: 0, correct: 0, rounds: 0, perfect: 0, byType: { food: 0, region: 0, season: 0, life: 0 }, learned: [], days: [] };
}

/** 이 기기의 날짜(YYYY-MM-DD) */
export function dayKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

const addOnce = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);

/** 문제 하나를 푼 것을 기록합니다. */
export function recordAnswer(r: QuizRecord, a: { type: DeckType; specialtyId: string; right: boolean; day: string }): QuizRecord {
  return {
    ...r,
    answered: r.answered + 1,
    correct: r.correct + (a.right ? 1 : 0),
    byType: a.right ? { ...r.byType, [a.type]: r.byType[a.type] + 1 } : r.byType,
    learned: a.right ? addOnce(r.learned, a.specialtyId) : r.learned,
    days: addOnce(r.days, a.day).slice(-MAX_DAYS),
  };
}

/** 한 판(보통 3문제)을 끝낸 것을 기록합니다. 다 맞혔으면 만점 판. */
export function recordRound(r: QuizRecord, picks: Pick[]): QuizRecord {
  if (picks.length === 0) return r;
  return { ...r, rounds: r.rounds + 1, perfect: r.perfect + (picks.every((p) => p.right) ? 1 : 0) };
}

export function badgeStatus(r: QuizRecord): BadgeStatus[] {
  return BADGES.map((b) => {
    const value = Math.min(b.value(r), b.goal);
    return { id: b.id, value, goal: b.goal, earned: value >= b.goal };
  });
}

/** before 에는 없고 after 에서 새로 받은 배지 */
export function newBadges(before: QuizRecord, after: QuizRecord): BadgeId[] {
  const had = new Set(badgeStatus(before).filter((b) => b.earned).map((b) => b.id));
  return badgeStatus(after)
    .filter((b) => b.earned && !had.has(b.id))
    .map((b) => b.id);
}

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const texts = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : []);

/** 두 기기의 기록 합치기(계정 저장을 켤 때): 수는 큰 쪽, 맞힌 특산물 · 푼 날은 합침. 같은 기록을 두 번 더하지 않게 더하지 않습니다. */
export function mergeRecords(a: QuizRecord, b: QuizRecord): QuizRecord {
  const max = (x: number, y: number) => Math.max(x, y);
  return {
    answered: max(a.answered, b.answered),
    correct: max(a.correct, b.correct),
    rounds: max(a.rounds, b.rounds),
    perfect: max(a.perfect, b.perfect),
    byType: { food: max(a.byType.food, b.byType.food), region: max(a.byType.region, b.byType.region), season: max(a.byType.season, b.byType.season), life: max(a.byType.life, b.byType.life) },
    learned: [...new Set([...a.learned, ...b.learned])],
    days: [...new Set([...a.days, ...b.days])].sort().slice(-MAX_DAYS),
  };
}

export function sameRecord(a: QuizRecord, b: QuizRecord): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 저장된 글을 기록으로. 모양이 이상하면 빈 기록(앱이 멈추지 않게). */
export function parseRecord(raw: string | null): QuizRecord {
  const r = emptyRecord();
  if (!raw) return r;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const t = (o.byType ?? {}) as Record<string, unknown>;
    return {
      answered: count(o.answered),
      correct: count(o.correct),
      rounds: count(o.rounds),
      perfect: count(o.perfect),
      byType: { food: count(t.food), region: count(t.region), season: count(t.season), life: count(t.life) },
      learned: texts(o.learned),
      days: texts(o.days).slice(-MAX_DAYS),
    };
  } catch {
    return r;
  }
}

function browserStore(): KeyStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadRecord(store: KeyStore | null = browserStore()): QuizRecord {
  try {
    return parseRecord(store?.getItem(KEY) ?? null);
  } catch {
    return emptyRecord();
  }
}

/** 저장하지 못해도(사생활 보호 모드 등) 이번 방문 동안은 화면의 기록이 그대로 보입니다. */
export function saveRecord(r: QuizRecord, store: KeyStore | null = browserStore()) {
  try {
    store?.setItem(KEY, JSON.stringify(r));
  } catch {
    // 무시
  }
}

export function clearRecord(store: KeyStore | null = browserStore()) {
  try {
    store?.removeItem(KEY);
  } catch {
    // 무시
  }
}
