import { describe, expect, it } from "vitest";
import en from "./content/en.json";
import ja from "./content/ja.json";
import ko from "./content/ko.json";
import zh from "./content/zh.json";
import { LANGS, MESSAGES, authorName, detectLang, formatSeasonIn, formatWon, isLang, licenseName, priceText, objectParticle, shortName, stepGroupOf } from "./i18n";
import { HERO_PHOTOS, PRODUCT_PHOTOS, SPECIALTY_PHOTOS } from "./photos";
import { PLACES } from "./places";
import { REGIONS } from "./specialties";

describe("언어 고르기", () => {
  it("브라우저 언어에서 한·영·일·중을 찾고, 없으면 영어", () => {
    expect(detectLang(["ja-JP", "en"])).toBe("ja");
    expect(detectLang(["zh-CN"])).toBe("zh");
    expect(detectLang(["ko"])).toBe("ko");
    expect(detectLang(["fr-FR", "de"])).toBe("en");
    expect(detectLang([])).toBe("ko");
  });

  it("목록에 있는 코드만 언어로 인정한다 (저장된 값이 망가져도 안전)", () => {
    expect(isLang("en")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});

describe("언어별 표기", () => {
  it("제철 달", () => {
    expect(formatSeasonIn([12, 1, 2], "ko")).toBe("12월~2월");
    expect(formatSeasonIn([12, 1, 2], "en")).toBe("Dec–Feb");
    expect(formatSeasonIn([12, 1, 2], "ja")).toBe("12月〜2月");
    expect(formatSeasonIn([3, 4, 10, 11], "zh")).toBe("3月~4月 · 10月~11月");
    expect(formatSeasonIn(Array.from({ length: 12 }, (_, i) => i + 1), "en")).toBe("all year");
  });

  it("원화 금액", () => {
    expect(formatWon(25000, "ko")).toBe("25,000원");
    expect(formatWon(25000, "ja")).toBe("₩25,000");
  });

  it("사진 라이선스: 퍼블릭 도메인은 그 언어로, CC 이름은 그대로", () => {
    expect(licenseName("퍼블릭 도메인", "en")).toBe("Public domain");
    expect(licenseName("퍼블릭 도메인", "ja")).toBe("パブリックドメイン");
    expect(licenseName("퍼블릭 도메인", "zh")).toBe("公有领域");
    expect(licenseName("퍼블릭 도메인", "ko")).toBe("퍼블릭 도메인");
    expect(licenseName("CC BY-SA 2.0 KR", "en")).toBe("CC BY-SA 2.0 KR");
    // 영어·일본어·중국어 화면에 한글 라이선스 이름이 남지 않는다
    const all = [...HERO_PHOTOS, ...Object.values(SPECIALTY_PHOTOS), ...Object.values(PRODUCT_PHOTOS)];
    for (const lang of ["en", "ja", "zh"] as const) {
      expect(all.filter((p) => /[가-힣]/.test(licenseName(p.license, lang))), lang).toEqual([]);
    }
  });

  it("사진 저작자: 기관 이름은 그 언어로, 사람이 쓴 이름은 그대로", () => {
    expect(authorName("미국 농무부", "en")).toBe("U.S. Department of Agriculture");
    expect(authorName("국립국어원", "ja")).toBe("国立国語院");
    expect(authorName("가와하라 게이가 (시볼트 수집품)", "zh")).toBe("川原庆贺（西博尔德收藏）");
    expect(authorName("미국 농무부", "ko")).toBe("미국 농무부");
    expect(authorName("Batholith", "en")).toBe("Batholith");
    // 영어·일본어·중국어 화면에 한글로 남는 저작자는 본인이 쓴 위키미디어 사용자 이름뿐
    const all = [...HERO_PHOTOS, ...Object.values(SPECIALTY_PHOTOS), ...Object.values(PRODUCT_PHOTOS)];
    for (const lang of ["en", "ja", "zh"] as const) {
      const left = new Set(all.map((p) => authorName(p.author, lang)).filter((a) => /[가-힣]/.test(a)));
      expect([...left].sort(), lang).toEqual(["공석배", "대경라이프", "세미짱", "신동혁"]);
    }
  });

  it("괄호 속 풀이를 뺀 짧은 이름 (그림 지도용)", () => {
    expect(shortName("Omegi-tteok (millet rice cake)")).toBe("Omegi-tteok");
    expect(shortName("オメギトック（粟の餅）")).toBe("オメギトック");
    expect(shortName("오메기떡")).toBe("오메기떡");
  });

  it("네 언어 모두 모든 분류·장소 종류의 이름이 있다", () => {
    for (const { code } of LANGS) {
      for (const label of [...Object.values(MESSAGES[code].categories), ...Object.values(MESSAGES[code].kinds)]) {
        expect(label.trim(), code).not.toBe("");
      }
    }
  });

  it("네 언어 모두 배우는 순서가 같은 네 단계 (지역 → 자연 → 활용 → 특산품)", () => {
    for (const { code } of LANGS) {
      const steps = MESSAGES[code].path.steps;
      expect(steps, code).toHaveLength(4);
      for (const [title, body] of steps) {
        expect(title.trim(), code).not.toBe("");
        expect(body.trim(), code).not.toBe("");
      }
    }
  });
});

// 번역 파일은 ko.json 과 똑같은 모양이어야 서버가 글을 제자리에 덮어쓸 수 있습니다.
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

describe("내용 번역 파일", () => {
  it.each([
    ["en", en],
    ["ja", ja],
    ["zh", zh],
  ])("%s 는 ko.json 과 같은 id·칸·목록 길이이고, 빈 글이나 한글이 없다", (_, tr) => {
    expect(shape(tr)).toEqual(shape(ko));
    const strings = JSON.stringify(tr).match(/"(?:[^"\\]|\\.)*"/g) ?? [];
    expect(strings.some((s) => /[가-힣]/.test(s))).toBe(false);
    expect(strings).not.toContain('""');
  });

  it("ko.json 이 원본(specialties.ts · places.ts)과 맞는다 (원본을 고치고 다시 뽑지 않은 경우를 잡음)", () => {
    expect(Object.keys(ko.regions)).toEqual(REGIONS.map((r) => r.id));
    expect(Object.keys(ko.places)).toEqual(PLACES.map((p) => p.id));
    for (const s of REGIONS.flatMap((r) => r.specialties)) {
      const k = ko.specialties[s.id as keyof typeof ko.specialties];
      expect(k.name, s.id).toBe(s.name);
      expect(k.story, s.id).toBe(s.story);
      expect(Object.keys(k.products), s.id).toEqual(s.products.map((p) => p.id));
    }
  });

  it("상세 단계 제목은 종류에 맞게: 원재료는 자랄까 · 잡힐까, 음식은 '이 지역 음식'과 '상품'", () => {
    expect(stepGroupOf("과일")).toBe("grown");
    expect(stepGroupOf("수산물")).toBe("caught");
    expect(stepGroupOf("수산물", "agar-seaweed")).toBe("grown"); // 우뭇가사리(바다풀)는 "어디서 자랄까"
    expect(stepGroupOf("축산물")).toBe("raised");
    expect(stepGroupOf("전통 음식")).toBe("food");
    const ko = MESSAGES.ko.detail.steps;
    expect(ko.grown[0]).toBe("어디서 자랄까");
    expect(ko.caught[0]).toBe("어디서 잡힐까");
    expect(ko.food[1]).toBe("어떻게 이 지역 음식이 되었을까");
    expect(ko.food[3]).toBe("어떻게 상품으로 이어졌을까");
    for (const { code } of LANGS) {
      for (const titles of Object.values(MESSAGES[code].detail.steps)) {
        expect(titles.every((x) => x.trim().length > 0)).toBe(true);
      }
    }
  });

  it("특산품 문장: 받침에 맞춰 을/를 — '오메기떡을 활용한 특산품 2가지'", () => {
    expect(objectParticle("오메기떡")).toBe("을");
    expect(objectParticle("메밀")).toBe("을");
    expect(objectParticle("고사리")).toBe("를");
    expect(objectParticle("Omegi")).toBe("을(를)");
    expect(MESSAGES.ko.detail.productsTitle("오메기떡", 2)).toBe("오메기떡을 활용한 특산품 2가지");
    expect(MESSAGES.ko.detail.productsTitle("우뭇가사리", 2)).toBe("우뭇가사리를 활용한 특산품 2가지");
    expect(MESSAGES.en.detail.productsTitle("Buckwheat", 1)).toBe("1 product made with Buckwheat");
  });
});

describe("챗봇 캐릭터 곳간이", () => {
  const NAME = { ko: "곳간이", en: "Gotgani", ja: "コッカニ", zh: "Gotgani" } as const;

  it("4개 언어 모두 버튼 · 제목 · 대화 속 이름이 곳간이이고, 예전 '안내자' 말은 남지 않았다", () => {
    for (const { code: l } of LANGS) {
      const c = MESSAGES[l].chat;
      expect(c.open, l).toContain(NAME[l]);
      expect(c.title, l).toBe(NAME[l]);
      expect(c.guide, l).toBe(NAME[l]);
      expect(c.intro, l).toContain(NAME[l]);
      expect(c.errors.notReady, l).toContain(NAME[l]);
      expect(c.open, l).not.toMatch(/안내자|guide|ガイド|向导/);
    }
  });

  it("곳간이 그림 파일이 있다", async () => {
    const { existsSync } = await import("node:fs");
    const path = await import("node:path");
    expect(existsSync(path.join(process.cwd(), "public", "gotgani.png"))).toBe(true);
  });
});

describe("연중 배지", () => {
  it("4개 언어 모두 일 년 내내 나는 것은 '제철'이 아닌 연중 표기", () => {
    expect(LANGS.map(({ code }) => MESSAGES[code].season.yearTag)).toEqual(["연중", "Year-round", "通年", "全年"]);
  });
});

describe("참고 비용", () => {
  it("0원은 '1인 0원' 대신 무료, 그 밖에는 1인 금액", () => {
    expect(priceText(0, "ko")).toBe("무료");
    expect(priceText(0, "en")).toBe("Free");
    expect(priceText(15000, "ko")).toBe("참고 비용 1인 15,000원");
  });
});

describe("공공데이터 안내", () => {
  it("모든 지역에 나오는 출처 줄에는 감귤 자료처럼 특정 지역에만 해당하는 안내를 넣지 않는다", () => {
    for (const { code } of LANGS) expect(MESSAGES[code].region.source, code).not.toMatch(/감귤|tangerine|みかん|柑橘/);
  });
});
