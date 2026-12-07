// 관리: 회원 관리 규칙(화면 쪽). 서버도 같은 규칙으로 다시 막습니다(docs/api.md "DELETE /admin/members/{id}").
import type { AdminMember } from "./api";

/** 관리 화면에서 지울 수 있는 회원인지. 나 자신(내 정보에서 탈퇴)과 관리자(SQL Editor 에서 해제 뒤)는 안 됨. */
export function deletable(m: AdminMember, myLoginId: string): boolean {
  return !m.is_admin && m.login_id !== myLoginId;
}

/** 지우기 확인: 그 회원의 아이디를 똑같이 적어야 단추가 켜집니다(앞뒤 빈칸 무시, 대소문자 구분 없음). */
export function confirmed(typed: string, m: AdminMember): boolean {
  return typed.trim().toLowerCase() === m.login_id;
}

/** "2026.12.04" 처럼 날짜만(한국 시간) */
export function joinedDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const kst = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${kst.getUTCFullYear()}.${String(kst.getUTCMonth() + 1).padStart(2, "0")}.${String(kst.getUTCDate()).padStart(2, "0")}`;
}
