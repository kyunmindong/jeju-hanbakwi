"use client";

// 퀴즈 기록 계정 저장(선택). 기본은 이 기기에만 저장하고, 회원이 동의하고 켰을 때만 서버에도 둡니다.
// - 로그인 상태가 되면 서버에 연결돼 있는지 묻고, 연결돼 있으면 이 기기 기록과 합쳐(mergeRecords) 양쪽을 맞춥니다.
// - 켜기(link): 합친 기록을 agree: true 로 저장. 끄기(unlink): 서버 기록을 바로 지움(기기 기록은 남음).
// - 문제를 풀 때마다 push 로 저장. 실패해도 기기 기록은 그대로이고 안내만 보여 줍니다.
import { useEffect, useRef, useState } from "react";
import { deleteQuizRecord, fetchQuizRecord, putQuizRecord } from "@/lib/api";
import { loadToken } from "@/lib/member";
import { emptyRecord, loadRecord, mergeRecords, parseRecord, sameRecord, type QuizRecord } from "@/lib/quizRecord";
import { useMember } from "./useMember";

export type QuizAccount = {
  isMember: boolean;
  linked: boolean;
  busy: boolean;
  failed: boolean;
  link: (local: QuizRecord) => Promise<void>;
  unlink: () => Promise<void>;
  push: (r: QuizRecord) => void;
};

const fromServer = (v: unknown) => parseRecord(v ? JSON.stringify(v) : null);

/** adopt: 합친 기록을 화면 · 기기에 반영하는 함수 */
export function useQuizAccount(adopt: (r: QuizRecord) => void): QuizAccount {
  const { status } = useMember();
  const isMember = status === "member";
  const [linked, setLinked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const adoptRef = useRef(adopt);
  useEffect(() => {
    adoptRef.current = adopt;
  });

  useEffect(() => {
    const token = isMember ? loadToken() : null;
    if (!token) return; // 로그아웃하면 아래에서 linked 를 false 로 봅니다
    let alive = true;
    fetchQuizRecord(token)
      .then((v) => {
        if (!alive) return;
        setLinked(v.linked);
        if (!v.linked) return;
        const server = fromServer(v.record);
        const merged = mergeRecords(loadRecord(), server);
        adoptRef.current(merged);
        if (!sameRecord(merged, server)) putQuizRecord(token, merged).catch(() => alive && setFailed(true));
      })
      .catch(() => {
        // 서버에 닿지 못하면 기기 기록만 씁니다.
      });
    return () => {
      alive = false;
    };
  }, [isMember]);

  async function link(local: QuizRecord) {
    const token = loadToken();
    if (!token) return;
    setBusy(true);
    try {
      const now = await fetchQuizRecord(token);
      const merged = mergeRecords(local, now.linked ? fromServer(now.record) : emptyRecord());
      await putQuizRecord(token, merged);
      adoptRef.current(merged);
      setLinked(true);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function unlink() {
    const token = loadToken();
    if (!token) return;
    setBusy(true);
    try {
      await deleteQuizRecord(token);
      setLinked(false);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function push(r: QuizRecord) {
    const token = isMember && linked ? loadToken() : null;
    if (!token) return;
    putQuizRecord(token, r)
      .then(() => setFailed(false))
      .catch(() => setFailed(true));
  }

  return { isMember, linked: isMember && linked, busy, failed, link, unlink, push };
}
