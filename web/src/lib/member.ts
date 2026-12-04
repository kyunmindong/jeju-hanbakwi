// 사이트 회원(아이디 · 닉네임 · 비밀번호)의 순수 함수: 칸 검사 · 회원 토큰 저장 · 오류 문구 · 날짜 표기.
// 칸 검사 규칙은 서버(api/services/members.py 의 _check_signup)와 같게 둡니다. 화면에서 먼저 알려 주려는 것이고, 최종 판단은 서버가 합니다.
// 회원 토큰은 이 기기(localStorage)에만 둡니다. 저장소를 못 쓰면(사생활 보호 모드 등) 이번 방문 동안만 기억합니다.
import { ApiError } from "./api";
import type { KeyStore } from "./guideAccess";
import type { Lang } from "./i18n";

const TOKEN_KEY = "jeju-gotgan-member-token";
/** 서버는 secrets.token_urlsafe(32) 로 만듭니다(영문 · 숫자 · - _). 이상한 값이 저장돼 있으면 쓰지 않습니다. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,200}$/;
const LOGIN_ID_PATTERN = /^[a-z][a-z0-9_]{3,19}$/;

export type SignupFields = { loginId: string; nickname: string; password: string; password2: string };
export type FieldProblem = "loginId" | "nickname" | "password" | "pwSameAsId" | "password2";

/** 서버처럼 앞뒤 빈칸을 빼고 소문자로 (대문자로 적어도 받아 줍니다) */
export function normalizeLoginId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isLoginId(raw: string): boolean {
  return LOGIN_ID_PATTERN.test(normalizeLoginId(raw));
}

export function isNickname(raw: string): boolean {
  const nick = raw.trim();
  // 글자 수는 서버(파이썬 len)처럼 코드 포인트로 셉니다. 줄바꿈 같은 제어 문자는 받지 않습니다.
  const chars = Array.from(nick);
  return chars.length >= 2 && chars.length <= 12 && !chars.some((c) => c.charCodeAt(0) < 32);
}

export function isPassword(raw: string): boolean {
  return raw.length >= 8 && raw.length <= 64 && /[A-Za-z]/.test(raw) && /\d/.test(raw);
}

/** 칸마다 틀린 곳. 아직 비어 있는 칸은 틀렸다고 하지 않습니다(처음부터 빨간 글이 뜨지 않게). */
export function signupProblems(f: SignupFields): FieldProblem[] {
  const problems: FieldProblem[] = [];
  if (f.loginId && !isLoginId(f.loginId)) problems.push("loginId");
  if (f.nickname && !isNickname(f.nickname)) problems.push("nickname");
  if (f.password && !isPassword(f.password)) problems.push("password");
  else if (f.password && f.password.toLowerCase() === normalizeLoginId(f.loginId)) problems.push("pwSameAsId");
  if (f.password2 && f.password2 !== f.password) problems.push("password2");
  return problems;
}

/** 가입 버튼을 누를 수 있나: 칸이 모두 맞고, 두 가지 필수 동의를 했고, 방침(버전)을 받아 왔을 때만 */
export function canSignup(f: SignupFields, consent: { over14: boolean; agree: boolean }, privacyVersion: string | null): boolean {
  const filled = Boolean(f.loginId && f.nickname && f.password && f.password2);
  return filled && signupProblems(f).length === 0 && consent.over14 && consent.agree && Boolean(privacyVersion);
}

// ── 회원 토큰 ──

const memory = new Map<string, string>();

function browserStore(): KeyStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadToken(store: KeyStore | null = browserStore()): string | null {
  let token: string | null = null;
  try {
    token = store ? store.getItem(TOKEN_KEY) : null;
  } catch {
    // 저장소를 못 쓰면 이번 방문의 기억으로
  }
  token ??= memory.get(TOKEN_KEY) ?? null;
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

export function saveToken(token: string, store: KeyStore | null = browserStore()) {
  memory.set(TOKEN_KEY, token);
  try {
    store?.setItem(TOKEN_KEY, token);
  } catch {
    // 저장하지 못해도 이번 방문 동안은 로그인 상태로 둡니다
  }
}

export function clearToken(store: KeyStore | null = browserStore()) {
  memory.delete(TOKEN_KEY);
  try {
    store?.removeItem(TOKEN_KEY);
  } catch {
    // 지우지 못해도 이번 방문에서는 쓰지 않습니다
  }
}

// ── 오류 문구 ──

export type ErrorTexts = { network: string; badInput: string; idTaken: string; wrongLogin: string; wrongPassword: string; tooFast: string; failed: string };

/** 서버 설명(detail)은 한국어라 한국어 화면에서는 그대로, 다른 언어에서는 상태 번호에 맞는 번역 문구를 보여 줍니다. */
/** withdrawing: 회원 탈퇴에서는 401 이 "비밀번호가 틀림"이라 그 문구로. */
export function errorMessage(err: unknown, lang: Lang, texts: ErrorTexts, withdrawing = false): string {
  if (!(err instanceof ApiError)) return texts.network; // fetch 자체가 실패 = 서버에 닿지 못함
  if (lang === "ko" && err.detail) return err.detail;
  if (err.status === 400) return texts.badInput;
  if (err.status === 409) return texts.idTaken;
  if (err.status === 401) return withdrawing ? texts.wrongPassword : texts.wrongLogin;
  if (err.status === 429) return texts.tooFast;
  return texts.failed;
}

/** 가입일 · 동의 일시를 그 언어 모양으로. 날짜가 아니면 받은 글 그대로 */
export function formatDateTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang, { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Seoul" }).format(date);
}
