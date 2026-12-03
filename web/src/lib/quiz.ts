// 배운 것을 확인하는 짧은 퀴즈. 새 사실을 지어내지 않도록 문제와 보기는 모두 지금 데이터에서만 만들고,
// 정답이 둘로 읽힐 수 있는 보기는 넣지 않습니다(모호한 문제를 내지 않으려고).
//  - 환경 맞히기: 자연환경 설명 글이 이름으로 직접 말하는 특산물만 묻고(environment.specialties), 보기는 바람 · 흙 · 바다 …
//    오답은 그 지역에 소개된 환경이 아예 없는 것만 씁니다(같은 지역의 다른 환경이 실제로 도움이 될 수 있어서).
//  - 성분 맞히기: 그 특산물에만 소개된 성분을 묻습니다(여러 특산물에 나오는 식이섬유 · 단백질 같은 것은 빼요).
//    오답은 다른 종류(과일 · 수산물 …) 특산물의 성분에서만 고릅니다.
//  - 제철 맞히기: 일 년 내내 나는 것은 답이 되지 않게 빼고, 오답은 그 달이 제철이 아닌 것만.
// (예전의 "지역 맞히기"는 오메기떡처럼 섬 곳곳에서 먹는 음식이 한 지역의 것처럼 읽혀서,
//  "재료 맞히기"는 옥돔국의 무처럼 오답이 실제 재료이기도 해서 뺐습니다.)
// 화면 없이 테스트하려고 순수 함수로 두고, 무작위는 바깥에서 받습니다(테스트는 고정된 무작위를 넘김).
import { ENV_FACTORS, type EnvFactor } from "./regionStories";
import type { Nutrient, Region, Specialty } from "./specialties";

export type QuizKind = "environment" | "nutrient" | "season";
export const QUIZ_KINDS: QuizKind[] = ["environment", "nutrient", "season"];

export type QuizOption = { id: string; label: string };
export type QuizQuestion = {
  kind: QuizKind;
  /** 문제에 들어가는 말: 특산물 이름(environment · nutrient) · 달 숫자(season) */
  subject: string;
  /** environment 의 보기 label 은 바람 · 흙 같은 값이라 화면이 그 언어 이름으로 바꿔 보여 줍니다. */
  options: QuizOption[];
  answerId: string;
  /** 답을 고른 뒤 보여 줄 풀이(소개한 글 그대로). 없으면 빈 글. */
  explain: string;
  /** 답을 고른 뒤 "자세히 배우기"로 열 특산물 */
  specialtyId: string;
};

/** 0 이상 1 미만을 돌려주는 무작위 함수 (Math.random 과 같은 모양) */
export type Random = () => number;

/** 테스트용: 같은 씨앗이면 늘 같은 순서를 내는 무작위 (mulberry32) */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], rand: Random): T {
  return items[Math.floor(rand() * items.length)];
}

function shuffle<T>(items: T[], rand: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const WRONG = 3; // 보기는 정답 1 + 오답 3

// ── 환경 맞히기 ──

/** "이 특산물이 잘 자라거나 잡히는 까닭으로 소개한 자연환경은?" — 보기는 바람 · 흙 · 바다 · 지형 · 햇볕 · 물 */
function environmentQuestion(regions: Region[], rand: Random): QuizQuestion | null {
  const candidates = regions.flatMap((region) =>
    region.specialties
      .map((specialty) => ({ region, specialty, envs: region.environment.filter((e) => e.specialties?.includes(specialty.id)) }))
      .filter((c) => c.envs.length > 0),
  );
  const usable = candidates.filter((c) => ENV_FACTORS.filter((f) => !c.region.environment.some((e) => e.factor === f)).length >= WRONG);
  if (usable.length === 0) return null;
  const { region, specialty, envs } = pick(usable, rand);
  const env = pick(envs, rand);
  const wrong = shuffle(
    ENV_FACTORS.filter((f) => !region.environment.some((e) => e.factor === f)),
    rand,
  ).slice(0, WRONG);
  return {
    kind: "environment",
    subject: specialty.name,
    options: shuffle<EnvFactor>([env.factor, ...wrong], rand).map((f) => ({ id: f, label: f })),
    answerId: env.factor,
    explain: env.text,
    specialtyId: specialty.id,
  };
}

// ── 성분 맞히기 ──

/** "식이섬유 (차조)" → "식이섬유": 괄호 속 설명을 뺀 이름 (같은 성분인지 견줄 때와 보기 글에 씁니다) */
export function nutrientLabel(name: string): string {
  return name.replace(/\s*[(（][^)）]*[)）]/g, "").trim();
}
const key = (name: string) => nutrientLabel(name).toLowerCase();

