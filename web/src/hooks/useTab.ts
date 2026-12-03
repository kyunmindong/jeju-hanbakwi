"use client";

// 지금 탭을 주소의 # 에서 읽고, 탭을 옮기면 # 을 바꿉니다(lib/tabs.ts).
// # 이 바뀌면 그 탭을 그린 뒤 그 자리로 내려 줍니다(그리기 전에는 자리가 없어 브라우저가 옮겨 주지 못해서).
import { useSyncExternalStore } from "react";
import { TAB_ANCHOR, tabFromHash, type Tab } from "@/lib/tabs";

let lastTab: Tab = "map";

function readTab(): Tab {
  // 탭과 상관없는 # (예: 빈 #)이면 하던 탭을 그대로 둡니다.
  lastTab = tabFromHash(window.location.hash) ?? lastTab;
  return lastTab;
}

function scrollToAnchor(id: string) {
  // 탭이 바뀌어 새로 그려진 뒤에 옮기려고 두 번 기다립니다.
  requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" })));
}

function subscribe(notify: () => void) {
  const onHash = () => {
    notify();
    scrollToAnchor(window.location.hash.slice(1));
  };
  window.addEventListener("hashchange", onHash);
  return () => window.removeEventListener("hashchange", onHash);
}

export function useTab() {
  const tab = useSyncExternalStore(subscribe, readTab, () => "map" as Tab);
  return {
    tab,
    /** 탭으로 옮기고 그 안의 자리(없으면 탭의 첫 자리)로 내려 줍니다. */
    go(next: Tab, anchor: string = TAB_ANCHOR[next]) {
      const hash = `#${anchor}`;
      if (window.location.hash === hash) scrollToAnchor(anchor);
      else window.location.hash = hash;
    },
  };
}
