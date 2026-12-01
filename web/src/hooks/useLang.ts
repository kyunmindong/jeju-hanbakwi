"use client";

// 지금 언어와 그 언어의 화면 문구(t)를 돌려줍니다. 어느 컴포넌트에서 불러도 같은 언어를 봅니다.
import { useSyncExternalStore } from "react";
import { MESSAGES } from "@/lib/i18n";
import { getLang, getServerLang, setLang, subscribeLang } from "@/lib/langStore";

export function useLang() {
  const lang = useSyncExternalStore(subscribeLang, getLang, getServerLang);
  return { lang, t: MESSAGES[lang], setLang };
}
