"use client";

// 첫 화면 배경: 귤나무 사진(퍼블릭 도메인)을 아주 천천히 당기고 옮겨 영화 첫 장면처럼 보이게 합니다.
// 영상 파일 대신 사진 한 장 + CSS 움직임이라 가볍고, 저작권 걱정 없는 사진만 씁니다(docs/photo-credits.md).
// - 저절로 움직이는 화면은 어지럼을 느끼는 사람도 있어 멈춤 버튼을 둡니다(접근성).
// - 운영체제에서 "동작 줄이기"를 켠 사람에게는 처음부터 움직이지 않습니다(motion-reduce).
// - 사진은 꾸밈이라 화면 읽기 프로그램에는 숨기고(alt=""), 글은 사진 위에 따로 둡니다.
import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { HERO_PHOTO } from "@/lib/photos";
import { useLang } from "@/hooks/useLang";
import { authorName, licenseName } from "@/lib/i18n";

export function HeroBackdrop() {
  const [moving, setMoving] = useState(true);
  const { lang, t } = useLang();

  return (
    <>
      <img
        src={HERO_PHOTO.src}
        alt=""
        className={`absolute inset-0 -z-10 h-full w-full object-cover animate-hero-drift motion-reduce:animate-none ${
          moving ? "" : "[animation-play-state:paused]"
        }`}
      />
      <div className="absolute bottom-4 right-4 flex items-center gap-3">
        <a
          href={HERO_PHOTO.page}
          target="_blank"
          rel="noreferrer"
          className="hidden text-[11px] text-sand/60 hover:text-sand sm:inline"
        >
          {t.photo.by}: {authorName(HERO_PHOTO.author, lang)} · {licenseName(HERO_PHOTO.license, lang)} · {t.photo.commons}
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
