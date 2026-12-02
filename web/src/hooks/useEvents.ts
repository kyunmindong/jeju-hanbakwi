"use client";

// 축제 달력의 상태: 서버에서 받은 축제 + 고른 달.
// 특산물 안내(useGuide)와 따로 불러, 축제 데이터가 아직 없거나 실패해도 지도·특산물 화면은 그대로 둡니다.
import { useEffect, useState } from "react";
import { fetchEvents } from "@/lib/api";
import type { FestivalEvent } from "@/lib/events";
import type { Lang } from "@/lib/i18n";
import type { LoadStatus } from "./useGuide";

export function useEvents(lang: Lang, initialMonth: number) {
  const [events, setEvents] = useState<FestivalEvent[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [month, setMonth] = useState(initialMonth);

  useEffect(() => {
    let alive = true;
    fetchEvents(lang)
      .then((items) => {
        if (!alive) return;
        setEvents(items);
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [attempt, lang]);

  return {
    status,
    events,
    month,
    setMonth,
    retry() {
      setStatus("loading");
      setAttempt((n) => n + 1);
    },
  };
}
