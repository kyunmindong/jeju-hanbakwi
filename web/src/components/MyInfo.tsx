"use client";

// 내 정보: 아이디 · 닉네임 · 가입일 · 동의한 처리방침 버전과 일시, 로그아웃, 회원 탈퇴(비밀번호 확인).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLang } from "@/hooks/useLang";
import { useMember } from "@/hooks/useMember";
import { errorMessage, formatDateTime } from "@/lib/member";
import { MemberField, memberUi } from "./MemberField";

export function MyInfo() {
  const { lang, t } = useLang();
  const m = t.member;
  const router = useRouter();
  const member = useMember();
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const keep = lang === "ko" ? "break-keep" : "";

  if (member.status === "checking") {
    return (
      <div className={memberUi.page}>
        <p role="status" className="text-sm text-muted">
          {m.checking}
        </p>
      </div>
    );
  }

  if (member.status === "offline") {
    return (
      <div className={memberUi.page}>
        <div role="alert" className={memberUi.box}>
          <p>{m.offline}</p>
          <button type="button" onClick={() => void member.refresh()} className={memberUi.secondary}>
            {m.retry}
          </button>
        </div>
      </div>
    );
  }

  if (member.status === "guest" || !member.me) {
    return (
      <div className={`${memberUi.page} ${keep}`}>
        <h1 className={memberUi.title}>{m.meTitle}</h1>
        <div className={memberUi.box}>
          <p>{m.guest}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/account/login" className="rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {m.login}
            </Link>
            <Link href="/account/signup" className={memberUi.secondary}>
              {m.signup}
            </Link>
          </div>
          <p className="text-sm text-muted">{m.optionalNote}</p>
        </div>
      </div>
    );
  }

  const me = member.me;
  const rows: [string, string][] = [
    [m.loginId, me.loginId],
    [m.nickname, me.nickname],
    [m.joinedAt, formatDateTime(me.joinedAt, lang)],
    [m.privacyVersion, me.privacyVersion],
    [m.agreedAt, formatDateTime(me.privacyAgreedAt, lang)],
  ];

  async function logout() {
    await member.signOut();
    router.push("/");
  }

  async function leave(e: FormEvent) {
    e.preventDefault();
    if (!password || sending) return;
    setSending(true);
    setError("");
    try {
      await member.withdraw(password);
      router.push("/");
    } catch (err) {
      setError(errorMessage(err, lang, m.errors, true));
      setSending(false);
    }
  }

  return (
    <div className={`${memberUi.page} ${keep}`}>
      <h1 className={memberUi.title}>{m.meTitle}</h1>
      <div className={memberUi.box}>
        <dl className="divide-y divide-line text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-all font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/privacy" className={`text-sm ${memberUi.link}`}>
            {m.privacyTitle}
          </Link>
          <button type="button" onClick={() => void logout()} className={memberUi.secondary}>
            {m.logout}
          </button>
        </div>
      </div>

      {/* 회원 탈퇴는 되돌릴 수 없어 따로 떼어 경고하고, 비밀번호를 한 번 더 받습니다. */}
      <form onSubmit={leave} className="space-y-4 rounded-card border border-primary/40 bg-surface p-5">
        <h2 className="font-serif text-xl text-primary">{m.withdrawTitle}</h2>
        <p className="text-sm">{m.withdrawWarning}</p>
        <MemberField
          label={m.withdrawPassword}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        {error && (
          <p role="alert" className={memberUi.error}>
            {error}
          </p>
        )}
        <button type="submit" disabled={!password || sending} className={memberUi.primary}>
          {sending ? m.sending : m.withdrawSubmit}
        </button>
      </form>
    </div>
  );
}
