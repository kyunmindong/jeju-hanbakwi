// 첫 화면: 귤나무 배경 위 인사말 → 지도로 보는 특산물 → 이달의 제철 → 모든 특산물 → 만날 수 있는 곳
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { SpecialtyExplorer } from "@/components/SpecialtyExplorer";
import { BRAND } from "@/lib/brand";

export default function HomePage() {
  return (
    <div className="space-y-20">
      {/* 인사말: 화면 폭 끝까지 귤나무 사진을 깔고 천천히 움직여 영화 첫 장면처럼 보이게 합니다.
          사진이 밝아 글이 묻히므로, 글이 놓이는 왼쪽·아래를 현무암색으로 어둡게 덮습니다.
          사진을 못 불러와도 현무암색 바탕 위에 글이 그대로 읽힙니다. */}
      <section className="relative isolate flex min-h-[72svh] items-end overflow-hidden bg-basalt text-sand">
        <HeroBackdrop />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt/90 via-basalt/45 to-basalt/10 md:bg-gradient-to-r md:from-basalt/90 md:via-basalt/60 md:to-basalt/5"
        />
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-24 md:pb-20">
          <p className="text-xs uppercase tracking-widest text-cat-fruit">{BRAND.eyebrow}</p>
          <h1 className="max-w-4xl font-serif text-4xl leading-snug drop-shadow-sm md:text-6xl md:leading-tight">
            {BRAND.greeting}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-sand/85">{BRAND.lead}</p>
          <a href="#map" className="inline-block border-b border-sand pb-0.5 text-sm hover:border-cat-fruit hover:text-cat-fruit">
            지도 보기
          </a>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4">
        <SpecialtyExplorer />
      </div>
    </div>
  );
}
