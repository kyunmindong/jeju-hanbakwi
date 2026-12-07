import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, deleteMe, deleteQuizRecord, fetchMe, fetchQuizRecord, postLogin, postSignup, putQuizRecord, toMemberInfo } from "./api";
import type { KeyStore } from "./guideAccess";
import { MESSAGES } from "./i18n";
import { canSignup, clearToken, errorMessage, formatDateTime, isLoginId, isNickname, isPassword, loadToken, saveToken, signupProblems } from "./member";

function fakeStore(init: Record<string, string> = {}): KeyStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcde";
const ok = { loginId: "jeju_fan", nickname: "감귤러버", password: "abcd1234", password2: "abcd1234" };

afterEach(() => {
  vi.unstubAllGlobals();
  clearToken(fakeStore());
});

describe("칸 검사 (서버 규칙과 같게)", () => {
  it("아이디: 영문 소문자로 시작, 소문자 · 숫자 · _ 4~20자. 대문자 · 앞뒤 빈칸은 서버처럼 받아 준다", () => {
    expect(isLoginId("jeju_fan")).toBe(true);
    expect(isLoginId(" Jeju_Fan ")).toBe(true);
    expect(isLoginId("abc")).toBe(false);
    expect(isLoginId("a".repeat(21))).toBe(false);
    expect(isLoginId("1jeju")).toBe(false);
    expect(isLoginId("_jeju")).toBe(false);
    expect(isLoginId("jeju-fan")).toBe(false);
    expect(isLoginId("제주팬팬")).toBe(false);
  });

  it("닉네임: 앞뒤 빈칸을 뺀 2~12자 (한글 · 이모지도 한 글자)", () => {
    expect(isNickname("  감귤  ")).toBe(true);
    expect(isNickname("귤")).toBe(false);
    expect(isNickname("가".repeat(12))).toBe(true);
    expect(isNickname("가".repeat(13))).toBe(false);
    expect(isNickname("🍊🍊")).toBe(true);
    expect(isNickname("줄\n바꿈")).toBe(false);
  });

  it("비밀번호: 8~64자, 영문과 숫자를 모두", () => {
    expect(isPassword("abcd1234")).toBe(true);
    expect(isPassword("abc1234")).toBe(false);
    expect(isPassword("abcdefgh")).toBe(false);
    expect(isPassword("12345678")).toBe(false);
    expect(isPassword("a1".repeat(33))).toBe(false);
  });

  it("틀린 칸만 알려 주고, 비어 있는 칸은 아직 틀렸다고 하지 않는다", () => {
    expect(signupProblems({ loginId: "", nickname: "", password: "", password2: "" })).toEqual([]);
    expect(signupProblems(ok)).toEqual([]);
    expect(signupProblems({ ...ok, loginId: "AB" })).toEqual(["loginId"]);
    expect(signupProblems({ ...ok, password2: "abcd12345" })).toEqual(["password2"]);
    // 아이디와 같은 비밀번호(대소문자만 다른 것도)
    expect(signupProblems({ loginId: "jeju1234", nickname: "감귤", password: "JEJU1234", password2: "JEJU1234" })).toEqual(["pwSameAsId"]);
  });

  it("가입 단추: 칸이 모두 맞고, 필수 동의 둘 다, 방침 버전이 있을 때만", () => {
    const yes = { over14: true, agree: true };
    expect(canSignup(ok, yes, "2026-12-04")).toBe(true);
    expect(canSignup(ok, { over14: false, agree: true }, "2026-12-04")).toBe(false);
    expect(canSignup(ok, { over14: true, agree: false }, "2026-12-04")).toBe(false);
    expect(canSignup(ok, yes, null)).toBe(false);
    expect(canSignup({ ...ok, password2: "" }, yes, "2026-12-04")).toBe(false);
    expect(canSignup({ ...ok, nickname: "a" }, yes, "2026-12-04")).toBe(false);
  });
});

describe("회원 토큰 저장", () => {
  it("저장 · 읽기 · 지우기", () => {
    const store = fakeStore();
    expect(loadToken(store)).toBeNull();
    saveToken(TOKEN, store);
    expect(loadToken(store)).toBe(TOKEN);
    clearToken(store);
    expect(loadToken(store)).toBeNull();
    expect(store.data.size).toBe(0);
  });

  it("저장소에 이상한 값이 있으면 쓰지 않는다", () => {
    expect(loadToken(fakeStore({ "jeju-gotgan-member-token": "<script>" }))).toBeNull();
  });

  it("저장소가 막혀 있어도 이번 방문 동안은 기억한다", () => {
    const broken: KeyStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    saveToken(TOKEN, broken);
    expect(loadToken(broken)).toBe(TOKEN);
    clearToken(broken);
    expect(loadToken(broken)).toBeNull();
  });
});

