"use client";

// 개인정보 처리방침 · 동의서(한국어 원문)를 서버에서 받습니다. 가입 화면과 처리방침 화면이 씁니다.
import { useEffect, useState } from "react";
import { fetchPrivacy, type PrivacyDoc } from "@/lib/api";
import type { LoadStatus } from "./useGuide";

export function usePrivacy() {
  const [doc, setDoc] = useState<PrivacyDoc | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchPrivacy()
      .then((d) => {
        if (!alive) return;
        setDoc(d);
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  return {
    doc,
    status,
    retry() {
      setStatus("loading");
      setAttempt((n) => n + 1);
    },
  };
}