// 오답 보기로 쓰지 않는 특산물: 그 성분(불포화지방산 · 비타민 E · 베타글루칸 · 타우린 · 구연산)이
// 다른 많은 먹을거리에도 실제로 들어 있어, 오답으로 내면 정답이 둘로 읽힐 수 있어요. 정답으로는 물을 수 있습니다.
const NOT_AS_WRONG = new Set(["peanut", "barley", "abalone", "hallabong"]);
// 종류가 달라도 실제로 같은 성분이 들어 있는 짝(메밀의 루틴은 귤껍질에도, 무의 아밀레이스는 보리 엿기름에도). 서로 오답으로 쓰지 않습니다.
const OVERLAP: [string, string][] = [
  ["buckwheat", "tangerine"],
  ["buckwheat", "hallabong"],
  ["radish", "barley"],
];
const overlaps = (a: string, b: string) => OVERLAP.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** 특산물마다 "그 특산물에만 소개된 성분" (특산품의 성분까지 견줘 한 특산물에만 나오는 것) */
function signatureNutrients(all: Specialty[]): Map<string, Nutrient[]> {
  const owners = new Map<string, Set<string>>();
  for (const s of all) {
    for (const n of [...s.nutrients, ...s.products.flatMap((p) => p.nutrients)]) {
      const k = key(n.name);
      if (!owners.has(k)) owners.set(k, new Set());
      owners.get(k)!.add(s.id);
    }
  }
  return new Map(all.map((s) => [s.id, s.nutrients.filter((n) => owners.get(key(n.name))?.size === 1)]));
}

/** "이 특산물에 들어 있는 성분으로 소개한 것은?" — 보기는 성분 이름 */
function nutrientQuestion(regions: Region[], rand: Random): QuizQuestion | null {
  const all = regions.flatMap((r) => r.specialties);
  const signature = signatureNutrients(all);
  const wrongPool = (s: Specialty) => {
    const own = new Set([...s.nutrients, ...s.products.flatMap((p) => p.nutrients)].map((n) => key(n.name)));
    return all.filter(
      (o) => o.category !== s.category && !NOT_AS_WRONG.has(o.id) && !overlaps(o.id, s.id) && (signature.get(o.id) ?? []).some((n) => !own.has(key(n.name))),
    );
  };
  const usable = all.filter((s) => (signature.get(s.id) ?? []).length > 0 && wrongPool(s).length >= WRONG);
  if (usable.length === 0) return null;
  const specialty = pick(usable, rand);
  const answer = pick(signature.get(specialty.id)!, rand);
  const own = new Set([...specialty.nutrients, ...specialty.products.flatMap((p) => p.nutrients)].map((n) => key(n.name)));
  // 한 특산물에서 하나씩만 골라, 오답끼리도 서로 다른 특산물의 것이 되게 합니다.
  const wrong = shuffle(wrongPool(specialty), rand)
    .slice(0, WRONG)
    .map((o) => pick(signature.get(o.id)!.filter((n) => !own.has(key(n.name))), rand));
  return {
    kind: "nutrient",
    subject: specialty.name,
    options: shuffle([answer, ...wrong], rand).map((n) => ({ id: key(n.name), label: nutrientLabel(n.name) })),
    answerId: key(answer.name),
    explain: `${answer.name}: ${answer.effect}`,
    specialtyId: specialty.id,
  };
}

// ── 제철 맞히기 ──

/** "○월이 제철인 특산물은?" — 일 년 내내 나는 것은 답이 되지 않게 빼고, 오답은 그 달이 제철이 아닌 것만 */
function seasonQuestion(regions: Region[], rand: Random): QuizQuestion | null {
  const all = regions.flatMap((r) => r.specialties);
  const months = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => {
    const yes = all.filter((s) => s.seasonMonths.includes(m) && s.seasonMonths.length < 12);
    const no = all.filter((s) => !s.seasonMonths.includes(m));
    return yes.length > 0 && no.length >= WRONG;
  });
  if (months.length === 0) return null;
  const month = pick(months, rand);
  const answer = pick(all.filter((s) => s.seasonMonths.includes(month) && s.seasonMonths.length < 12), rand);
  const wrong = shuffle(all.filter((s) => !s.seasonMonths.includes(month)), rand).slice(0, WRONG);
  return {
    kind: "season",
    subject: String(month),
    options: shuffle([answer, ...wrong], rand).map((s) => ({ id: s.id, label: s.name })),
    answerId: answer.id,
    explain: "",
    specialtyId: answer.id,
  };
}

/** 고른 종류의 문제 하나. 데이터가 모자라 만들 수 없으면 null (화면은 안내만 보여 줌). */
export function makeQuestion(regions: Region[], kind: QuizKind, rand: Random = Math.random): QuizQuestion | null {
  if (kind === "environment") return environmentQuestion(regions, rand);
  if (kind === "nutrient") return nutrientQuestion(regions, rand);
  return seasonQuestion(regions, rand);
}
