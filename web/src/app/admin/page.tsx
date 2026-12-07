// 관리 화면 (관리자만). 검색 엔진에는 싣지 않습니다.
import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";

export const metadata: Metadata = { title: "관리", robots: { index: false, follow: false } };

export default function Admin() {
  return <AdminPage />;
}
