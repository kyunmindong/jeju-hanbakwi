"use client";

// 관리 화면이 함께 쓰는 조각: 검색 칸 · 목록 · 폼 칸 · 알림. 관리 화면은 관리자만 보는 도구라 한국어로만 둡니다.
import { Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ADMIN_PAGE_SIZE, adminList, ApiError, type AdminListKind, type AdminRow } from "@/lib/api";
import { LIST_TEXT } from "@/lib/paging";
import { ListMore } from "../ListMore";
import { editedLabel } from "@/lib/adminForm";
import { loadToken } from "@/lib/member";

export const adminUi = {
  input: "w-full rounded-card border border-line bg-surface px-3 py-2 text-sm focus:border-primary",
  primary: "rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-40",
  secondary: "rounded-pill border border-line bg-surface px-4 py-1.5 text-sm hover:border-primary",
  danger: "rounded-pill border border-primary/50 px-4 py-1.5 text-sm text-primary hover:bg-primary hover:text-white",
  chip: (on: boolean) =>
    `rounded-pill border px-3 py-1 text-sm transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink"}`,
};

/** 서버 오류를 관리자에게 보여 줄 글로. 서버의 한국어 설명({detail})이 있으면 그대로. */
export function adminError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.detail) return err.detail;
    if (err.status === 401) return "로그인이 끝났어요. 다시 로그인해 주세요.";
    if (err.status === 403) return "관리자만 쓸 수 있어요.";
  }
  return "서버에 닿지 못했어요. 잠시 뒤에 다시 해 주세요.";
}

/** 검색어로 관리 목록의 첫 쪽을 서버에서 받습니다(입력을 멈추고 0.3초 뒤). reload() 는 첫 쪽부터 다시.
 *  more() 는 서버가 준 커서(next)로 다음 쪽을 받아 뒤에 붙입니다(커서 방식 쪽 나눔). */
export function useAdminList(kind: AdminListKind) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      adminList(kind, loadToken() ?? "", q)
        .then((page) => {
          if (!alive) return;
          setRows(page.items);
          setNext(page.nextCursor);
          setTotal(page.total);
          setError("");
        })
        .catch((err) => alive && setError(adminError(err)));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [kind, q, version]);

  async function more() {
    if (!next || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await adminList(kind, loadToken() ?? "", q, next);
      // 같은 id 가 두 번 들어오지 않게(커서 방식이라 생기지 않지만 한 번 더 막음)
      setRows((old) => [...(old ?? []), ...page.items.filter((r) => !(old ?? []).some((o) => o.id === r.id))]);
      setNext(page.nextCursor);
      setTotal(page.total);
      setError("");
    } catch (err) {
      setError(adminError(err));
    } finally {
      setLoadingMore(false);
    }
  }

  return { q, setQ, rows, next, total, loadingMore, more, error, reload: () => setVersion((v) => v + 1) };
}

/** 목록 아래 "전체 N개 중 M개 표시" + '더 보기'. 관리 화면은 한국어로만 보입니다. */
export function MoreButton({ list }: { list: { rows: AdminRow[] | null; total: number; loadingMore: boolean; more: () => void } }) {
  if (!list.rows) return null;
  return <ListMore shown={list.rows.length} total={list.total} size={ADMIN_PAGE_SIZE} onMore={() => list.more()} loading={list.loadingMore} text={LIST_TEXT.ko} />;
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} className={`${adminUi.input} pl-9`} />
    </label>
  );
}

/** 목록 한 줄: 이름 · 보조 글 · 고친 기록 · 버튼들 */
export function AdminRowItem({ row, sub, actions }: { row: AdminRow; sub: string; actions: ReactNode }) {
  const edited = editedLabel(row);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-serif text-lg">{row.name}</p>
        <p className="text-xs text-muted">
          {row.id} · {sub}
          {edited && <span className="ml-2 text-secondary">{edited}</span>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">{actions}</div>
    </li>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Notice({ kind, children }: { kind: "ok" | "error"; children: ReactNode }) {
  return kind === "ok" ? (
    <p role="status" className="rounded-card border border-secondary/40 px-3 py-2 text-sm text-secondary">
      {children}
    </p>
  ) : (
    <p role="alert" className="rounded-card border border-primary/40 px-3 py-2 text-sm text-primary">
      {children}
    </p>
  );
}

/** 1~12월 고르기 버튼 */
export function MonthPicker({ value, onToggle, label }: { value: number[]; onToggle: (m: number) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <button key={m} type="button" aria-pressed={value.includes(m)} onClick={() => onToggle(m)} className={adminUi.chip(value.includes(m))}>
          {m}월
        </button>
      ))}
    </div>
  );
}
