import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Noto_Serif_KR } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BRAND } from "@/lib/brand";

// 제목용 명조체. 한글 글꼴은 커서 미리 받지 않고(preload: false) 쓰는 글자만 받습니다.
const serif = Noto_Serif_KR({ weight: ["400", "600"], preload: false, display: "swap", variable: "--font-noto-serif-kr" });

export const metadata: Metadata = {
  description: BRAND.description,
};

// 휴대폰 브라우저 주소창 색을 머리말(basalt)과 맞춥니다. 값은 globals.css 의 --color-basalt 와 같게 둡니다.
export const viewport: Viewport = { themeColor: "#34302C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // 처음 그릴 때는 한국어(lang="ko"). 고른 언어는 SiteHeader 가 브라우저에서 <html lang> 에 반영합니다.
    // suppressHydrationWarning: 그 lang 값이 서버에서 그린 것과 달라도 경고하지 않게.
    <html lang="ko" className={serif.variable} suppressHydrationWarning>
      <head>
        {/* Pretendard(본문) 글꼴. 불러오지 못하면 globals.css 의 시스템 글꼴로 대체됩니다. */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">
        <SiteHeader />
        {/* 폭·여백은 각 화면이 정합니다(첫 화면의 영상은 화면 끝까지 채우려고). */}
        <main className="pb-32">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
