import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import type { KeyStore } from "./guideAccess";
import { clearToken, loadToken, saveToken } from "./member";
import { getSession, logIn, refreshSession, signOut, subscribeSession, withdraw } from "./memberSession";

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
const ME = { login_id: "jeju_fan", nickname: "감귤러버", joined_at: "2026-12-04T10:00:00+00:00", privacy_version: "2026-12-04", privacy_agreed_at: "2026-12-04T10:00:00+00:00" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => {
  vi.unstubAllGlobals();
  clearToken(fakeStore());
});

describe("로그인 상태", () => {
  it("토큰이 없으면 서버를 부르지 않고 guest", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await refreshSession(fakeStore())).status).toBe("guest");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("토큰이 맞으면 member, 머리말 등 구독한 곳에 알린다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(ME)));
    const store = fakeStore();
    saveToken(TOKEN, store);
    const notify = vi.fn();
    const stop = subscribeSession(notify);
    const s = await refreshSession(store);
    stop();
    expect(s.status).toBe("member");
    expect(s.me?.nickname).toBe("감귤러버");
    expect(getSession()).toBe(s);
    expect(notify).toHaveBeenCalled();
  });

  it("/members/me 가 401 이면(토큰이 끝남) 토큰을 지우고 guest", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ detail: "로그인이 필요해요" }, 401)));
    const store = fakeStore();
    saveToken(TOKEN, store);
    expect((await refreshSession(store)).status).toBe("guest");
    expect(store.data.size).toBe(0);
    expect(loadToken(store)).toBeNull();
  });

  it("서버에 닿지 못하면 offline 이고 토큰은 남겨 둔다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const store = fakeStore();
    saveToken(TOKEN, store);
    expect((await refreshSession(store)).status).toBe("offline");
    expect(loadToken(store)).toBe(TOKEN);
  });
});

describe("로그인 · 로그아웃 · 탈퇴", () => {
  it("로그인: 아이디를 소문자로 보내고, 받은 토큰을 저장해 member", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) =>
      url.endsWith("/members/login") ? json({ token: TOKEN, member: ME }) : json(ME),
    );
    vi.stubGlobal("fetch", fetchMock);
    const store = fakeStore();
    const s = await logIn(" Jeju_Fan ", "abcd1234", store);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).login_id).toBe("jeju_fan");
    expect(s.status).toBe("member");
    expect(loadToken(store)).toBe(TOKEN);
  });

  it("로그인 실패(401)는 그대로 던지고 토큰을 저장하지 않는다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ detail: "아이디 또는 비밀번호가 맞지 않아요" }, 401)));
    const store = fakeStore();
    await expect(logIn("jeju_fan", "wrong123", store)).rejects.toBeInstanceOf(ApiError);
    expect(loadToken(store)).toBeNull();
  });

  it("로그아웃: 서버에 알리고, 서버에 닿지 못해도 이 기기에서는 지운다", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    const store = fakeStore();
    saveToken(TOKEN, store);
    await signOut(store);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/members\/logout$/);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(loadToken(store)).toBeNull();
    expect(getSession().status).toBe("guest");
  });

  it("탈퇴: 비밀번호가 틀리면(401) 토큰을 지우지 않고, 맞으면 지우고 guest", async () => {
    const store = fakeStore();
    saveToken(TOKEN, store);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ detail: "비밀번호가 맞지 않아요. 탈퇴하지 않았어요." }, 401)));
    await expect(withdraw("wrong123", store)).rejects.toMatchObject({ status: 401 });
    expect(loadToken(store)).toBe(TOKEN);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await withdraw("abcd1234", store);
    expect(loadToken(store)).toBeNull();
    expect(getSession().status).toBe("guest");
  });
});
