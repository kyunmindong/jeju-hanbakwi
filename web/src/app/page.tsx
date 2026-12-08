// 첫 화면: 인사말과 배우는 순서 → 지역과 특산물 지도(배우기) → 모든 특산물 → 배운 것 확인하기(퀴즈) → 더 탐색하기(제철 · 축제 · 만날 곳)
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { HeroText } from "@/components/SiteHeader";
import { SpecialtyExplorer } from "@/components/SpecialtyExplorer";

export default function HomePage() {
  return (
    <div>
      {/* 인사말: 화면 폭 끝까지 귤나무 사진을 깔고 천천히 움직여 영화 첫 장면처럼 보이게 합니다.
          사진이 밝아 글이 묻히므로, 글이 놓이는 왼쪽·아래를 현무암색으로 어둡게 덮습니다.
          사진을 못 불러와도 현무암색 바탕 위에 글이 그대로 읽힙니다. */}
      <section className="relative isolate flex min-h-[72svh] items-end overflow-hidden bg-basalt text-sand">
        <HeroBackdrop />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt/90 via-basalt/45 to-basalt/10 md:bg-gradient-to-r md:from-basalt/90 md:via-basalt/60 md:to-basalt/5"
        />
        <HeroText />
      </section>

      {/* 밭담 띠로 인사말과 본문을 나누고, 그 아래를 이번 달 계절색(--color-season-tint)에서 미색으로 옅어지게 칠합니다. */}
      <div aria-hidden="true" className="batdam" />
      <div className="bg-[linear-gradient(to_bottom,var(--color-season-tint),transparent_28rem)] pt-12">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SpecialtyExplorer />
        </div>
      </div>
    </div>
  );
}
