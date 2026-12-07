// 퀴즈 탭의 문제 묶음(덱). 외운 것을 묻기보다 "아, 그래서 이 지역과 이어지는구나"를 알아차리게 하는 네 가지 문제:
//  - food(재료와 음식) · life(제주 생활 이야기): 사이트 글을 근거로 직접 쓴 문제은행(content/quiz-bank.json, 4개 언어)
//  - region(지역과 특산물): 지금 데이터로 만듦. 오답은 그 지역에 없는 "종류"(과일 · 채소 …)의 특산물만 — 실제로 그 지역에서도 나는 것이 오답이 되지 않게.
//  - season(제철 감각): 이번 달을 문제에 알려 주고 고르게 함. 오답은 이번 달과 앞뒤 달 모두 제철이 아닌 것만.
// 보기는 3개(정답 1). 덱을 한 번 섞어 3문제씩 내므로, 덱을 다 풀기 전에는 같은 문제가 다시 나오지 않습니다.
// 문제 id 와 씨앗만 들고 있고 글은 그때그때 그 언어로 만들어서, 풀다가 언어를 바꿔도 같은 문제가 그 언어로 보입니다.
import bank from "./content/quiz-bank.json";
import { MESSAGES, formatSeasonIn, type Lang } from "./i18n";
import { seededRandom, type Random } from "./quiz";
import type { Category, Region, Specialty } from "./specialties";

export type DeckType = "food" | "region" | "season" | "life";
export const DECK_TYPES: DeckType[] = ["food", "region", "season", "life"];

type BankText = { q: string; answer: string; wrong: string[]; explain: string };
export type BankItem = { id: string; type: "food" | "life"; specialty: string } & Partial<Record<Lang, BankText>>;
export const QUIZ_BANK = bank as BankItem[];

export const PER_ROUND = 3;
/** 제철 문제는 달마다 이만큼까지만(다른 종류 문제를 가리지 않게) */
export const SEASON_MAX = 5;

export type DeckQuestion = {
  id: string;
  type: DeckType;
  question: string;
  /** 보기 3개(섞은 차례) */
  options: string[];
  answer: string;
  /** 맞고 틀린 까닭: 한두 문장 */
  explain: string;
  /** "자세히 보기"로 열 특산물 */
  specialtyId: string;
};

