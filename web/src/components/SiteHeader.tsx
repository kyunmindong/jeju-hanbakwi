"use client";

// 머리말: 메뉴 · 서비스 이름 · 언어 고르기. 현무암색(basalt) 바탕에 밝은 글자라 본문과 확실히 구분됩니다.
// 서비스 이름은 어느 폭에서나 가운데에 둡니다(양옆 칸을 같은 너비로).
// 넓은 화면(xl 이상): [메뉴 | 이름 | 학습용 표시 · 회원 · 언어]  /  그보다 좁으면: [언어 | 이름 | 회원] 아래에 옆으로 미는 메뉴 한 줄
// (좁은 화면에서 언어 · 회원을 모두 오른쪽에 두면 칸이 모자라 이름이 가운데에서 밀려나므로 언어를 왼쪽으로 옮깁니다)
// (메뉴가 여섯 개라 1280px 보다 좁으면 한 줄에 넣을 때 서비스 이름을 밀어내서 xl 부터 한 줄로 둡니다)
// (영어 등은 메뉴 글이 길어 휴대폰 한 줄에 다 들어가지 않으므로 메뉴를 둘째 줄로 내렸습니다)
import { Globe, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHeaderVisible } from "@/hooks/useHeaderVisible";
import { useLang } from "@/hooks/useLang";
import { useMember } from "@/hooks/useMember";
import { useTab } from "@/hooks/useTab";
import { LANGS, isLang } from "@/lib/i18n";
import { kstMonth, seasonOf } from "@/lib/season";
import { TAB_ANCHOR } from "@/lib/tabs";

