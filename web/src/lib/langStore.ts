// 지금 고른 언어를 담는 작은 저장소. React 의 useSyncExternalStore 로 읽습니다(hooks/useLang.ts).
// - 처음: 브라우저에 저장해 둔 언어 → 없으면 브라우저 언어(navigator.languages)로 고릅니다.
// - 서버에서 미리 그릴 때(빌드)는 브라우저가 없으니 한국어로 그리고, 브라우저에서 위 순서로 바꿉니다.
// 저장은 localStorage 에만 합니다(로그인 없이 기기마다 기억). 막혀 있으면 이번 방문 동안만 기억합니다.
import { DEFAULT_LANG, detectLang, isLang, type Lang } from "./i18n";

const KEY = "jeju-gotgan-lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

function readInitial(): Lang {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    // 사생활 보호 모드 등으로 저장소를 못 쓰면 브라우저 언어로
  }
  return detectLang(navigator.languages ?? [navigator.language]);
}

export function getLang(): Lang {
  if (current === null) current = readInitial();
  return current;
}

export function getServerLang(): Lang {
  return DEFAULT_LANG;
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // 저장하지 못해도 이번 방문 동안은 바뀐 언어로 보입니다
  }
  listeners.forEach((notify) => notify());
}

export function subscribeLang(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}
