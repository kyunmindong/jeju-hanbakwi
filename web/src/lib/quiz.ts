// 배운 것을 확인하는 짧은 퀴즈. 새 사실을 지어내지 않도록 문제와 보기는 모두 지금 데이터(지역 · 특산물 · 특산품 · 제철)에서만 만듭니다.
// 화면 없이 테스트하려고 순수 함수로 두고, 무작위는 바깥에서 받습니다(테스트는 고정된 무작위를 넘김).
import type { Region } from "./specialties";

export type QuizKind = "region" | "material" | "season";
export const QUIZ_KINDS: QuizKind[] = ["region", "material", "season"];

export type QuizOption = { id: string; label: string };
export type QuizQuestion = {
  kind: QuizKind;
  /** 문제에 들어가는 말: 특산물 이름(region) · 특산품 이름(material) · 달 숫자(season) */
  subject: string;
  options: QuizOption[];
  answerId: string;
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

/** 정답이 아닌 것 중에서 n 개를 겹치지 않게 고릅니다. */
function others<T>(items: T[], n: number, rand: Random): T[] {
  return shuffle(items, rand).slice(0, n);
}

const WRONG = 2; // 보기는 정답 1 + 오답 2

/** "이 특산물은 어느 지역에서 날까?" — 보기는 지역 이름 */
function regionQuestion(regions: Region[], rand: Random): QuizQuestion | null {
  if (regions.length <= WRONG) return null;
  const region = pick(regions.filter((r) => r.specialties.length > 0), rand);
  if (!region) return null;
  const specialty = pick(region.specialties, rand);
  const wrong = others(regions.filter((r) => r.id !== region.id), WRONG, rand);
  return {
    kind: "region",
    subject: specialty.name,
    options: shuffle([region, ...wrong], rand).map((r) => ({ id: r.id, label: r.name })),
    answerId: region.id,
    specialtyId: specialty.id,
  };
}

/** "이 특산품은 어떤 재료로 만들까?" — 보기는 특산물 이름 */
function materialQuestion(regions: Region[], rand: Random): QuizQuestion | null {
  const all = regions.flatMap((r) => r.specialties);
  const withProducts = all.filter((s) => s.products.length > 0);
  if (withProducts.length === 0 || all.length <= WRONG) return null;
  const specialty = pick(withProducts, rand);
  const product = pick(specialty.products, rand);
  const wrong = others(all.filter((s) => s.id !== specialty.id), WRONG, rand);
  return {
    kind: "material",
    subject: product.name,
    options: shuffle([specialty, ...wrong], rand).map((s) => ({ id: s.id, label: s.name })),
    answerId: specialty.id,
    specialtyId: specialty.id,
  };
}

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
  const wrong = others(all.filter((s) => !s.seasonMonths.includes(month)), WRONG, rand);
  return {
    kind: "season",
    subject: String(month),
    options: shuffle([answer, ...wrong], rand).map((s) => ({ id: s.id, label: s.name })),
    answerId: answer.id,
    specialtyId: answer.id,
  };
}

/** 고른 종류의 문제 하나. 데이터가 모자라 만들 수 없으면 null (화면은 안내만 보여 줌). */
export function makeQuestion(regions: Region[], kind: QuizKind, rand: Random = Math.random): QuizQuestion | null {
  if (kind === "region") return regionQuestion(regions, rand);
  if (kind === "material") return materialQuestion(regions, rand);
  return seasonQuestion(regions, rand);
}