export function SiteHeader() {
  const { t } = useLang();
  const { tab } = useTab();
  const onHome = usePathname() === "/";
  const headerVisible = useHeaderVisible();
  // 메뉴는 화면의 탭과 같습니다(지도 | 제철 · 축제 | 모든 특산물 · 만날 곳 | 퀴즈).
  // 주소 앞에 "/" 를 붙여 회원 · 처리방침 화면에서 눌러도 첫 화면의 그 탭으로 갑니다(첫 화면에서는 # 만 바뀜).
  const nav = [
    { tab: "map", href: `/#${TAB_ANCHOR.map}`, label: t.nav.map },
    { tab: "season", href: `/#${TAB_ANCHOR.season}`, label: t.nav.seasonTab },
    { tab: "explore", href: `/#${TAB_ANCHOR.explore}`, label: t.nav.exploreTab },
    { tab: "quiz", href: `/#${TAB_ANCHOR.quiz}`, label: t.nav.quiz },
  ];

  // 화면 읽기 프로그램·번역기·글꼴이 언어를 알 수 있게 <html lang> 을 바꿉니다.
  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
  }, [t]);

  // 지금 달의 계절색(--color-season)을 고릅니다. globals.css 의 html[data-season] 참고.
  useEffect(() => {
    document.documentElement.dataset.season = seasonOf(kstMonth());
  }, []);

  const menu = nav.map((item) => (
    <a
      key={item.href}
      href={item.href}
      aria-current={onHome && tab === item.tab ? "page" : undefined}
      className={`shrink-0 hover:text-cat-fruit ${onHome && tab === item.tab ? "font-semibold text-cat-fruit" : "text-sand/85"}`}
    >
      {item.label}
    </a>
  ));

  return (
    <>
      {/* 탭 제목. React 가 <head> 로 옮겨 주므로, 언어를 바꾸면 제목도 함께 바뀝니다(layout 의 metadata 에는 title 을 두지 않음). */}
      <title>{`${t.brand.name} - ${t.brand.tagline}`}</title>
      {/* 아래로 내리면 흐려지며 사라지고(본문이 그 자리로 보임), 위로 올리면 다시 나타납니다(useHeaderVisible).
          사라진 동안에는 눌리지 않게 하고, 키보드로 머리말 안에 들어오면(focus-within) 다시 보이게 합니다.
          "동작 줄이기" 설정이면 흐려지는 움직임 없이 바로 바뀝니다. */}
      <header
        data-hidden={headerVisible ? undefined : "true"}
        className={`sticky top-0 z-20 bg-basalt/95 text-sand backdrop-blur transition-opacity duration-300 focus-within:pointer-events-auto focus-within:opacity-100 motion-reduce:transition-none ${
          headerVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="mx-auto grid h-14 max-w-6xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 xl:gap-4">
          <nav aria-label={t.nav.aria} className="hidden gap-4 text-sm xl:flex">
            {menu}
          </nav>
          {/* 좁은 화면의 언어 고르기(왼쪽 칸). 넓은 화면에서는 숨기고 오른쪽 것을 씁니다(display:none 이라 둘이 한꺼번에 읽히거나 눌리지 않음). */}
          <div className="flex justify-start xl:hidden">
            <LangSelect />
          </div>
          <Link href="/" className="whitespace-nowrap text-center font-serif text-lg font-semibold tracking-wide">
            {t.brand.name}
          </Link>
          <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-3">
            <p className="hidden whitespace-nowrap text-xs text-sand/60 lg:block">{t.brand.sampleBadge}</p>
            <MemberLink />
            <div className="hidden xl:flex">
              <LangSelect />
            </div>
          </div>
        </div>
        <nav aria-label={t.nav.aria} className="no-scrollbar flex gap-5 overflow-x-auto border-t border-sand/10 px-4 py-2 text-sm xl:hidden">
          {menu}
        </nav>
      </header>
    </>
  );
}

/** 언어 고르기(지구 모양 + 고르기 상자). 머리말이 폭에 따라 왼쪽 · 오른쪽에 하나씩 둡니다. */
function LangSelect() {
  const { lang, t, setLang } = useLang();
  return (
    <label className="flex items-center gap-1.5 text-sm">
      <Globe size={16} aria-hidden="true" className="hidden text-sand/70 sm:block" />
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
  );
}

/** 로그아웃 상태면 "로그인", 로그인했으면 닉네임(→ 내 정보) · 로그아웃 단추. 확인 중에는 자리만 둡니다(글자가 바뀌며 깜빡이지 않게). */
function MemberLink() {
  const { t } = useLang();
  const { status, me, signOut } = useMember();
  const router = useRouter();
  if (status === "checking") return null;
  if (status === "member" && me) {
    return (
      <>
        {me.isAdmin && (
          <Link href="/admin" className="shrink-0 whitespace-nowrap rounded-pill border border-sand/30 px-2.5 py-0.5 text-sm hover:text-cat-fruit">
            {t.member.admin}
          </Link>
        )}
        <Link href="/account" aria-label={`${t.member.myInfo}: ${me.nickname}`} className="flex min-w-0 items-center gap-1 text-sm hover:text-cat-fruit">
          <UserRound size={16} aria-hidden="true" className="shrink-0 text-sand/70" />
          {/* 닉네임은 12자까지라 휴대폰에서는 줄여 보여 줍니다 */}
          <span className="max-w-[6rem] truncate sm:max-w-[10rem]">{me.nickname}</span>
        </Link>
        {/* 로그아웃: 자리가 좁은 휴대폰 · 넓은 화면(가운데 이름 때문에 오른쪽 칸이 1/3)에서는 아이콘만 */}
        <button
          type="button"
          aria-label={t.member.logout}
          title={t.member.logout}
          onClick={() => void signOut().then(() => router.push("/"))}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill border border-sand/30 px-2 py-0.5 text-sm hover:text-cat-fruit"
        >
          <LogOut size={14} aria-hidden="true" />
          <span className="hidden sm:inline xl:hidden">{t.member.logout}</span>
        </button>
      </>
    );
  }
  return (
    <Link href="/account/login" className="shrink-0 whitespace-nowrap text-sm hover:text-cat-fruit">
      {t.member.login}
    </Link>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 text-xs text-muted">
        <p className="font-serif text-sm text-ink">{t.brand.name}</p>
        <p className="mt-1">{t.brand.sampleNotice}</p>
        <Link href="/privacy" className="mt-3 inline-block font-semibold text-ink underline underline-offset-2 hover:text-primary">
          {t.member.privacyTitle}
        </Link>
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
