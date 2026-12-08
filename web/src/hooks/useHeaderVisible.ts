"use client";

// 창의 스크롤을 보고 머리말을 보일지 알려 줍니다(규칙은 lib/headerFade.ts).
// 스크롤 이벤트는 아주 자주 오므로 한 화면 그릴 때(requestAnimationFrame) 한 번만 계산하고, 보임이 바뀔 때만 다시 그립니다.
import { useEffect, useState } from "react";
import { HeaderFade } from "@/lib/headerFade";

export function useHeaderVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const fade = new HeaderFade();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (fade.update(window.scrollY)) setVisible(fade.visible);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return visible;
}
