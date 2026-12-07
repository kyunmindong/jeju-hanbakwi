"use client";

// 관리: 특산물은 소개 · 역사 · 제철 달만 고칩니다. 사진 · 퀴즈 · 지도가 특산물 id 에 묶여 있어 추가 · 삭제는 하지 않습니다.
import { useState, type FormEvent } from "react";
import { adminUpdate } from "@/lib/api";
import { specialtyBody, specialtyToForm, toggle, type SpecialtyForm } from "@/lib/adminForm";
import { loadToken } from "@/lib/member";
import { AdminRowItem, adminError, adminUi, Field, MonthPicker, Notice, MoreButton, SearchBox, useAdminList } from "./AdminParts";

export function AdminSpecialties({ onChanged }: { onChanged: () => void }) {
  const list = useAdminList("specialties");
  const [form, setForm] = useState<SpecialtyForm | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function open(next: SpecialtyForm | null) {
    setForm(next);
    setError("");
    setDone("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSending(true);
    setError("");
    try {
      const saved = await adminUpdate("specialties", loadToken() ?? "", form.id, specialtyBody(form));
      setDone(`'${saved.name}' 을(를) 저장했어요.`);
      setForm(null);
      list.reload();
      onChanged();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setSending(false);
    }
  }

  const set = (patch: Partial<SpecialtyForm>) => form && setForm({ ...form, ...patch });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4" aria-labelledby="admin-specialties-list">
        <h2 id="admin-specialties-list" className="font-serif text-2xl">
          특산물 {list.rows ? `${list.total}가지` : ""}
        </h2>
        <p className="text-sm text-muted">특산물은 사진 · 퀴즈 · 지도와 이어져 있어 소개 · 역사 · 제철 달만 고칠 수 있어요.</p>
        <SearchBox value={list.q} onChange={list.setQ} label="특산물 검색 (이름 · 분류 · 소개 · 역사)" />
        {done && <Notice kind="ok">{done}</Notice>}
        {list.error && <Notice kind="error">{list.error}</Notice>}
        {list.rows === null && !list.error && <p className="text-sm text-muted">불러오는 중…</p>}
        {list.rows?.length === 0 && <p className="text-sm text-muted">찾는 특산물이 없어요.</p>}
        <ul className="divide-y divide-line">
          {list.rows?.map((row) => (
            <AdminRowItem
              key={row.id}
              row={row}
              sub={`${String(row.category ?? "")} · 제철 ${((row.season_months as number[]) ?? []).map((m) => `${m}월`).join(" · ")}`}
              actions={
                <button type="button" className={adminUi.secondary} onClick={() => open(specialtyToForm(row))}>
                  수정
                </button>
              }
            />
          ))}
        </ul>
        <MoreButton list={list} />
      </section>

      {form && (
        <form onSubmit={save} className="space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24 lg:self-start" aria-labelledby="admin-specialty-form">
          <h2 id="admin-specialty-form" className="font-serif text-2xl">
            &apos;{form.name}&apos; 고치기
          </h2>
          <Field label="한 줄 소개" hint="300자까지. 카드와 상세 화면 첫 줄에 보여요.">
            <textarea className={adminUi.input} rows={3} value={form.story} maxLength={300} onChange={(e) => set({ story: e.target.value })} />
          </Field>
          <Field label="역사 (없으면 비움)" hint="1000자까지">
            <textarea className={adminUi.input} rows={8} value={form.history} maxLength={1000} onChange={(e) => set({ history: e.target.value })} />
          </Field>
          <Field label="제철 달">
            <MonthPicker label="제철 달" value={form.seasonMonths} onToggle={(m) => set({ seasonMonths: toggle(form.seasonMonths, m) })} />
          </Field>
          {form.experiences.length > 0 && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">체험 비용 · 자료 기준일</legend>
              {form.experiences.map((x, n) => {
                const setExp = (patch: Partial<typeof x>) => set({ experiences: form.experiences.map((e, i) => (i === n ? { ...e, ...patch } : e)) });
                return (
                  <div key={n} className="space-y-2 rounded-card border border-line p-3">
                    <p className="text-sm">
                      {x.name} <span className="text-xs text-muted">· {x.duration}</span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Field label="1인 비용 (원)">
                        <input inputMode="numeric" className={adminUi.input} value={x.price} onChange={(e) => setExp({ price: e.target.value })} />
                      </Field>
                      <Field label="자료 기준일">
                        <input type="date" className={adminUi.input} value={x.checkedOn} onChange={(e) => setExp({ checkedOn: e.target.value })} />
                      </Field>
                      <Field label="확인한 곳">
                        <input type="url" className={adminUi.input} value={x.sourceUrl} onChange={(e) => setExp({ sourceUrl: e.target.value })} placeholder="https://" />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </fieldset>
          )}
          <p className="text-xs text-muted">한국어만 고쳐요. 바꾼 글 칸의 영어 · 일본어 · 중국어 번역은 지워지고, 그 언어 화면에도 새 한국어가 나와요.</p>
          {error && <Notice kind="error">{error}</Notice>}
          <div className="flex gap-3">
            <button type="submit" className={adminUi.primary} disabled={sending}>
              {sending ? "저장하는 중…" : "저장"}
            </button>
            <button type="button" className={adminUi.secondary} onClick={() => open(null)}>
              닫기
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
