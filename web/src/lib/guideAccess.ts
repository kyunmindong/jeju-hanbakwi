// 학습 안내자를 누구 몫으로 쓰는지: 무료 횟수를 세는 기기 번호 · 사용자 본인의 Gemini 키.
// 둘 다 이 기기(localStorage)에만 저장합니다. 키는 질문할 때만 우리 서버를 거쳐 Gemini 로 가고, 서버는 저장 · 기록하지 않습니다(docs/api.md).
// 저장소를 못 쓰면(사생활 보호 모드 등) 이번 방문 동안만 기억합니다.

const DEVICE_KEY = "jeju-gotgan-device";
const USER_KEY = "jeju-gotgan-gemini-key";

/** 서버(deps.py)와 같은 키 모양: 영문 · 숫자 · - _ 20~200자 */
const KEY_PATTERN = /^[A-Za-z0-9_-]{20,200}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** 하루 무료 횟수 (서버 services/guide.py 의 FREE_PER_DAY 와 같게) */
export const FREE_PER_DAY = 3;

export type KeyStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const memory = new Map<string, string>();
const memoryStore: KeyStore = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

function browserStore(): KeyStore {
  try {
    return window.localStorage;
  } catch {
    return memoryStore;
  }
}

function read(store: KeyStore, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    // 저장소를 못 쓸 때만 이번 방문의 기억으로
    return memory.get(key) ?? null;
  }
}

function write(store: KeyStore, key: string, value: string) {
  memory.set(key, value);
  try {
    store.setItem(key, value);
  } catch {
    // 저장하지 못해도 이번 방문 동안은 씁니다
  }
}

function newUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** 이 기기의 번호(무작위 UUID). 처음이면 만들어 저장합니다. 누구인지 알 수 없는 번호로, 무료 횟수를 세는 데만 씁니다. */
export function getDeviceId(store: KeyStore = browserStore()): string {
  const saved = read(store, DEVICE_KEY)?.toLowerCase();
  if (saved && UUID_PATTERN.test(saved)) return saved;
  const id = newUuid();
  write(store, DEVICE_KEY, id);
  return id;
}

/** 붙여 넣은 글에서 빈칸 · 줄바꿈을 빼고, 키 모양이면 돌려줍니다. */
export function cleanKey(raw: string): string | null {
  const key = raw.replace(/\s+/g, "");
  return KEY_PATTERN.test(key) ? key : null;
}

export function loadUserKey(store: KeyStore = browserStore()): string | null {
  const key = read(store, USER_KEY);
  return key && KEY_PATTERN.test(key) ? key : null;
}

/** 키 모양이면 이 기기에 저장하고 돌려줍니다. 아니면 null(저장하지 않음). */
export function saveUserKey(raw: string, store: KeyStore = browserStore()): string | null {
  const key = cleanKey(raw);
  if (key) write(store, USER_KEY, key);
  return key;
}

export function clearUserKey(store: KeyStore = browserStore()) {
  memory.delete(USER_KEY);
  try {
    store.removeItem(USER_KEY);
  } catch {
    // 지우지 못해도 이번 방문에서는 쓰지 않습니다
  }
}

/** 화면에 보일 때는 앞 4자 · 뒤 4자만 */
export function maskKey(key: string): string {
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}