/** 여러 곳에서 먹는 음식이라 "이 지역의 것"으로 묻거나 오답으로 쓰지 않는 종류 */
const ISLAND_WIDE: Category[] = ["전통 음식"];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffle<T>(items: T[], rand: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const allSpecialties = (regions: Region[]) => regions.flatMap((r) => r.specialties.map((s) => ({ region: r, specialty: s })));
const inSeason = (s: Specialty, m: number) => s.seasonMonths.includes(m);
const yearRound = (s: Specialty) => s.seasonMonths.length >= 12;
const around = (m: number) => [((m + 10) % 12) + 1, m, (m % 12) + 1]; // 앞 달 · 이번 달 · 다음 달

function regionWrongPool(regions: Region[], region: Region): Specialty[] {
  const here = new Set(region.specialties.map((s) => s.category));
  return allSpecialties(regions)
    .filter(({ region: r, specialty: s }) => r.id !== region.id && !here.has(s.category) && !ISLAND_WIDE.includes(s.category))
    .map(({ specialty }) => specialty);
}

function seasonAnswers(regions: Region[], month: number): Specialty[] {
  return allSpecialties(regions)
    .map(({ specialty }) => specialty)
    .filter((s) => inSeason(s, month) && !yearRound(s))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function seasonWrongPool(regions: Region[], month: number): Specialty[] {
  return allSpecialties(regions)
    .map(({ specialty }) => specialty)
    .filter((s) => !yearRound(s) && !around(month).some((m) => inSeason(s, m)));
}

/** 이번 달에 낼 수 있는 모든 문제 id (차례는 섞지 않음) */
export function deckIds(regions: Region[], month: number, items: BankItem[] = QUIZ_BANK): string[] {
  const known = new Set(allSpecialties(regions).map(({ specialty }) => specialty.id));
  const ids = items.filter((b) => known.has(b.specialty)).map((b) => b.id);
  for (const r of regions) {
    const answers = r.specialties.filter((s) => !ISLAND_WIDE.includes(s.category));
    if (answers.length > 0 && regionWrongPool(regions, r).length >= 2) ids.push(`region:${r.id}`);
  }
  if (seasonWrongPool(regions, month).length >= 2) {
    for (const s of seasonAnswers(regions, month).slice(0, SEASON_MAX)) ids.push(`season:${s.id}`);
  }
  return ids;
}

/** 덱을 씨앗으로 섞습니다. */
export function shuffleDeck(ids: string[], seed: number): string[] {
  return shuffle(ids, seededRandom(seed));
}

function seasonName(month: number, lang: Lang): string {
  const names = MESSAGES[lang].deck.seasons;
  if (month >= 3 && month <= 5) return names.spring;
  if (month >= 6 && month <= 8) return names.summer;
  if (month >= 9 && month <= 11) return names.autumn;
  return names.winter;
}

/** 문제 id 하나를 그 언어의 문제로. 데이터가 바뀌어 만들 수 없으면 null. */
export function makeDeckQuestion(id: string, regions: Region[], lang: Lang, month: number, seed: number, items: BankItem[] = QUIZ_BANK): DeckQuestion | null {
  const rand = seededRandom(hash(id) ^ seed);
  const d = MESSAGES[lang].deck;
  const [kind, key] = id.includes(":") ? (id.split(":") as [string, string]) : ["bank", id];

  if (kind === "bank") {
    const item = items.find((b) => b.id === id);
    const text = item ? (item[lang] ?? item.ko) : undefined;
    if (!item || !text || text.wrong.length < 2) return null;
    return {
      id,
      type: item.type,
      question: text.q,
      options: shuffle([text.answer, ...text.wrong.slice(0, 2)], rand),
      answer: text.answer,
      explain: text.explain,
      specialtyId: item.specialty,
    };
  }

  if (kind === "region") {
    const region = regions.find((r) => r.id === key);
    if (!region) return null;
    const answers = region.specialties.filter((s) => !ISLAND_WIDE.includes(s.category));
    const pool = regionWrongPool(regions, region);
    if (answers.length === 0 || pool.length < 2) return null;
    const answer = answers[Math.floor(rand() * answers.length)];
    const wrong = shuffle(pool, rand).slice(0, 2);
    return {
      id,
      type: "region",
      question: d.askRegion(region.name),
      options: shuffle([answer.name, ...wrong.map((s) => s.name)], rand),
      answer: answer.name,
      explain: `${d.explainRegion(region.name, region.specialties.map((s) => s.name))} ${region.summary}`.trim(),
      specialtyId: answer.id,
    };
  }

  if (kind === "season") {
    const answer = seasonAnswers(regions, month).find((s) => s.id === key);
    const pool = seasonWrongPool(regions, month);
    if (!answer || pool.length < 2) return null;
    const wrong = shuffle(pool, rand).slice(0, 2);
    return {
      id,
      type: "season",
      question: d.askSeason(month, seasonName(month, lang)),
      options: shuffle([answer.name, ...wrong.map((s) => s.name)], rand),
      answer: answer.name,
      explain: d.explainSeason(answer.name, formatSeasonIn(answer.seasonMonths, lang)),
      specialtyId: answer.id,
    };
  }
  return null;
}

/** 덱에서 다음 판(최대 PER_ROUND 문제)을 꺼냅니다. 덱이 끝났으면 빈 배열. */
export function nextRound(order: string[], pos: number): { ids: string[]; pos: number } {
  const ids = order.slice(pos, pos + PER_ROUND);
  return { ids, pos: pos + ids.length };
}

// ── 한 판씩 풀기(퀴즈 탭 화면이 쓰는 상태). 화면은 이 함수들로만 상태를 바꿉니다.
export type Pick = { id: string; right: boolean };
export type DeckState = {
  seed: number;
  order: string[];
  /** 덱에서 다음에 꺼낼 자리 */
  pos: number;
  /** 이번 판 문제 id */
  round: string[];
  /** 이번 판에서 지금 풀고 있는 문제 차례 */
  index: number;
  /** 지금 문제에서 고른 보기 차례(언어를 바꿔도 같은 자리), 아직이면 null */
  chosen: number | null;
  /** 이번 판에서 푼 문제 */
  picks: Pick[];
  /** 덱 전체에서 맞힌 수 · 푼 수 */
  correct: number;
  total: number;
};
export type DeckPhase = "question" | "result" | "done";

export function startDeck(ids: string[], seed: number): DeckState {
  const order = shuffleDeck(ids, seed);
  const { ids: round, pos } = nextRound(order, 0);
  return { seed, order, pos, round, index: 0, chosen: null, picks: [], correct: 0, total: 0 };
}

/** 문제 · 판 결과 · 덱 끝 중 어디인지. 판 결과에서 덱이 끝났으면 "done"(점수와 다시 풀기 안내). */
export function deckPhase(s: DeckState): DeckPhase {
  if (s.round.length > 0 && s.index < s.round.length) return "question";
  return s.pos >= s.order.length ? "done" : "result";
}

/** 보기 고르기(한 문제에 한 번만). */
export function choose(s: DeckState, option: number, right: boolean): DeckState {
  if (s.chosen !== null || deckPhase(s) !== "question") return s;
  const id = s.round[s.index];
  return { ...s, chosen: option, picks: [...s.picks, { id, right }], correct: s.correct + (right ? 1 : 0), total: s.total + 1 };
}

/** "지금까지 n문제 중 m개" 점수만 0 으로(기록 지우기와 함께). 지금 풀던 판 · 문제 자리는 그대로. */
export function resetScore(s: DeckState): DeckState {
  return { ...s, correct: 0, total: 0 };
}

/** 다음 문제로(마지막 문제였으면 판 결과로). */
export function advance(s: DeckState): DeckState {
  if (s.chosen === null) return s;
  return { ...s, index: s.index + 1, chosen: null };
}

/** 다음 판(3문제). 덱이 끝났으면 그대로. */
export function playNextRound(s: DeckState): DeckState {
  const { ids, pos } = nextRound(s.order, s.pos);
  if (ids.length === 0) return s;
  return { ...s, round: ids, pos, index: 0, chosen: null, picks: [] };
}

/** 이번 판에서 틀린 문제 id */
export function wrongIds(s: DeckState): string[] {
  return s.picks.filter((p) => !p.right).map((p) => p.id);
}

/** 틀린 문제만 다시 한 판으로. 덱에서 다음에 꺼낼 자리(pos)는 그대로라, 다 풀면 원래 덱을 이어 갑니다. 틀린 것이 없으면 그대로. */
export function retryWrong(s: DeckState): DeckState {
  const ids = wrongIds(s);
  if (ids.length === 0 || deckPhase(s) === "question") return s;
  return { ...s, round: ids, index: 0, chosen: null, picks: [] };
}
