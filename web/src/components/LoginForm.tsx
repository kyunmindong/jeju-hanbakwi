"use client";

// 로그인: 아이디 · 비밀번호. 틀리면 서버가 아이디가 없는지 비밀번호가 틀렸는지 구분하지 않고 같은 401 을 줍니다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useLang } from "@/hooks/useLang";
import { useMember } from "@/hooks/useMember";
import { errorMessage } from "@/lib/member";
import { MemberField, memberUi } from "./MemberField";

export function LoginForm() {
  const { lang, t } = useLang();
  const m = t.member;
  const router = useRouter();
  const member = useMember();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // 이미 로그인했으면 내 정보로
  useEffect(() => {
    if (member.status === "member") router.replace("/account");
  }, [member.status, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!loginId.trim() || !password || sending) return;
    setSending(true);
    setError("");
    try {
      await member.logIn(loginId, password);
      router.push("/account");
    } catch (err) {
      setError(errorMessage(err, lang, m.errors));
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${memberUi.page} ${lang === "ko" ? "break-keep" : ""}`}>
      <h1 className={memberUi.title}>{m.loginTitle}</h1>
      <div className={memberUi.box}>
        <MemberField
          label={m.loginId}
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
        />
        <MemberField label={m.password} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </div>
      {error && (
        <p role="alert" className={memberUi.error}>
          {error}
        </p>
      )}
      <button type="submit" disabled={!loginId.trim() || !password || sending} className={memberUi.primary}>
        {sending ? m.sending : m.loginSubmit}
      </button>
      <p className="text-center text-sm text-muted">
        {m.noAccount} ·{" "}
        <Link href="/account/signup" className={memberUi.link}>
          {m.signup}
        </Link>
      </p>
      <p className="text-sm text-muted">{m.optionalNote}</p>
    </form>
  );
}
