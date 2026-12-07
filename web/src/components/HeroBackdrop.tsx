"use client";

// 첫 화면 배경: 감귤 · 한라산 · 백년초 · 소라 · 돌하르방 · 성산일출봉 사진이 차례로 천천히 겹쳐 바뀌고(HERO_PHOTOS),
// 사진마다 아주 천천히 당기고 옮겨 영화 첫 장면처럼 보이게 합니다. 영상 대신 사진 + CSS 라 가볍습니다(출처: docs/photo-credits.md).
// - 저절로 움직이는 화면은 어지럼을 느끼는 사람도 있어 멈춤 버튼을 둡니다(바뀌기 · 움직임 모두 멈춤, 접근성).
// - 운영체제에서 "동작 줄이기"를 켠 사람에게는 처음부터 움직이지도 바뀌지도 않습니다(motion-reduce).
// - 사진은 지금 장과 다음 장만 미리 불러, 첫 화면이 무거워지지 않게 합니다.
// - 사진은 꾸밈이라 화면 읽기 프로그램에는 숨기고(alt=""), 글은 사진 위에 따로 둡니다.
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { HERO_PHOTOS } from "@/lib/photos";
import { useLang } from "@/hooks/useLang";
import { authorName, licenseName } from "@/lib/i18n";

/** 한 장을 보여 주는 시간 */
const HERO_INTERVAL_MS = 7000;

export function HeroBackdrop() {
  const [moving, setMoving] = useState(true);
  const { lang, t } = useLang();
  const [index, setIndex] = useState(0);
  // 지금까지 보여 준 가장 먼 차례(그다음 장까지 미리 불러 둠)
  const [reached, setReached] = useState(0);
  const photo = HERO_PHOTOS[index];

  useEffect(() => {
    if (!moving || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % HERO_PHOTOS.length;
        setReached((r) => Math.max(r, next));
        return next;
      });
    }, HERO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [moving]);

  return (
    <>
      {HERO_PHOTOS.map((p, i) =>
        i <= reached + 1 ? (
          <img
            key={p.src}
            src={p.src}
            alt=""
            className={`absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-[1500ms] animate-hero-drift motion-reduce:animate-none motion-reduce:transition-none ${
              i === index ? "opacity-100" : "opacity-0"
            } ${moving ? "" : "[animation-play-state:paused]"}`}
          />
        ) : null,
      )}
      <div className="absolute bottom-4 right-4 flex items-center gap-3">
        <a
          href={photo.page}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden text-[11px] text-sand/60 hover:text-sand sm:inline"
        >
          {t.photo.by}: {authorName(photo.author, lang)} · {licenseName(photo.license, lang)} · {t.photo.commons}
        </a>
        <button
          type="button"
          onClick={() => setMoving((m) => !m)}
          aria-label={moving ? t.hero.pause : t.hero.resume}
          className="inline-flex h-9 w-9 items-center justify-center rounded-pill border border-sand/40 bg-basalt/40 text-sand backdrop-blur hover:bg-basalt/70 motion-reduce:hidden"
        >
          {moving ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
      </div>
    </>
  );
}
