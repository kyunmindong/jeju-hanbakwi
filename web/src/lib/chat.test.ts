import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchGuideUsage, postGuideChat } from "./api";
import { actionsToApply, chatErrorKind, chatQuestion, historyForServer, quizForServer, toGuideActions, type ChatMessage } from "./chat";
import { REGIONS } from "./specialties";

const factor = (f: string) => `[${f}]`;

describe("안내자 응답의 동작 읽기", () => {
  it("서버가 뺀 칸은 null · 거짓으로, 모르는 동작과 id 없는 동작은 버린다", () => {
    expect(
      toGuideActions([
        { type: "select_region", id: "gujwa" },
        { type: "open_specialty", id: "carrot" },
        { type: "open_place" },
        { type: "filter_places", car_free: true },
        { type: "filter_places", kind: "시장" },
        { type: "show_season", month: 12 },
        { type: "show_season", month: 0 },
        { type: "start_quiz", specialty_id: "carrot", quiz_kind: "nutrient" },
        { type: "start_quiz", quiz_kind: "riddle" },
        { type: "launch" },
        null,
      ]),
    ).toEqual([
      { type: "select_region", id: "gujwa" },
      { type: "open_specialty", id: "carrot" },
      { type: "filter_places", kind: null, carFree: true },
      { type: "filter_places", kind: "시장", carFree: false },
      { type: "show_season", month: 12 },
      { type: "start_quiz", specialtyId: "carrot", quizKind: "nutrient" },
      { type: "start_quiz", specialtyId: null, quizKind: null },
    ]);
    expect(toGuideActions(undefined)).toEqual([]);
  });
});

describe("바로 적용할 동작", () => {
  it("종류마다 첫 번째만 적용한다", () => {
    expect(
      actionsToApply([
        { type: "open_specialty", id: "carrot" },
        { type: "select_region", id: "gujwa" },
        { type: "open_specialty", id: "radish" },
        { type: "show_season", month: 12 },
      ]),
    ).toEqual([
      { type: "open_specialty", id: "carrot" },
      { type: "select_region", id: "gujwa" },
      { type: "show_season", month: 12 },
    ]);
  });
});

describe("서버로 보낼 대화", () => {
  it("퀴즈 칸은 빼고 글만, 최근 12개, 마지막이 사용자 글일 때만", () => {
    const msgs: ChatMessage[] = [];
    for (let i = 0; i < 10; i++) {
      msgs.push({ role: "user", text: `질문 ${i}` });
      msgs.push({ role: "assistant", text: `답 ${i}`, actions: [] });
    }
    msgs.push({ role: "quiz", quiz: { question: chatQuestion(REGIONS, null, "season", 1)!, chosen: null } });
    msgs.push({ role: "user", text: "힌트 줘" });
    const h = historyForServer(msgs);
    expect(h).toHaveLength(12);
    expect(h.at(-1)).toEqual({ role: "user", text: "힌트 줘" });
    expect(h.every((m) => m.role === "user" || m.role === "assistant")).toBe(true);
    expect(historyForServer([{ role: "assistant", text: "안녕", actions: [] }])).toEqual([]);
  });

  it("긴 글은 서버 제한(사용자 500자 · 안내자 2000자)에 맞춰 자른다", () => {
    const h = historyForServer([
      { role: "assistant", text: "가".repeat(3000), actions: [] },
      { role: "user", text: "나".repeat(800) },
    ]);
    expect(h[0].text).toHaveLength(2000);
    expect(h[1].text).toHaveLength(500);
  });
});

