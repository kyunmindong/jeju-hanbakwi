import { describe, expect, it } from "vitest";
import { QUIZ_KINDS, makeQuestion, seededRandom } from "./quiz";
import { REGIONS } from "./specialties";

const ALL = REGIONS.flatMap((r) => r.specialties);
const byId = (id: string) => ALL.find((s) => s.id === id)!;

describe("퀴즈 만들기 (지금 데이터로만)", () => {
  it("같은 씨앗이면 같은 문제 (테스트가 흔들리지 않게)", () => {
    expect(makeQuestion(REGIONS, "region", seededRandom(7))).toEqual(makeQuestion(REGIONS, "region", seededRandom(7)));
  });

  it("어느 종류든 보기는 3개, 겹치지 않고, 정답이 보기 안에 있다", () => {
    for (const kind of QUIZ_KINDS) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = makeQuestion(REGIONS, kind, seededRandom(seed))!;
        expect(q, `${kind} ${seed}`).not.toBeNull();
        expect(q.options).toHaveLength(3);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(3);
        expect(q.options.map((o) => o.id)).toContain(q.answerId);
      }
    }
  });

  it("지역 맞히기: 정답 지역에 그 특산물이 있고, 다른 보기 지역에는 없다", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = makeQuestion(REGIONS, "region", seededRandom(seed))!;
      for (const o of q.options) {
        const has = REGIONS.find((r) => r.id === o.id)!.specialties.some((s) => s.id === q.specialtyId);
        expect(has, `${seed} ${o.id}`).toBe(o.id === q.answerId);
      }
      expect(q.subject).toBe(byId(q.specialtyId).name);
    }
  });

  it("재료 맞히기: 문제의 특산품은 정답 특산물로 만든 것이다", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = makeQuestion(REGIONS, "material", seededRandom(seed))!;
      expect(byId(q.answerId).products.map((p) => p.name)).toContain(q.subject);
      for (const o of q.options.filter((o) => o.id !== q.answerId)) {
        expect(byId(o.id).products.map((p) => p.name)).not.toContain(q.subject);
      }
    }
  });

  it("제철 맞히기: 정답만 그 달이 제철이고, 일 년 내내 나는 것은 정답이 되지 않는다", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = makeQuestion(REGIONS, "season", seededRandom(seed))!;
      const month = Number(q.subject);
      expect(month).toBeGreaterThanOrEqual(1);
      expect(month).toBeLessThanOrEqual(12);
      const answer = byId(q.answerId);
      expect(answer.seasonMonths).toContain(month);
      expect(answer.seasonMonths.length).toBeLessThan(12);
      for (const o of q.options.filter((o) => o.id !== q.answerId)) {
        expect(byId(o.id).seasonMonths).not.toContain(month);
      }
    }
  });

  it("데이터가 모자라면 문제를 지어내지 않고 null", () => {
    expect(makeQuestion([], "region")).toBeNull();
    expect(makeQuestion([], "material")).toBeNull();
    expect(makeQuestion([], "season")).toBeNull();
    expect(makeQuestion(REGIONS.slice(0, 1), "region")).toBeNull();
  });
});
