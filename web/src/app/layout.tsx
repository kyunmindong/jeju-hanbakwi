import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Noto_Serif_KR } from "next/font/google";
import { BRAND } from "@/lib/brand";

// 제목용 명조체. 한글 글꼴은 커서 미리 받지 않고(preload: false) 쓰는 글자만 받습니다.
const serif = Noto_Serif_KR({ weight: ["400", "600"], preload: false, display: "swap", variable: "--font-noto-serif-kr" });

export const metadata: Metadata = {
  title: { default: `${BRAND.name} - ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
};

// 휴대폰 브라우저 주소창 색을 머리말(basalt)과 맞춥니다. 값은 globals.css 의 --color-basalt 와 같게 둡니다.
export const viewport: Viewport = { themeColor: "#34302C" };

const NAV = [
  { href: "#map", label: "지도" },
  { href: "#season", label: "제철" },
  { href: "#all", label: "모든 특산물" },
  { href: "#places", label: "만날 곳" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={serif.variable}>
      <head>
        {/* Pretendard(본문) 글꼴. 불러오지 못하면 globals.css 의 시스템 글꼴로 대체됩니다. */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">
        {/* 왼쪽 메뉴 · 가운데 이름 · 오른쪽 안내. 좁은 화면에서는 이름과 메뉴만 남깁니다.
            현무암색(basalt) 바탕에 밝은 글자: 미색 본문과 확실히 구분돼 "맨 위"임이 보이고, 아래 영상과도 이어집니다. */}
        <header className="sticky top-0 z-20 bg-basalt/95 text-sand backdrop-blur">
          <div className="mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 md:grid-cols-3">
            <nav aria-label="주요 메뉴" className="order-2 flex justify-end gap-4 text-sm md:order-1 md:justify-start">
              {NAV.map((item) => (
                <a key={item.href} href={item.href} className="text-sand/85 hover:text-cat-fruit">
                  {item.label}
                </a>
              ))}
            </nav>
            <a href="#" className="order-1 font-serif text-lg font-semibold tracking-wide md:order-2 md:text-center">
              {BRAND.name}
            </a>
            <p className="order-3 hidden text-right text-xs text-sand/60 md:block">학습용 샘플</p>
          </div>
        </header>
        {/* 폭·여백은 각 화면이 정합니다(첫 화면의 영상은 화면 끝까지 채우려고). */}
        <main className="pb-32">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-8 text-xs text-muted">
            <p className="font-serif text-sm text-ink">{BRAND.name}</p>
            <p className="mt-1">{BRAND.sampleNotice}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
