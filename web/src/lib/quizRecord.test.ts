import { describe, expect, it } from "vitest";
import type { KeyStore } from "./guideAccess";
import { badgeStatus, clearRecord, dayKey, emptyRecord, loadRecord, mergeRecords, newBadges, parseRecord, recordAnswer, recordRound, sameRecord, saveRecord, type QuizRecord } from "./quizRecord";
import { QUIZ_RECORD_TEXT } from "./quizRecordText";
import { LANGS } from "./i18n";

function memoryStore(): KeyStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

const answer = (r: QuizRecord, specialtyId: string, right: boolean, type: "food" | "region" | "season" | "life" = "food", day = "2026-12-04") =>
  recordAnswer(r, { type, specialtyId, right, day });

const earned = (r: QuizRecord) => badgeStatus(r).filter((b) => b.earned).map((b) => b.id);

describe("퀴즈 기록", () => {
  it("문제를 풀면 푼 수 · 맞힌 수 · 유형별 · 맞힌 특산물 · 푼 날이 쌓임(같은 특산물 · 같은 날은 한 번)", () => {
    let r = emptyRecord();
    r = answer(r, "gamgyul", true);
    r = answer(r, "gamgyul", true, "region");
    r = answer(r, "bangeo", false, "season", "2026-12-05");
    expect(r).toMatchObject({ answered: 3, correct: 2, learned: ["gamgyul"], days: ["2026-12-04", "2026-12-05"] });
    expect(r.byType).toEqual({ food: 1, region: 1, season: 0, life: 0 });
  });

  it("판을 끝내면 판 수, 다 맞혔으면 만점 판. 빈 판은 세지 않음", () => {
    let r = recordRound(emptyRecord(), [{ id: "a", right: true }, { id: "b", right: false }]);
    r = recordRound(r, [{ id: "c", right: true }, { id: "d", right: true }, { id: "e", right: true }]);
    r = recordRound(r, []);
    expect(r.rounds).toBe(2);
    expect(r.perfect).toBe(1);
  });

  it("배지 여섯 개: 처음엔 하나도 없고, 조건을 채우면 받음. 진행도는 목표를 넘지 않음", () => {
    expect(earned(emptyRecord())).toEqual([]);
    let r = emptyRecord();
    r = recordRound(r, [{ id: "a", right: true }]);
    expect(earned(r)).toEqual(["first", "perfect"]);

    (["food", "region", "season", "life"] as const).forEach((t, i) => (r = answer(r, `s${i}`, true, t, `2026-12-0${i + 1}`)));
    expect(earned(r)).toEqual(["first", "perfect", "allTypes", "days"]);

    for (let i = 4; i < 30; i++) r = answer(r, `s${i}`, i % 2 === 0);
    expect(earned(r)).toEqual(["first", "perfect", "allTypes", "expert", "steady", "days"]);
    expect(badgeStatus(r).find((b) => b.id === "expert")).toEqual({ id: "expert", value: 10, goal: 10, earned: true });
  });

  it("새로 받은 배지만 알려 줌", () => {
    const before = recordRound(emptyRecord(), [{ id: "a", right: false }]);
    const after = recordRound(before, [{ id: "b", right: true }]);
    expect(newBadges(emptyRecord(), before)).toEqual(["first"]);
    expect(newBadges(before, after)).toEqual(["perfect"]);
    expect(newBadges(after, after)).toEqual([]);
  });

  it("저장 · 읽기 · 지우기, 이상한 저장 글은 빈 기록", () => {
    const store = memoryStore();
    expect(loadRecord(store)).toEqual(emptyRecord());
    const r = recordRound(answer(emptyRecord(), "gamgyul", true), [{ id: "a", right: true }]);
    saveRecord(r, store);
    expect(loadRecord(store)).toEqual(r);
    clearRecord(store);
    expect(loadRecord(store)).toEqual(emptyRecord());

    expect(parseRecord("{깨진 글")).toEqual(emptyRecord());
    expect(parseRecord(JSON.stringify({ answered: -3, correct: "x", learned: ["a", "a", 1], byType: { food: 2 } }))).toMatchObject({ answered: 0, correct: 0, learned: ["a"], byType: { food: 2, region: 0 } });
    // 저장소를 못 써도 멈추지 않음
    expect(loadRecord(null)).toEqual(emptyRecord());
    const broken: KeyStore = { getItem: () => { throw new Error("막힘"); }, setItem: () => { throw new Error("막힘"); }, removeItem: () => { throw new Error("막힘"); } };
    expect(loadRecord(broken)).toEqual(emptyRecord());
    expect(() => saveRecord(r, broken)).not.toThrow();
  });

  it("날짜는 이 기기 날짜 YYYY-MM-DD", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("4개 언어 모두 배지 여섯 개의 이름 · 조건이 있음", () => {
    for (const { code: lang } of LANGS) {
      const t = QUIZ_RECORD_TEXT[lang];
      for (const b of badgeStatus(emptyRecord())) {
        expect(t.badges[b.id].name, `${lang} ${b.id}`).not.toBe("");
        expect(t.badges[b.id].how, `${lang} ${b.id}`).not.toBe("");
      }
    }
  });
});

describe("두 기기 기록 합치기(계정 저장을 켤 때)", () => {
  it("수는 큰 쪽, 맞힌 특산물 · 푼 날은 합침(겹치지 않게, 날은 차례대로)", () => {
    const a = answer(answer(emptyRecord(), "tangerine", true, "food", "2026-12-05"), "omegi", false, "food", "2026-12-05");
    const b = answer(emptyRecord(), "carrot", true, "season", "2026-12-01");
    const m = mergeRecords(a, b);
    expect(m.answered).toBe(2);
    expect(m.correct).toBe(1);
    expect(m.byType).toEqual({ food: 1, region: 0, season: 1, life: 0 });
    expect(m.learned).toEqual(["tangerine", "carrot"]);
    expect(m.days).toEqual(["2026-12-01", "2026-12-05"]);
    // 같은 기록을 합쳐도 늘지 않음
    expect(sameRecord(mergeRecords(a, a), a)).toBe(true);
  });

  it("4개 언어 모두 저장 안내 · 계정 저장 · 다시 풀기 · 지역 글이 있다", () => {
    for (const { code: lang } of LANGS) {
      const t = QUIZ_RECORD_TEXT[lang];
      for (const s of [t.deviceTitle, t.deviceBody, t.guestHint, t.linkConsent, t.link, t.linkedTitle, t.unlink, t.unlinkAsk, t.syncFailed]) expect(s).not.toBe("");
      expect(t.retryWrong(2)).toContain("2");
      expect(t.goRegion("구좌")).toContain("구좌");
    }
  });
});
