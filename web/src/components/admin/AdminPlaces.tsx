"use client";

// 관리: 만날 곳(시장 · 식당 · 카페 · 체험·전시) 추가 · 수정 · 삭제 · 검색. 지우면 그 장소를 쓰던 축제의 장소 연결은 비워집니다.
import { useState, type FormEvent } from "react";
import { adminCreate, adminDelete, adminUpdate, type AdminRow } from "@/lib/api";
import { emptyPlace, PLACE_KINDS, PLACE_MODES, placeBody, placeToForm, toggle, type PlaceForm } from "@/lib/adminForm";
import { loadToken } from "@/lib/member";
import { AdminRowItem, adminError, adminUi, Field, Notice, MoreButton, SearchBox, useAdminList } from "./AdminParts";
import type { AdminOptions } from "./AdminPage";

type Editing = { mode: "new" | "edit"; form: PlaceForm } | null;

export function AdminPlaces({ options, onChanged }: { options: AdminOptions; onChanged: () => void }) {
  const list = useAdminList("places");
  const [editing, setEditing] = useState<Editing>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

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
      const body = placeBody(editing.form);
      const saved =
        editing.mode === "new" ? await adminCreate("places", token, body) : await adminUpdate("places", token, editing.form.id, body);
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
    if (!window.confirm(`'${row.name}' 을(를) 지울까요? 이 장소를 쓰던 축제는 장소 연결이 비워져요. 되돌릴 수 없어요.`)) return;
    setError("");
    try {
      await adminDelete("places", loadToken() ?? "", row.id);
      setDone(`'${row.name}' 을(를) 지웠어요.`);
      if (editing?.form.id === row.id) setEditing(null);
      list.reload();
      onChanged();
    } catch (err) {
      setError(adminError(err));
    }
  }

  const f = editing?.form;
  const set = (patch: Partial<PlaceForm>) => editing && setEditing({ ...editing, form: { ...editing.form, ...patch } });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4" aria-labelledby="admin-places-list">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-places-list" className="font-serif text-2xl">
            만날 곳 {list.rows ? `${list.total}곳` : ""}
          </h2>
          <button type="button" className={adminUi.primary} onClick={() => open({ mode: "new", form: emptyPlace() })}>
            새 장소 추가
          </button>
        </div>
        <SearchBox value={list.q} onChange={list.setQ} label="장소 검색 (이름 · 종류 · 동네 · 소개)" />
        {done && <Notice kind="ok">{done}</Notice>}
        {list.error && <Notice kind="error">{list.error}</Notice>}
        {list.rows === null && !list.error && <p className="text-sm text-muted">불러오는 중…</p>}
        {list.rows?.length === 0 && <p className="text-sm text-muted">찾는 장소가 없어요.</p>}
        <ul className="divide-y divide-line">
          {list.rows?.map((row) => (
            <AdminRowItem
              key={row.id}
              row={row}
              sub={`${String(row.kind ?? "")} · ${String(row.area ?? "")}`}
              actions={
                <>
                  <button type="button" className={adminUi.secondary} onClick={() => open({ mode: "edit", form: placeToForm(row) })}>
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
        <form onSubmit={save} className="space-y-5 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24 lg:self-start" aria-labelledby="admin-place-form">
          <h2 id="admin-place-form" className="font-serif text-2xl">
            {editing.mode === "new" ? "새 장소" : `'${f.name}' 고치기`}
          </h2>
          <Field label="id" hint={editing.mode === "new" ? "영문 소문자 · 숫자 · - 3~40자. 한 번 정하면 바꿀 수 없어요." : "id 는 바꿀 수 없어요."}>
            <input className={adminUi.input} value={f.id} readOnly={editing.mode === "edit"} onChange={(e) => set({ id: e.target.value })} placeholder="dongmun-market" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="장소 이름">
              <input className={adminUi.input} value={f.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="종류">
              <select className={adminUi.input} value={f.kind} onChange={(e) => set({ kind: e.target.value })}>
                {PLACE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="동네" hint="예: 제주시 일도1동">
            <input className={adminUi.input} value={f.area} maxLength={60} onChange={(e) => set({ area: e.target.value })} />
          </Field>
          <Field label="소개">
            <textarea className={adminUi.input} rows={3} value={f.description} maxLength={300} onChange={(e) => set({ description: e.target.value })} />
          </Field>
          <Field label="만날 수 있는 특산물" hint="하나 이상 골라 주세요.">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="만날 수 있는 특산물">
              {options.specialties.map((s) => (
                <button key={s.id} type="button" aria-pressed={f.specialtyIds.includes(s.id)} onClick={() => set({ specialtyIds: toggle(f.specialtyIds, s.id) })} className={adminUi.chip(f.specialtyIds.includes(s.id))}>
                  {s.name}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="지도 위 각도 (0~359)" hint="한라산에서 본 방향. 0 동쪽 · 90 남쪽 · 180 서쪽 · 270 북쪽">
              <input inputMode="numeric" className={adminUi.input} value={f.mapAngle} onChange={(e) => set({ mapAngle: e.target.value })} />
            </Field>
            <Field label="지도 위 거리 (0~1.2)" hint="0 섬 가운데 · 1 해안 · 1.1 쯤 우도 같은 섬">
              <input inputMode="decimal" className={adminUi.input} value={f.mapDistance} onChange={(e) => set({ mapDistance: e.target.value })} />
            </Field>
          </div>
          <Field label="가는 방법">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="가는 방법">
              {PLACE_MODES.map((m) => (
                <button key={m} type="button" aria-pressed={f.modes.includes(m)} onClick={() => set({ modes: toggle(f.modes, m) })} className={adminUi.chip(f.modes.includes(m))}>
                  {m}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.carFree} onChange={(e) => set({ carFree: e.target.checked })} />차 없이 갈 수 있어요
            </label>
          </Field>
          <Field label="가는 길">
            <textarea className={adminUi.input} rows={2} value={f.howToGet} maxLength={300} onChange={(e) => set({ howToGet: e.target.value })} />
          </Field>
          <Field label="걸어서 이어 가기 (없으면 비움)">
            <textarea className={adminUi.input} rows={2} value={f.walkTip} maxLength={300} onChange={(e) => set({ walkTip: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="올레 코스 (없으면 비움)" hint="쉼표로: 1, 1-1">
              <input className={adminUi.input} value={f.olle} onChange={(e) => set({ olle: e.target.value })} />
            </Field>
            <Field label="카카오맵 링크 (없으면 비움)">
              <input type="url" className={adminUi.input} value={f.mapUrl} onChange={(e) => set({ mapUrl: e.target.value })} placeholder="https://" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="자료 기준일" hint="장소 · 가는 길을 확인한 날. 화면에 함께 보여요.">
              <input type="date" className={adminUi.input} value={f.checkedOn} onChange={(e) => set({ checkedOn: e.target.value })} />
            </Field>
            <Field label="확인한 곳 (없으면 비움)" hint="공식 안내 · 누리집 주소">
              <input type="url" className={adminUi.input} value={f.sourceUrl} onChange={(e) => set({ sourceUrl: e.target.value })} placeholder="https://" />
            </Field>
          </div>
          <Field label="오일장 날 (오일장일 때만)" hint="날짜의 끝자리. 2일 · 7일 장이면 2 와 7">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="오일장 날">
              {Array.from({ length: 10 }, (_, d) => d).map((d) => (
                <button key={d} type="button" aria-pressed={f.marketDays.includes(d)} onClick={() => set({ marketDays: toggle(f.marketDays, d) })} className={adminUi.chip(f.marketDays.includes(d))}>
                  {d}
                </button>
              ))}
            </div>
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
