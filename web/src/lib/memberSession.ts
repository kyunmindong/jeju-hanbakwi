// 지금 로그인한 회원을 담는 작은 저장소. 머리말 · 내 정보 화면이 같은 상태를 봅니다(hooks/useMember.ts).
// - checking: 저장된 토큰으로 서버에 확인하는 중
// - guest: 로그인하지 않음 (토큰이 없거나, 서버가 401 = 토큰이 끝남 → 토큰을 지움)
// - member: 로그인함
// - offline: 토큰은 있는데 서버에 닿지 못함. 토큰은 지우지 않고 두었다가 다시 확인합니다.
import { ApiError, deleteMe, fetchMe, postLogin, postLogout, postSignup, type MemberInfo, type SignupRequest } from "./api";
import type { KeyStore } from "./guideAccess";
import { clearToken, loadToken, normalizeLoginId, saveToken } from "./member";

export type SessionStatus = "checking" | "guest" | "member" | "offline";
export type Session = { status: SessionStatus; me: MemberInfo | null };

const CHECKING: Session = { status: "checking", me: null };
const GUEST: Session = { status: "guest", me: null };

let session: Session = CHECKING;
let started = false;
const listeners = new Set<() => void>();

function set(next: Session) {
  session = next;
  listeners.forEach((notify) => notify());
}

export function getSession(): Session {
  return session;
}

/** 서버에서 미리 그릴 때는 늘 "확인 중" (브라우저에서 저장된 토큰을 읽은 뒤 바뀝니다) */
export function getServerSession(): Session {
  return CHECKING;
}

export function subscribeSession(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** 저장된 토큰으로 내 정보를 다시 받습니다. */
export async function refreshSession(store?: KeyStore | null): Promise<Session> {
  const token = loadToken(store);
  if (!token) {
    set(GUEST);
    return session;
  }
  try {
    set({ status: "member", me: await fetchMe(token) });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearToken(store);
      set(GUEST);
    } else {
      set({ status: "offline", me: null });
    }
  }
  return session;
}

/** 페이지를 연 뒤 처음 한 번만 확인합니다(여러 컴포넌트가 불러도). */
export function startSession() {
  if (started) return;
  started = true;
  void refreshSession();
}

/** 가입 · 로그인으로 받은 토큰을 저장하고 내 정보를 받아 옵니다. */
export async function signIn(token: string, store?: KeyStore | null): Promise<Session> {
  saveToken(token, store);
  return refreshSession(store);
}

/** 가입하면 바로 로그인됩니다. 실패하면 ApiError(400 · 409 · 429)를 그대로 던집니다. */
export async function signUp(req: SignupRequest, store?: KeyStore | null): Promise<Session> {
  const { token } = await postSignup({ ...req, loginId: normalizeLoginId(req.loginId), nickname: req.nickname.trim() });
  return signIn(token, store);
}

/** 로그인. 아이디나 비밀번호가 틀리면 ApiError(401)를 던집니다. */
export async function logIn(loginId: string, password: string, store?: KeyStore | null): Promise<Session> {
  const { token } = await postLogin(normalizeLoginId(loginId), password);
  return signIn(token, store);
}

/** 로그아웃: 서버에서 이 기기의 토큰을 끝내고, 서버에 닿지 못해도 이 기기에서는 지웁니다. */
export async function signOut(store?: KeyStore | null) {
  const token = loadToken(store);
  if (token) {
    try {
      await postLogout(token);
    } catch {
      // 서버 토큰은 30일 뒤 저절로 끝납니다
    }
  }
  clearToken(store);
  set(GUEST);
}

/** 회원 탈퇴. 비밀번호가 틀리면 ApiError(401)를 그대로 던지고 로그인 상태를 유지합니다. */
export async function withdraw(password: string, store?: KeyStore | null) {
  const token = loadToken(store);
  if (!token) {
    set(GUEST);
    return;
  }
  await deleteMe(token, password);
  clearToken(store);
  set(GUEST);
}
