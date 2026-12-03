import { describe, expect, it } from "vitest";
import { cleanKey, clearUserKey, getDeviceId, loadUserKey, maskKey, saveUserKey, type KeyStore } from "./guideAccess";

function fakeStore(init: Record<string, string> = {}): KeyStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const KEY = "AIzaTEST_user_key_0123456789abcdefghijk";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("기기 번호", () => {
  it("처음이면 무작위 UUID 를 만들어 저장하고, 다음부터는 같은 번호", () => {
    const store = fakeStore();
    const id = getDeviceId(store);
    expect(id).toMatch(UUID);
    expect(getDeviceId(store)).toBe(id);
    expect(getDeviceId(fakeStore())).not.toBe(id); // 다른 기기는 다른 번호
  });

  it("저장된 값이 UUID 모양이 아니면 새로 만든다", () => {
    const store = fakeStore({ "jeju-gotgan-device": "hacked'; --" });
    expect(getDeviceId(store)).toMatch(UUID);
  });
});

describe("본인 Gemini 키", () => {
  it("붙여 넣다 낀 빈칸 · 줄바꿈은 빼고, 키 모양만 저장한다", () => {
    const store = fakeStore();
    expect(saveUserKey(`  ${KEY.slice(0, 10)}\n${KEY.slice(10)} `, store)).toBe(KEY);
    expect(loadUserKey(store)).toBe(KEY);
    expect(saveUserKey("짧음", store)).toBeNull();
    expect(saveUserKey("key;drop" + "x".repeat(20), store)).toBeNull();
    expect(loadUserKey(store)).toBe(KEY); // 틀린 키로 덮지 않음
  });

  it("지우면 남지 않고, 저장소에 이상한 값이 있으면 쓰지 않는다", () => {
    const store = fakeStore();
    saveUserKey(KEY, store);
    clearUserKey(store);
    expect(loadUserKey(store)).toBeNull();
    expect(store.data.size).toBe(0);
    expect(loadUserKey(fakeStore({ "jeju-gotgan-gemini-key": "<script>" }))).toBeNull();
  });

  it("저장소가 막혀 있어도 이번 방문 동안은 쓴다", () => {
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
    expect(saveUserKey(KEY, broken)).toBe(KEY);
    expect(loadUserKey(broken)).toBe(KEY);
    clearUserKey(broken);
    expect(loadUserKey(broken)).toBeNull();
  });

  it("화면에는 앞뒤 4자만, 모양 검사는 서버와 같은 규칙", () => {
    expect(maskKey(KEY)).toBe("AIza…hijk");
    expect(maskKey(KEY)).not.toContain(KEY.slice(4, -4));
    expect(cleanKey("x".repeat(19))).toBeNull();
    expect(cleanKey("x".repeat(20))).toBe("x".repeat(20));
    expect(cleanKey("x".repeat(201))).toBeNull();
  });
});
