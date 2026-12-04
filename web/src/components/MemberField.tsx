// 회원 화면의 입력 칸 하나: 이름표 · 칸 · 규칙 안내(hint) · 틀린 곳(error).
import { useId, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function MemberField({ label, hint, error, ...input }: Props) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`w-full rounded-card border bg-surface px-3 py-2 text-base text-ink ${error ? "border-primary" : "border-line"}`}
        {...input}
      />
      {note && (
        <p id={`${id}-note`} className={`text-xs ${error ? "text-primary" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

/** 회원 화면들이 함께 쓰는 단추 · 상자 모양 */
export const memberUi = {
  page: "mx-auto w-full max-w-xl space-y-6 px-4 pt-10",
  title: "font-serif text-3xl",
  box: "space-y-4 rounded-card border border-line bg-surface p-5",
  primary: "w-full rounded-pill bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40",
  secondary: "rounded-pill border border-line bg-surface px-5 py-2 text-sm hover:border-primary",
  link: "text-secondary underline underline-offset-2 hover:text-primary",
  error: "rounded-card border border-primary/40 px-3 py-2 text-sm text-primary",
};
