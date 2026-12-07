"use client";

// 관리: AI 에게 시키기. 관리자가 말로 적으면 서버의 Gemini 가 바꿀 내용을 "제안"하고,
// 관리자가 제안마다 전 · 후를 보고 **적용**을 눌러야 저장됩니다(서버가 그때 다시 검사, docs/api.md "POST /admin/assist").
import { Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { adminAssist, applyAssistChange, type AssistChange } from "@/lib/api";
import { applicable, fieldLabel, formatValue, KIND_LABEL, OP_LABEL } from "@/lib/adminAssist";
import { loadToken } from "@/lib/member";
import { adminError, adminUi, Notice } from "./AdminParts";
import type { AdminOptions } from "./AdminPage";

type State = "ready" | "applied" | "skipped" | "failed";
type Item = AssistChange & { n: number; state: State; error?: string };

const EXAMPLES = [
  "우도 소라축제 올해 날짜를 2027-04-24 ~ 2027-04-25 로 바꿔 줘",
  "모든 축제 소개 글의 맞춤법과 띄어쓰기를 정리해 줘",
  "오메기떡 한 줄 소개를 더 쉽게 다듬어 줘",
];

export function AdminAssist({ options, onChanged }: { options: AdminOptions; onChanged: () => void }) {
  const names = Object.fromEntries([...options.regions, ...options.places, ...options.specialties].map((o) => [o.id, o.name]));
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [applying, setApplying] = useState(false);

  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await adminAssist(loadToken() ?? "", message);
      setReply(res.reply);
      setItems(res.changes.map((c, n) => ({ ...c, n, state: "ready" as State })));
    } catch (err) {
      setError(adminError(err));
    } finally {
      setSending(false);
    }
  }

  async function apply(targets: Item[]) {
    setApplying(true);
    let changed = false;
    for (const target of targets) {
      try {
        await applyAssistChange(loadToken() ?? "", target);
        changed = true;
        setItems((list) => list.map((x) => (x.n === target.n ? { ...x, state: "applied" } : x)));
      } catch (err) {
        setItems((list) => list.map((x) => (x.n === target.n ? { ...x, state: "failed", error: adminError(err) } : x)));
      }
    }
    setApplying(false);
    if (changed) onChanged();
  }

  const waiting = (applicable(items) as Item[]).filter((c) => c.state === "ready");

  return (
    <section className="space-y-4 rounded-card border border-line bg-surface p-5" aria-labelledby="admin-assist-title">
      <div>
        <h2 id="admin-assist-title" className="flex items-center gap-2 font-serif text-2xl">
          <Sparkles size={20} aria-hidden="true" className="text-primary" />
          AI 에게 시키기
        </h2>
        <p className="mt-1 text-sm text-muted">
          축제 · 만날 곳을 추가 · 수정 · 삭제하거나, 글을 정리해 달라고 적어 보세요. AI 는 <b>제안</b>만 하고, 저장은 확인한 뒤 <b>적용</b>을 눌러야 돼요.
        </p>
      </div>
      <form onSubmit={ask} className="space-y-2">
        <label className="block">
          <span className="sr-only">AI 에게 시킬 일</span>
          <textarea className={adminUi.input} rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`예: ${EXAMPLES[0]}`} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={adminUi.primary} disabled={sending || !message.trim()}>
            {sending ? "AI 가 생각하는 중…" : "제안 받기"}
          </button>
          {EXAMPLES.slice(1).map((ex) => (
            <button key={ex} type="button" className="rounded-pill border border-line px-3 py-1 text-xs text-muted hover:border-ink hover:text-ink" onClick={() => setMessage(ex)}>
              {ex}
            </button>
          ))}
        </div>
      </form>
      {error && <Notice kind="error">{error}</Notice>}
      {reply && (
        <div className="space-y-3">
          <p className="rounded-card bg-sand/40 px-3 py-2 text-sm">{reply}</p>
          {items.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">
                제안 {items.length}개 · 적용할 수 있는 것 {waiting.length}개
              </p>
              {waiting.length > 1 && (
                <button type="button" className={adminUi.primary} disabled={applying} onClick={() => void apply(waiting)}>
                  {applying ? "적용하는 중…" : `${waiting.length}개 모두 적용`}
                </button>
              )}
            </div>
          )}
          <ul className="space-y-3">
            {items.map((c) => (
              <ChangeCard key={c.n} item={c} names={names} busy={applying} onApply={() => void apply([c])} onSkip={() => setItems((list) => list.map((x) => (x.n === c.n ? { ...x, state: "skipped" } : x)))} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function ChangeCard({ item, names, busy, onApply, onSkip }: { item: Item; names: Record<string, string>; busy: boolean; onApply: () => void; onSkip: () => void }) {
  const tone = item.op === "delete" ? "text-primary" : "text-secondary";
  return (
    <li className={`rounded-card border px-4 py-3 ${item.problem || item.state === "failed" ? "border-primary/40" : "border-line"} ${item.state === "skipped" ? "opacity-50" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm">
          <span className={`font-semibold ${tone}`}>
            {KIND_LABEL[item.kind] ?? item.kind} {OP_LABEL[item.op] ?? item.op}
          </span>{" "}
          <span className="font-serif text-lg">{item.name || item.id}</span> <span className="text-xs text-muted">{item.id}</span>
        </p>
        <div className="flex gap-2">
          {item.state === "ready" && !item.problem && (
            <>
              <button type="button" className={item.op === "delete" ? adminUi.danger : adminUi.secondary} disabled={busy} onClick={onApply}>
                {item.op === "delete" ? "삭제 적용" : "적용"}
              </button>
              <button type="button" className={adminUi.secondary} disabled={busy} onClick={onSkip}>
                빼기
              </button>
            </>
          )}
          {item.state === "applied" && <span className="text-sm text-secondary">적용했어요</span>}
          {item.state === "skipped" && <span className="text-sm text-muted">뺐어요</span>}
        </div>
      </div>
      {item.reason && <p className="mt-1 text-xs text-muted">이유: {item.reason}</p>}
      {item.changed.length > 0 && (
        <dl className="mt-2 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_1fr]">
          {item.changed.map((d) => (
            <div key={d.field} className="contents">
              <dt className="text-muted">{fieldLabel(d.field)}</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">
                {item.op === "update" && (
                  <>
                    <span className="text-muted line-through">{formatValue(d.field, d.before, names)}</span>
                    {" → "}
                  </>
                )}
                <span>{formatValue(d.field, d.after, names)}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {item.problem && <p className="mt-2 text-sm text-primary">적용할 수 없어요: {item.problem}</p>}
      {item.state === "failed" && <p className="mt-2 text-sm text-primary">적용하지 못했어요: {item.error}</p>}
    </li>
  );
}
