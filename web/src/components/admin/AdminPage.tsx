"use client";

// 관리 화면: 관리자(members.is_admin)만 들어옵니다. 서버도 다시 확인하므로(401 · 403) 이 화면의 확인은 안내용입니다.
// 탭: 축제(추가 · 수정 · 삭제) · 만날 곳(추가 · 수정 · 삭제) · 특산물(소개 · 역사 · 제철 달 수정) · 회원(목록 · 완전 삭제). 모두 검색이 됩니다.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useMember } from "@/hooks/useMember";
import { fetchGuideData } from "@/lib/api";
import { AdminAssist } from "./AdminAssist";
import { AdminEvents } from "./AdminEvents";
import { AdminMembers } from "./AdminMembers";
import { adminUi, Notice } from "./AdminParts";
import { AdminPlaces } from "./AdminPlaces";
import { AdminSpecialties } from "./AdminSpecialties";

type Option = { id: string; name: string };
/** 폼의 고르기 칸(지역 · 장소 · 특산물)에 쓸 한국어 이름 목록 */
export type AdminOptions = { regions: Option[]; places: Option[]; specialties: Option[] };

const TABS = [
  { id: "events", label: "축제" },
  { id: "places", label: "만날 곳" },
  { id: "specialties", label: "특산물" },
  { id: "members", label: "회원" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const EMPTY: AdminOptions = { regions: [], places: [], specialties: [] };

export function AdminPage() {
  const member = useMember();
  const [tab, setTab] = useState<Tab>("events");
  const [options, setOptions] = useState<AdminOptions>(EMPTY);
  const [optionsError, setOptionsError] = useState(false);
  // AI 제안을 적용하면 목록을 처음부터 다시 받게(탭을 새로 그림)
  const [version, setVersion] = useState(0);

  const loadOptions = useCallback(() => {
    fetchGuideData("ko")
      .then((d) => {
        setOptions({
          regions: d.regions.map((r) => ({ id: r.id, name: r.name })),
          places: d.places.map((p) => ({ id: p.id, name: p.name })),
          specialties: d.regions.flatMap((r) => r.specialties.map((s) => ({ id: s.id, name: s.name }))),
        });
        setOptionsError(false);
      })
      .catch(() => setOptionsError(true));
  }, []);

  const isAdmin = member.status === "member" && member.me?.isAdmin === true;
  useEffect(() => {
    if (isAdmin) loadOptions();
  }, [isAdmin, loadOptions]);

  const page = "mx-auto max-w-6xl space-y-6 px-4 py-10 break-keep";

  if (member.status === "checking") {
    return (
      <div className={page}>
        <p role="status" className="text-sm text-muted">
          로그인을 확인하는 중…
        </p>
      </div>
    );
  }
  if (member.status === "offline") {
    return (
      <div className={page}>
        <Notice kind="error">서버에 닿지 못했어요.</Notice>
        <button type="button" className={adminUi.secondary} onClick={() => void member.refresh()}>
          다시 확인
        </button>
      </div>
    );
  }
  if (!member.me) {
    return (
      <div className={page}>
        <h1 className="font-serif text-3xl">관리</h1>
        <p>관리자 아이디로 로그인해 주세요.</p>
        <Link href="/account/login" className={adminUi.primary}>
          로그인
        </Link>
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className={page}>
        <h1 className="font-serif text-3xl">관리</h1>
        <Notice kind="error">관리자만 쓸 수 있어요.</Notice>
        <Link href="/" className={adminUi.secondary}>
          첫 화면으로
        </Link>
      </div>
    );
  }

  return (
    <div className={page}>
      <div>
        <h1 className="font-serif text-3xl">관리</h1>
        <p className="mt-1 text-sm text-muted">{member.me.nickname} 님 · 고친 내용은 바로 사이트와 앱에 보여요.</p>
      </div>
      <AdminAssist
        options={options}
        onChanged={() => {
          loadOptions();
          setVersion((v) => v + 1);
        }}
      />
      <div role="tablist" aria-label="관리할 것" className="flex gap-2 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.id ? "border-primary font-medium text-primary" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {optionsError && <Notice kind="error">지역 · 장소 · 특산물 목록을 받지 못했어요. 고르기 칸이 비어 있을 수 있어요.</Notice>}
      <div role="tabpanel" key={version}>
        {tab === "events" && <AdminEvents options={options} onChanged={loadOptions} />}
        {tab === "places" && <AdminPlaces options={options} onChanged={loadOptions} />}
        {tab === "specialties" && <AdminSpecialties onChanged={loadOptions} />}
        {tab === "members" && <AdminMembers myLoginId={member.me.loginId} />}
      </div>
    </div>
  );
}
