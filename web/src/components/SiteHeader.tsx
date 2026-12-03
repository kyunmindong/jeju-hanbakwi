"use client";

// 머리말: 메뉴 · 서비스 이름 · 언어 고르기. 현무암색(basalt) 바탕에 밝은 글자라 본문과 확실히 구분됩니다.
// 넓은 화면(xl 이상): [메뉴 | 이름 | 학습용 표시 · 언어]  /  그보다 좁으면: [이름 · 언어] 아래에 옆으로 미는 메뉴 한 줄
// (메뉴가 여섯 개라 1280px 보다 좁으면 한 줄에 넣을 때 서비스 이름을 밀어내서 xl 부터 한 줄로 둡니다)
// (영어 등은 메뉴 글이 길어 휴대폰 한 줄에 다 들어가지 않으므로 메뉴를 둘째 줄로 내렸습니다)
import { Globe } from "lucide-react";
import { useEffect } from "react";
import { useLang } from "@/hooks/useLang";
import { useTab } from "@/hooks/useTab";
import { LANGS, isLang } from "@/lib/i18n";
import { TAB_ANCHOR } from "@/lib/tabs";

export function SiteHeader() {
  const { lang, t, setLang } = useLang();
  const { tab } = useTab();
  // 메뉴는 화면의 탭과 같습니다(지도 | 제철 · 축제 | 모든 특산물 · 만날 곳 | 퀴즈).
  const nav = [
    { tab: "map", href: `#${TAB_ANCHOR.map}`, label: t.nav.map },
    { tab: "season", href: `#${TAB_ANCHOR.season}`, label: t.nav.seasonTab },
    { tab: "explore", href: `#${TAB_ANCHOR.explore}`, label: t.nav.exploreTab },
    { tab: "quiz", href: `#${TAB_ANCHOR.quiz}`, label: t.nav.quiz },
  ];

  // 화면 읽기 프로그램·번역기·글꼴이 언어를 알 수 있게 <html lang> 을 바꿉니다.
  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
  }, [t]);

  const menu = nav.map((item) => (
    <a
      key={item.href}
      href={item.href}
      aria-current={tab === item.tab ? "page" : undefined}
      className={`shrink-0 hover:text-cat-fruit ${tab === item.tab ? "font-semibold text-cat-fruit" : "text-sand/85"}`}
    >
      {item.label}
    </a>
  ));

  return (
    <>
      {/* 탭 제목. React 가 <head> 로 옮겨 주므로, 언어를 바꾸면 제목도 함께 바뀝니다(layout 의 metadata 에는 title 을 두지 않음). */}
      <title>{`${t.brand.name} - ${t.brand.tagline}`}</title>
      <header className="sticky top-0 z-20 bg-basalt/95 text-sand backdrop-blur">
        <div className="mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 xl:grid-cols-3">
          <nav aria-label={t.nav.aria} className="hidden gap-4 text-sm xl:flex">
            {menu}
          </nav>
          <a href="#" className="font-serif text-lg font-semibold tracking-wide xl:text-center">
            {t.brand.name}
          </a>
          <div className="flex items-center justify-end gap-3">
            <p className="hidden text-xs text-sand/60 lg:block">{t.brand.sampleBadge}</p>
            <label className="flex items-center gap-1.5 text-sm">
              <Globe size={16} aria-hidden="true" className="text-sand/70" />
              <select
                aria-label={t.nav.language}
                value={lang}
                onChange={(e) => {
                  if (isLang(e.target.value)) setLang(e.target.value);
                }}
                className="rounded-pill border border-sand/30 bg-basalt px-2 py-1 text-sm text-sand hover:border-cat-fruit"
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code} lang={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <nav aria-label={t.nav.aria} className="no-scrollbar flex gap-5 overflow-x-auto border-t border-sand/10 px-4 py-2 text-sm xl:hidden">
          {menu}
        </nav>
      </header>
    </>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 text-xs text-muted">
        <p className="font-serif text-sm text-ink">{t.brand.name}</p>
        <p className="mt-1">{t.brand.sampleNotice}</p>
      </div>
    </footer>
  );
}

/** 첫 화면 인사말 글. 배경(사진·그라데이션)은 page.tsx 가 그립니다. */
export function HeroText() {
  const { lang, t } = useLang();
  // 한국어는 "사 / 람들의"처럼 낱말 가운데서 끊기지 않게 띄어쓰기에서만 줄을 바꿉니다(break-keep).
  // 일본어·중국어는 띄어쓰기가 없어 그렇게 하면 한 덩어리로 화면 밖에 넘치므로 한국어에만 씁니다.
  return (
    <div className={`mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-24 md:pb-20 ${lang === "ko" ? "break-keep" : ""}`}>
      <p className="text-xs uppercase tracking-widest text-cat-fruit">{t.brand.eyebrow}</p>
      <h1 className="max-w-4xl font-serif text-4xl leading-snug drop-shadow-sm md:text-6xl md:leading-tight">{t.brand.greeting}</h1>
      <p className="max-w-2xl text-lg leading-relaxed text-sand/85">{t.brand.lead}</p>
      {/* 이 사이트가 "배우는 곳"임을 첫 화면에서 바로 알 수 있게, 상세 화면과 같은 네 단계 순서를 미리 보여 줍니다. */}
      <div className="max-w-4xl space-y-3">
        <p className="text-xs uppercase tracking-widest text-sand/60">{t.path.title}</p>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {t.path.steps.map(([title, body], i) => (
            <li key={title} className="border-t border-sand/30 pt-3">
              <p className="font-serif text-lg leading-snug">
                <span className="mr-1.5 text-cat-fruit">{i + 1}</span>
                {title}
              </p>
              <p className="mt-1 text-sm text-sand/70">{body}</p>
            </li>
          ))}
        </ol>
      </div>
      <a href="#map" className="inline-block border-b border-sand pb-0.5 text-sm hover:border-cat-fruit hover:text-cat-fruit">
        {t.hero.viewMap}
      </a>
    </div>
  );
}
