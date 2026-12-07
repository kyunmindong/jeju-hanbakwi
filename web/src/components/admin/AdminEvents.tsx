"use client";

// 관리: 축제 추가 · 수정 · 삭제 · 검색. 날짜가 해마다 바뀌어 관리자가 가장 자주 고치는 곳입니다.
import { useState, type FormEvent } from "react";
import { adminCreate, adminDelete, adminUpdate, type AdminRow } from "@/lib/api";
import { emptyEvent, eventBody, eventToForm, toggle, type EventForm } from "@/lib/adminForm";
import { loadToken } from "@/lib/member";
import { AdminRowItem, adminError, adminUi, Field, MonthPicker, Notice, MoreButton, SearchBox, useAdminList } from "./AdminParts";
import type { AdminOptions } from "./AdminPage";

type Editing = { mode: "new" | "edit"; form: EventForm } | null;

export function AdminEvents({ options, onChanged }: { options: AdminOptions; onChanged: () => void }) {
  const list = useAdminList("events");
  const [editing, setEditing] = useState<Editing>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const regionName = (id: unknown) => options.regions.find((r) => r.id === id)?.name ?? String(id ?? "");

  function open(next: Editing) {
    setEditing(next);
    setError("");
    setDone("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSending(true);
    setError("");
    try {
      const token = loadToken() ?? "";
      const body = eventBody(editing.form);
      const saved =
        editing.mode === "new" ? await adminCreate("events", token, body) : await adminUpdate("events", token, editing.form.id, body);
      setDone(`'${saved.name}' 을(를) 저장했어요.`);
      setEditing(null);
      list.reload();
      onChanged();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setSending(false);
    }
  }

  async function remove(row: AdminRow) {
    if (!window.confirm(`'${row.name}' 축제를 지울까요? 되돌릴 수 없어요.`)) return;
    setError("");
    try {
      await adminDelete("events", loadToken() ?? "", row.id);
      setDone(`'${row.name}' 을(를) 지웠어요.`);
      if (editing?.form.id === row.id) setEditing(null);
      list.reload();
      onChanged();
    } catch (err) {
      setError(adminError(err));
    }
  }

  const f = editing?.form;
  const set = (patch: Partial<EventForm>) => editing && setEditing({ ...editing, form: { ...editing.form, ...patch } });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4" aria-labelledby="admin-events-list">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-events-list" className="font-serif text-2xl">
            축제 {list.rows ? `${list.rows.length}개${list.next ? "+" : ""}` : ""}
          </h2>
          <button type="button" className={adminUi.primary} onClick={() => open({ mode: "new", form: emptyEvent(new Date()) })}>
            새 축제 추가
          </button>
        </div>
        <SearchBox value={list.q} onChange={list.setQ} label="축제 검색 (이름 · 장소 · 소개 · 열리는 때)" />
        {done && <Notice kind="ok">{done}</Notice>}
        {list.error && <Notice kind="error">{list.error}</Notice>}
        {list.rows === null && !list.error && <p className="text-sm text-muted">불러오는 중…</p>}
        {list.rows?.length === 0 && <p className="text-sm text-muted">찾는 축제가 없어요.</p>}
        <ul className="divide-y divide-line">
          {list.rows?.map((row) => (
            <AdminRowItem
              key={row.id}
              row={row}
              sub={`${(row.months as number[]).map((m) => `${m}월`).join(" · ")} · ${regionName(row.region_id)}`}
              actions={
                <>
                  <button type="button" className={adminUi.secondary} onClick={() => open({ mode: "edit", form: eventToForm(row) })}>
                    수정
                  </button>
                  <button type="button" className={adminUi.danger} onClick={() => void remove(row)}>
                    삭제
                  </button>
                </>
              }
            />
          ))}
        </ul>
        <MoreButton list={list} />
      </section>

      {f && editing && (
        <form onSubmit={save} className="space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24 lg:self-start" aria-labelledby="admin-event-form">
          <h2 id="admin-event-form" className="font-serif text-2xl">
            {editing.mode === "new" ? "새 축제" : `'${f.name}' 고치기`}
          </h2>
          <Field label="id" hint={editing.mode === "new" ? "영문 소문자 · 숫자 · - 3~40자. 한 번 정하면 바꿀 수 없어요." : "id 는 바꿀 수 없어요."}>
            <input className={adminUi.input} value={f.id} readOnly={editing.mode === "edit"} onChange={(e) => set({ id: e.target.value })} placeholder="bangeo-festival" />
          </Field>
          <Field label="축제 이름">
            <input className={adminUi.input} value={f.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label="열리는 달" hint="달력에 이 달마다 표시돼요.">
            <MonthPicker label="열리는 달" value={f.months} onToggle={(m) => set({ months: toggle(f.months, m) })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="지역">
              <select className={adminUi.input} value={f.regionId} onChange={(e) => set({ regionId: e.target.value })}>
                <option value="">고르기</option>
                {options.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="지도 장소 (없어도 됨)">
              <select className={adminUi.input} value={f.placeId} onChange={(e) => set({ placeId: e.target.value })}>
                <option value="">없음</option>
                {options.places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="열리는 곳">
            <input className={adminUi.input} value={f.venue} maxLength={100} onChange={(e) => set({ venue: e.target.value })} />
          </Field>
          <Field label="소개">
            <textarea className={adminUi.input} rows={3} value={f.summary} maxLength={300} onChange={(e) => set({ summary: e.target.value })} />
          </Field>
          <Field label="주제 특산물">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="주제 특산물">
              {options.specialties.map((s) => (
                <button key={s.id} type="button" aria-pressed={f.specialtyIds.includes(s.id)} onClick={() => set({ specialtyIds: toggle(f.specialtyIds, s.id) })} className={adminUi.chip(f.specialtyIds.includes(s.id))}>
                  {s.name}
                </button>
              ))}
            </div>
          </Field>
          <Field label="체험">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.hasExperience} onChange={(e) => set({ hasExperience: e.target.checked })} />
              방문객이 해 볼 수 있는 체험이 있어요
            </label>
            {f.hasExperience && (
              <input className={adminUi.input} value={f.experience} maxLength={300} placeholder="체험 내용" onChange={(e) => set({ experience: e.target.value })} />
            )}
          </Field>
          <Field label="열리는 때 (글)" hint="예: 해마다 11월 중순, 나흘쯤">
            <input className={adminUi.input} value={f.schedule} maxLength={100} onChange={(e) => set({ schedule: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="최근 시작한 날">
              <input type="date" className={adminUi.input} value={f.lastStart} onChange={(e) => set({ lastStart: e.target.value })} />
            </Field>
            <Field label="최근 끝난 날">
              <input type="date" className={adminUi.input} value={f.lastEnd} onChange={(e) => set({ lastEnd: e.target.value })} />
            </Field>
            <Field label="확인한 날">
              <input type="date" className={adminUi.input} value={f.checkedOn} onChange={(e) => set({ checkedOn: e.target.value })} />
            </Field>
          </div>
          <Field label="공식 홈페이지 (없으면 비움)">
            <input type="url" className={adminUi.input} value={f.officialUrl} onChange={(e) => set({ officialUrl: e.target.value })} placeholder="https://" />
          </Field>
          <Field label="날짜를 확인한 안내 쪽 (없으면 비움)">
            <input type="url" className={adminUi.input} value={f.sourceUrl} onChange={(e) => set({ sourceUrl: e.target.value })} placeholder="https://" />
          </Field>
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
      {!editing && error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}
