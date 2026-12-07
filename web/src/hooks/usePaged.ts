"use client";

// 이미 받아 둔 목록을 size 개씩 나눠 보입니다(lib/paging.ts). resetKey(고른 달 · 거르기 · 언어)가 바뀌면 처음 쪽으로 돌아갑니다.
import { useState } from "react";
import { visibleCount } from "@/lib/paging";

export function usePaged<T>(items: T[], size: number, resetKey: string) {
  const [state, setState] = useState({ key: resetKey, pages: 1 });
  // 거르기가 바뀌면 그 자리에서 처음 쪽으로(렌더 중 상태 맞추기, effect 없이)
  const pages = state.key === resetKey ? state.pages : 1;
  if (state.key !== resetKey) setState({ key: resetKey, pages: 1 });
  const shown = visibleCount(items.length, size, pages);
  return {
    items: items.slice(0, shown),
    shown,
    total: items.length,
    size,
    more: () => setState({ key: resetKey, pages: pages + 1 }),
  };
}
