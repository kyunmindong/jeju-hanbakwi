import { describe, expect, it } from "vitest";
import { QUIZ_KINDS, WRONG, makeQuestion, nutrientLabel, seededRandom } from "./quiz";
import { REGIONS, type Region } from "./specialties";

const ALL = REGIONS.flatMap((r) => r.specialties);
const byId = (id: string) => ALL.find((s) => s.id === id)!;
const regionOf = (id: string) => REGIONS.find((r) => r.specialties.some((s) => s.id === id))!;
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe("퀴즈 만들기 (지금 데이터로만, 모호하지 않게)", () => {
  it("같은 씨앗이면 같은 문제 (테스트가 흔들리지 않게)", () => {
    for (const kind of QUIZ_KINDS) expect(makeQuestion(REGIONS, kind, seededRandom(7))).toEqual(makeQuestion(REGIONS, kind, seededRandom(7)));
  });

  it("어느 종류든 보기는 4개, 겹치지 않고, 정답이 보기 안에 있다", () => {
    for (const kind of QUIZ_KINDS) {
      for (const seed of SEEDS) {
        const q = makeQuestion(REGIONS, kind, seededRandom(seed))!;
        expect(q, `${kind} ${seed}`).not.toBeNull();
        expect(q.options).toHaveLength(WRONG + 1);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(WRONG + 1);
        expect(new Set(q.options.map((o) => o.label)).size).toBe(WRONG + 1);
        expect(q.options.map((o) => o.id)).toContain(q.answerId);
      }
    }
  });

  it("환경 맞히기: 설명 글이 그 특산물을 직접 말하고, 오답 환경은 그 지역에 소개되지 않은 것", () => {
    const asked = new Set<string>();
    for (const seed of SEEDS) {
      const q = makeQuestion(REGIONS, "environment", seededRandom(seed))!;
      const region = regionOf(q.specialtyId);
      asked.add(q.specialtyId);
      expect(q.subject).toBe(byId(q.specialtyId).name);
      const env = region.environment.find((e) => e.text === q.explain)!;
      expect(env, `${seed}`).toBeDefined();
      expect(env.factor).toBe(q.answerId);
      expect(env.specialties).toContain(q.specialtyId);
      for (const o of q.options.filter((o) => o.id !== q.answerId)) {
        expect(region.environment.some((e) => e.factor === o.id), `${seed} ${o.id}`).toBe(false);
      }
    }
    // 오메기떡 · 흑돼지처럼 설명 글에 이름이 나오지 않는 것은 묻지 않습니다.
    expect(asked.has("omegi")).toBe(false);
    expect(asked.has("black-pork")).toBe(false);
    expect(asked.has("carrot")).toBe(true);
  });

  it("환경 연결: 이어 둔 특산물은 같은 지역의 것이고, 그 글에 이름(또는 줄임말)이 나온다", () => {
    for (const r of REGIONS) {
      for (const e of r.environment) {
        for (const id of e.specialties ?? []) {
          const s = r.specialties.find((x) => x.id === id);
          expect(s, `${r.id} ${id}`).toBeDefined();
          // "노지 감귤" → 귤, "청보리" → 보리처럼 이름 끝 두세 글자가 글에 나와야 합니다(지어 붙이지 않았다는 확인).
          const words = s!.name.split(/[\s·]+/);
          const tail = words[words.length - 1];
          // 녹차는 "찻잎"으로 나옵니다(차의 잎).
          const hits = [s!.name, ...words, tail.slice(-2), tail.slice(-1), ...(id === "green-tea" ? ["찻잎"] : [])].some((w) => w.length > 0 && e.text.includes(w));
          expect(hits, `${r.id} ${id}: ${e.text}`).toBe(true);
        }
      }
    }
  });

  it("성분 맞히기: 정답 성분은 그 특산물에만 소개됐고, 오답은 그 특산물에 소개되지 않은 다른 종류의 성분", () => {
    for (const seed of SEEDS) {
      const q = makeQuestion(REGIONS, "nutrient", seededRandom(seed))!;
      const s = byId(q.specialtyId);
      const own = [...s.nutrients, ...s.products.flatMap((p) => p.nutrients)].map((n) => nutrientLabel(n.name).toLowerCase());
      expect(own).toContain(q.answerId);
      // 다른 특산물에는 같은 이름의 성분이 없습니다(정답이 하나뿐).
      for (const o of ALL.filter((x) => x.id !== s.id)) {
        const theirs = [...o.nutrients, ...o.products.flatMap((p) => p.nutrients)].map((n) => nutrientLabel(n.name).toLowerCase());
        expect(theirs, `${seed} ${o.id}`).not.toContain(q.answerId);
      }
      for (const o of q.options.filter((o) => o.id !== q.answerId)) expect(own, `${seed} ${o.id}`).not.toContain(o.id);
      expect(q.explain.startsWith(s.nutrients.find((n) => nutrientLabel(n.name).toLowerCase() === q.answerId)!.name)).toBe(true);
    }
  });

  it("성분 맞히기: 식이섬유 · 단백질처럼 여러 특산물에 나오는 성분은 보기에 나오지 않는다", () => {
    for (const seed of SEEDS) {
      const q = makeQuestion(REGIONS, "nutrient", seededRandom(seed))!;
      for (const o of q.options) expect(["식이섬유", "단백질", "비타민 c", "칼륨"]).not.toContain(o.id);
    }
  });

  it("제철 맞히기: 정답은 그 달이 제철(일 년 내내는 빼고), 오답은 그 달이 제철이 아니다", () => {
    for (const seed of SEEDS) {
      const q = makeQuestion(REGIONS, "season", seededRandom(seed))!;
      const m = Number(q.subject);
      for (const o of q.options) {
        const s = byId(o.id);
        if (o.id === q.answerId) {
          expect(s.seasonMonths).toContain(m);
          expect(s.seasonMonths.length).toBeLessThan(12);
        } else expect(s.seasonMonths).not.toContain(m);
      }
    }
  });

  it("데이터가 모자라면 null (화면은 안내만 보여 줌) — 옛 서버처럼 환경 연결이 없을 때도", () => {
    expect(makeQuestion([], "environment")).toBeNull();
    expect(makeQuestion([], "nutrient")).toBeNull();
    expect(makeQuestion([], "season")).toBeNull();
    const unlinked: Region[] = REGIONS.map((r) => ({ ...r, environment: r.environment.map(({ factor, text }) => ({ factor, text })) }));
    expect(makeQuestion(unlinked, "environment")).toBeNull();
  });
});
