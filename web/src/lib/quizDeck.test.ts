import { describe, expect, it } from "vitest";
import { LANGS } from "./i18n";
import { PER_ROUND, QUIZ_BANK, SEASON_MAX, advance, choose, deckIds, deckPhase, makeDeckQuestion, nextRound, playNextRound, resetScore, retryWrong, shuffleDeck, startDeck, wrongIds } from "./quizDeck";
import { REGIONS } from "./specialties";

const all = REGIONS.flatMap((r) => r.specialties);
const byName = (name: string) => all.find((s) => s.name === name)!;
const near = (m: number) => [((m + 10) % 12) + 1, m, (m % 12) + 1];

describe("퀴즈 덱 만들기", () => {
  it("문제은행 · 지역 · 이번 달 제철 문제가 모두 들어가고, id 는 겹치지 않는다", () => {
    const ids = deckIds(REGIONS, 12);
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of QUIZ_BANK) expect(ids).toContain(b.id);
    expect(ids.filter((id) => id.startsWith("region:")).length).toBeGreaterThanOrEqual(8);
    const season = ids.filter((id) => id.startsWith("season:"));
    expect(season.length).toBeGreaterThan(0);
    expect(season.length).toBeLessThanOrEqual(SEASON_MAX);
  });

  it("문제은행의 특산물은 모두 지금 데이터에 있다(없으면 문제를 낼 수 없음)", () => {
    const known = new Set(all.map((s) => s.id));
    for (const b of QUIZ_BANK) expect(known, b.id).toContain(b.specialty);
  });

  it("모든 달 · 모든 언어에서 문제마다 보기 3개(서로 다름), 정답은 보기 속에 하나, 풀이가 있다", () => {
    for (let month = 1; month <= 12; month++) {
      for (const id of deckIds(REGIONS, month)) {
        for (const { code } of LANGS) {
          const q = makeDeckQuestion(id, REGIONS, code, month, 7);
          expect(q, `${id} ${code}`).not.toBeNull();
          expect(q!.options).toHaveLength(3);
          expect(new Set(q!.options).size, `${id} ${code}`).toBe(3);
          expect(q!.options.filter((o) => o === q!.answer)).toHaveLength(1);
          expect(q!.explain.length).toBeGreaterThan(5);
        }
      }
    }
  });

  it("문제은행: 정답 낱말이 문제 글에 그대로 들어 있지 않다(문제만 읽고 맞히지 않게)", () => {
    for (const b of QUIZ_BANK) {
      for (const { code } of LANGS) {
        const t = b[code];
        if (!t) continue;
        expect(t.q.includes(t.answer), `${b.id} ${code}`).toBe(false);
      }
    }
  });

  it("지역 문제: 정답은 그 지역 특산물, 오답은 그 지역에 없는 종류라 실제로 그 지역에서도 나는 것이 오답이 되지 않는다", () => {
    for (const r of REGIONS) {
      const q = makeDeckQuestion(`region:${r.id}`, REGIONS, "ko", 12, 3);
      if (!q) continue;
      expect(r.specialties.map((s) => s.name)).toContain(q.answer);
      const here = new Set(r.specialties.map((s) => s.category));
      for (const o of q.options.filter((o) => o !== q.answer)) expect(here.has(byName(o).category), `${r.id} ${o}`).toBe(false);
      expect(q.question).toContain(r.name);
    }
  });

  it("제철 문제: 이번 달을 알려 주고, 정답은 이번 달 제철(일 년 내내 제외), 오답은 앞뒤 달까지 제철이 아니다", () => {
    for (let month = 1; month <= 12; month++) {
      for (const id of deckIds(REGIONS, month).filter((id) => id.startsWith("season:"))) {
        const q = makeDeckQuestion(id, REGIONS, "ko", month, 5)!;
        expect(q.question).toContain(`${month}월`);
        const answer = byName(q.answer);
        expect(answer.seasonMonths).toContain(month);
        expect(answer.seasonMonths.length).toBeLessThan(12);
        for (const o of q.options.filter((o) => o !== q.answer)) {
          expect(near(month).some((m) => byName(o).seasonMonths.includes(m)), `${month} ${o}`).toBe(false);
        }
      }
    }
  });

  it("같은 문제 · 같은 씨앗이면 언어를 바꿔도 정답 자리가 같다(풀다가 언어를 바꿔도 같은 문제)", () => {
    for (const id of deckIds(REGIONS, 4)) {
      const ko = makeDeckQuestion(id, REGIONS, "ko", 4, 11)!;
      const again = makeDeckQuestion(id, REGIONS, "ko", 4, 11)!;
      expect(again).toEqual(ko);
      if (id.startsWith("region:") || id.startsWith("season:")) continue; // 데이터 이름은 REGIONS(한국어)뿐이라 문제은행만 비교
      const en = makeDeckQuestion(id, REGIONS, "en", 4, 11)!;
      expect(en.options.indexOf(en.answer)).toBe(ko.options.indexOf(ko.answer));
    }
  });
});

