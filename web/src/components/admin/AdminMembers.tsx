"use client";

// 관리: 회원 목록 · 검색 · 삭제. 지우면 탈퇴와 같이 그 회원의 개인정보를 남김없이 지웁니다(되돌릴 수 없음).
// 관리자 켜기 · 끄기는 화면에 없습니다(SQL Editor 에서만). 나 자신 · 관리자는 지울 수 없습니다(서버도 400 · 409 로 막음).
import { useState } from "react";
import { adminDeleteMember, type AdminMember } from "@/lib/api";
import { confirmed, deletable, joinedDay } from "@/lib/adminMembers";
import { loadToken } from "@/lib/member";
import { adminError, adminUi, MoreButton, Notice, SearchBox, useAdminList } from "./AdminParts";

export function AdminMembers({ myLoginId }: { myLoginId: string }) {
  const list = useAdminList("members");
  const [asking, setAsking] = useState<string | null>(null); // 지울지 묻는 회원 id
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const rows = list.rows as unknown as AdminMember[] | null;

  function ask(id: string | null) {
    setAsking(id);
    setTyped("");
    setError("");
    setDone("");
  }

  async function erase(m: AdminMember) {
    setSending(true);
    setError("");
    try {
      await adminDeleteMember(loadToken() ?? "", m.id);
      // 지운 회원의 아이디 · 닉네임은 알림에도 남기지 않습니다
      setDone("회원 1명의 개인정보를 모두 지웠어요.");
      setAsking(null);
      list.reload();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="max-w-3xl space-y-4" aria-labelledby="admin-members-list">
      <h2 id="admin-members-list" className="font-serif text-2xl">
        회원 {rows ? `${list.total}명` : ""}
      </h2>
      <p className="text-sm text-muted">
        회원을 지우면 탈퇴와 똑같이 아이디 · 닉네임 · 비밀번호 · 동의 기록 · 모든 기기의 로그인이 <b>바로 완전히</b> 지워지고, 되돌릴 수 없어요. 관리자는 SQL Editor 에서만 켜고 끌 수 있어요.
      </p>
      <SearchBox value={list.q} onChange={list.setQ} label="회원 검색 (아이디 · 닉네임)" />
      {done && <Notice kind="ok">{done}</Notice>}
      {list.error && <Notice kind="error">{list.error}</Notice>}
      {rows === null && !list.error && <p className="text-sm text-muted">불러오는 중…</p>}
      {rows?.length === 0 && <p className="text-sm text-muted">찾는 회원이 없어요.</p>}
      <ul className="divide-y divide-line">
        {rows?.map((m) => (
          <li key={m.id} className="space-y-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-serif text-lg">
                  {m.nickname}
                  {m.is_admin && <span className="ml-2 rounded-pill border border-line px-2 py-0.5 align-middle text-xs text-secondary">관리자</span>}
                  {m.login_id === myLoginId && <span className="ml-2 rounded-pill border border-line px-2 py-0.5 align-middle text-xs text-muted">나</span>}
                </p>
                <p className="text-xs text-muted">
                  {m.login_id} · 가입 {joinedDay(m.joined_at)} · 동의 {m.privacy_version}
                </p>
              </div>
              {deletable(m, myLoginId) && asking !== m.id && (
                <button type="button" className={adminUi.danger} onClick={() => ask(m.id)}>
                  삭제
                </button>
              )}
            </div>
            {asking === m.id && (
              <form
                className="space-y-2 rounded-card border border-primary/40 bg-surface p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (confirmed(typed, m) && !sending) void erase(m);
                }}
              >
                <p className="text-sm">
                  &apos;{m.nickname}&apos; 회원의 개인정보를 <b>완전히</b> 지울까요? 확인하려면 아이디 <b>{m.login_id}</b> 를 적어 주세요.
                </p>
                <label className="block">
                  <span className="sr-only">지울 회원의 아이디</span>
                  <input className={adminUi.input} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={m.login_id} autoComplete="off" />
                </label>
                {error && <Notice kind="error">{error}</Notice>}
                <div className="flex gap-2">
                  <button type="submit" className={adminUi.danger} disabled={!confirmed(typed, m) || sending}>
                    {sending ? "지우는 중…" : "완전 삭제"}
                  </button>
                  <button type="button" className={adminUi.secondary} onClick={() => ask(null)}>
                    취소
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
      <MoreButton list={list} />
    </section>
  );
}
