"use client";

// 목록 아래 "전체 N개 중 M개 표시" + 'K개 더 보기'. 공개 목록과 관리 목록이 함께 씁니다(lib/paging.ts).
import { useLang } from "@/hooks/useLang";
import { LIST_TEXT, listStatus, type ListText } from "@/lib/paging";

type Props = {
  shown: number;
  total: number;
  size: number;
  onMore: () => void;
  loading?: boolean;
  /** 어두운 띠(제철) 위에서는 밝은 글씨 */
  tone?: "light" | "dark";
  /** 관리 화면처럼 한국어로만 보일 때 */
  text?: ListText;
};

export function ListMore({ shown, total, size, onMore, loading = false, tone = "light", text }: Props) {
  const { lang } = useLang();
  const tx = text ?? LIST_TEXT[lang];
  const status = listStatus(tx, shown, total, size);
  if (!status) return null;
  const left = total - shown;
  const muted = tone === "dark" ? "text-sand/70" : "text-muted";
  const button =
    tone === "dark"
      ? "rounded-pill border border-sand/40 px-4 py-1.5 text-sm hover:border-cat-fruit hover:text-cat-fruit"
      : "rounded-pill border border-line bg-surface px-4 py-1.5 text-sm hover:border-primary";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <p role="status" className={`text-sm ${muted}`}>
        {status}
      </p>
      {left > 0 && (
        <button type="button" onClick={onMore} disabled={loading} className={`${button} disabled:opacity-40`}>
          {loading ? tx.loading : tx.more(Math.min(left, size))}
        </button>
      )}
    </div>
  );
}
