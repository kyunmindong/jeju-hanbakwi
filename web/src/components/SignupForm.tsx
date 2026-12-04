"use client";

// 회원 가입: 아이디 · 닉네임 · 비밀번호 + 수집 · 이용 동의서(전문) + 필수 동의 두 가지.
// 칸이 모두 맞고 두 가지에 모두 동의해야 가입 단추가 눌립니다(규칙은 lib/member.ts, 최종 판단은 서버).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useLang } from "@/hooks/useLang";
import { useMember } from "@/hooks/useMember";
import { usePrivacy } from "@/hooks/usePrivacy";
import { canSignup, errorMessage, signupProblems, type SignupFields } from "@/lib/member";
import { MemberField, memberUi } from "./MemberField";
import { PrivacyDoc } from "./PrivacyDoc";

export function SignupForm() {
  const { lang, t } = useLang();
  const m = t.member;
  const router = useRouter();
  const member = useMember();
  const privacy = usePrivacy();
  const [fields, setFields] = useState<SignupFields>({ loginId: "", nickname: "", password: "", password2: "" });
  const [over14, setOver14] = useState(false);
  const [agree, setAgree] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // 이미 로그인했으면 내 정보로
  useEffect(() => {
    if (member.status === "member") router.replace("/account");
  }, [member.status, router]);

  const problems = signupProblems(fields);
  const version = privacy.doc?.version ?? null;
  const ready = canSignup(fields, { over14, agree }, version) && !sending;
  const field = (key: keyof SignupFields) => ({
    value: fields[key],
    onChange: (e: { target: { value: string } }) => setFields((f) => ({ ...f, [key]: e.target.value })),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || !version) return;
    setSending(true);
    setError("");
    try {
      await member.signUp({ ...fields, over14, agreePrivacy: agree, privacyVersion: version });
      router.push("/account");
    } catch (err) {
      setError(errorMessage(err, lang, m.errors));
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${memberUi.page} ${lang === "ko" ? "break-keep" : ""}`} noValidate>
      <div className="space-y-2">
        <h1 className={memberUi.title}>{m.signupTitle}</h1>
        <p className="text-sm text-muted">{m.optionalNote}</p>
      </div>

      <div className={memberUi.box}>
        <MemberField
          label={m.loginId}
          hint={m.hints.loginId}
          error={problems.includes("loginId") ? m.problems.loginId : undefined}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          {...field("loginId")}
        />
        <MemberField
          label={m.nickname}
          hint={m.hints.nickname}
          error={problems.includes("nickname") ? m.problems.nickname : undefined}
          autoComplete="nickname"
          maxLength={20}
          {...field("nickname")}
        />
        <MemberField
          label={m.password}
          type="password"
          hint={m.hints.password}
          error={problems.includes("password") ? m.problems.password : problems.includes("pwSameAsId") ? m.problems.pwSameAsId : undefined}
          autoComplete="new-password"
          maxLength={64}
          {...field("password")}
        />
        <MemberField
          label={m.password2}
          type="password"
          error={problems.includes("password2") ? m.problems.password2 : undefined}
          autoComplete="new-password"
          maxLength={64}
          {...field("password2")}
        />
      </div>

      <section className={memberUi.box} aria-labelledby="consent-title">
        <h2 id="consent-title" className="font-serif text-xl">
          {m.consentTitle}
        </h2>
        {m.koreanOriginal && <p className="text-xs text-muted">{m.koreanOriginal}</p>}
        {privacy.status === "loading" && (
          <p role="status" className="text-sm text-muted">
            {m.privacyLoading}
          </p>
        )}
        {privacy.status === "error" && (
          <div role="alert" className="space-y-2 text-sm">
            <p>{m.privacyError}</p>
            <button type="button" onClick={privacy.retry} className={memberUi.secondary}>
              {m.retry}
            </button>
          </div>
        )}
        {privacy.doc && (
          <>
            {/* 동의서는 접지 않고 전부 보여 줍니다. 처리방침 전문은 펼쳐 보거나 따로 열 수 있습니다. */}
            <div className="rounded-card border border-line bg-sand p-4">
              <PrivacyDoc part={privacy.doc.consent} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <button type="button" aria-expanded={showPolicy} onClick={() => setShowPolicy((v) => !v)} className={memberUi.link}>
                {showPolicy ? m.hidePolicy : m.showPolicy}
              </button>
              <Link href="/privacy" target="_blank" className={memberUi.link}>
                {m.privacyTitle} ↗
              </Link>
            </div>
            {showPolicy && (
              <div className="max-h-96 overflow-y-auto rounded-card border border-line bg-sand p-4">
                <PrivacyDoc part={privacy.doc.policy} />
                <p className="mt-4 text-xs text-muted">{m.version(privacy.doc.version)}</p>
              </div>
            )}
          </>
        )}

        <div className="space-y-2 border-t border-line pt-4 text-sm">
          <label className="flex items-start gap-2 font-semibold">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={over14 && agree}
              onChange={(e) => {
                setOver14(e.target.checked);
                setAgree(e.target.checked);
              }}
            />
            {m.agreeAll}
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={over14} onChange={(e) => setOver14(e.target.checked)} required />
            {m.over14}
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
            {m.agreePrivacy}
          </label>
        </div>
      </section>

      {error && (
        <p role="alert" className={memberUi.error}>
          {error}
        </p>
      )}
      <button type="submit" disabled={!ready} className={memberUi.primary}>
        {sending ? m.sending : m.signupSubmit}
      </button>
      <p className="text-center text-sm text-muted">
        {m.haveAccount} ·{" "}
        <Link href="/account/login" className={memberUi.link}>
          {m.login}
        </Link>
      </p>
    </form>
  );
}
