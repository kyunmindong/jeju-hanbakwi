"use client";

// 첫 화면 배경 영상(귤나무). 소리 없이 반복 재생하고, 멈춤 버튼을 둡니다.
// - 저절로 움직이는 화면은 어지럼을 느끼는 사람도 있어, 언제든 멈출 수 있어야 합니다(접근성).
// - 운영체제에서 "동작 줄이기"를 켠 사람에게는 처음부터 재생하지 않고 첫 장면만 보여 줍니다.
// - 영상은 꾸밈이라 화면 읽기 프로그램에는 숨기고(aria-hidden), 글은 영상 위에 따로 둡니다.
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SRC = "/videos/jeju-hero.mp4";

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ref.current?.pause();
    }
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }

  return (
    <>
      <video
        ref={ref}
        src={SRC}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "배경 영상 멈추기" : "배경 영상 재생"}
        className="absolute bottom-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-pill border border-sand/40 bg-basalt/40 text-sand backdrop-blur hover:bg-basalt/70"
      >
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
    </>
  );
}
