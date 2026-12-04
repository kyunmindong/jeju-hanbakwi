"use client";

// 지금 로그인한 회원(lib/memberSession.ts)을 읽습니다. 처음 불릴 때 저장된 토큰으로 한 번 확인합니다.
// 서버를 부르는 일(가입 · 로그인 · 로그아웃 · 탈퇴)은 lib/memberSession.ts → lib/api.ts 가 하고, 화면은 이 훅만 씁니다.
import { useEffect, useSyncExternalStore } from "react";
import type { SignupRequest } from "@/lib/api";
import { getServerSession, getSession, logIn, refreshSession, signOut, signUp, startSession, subscribeSession, withdraw } from "@/lib/memberSession";

export function useMember() {
  const session = useSyncExternalStore(subscribeSession, getSession, getServerSession);
  useEffect(() => startSession(), []);
  return {
    ...session,
    refresh: () => refreshSession(),
    signUp: (req: SignupRequest) => signUp(req),
    logIn: (loginId: string, password: string) => logIn(loginId, password),
    signOut: () => signOut(),
    withdraw: (password: string) => withdraw(password),
  };
}