describe("대화 속 퀴즈", () => {
  it("특산물을 정하면 그 특산물에 대한 문제를 낸다(문제는 lib/quiz.ts 규칙 그대로)", () => {
    for (const id of ["carrot", "tangerine", "peanut", "green-tea", "bracken"]) {
      const q = chatQuestion(REGIONS, id, null, 1);
      expect(q?.specialtyId, id).toBe(id);
    }
    const q = chatQuestion(REGIONS, "carrot", "environment", 5)!;
    expect(q.kind).toBe("environment");
    expect(q.specialtyId).toBe("carrot");
  });

  it("그 특산물로 낼 문제가 없으면 아무 문제나, 데이터가 없으면 null", () => {
    // 오메기떡은 환경 글에 이름이 나오지 않아 환경 문제가 없습니다 → 다른 특산물의 환경 문제
    const q = chatQuestion(REGIONS, "omegi", "environment", 1);
    expect(q).not.toBeNull();
    expect(q!.kind).toBe("environment");
    expect(chatQuestion([], "carrot", null, 1)).toBeNull();
  });

  it("힌트를 부탁할 때 서버에 보내는 퀴즈: 고르기 전에는 chosen 이 null, 환경 보기는 그 언어 이름으로", () => {
    const question = chatQuestion(REGIONS, "carrot", "environment", 1)!;
    const before = quizForServer({ question, chosen: null }, "구좌 당근이 잘 자라는 까닭은?", factor);
    expect(before.chosen).toBeNull();
    expect(before.answer).toBe("[흙]");
    expect(before.options).toHaveLength(4);
    expect(before.explain).toContain("당근");
    const wrong = question.options.find((o) => o.id !== question.answerId)!;
    expect(quizForServer({ question, chosen: wrong.id }, "q", factor).chosen).toBe(`[${wrong.label}]`);
  });
});

describe("안내자 부르기", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("POST /guide/chat?lang= 로 보내고, 동작을 화면용으로 바꿔 돌려준다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ reply: "구좌예요", level: "deep", actions: [{ type: "select_region", id: "gujwa" }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const out = await postGuideChat({ messages: [{ role: "user", text: "구좌" }], level: "easy", month: 12, quiz: null }, "en");
    expect(out).toEqual({ reply: "구좌예요", level: "deep", actions: [{ type: "select_region", id: "gujwa" }] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/guide\/chat\?lang=en$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body).month).toBe(12);
  });

  it("실패하면 오류 번호를 담아 던지고, 503 · 429 는 안내를 따로 한다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    const err = await postGuideChat({ messages: [{ role: "user", text: "a" }], level: "easy", month: 1, quiz: null }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(503);
    expect(chatErrorKind(503)).toBe("notReady");
    expect(chatErrorKind(429)).toBe("tooFast");
    expect(chatErrorKind(502)).toBe("failed");
    expect(chatErrorKind(null)).toBe("failed");
  });

  it("기기 번호를 늘 보내고, 본인 키는 있을 때만 머리글로 보낸다(본문에는 넣지 않음)", async () => {
    const ok = () => new Response(JSON.stringify({ reply: "네", level: "easy", actions: [] }), { status: 200 });
    const fetchMock = vi.fn().mockImplementation(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const body = { messages: [{ role: "user" as const, text: "a" }], level: "easy" as const, month: 1, quiz: null };
    await postGuideChat(body, "ko", { deviceId: "dev-1", userKey: null });
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "Content-Type": "application/json", "X-Device-Id": "dev-1" });
    await postGuideChat(body, "ko", { deviceId: "dev-1", userKey: "MY_KEY_0123456789abcdef" });
    const init = fetchMock.mock.calls[1][1];
    expect(init.headers["X-Gemini-Key"]).toBe("MY_KEY_0123456789abcdef");
    expect(init.body).not.toContain("MY_KEY");
  });

  it("무료를 다 쓰면(401 · 402) 키 넣기, 틀린 키 400, 키로 물을 때의 429 는 키 한도 안내", () => {
    expect(chatErrorKind(401)).toBe("needKey");
    expect(chatErrorKind(402)).toBe("needKey");
    expect(chatErrorKind(400, true)).toBe("badKey");
    expect(chatErrorKind(429, true)).toBe("keyLimited");
    expect(chatErrorKind(429, false)).toBe("tooFast");
  });

  it("남은 무료 횟수는 기기 번호로 묻고, 이상한 값은 0~한도 안으로", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ limit: 3, used: 1, left: 2 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchGuideUsage("dev-1")).toEqual({ limit: 3, used: 1, left: 2 });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/guide\/usage$/);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "X-Device-Id": "dev-1" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ limit: 3, left: 9 }), { status: 200 })));
    expect((await fetchGuideUsage("d")).left).toBe(3);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    await expect(fetchGuideUsage("d")).rejects.toBeInstanceOf(ApiError);
  });
});