describe("3문제씩 내기", () => {
  it("섞은 덱을 3문제씩 끝까지 내면 모든 문제가 한 번씩만 나오고, 끝나면 빈 판", () => {
    const ids = deckIds(REGIONS, 12);
    const order = shuffleDeck(ids, 42);
    expect([...order].sort()).toEqual([...ids].sort());
    expect(shuffleDeck(ids, 42)).toEqual(order);
    expect(shuffleDeck(ids, 43)).not.toEqual(order);
    const seen: string[] = [];
    let pos = 0;
    for (;;) {
      const round = nextRound(order, pos);
      if (round.ids.length === 0) break;
      expect(round.ids.length).toBeLessThanOrEqual(PER_ROUND);
      seen.push(...round.ids);
      pos = round.pos;
    }
    expect(seen).toEqual(order);
    expect(new Set(seen).size).toBe(ids.length);
  });
});

describe("한 판씩 풀기 상태", () => {
  const ids = ["a", "b", "c", "d", "e"];
  it("3문제 → 판 결과 → 남은 2문제 → 덱 끝, 점수는 덱 전체로 센다", () => {
    let s = startDeck(ids, 1);
    expect(deckPhase(s)).toBe("question");
    expect(s.round).toHaveLength(3);
    for (const right of [true, false, true]) {
      s = choose(s, 0, right);
      s = choose(s, 1, !right); // 두 번 고를 수 없음
      s = advance(s);
    }
    expect(deckPhase(s)).toBe("result");
    expect(s.picks.map((p) => p.right)).toEqual([true, false, true]);
    expect([s.correct, s.total]).toEqual([2, 3]);
    s = playNextRound(s);
    expect(s.round).toHaveLength(2);
    expect(s.picks).toEqual([]);
    s = advance(s); // 고르지 않으면 넘어가지 않음
    expect(s.index).toBe(0);
    for (const right of [false, true]) s = advance(choose(s, 2, right));
    expect(deckPhase(s)).toBe("done");
    expect([s.correct, s.total]).toEqual([3, 5]);
    expect(playNextRound(s)).toBe(s);
    expect(new Set([...startDeck(ids, 1).round, ...playNextRound({ ...startDeck(ids, 1), index: 3 }).round]).size).toBe(5);
  });
  it("덱이 비면 바로 끝", () => {
    expect(deckPhase(startDeck([], 1))).toBe("done");
  });
});

describe("기록 지우기와 함께 점수 비우기", () => {
  it("resetScore: 지금까지 점수만 0, 판 · 문제 자리는 그대로", () => {
    const ids = deckIds(REGIONS, 12);
    const s = choose(startDeck(ids, 1), 0, true);
    expect(s.total).toBe(1);
    const r = resetScore(s);
    expect([r.correct, r.total]).toEqual([0, 0]);
    expect([r.index, r.chosen, r.round]).toEqual([s.index, s.chosen, s.round]);
  });
});

describe("틀린 문제 다시 풀기", () => {
  const play = (rights: boolean[]) => {
    let s = startDeck(["a", "b", "c", "d", "e", "f"], 1);
    for (const r of rights) s = advance(choose(s, 0, r));
    return s;
  };

  it("판이 끝나면 틀린 문제만 한 판으로, 덱의 다음 자리는 그대로", () => {
    const s = play([true, false, false]);
    expect(deckPhase(s)).toBe("result");
    const wrong = wrongIds(s);
    expect(wrong).toHaveLength(2);
    const r = retryWrong(s);
    expect(r.round).toEqual(wrong);
    expect(r.pos).toBe(s.pos);
    expect(deckPhase(r)).toBe("question");
    // 다시 푼 판이 끝나면 원래 덱의 다음 판으로 이어 감
    const done = advance(choose(advance(choose(r, 0, true)), 0, true));
    expect(deckPhase(done)).toBe("result");
    expect(playNextRound(done).round).toEqual(s.order.slice(3, 6));
  });

  it("틀린 것이 없거나 아직 푸는 중이면 그대로", () => {
    const all = play([true, true, true]);
    expect(retryWrong(all)).toBe(all);
    const mid = play([false]);
    expect(retryWrong(mid)).toBe(mid);
  });
});