describe("회원 주소 부르기", () => {
  it("가입: 서버 모양(snake_case)으로 보내고, 토큰과 회원 정보를 돌려준다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ token: TOKEN, member: { login_id: "jeju_fan", nickname: "감귤러버", joined_at: "2026-12-04T10:00:00+00:00" } }), { status: 201 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await postSignup({ ...ok, over14: true, agreePrivacy: true, privacyVersion: "2026-12-04" });
    expect(res).toEqual({ token: TOKEN, member: { loginId: "jeju_fan", nickname: "감귤러버", joinedAt: "2026-12-04T10:00:00+00:00", isAdmin: false } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/members\/signup$/);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      login_id: "jeju_fan",
      nickname: "감귤러버",
      password: "abcd1234",
      over_14: true,
      agree_privacy: true,
      privacy_version: "2026-12-04",
    });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("내 정보 · 탈퇴는 회원 토큰을 Authorization: Bearer 로 보낸다", async () => {
    const me = { login_id: "jeju_fan", nickname: "감귤러버", joined_at: "a", privacy_version: "2026-12-04", privacy_agreed_at: "b" };
    const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(me), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchMe(TOKEN)).toEqual(toMemberInfo(me));
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await deleteMe(TOKEN, "abcd1234");
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toMatch(/\/members\/me$/);
    expect(init.method).toBe("DELETE");
    expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(init.body)).toEqual({ password: "abcd1234" });
  });

  it("실패하면 상태 번호와 서버 설명(detail)을 ApiError 로 던진다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "아이디 또는 비밀번호가 맞지 않아요" }), { status: 401 })));
    const err = await postLogin("jeju_fan", "wrong123").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(401);
    expect(err.detail).toBe("아이디 또는 비밀번호가 맞지 않아요");

    // 설명이 JSON 이 아니어도 죽지 않는다
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Internal Server Error", { status: 500 })));
    const err2 = await postLogin("jeju_fan", "abcd1234").catch((e) => e);
    expect(err2.status).toBe(500);
    expect(err2.detail).toBe("");
  });
});

describe("오류 문구", () => {
  const ko = MESSAGES.ko.member.errors;
  const en = MESSAGES.en.member.errors;

  it("한국어 화면은 서버 설명을 그대로, 다른 언어는 상태 번호에 맞는 번역 문구", () => {
    const taken = new ApiError(409, "/members/signup", "이미 쓰는 아이디예요. 다른 아이디를 적어 주세요.");
    expect(errorMessage(taken, "ko", ko)).toBe("이미 쓰는 아이디예요. 다른 아이디를 적어 주세요.");
    expect(errorMessage(taken, "en", en)).toBe(en.idTaken);
    expect(errorMessage(new ApiError(429, "/x", "빠름"), "ja", MESSAGES.ja.member.errors)).toBe(MESSAGES.ja.member.errors.tooFast);
    expect(errorMessage(new ApiError(401, "/x"), "ko", ko)).toBe(ko.wrongLogin);
    expect(errorMessage(new ApiError(400, "/x"), "zh", MESSAGES.zh.member.errors)).toBe(MESSAGES.zh.member.errors.badInput);
    expect(errorMessage(new ApiError(503, "/x"), "en", en)).toBe(en.failed);
  });

  it("회원 탈퇴의 401 은 다른 언어에서도 '비밀번호가 틀림'(아이디는 말하지 않음)", () => {
    for (const lang of ["en", "ja", "zh"] as const) {
      const t = MESSAGES[lang].member.errors;
      expect(errorMessage(new ApiError(401, "/members/me"), lang, t, true)).toBe(t.wrongPassword);
      expect(t.wrongPassword).not.toBe(t.wrongLogin);
    }
    const wrong = new ApiError(401, "/members/me", "비밀번호가 맞지 않아요. 탈퇴하지 않았어요.");
    expect(errorMessage(wrong, "ko", ko, true)).toBe(wrong.detail);
  });

  it("서버에 닿지 못하면(fetch 실패) 연결 안내", () => {
    expect(errorMessage(new TypeError("Failed to fetch"), "ko", ko)).toBe(ko.network);
  });

  it("영어 · 일본어 · 중국어 문구에 한글이 남지 않는다", () => {
    for (const lang of ["en", "ja", "zh"] as const) {
      const flat = JSON.stringify(MESSAGES[lang].member) + MESSAGES[lang].member.version("2026-12-04");
      expect(/[가-힣]/.test(flat), lang).toBe(false);
      expect(MESSAGES[lang].member.koreanOriginal, lang).not.toBe("");
    }
  });
});

describe("날짜 표기", () => {
  it("서울 시간으로 그 언어 모양, 날짜가 아니면 받은 글 그대로", () => {
    expect(formatDateTime("2026-12-04T10:00:00+00:00", "ko")).toContain("2026년 12월 4일");
    expect(formatDateTime("2026-12-04T10:00:00+00:00", "en")).toContain("December 4, 2026");
    expect(formatDateTime("2026-12-04T16:00:00+00:00", "ko")).toContain("12월 5일"); // 서울은 다음 날 새벽 1시
    expect(formatDateTime("모름", "ko")).toBe("모름");
  });
});

describe("퀴즈 기록 계정 저장 주소", () => {
  it("GET · PUT(agree: true) · DELETE 를 회원 토큰과 함께 부른다", async () => {
    const view = { linked: true, record: { answered: 1 }, agreed_at: "a", updated_at: "b" };
    const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(view), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchQuizRecord(TOKEN)).toEqual(view);
    await putQuizRecord(TOKEN, { answered: 1 });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await deleteQuizRecord(TOKEN);
    const calls = fetchMock.mock.calls;
    expect(calls.map(([u, i]) => [String(u).replace(/^.*\/members/, "/members"), i.method])).toEqual([
      ["/members/me/quiz-record", "GET"],
      ["/members/me/quiz-record", "PUT"],
      ["/members/me/quiz-record", "DELETE"],
    ]);
    expect(JSON.parse(calls[1][1].body)).toEqual({ agree: true, record: { answered: 1 } });
    for (const [, i] of calls) expect(i.headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });
});
