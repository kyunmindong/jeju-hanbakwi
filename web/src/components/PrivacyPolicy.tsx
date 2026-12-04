"use client";

// 개인정보 처리방침 화면. 본문은 서버가 주는 한국어 원문이고, 다른 언어에서는 원문이라는 안내를 붙입니다.
import { useLang } from "@/hooks/useLang";
import { usePrivacy } from "@/hooks/usePrivacy";
import { memberUi } from "./MemberField";
import { PrivacyDoc } from "./PrivacyDoc";

export function PrivacyPolicy() {
  const { t } = useLang();
  const m = t.member;
  const privacy = usePrivacy();

  return (
    <div className={`${memberUi.page} max-w-3xl`}>
      <div className="space-y-2">
        <h1 className={memberUi.title}>{m.privacyTitle}</h1>
        {m.koreanOriginal && <p className="text-sm text-muted">{m.koreanOriginal}</p>}
      </div>
      {privacy.status === "loading" && (
        <p role="status" className="text-sm text-muted">
          {m.privacyLoading}
        </p>
      )}
      {privacy.status === "error" && (
        <div role="alert" className={memberUi.box}>
          <p>{m.privacyError}</p>
          <button type="button" onClick={privacy.retry} className={memberUi.secondary}>
            {m.retry}
          </button>
        </div>
      )}
      {privacy.doc && (
        <>
          <article className={memberUi.box}>
            <PrivacyDoc part={privacy.doc.policy} />
            <p className="text-xs text-muted">{m.version(privacy.doc.version)}</p>
          </article>
          <article className={memberUi.box}>
            <PrivacyDoc part={privacy.doc.consent} />
          </article>
        </>
      )}
    </div>
  );
}
