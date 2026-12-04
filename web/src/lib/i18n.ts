// 화면 문구를 언어별로 한 곳에 모았습니다. (특산물 이름·설명 같은 "내용"은 서버가 ?lang= 으로 번역해 줍니다)
// 새 문구를 더할 때는 Messages 타입에 먼저 적으면, 네 언어 중 빠진 곳을 타입 검사가 알려 줍니다.
// 번역은 AI 로 만든 초안입니다. 원어민 검수를 받으면 여기만 고치면 됩니다.
import type { PlaceKind, TravelMode } from "./places";
import type { QuizKind } from "./quiz";
import type { EnvFactor } from "./regionStories";
import { MEMBER_TEXT, type MemberText } from "./memberText";
import type { Category } from "./specialties";

export const LANGS = [
  { code: "ko", label: "한국어" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "中文" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];
export const DEFAULT_LANG: Lang = "ko";

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l.code === value);
}

/** 브라우저 언어(navigator.languages)로 처음 보여 줄 언어를 고릅니다. 한·일·중이 아니면 영어. */
export function detectLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  return preferred.length > 0 ? "en" : DEFAULT_LANG;
}

export type Messages = {
  htmlLang: string;
  brand: { name: string; tagline: string; eyebrow: string; greeting: string; lead: string; sampleNotice: string; sampleBadge: string };
  nav: {
    map: string;
    season: string;
    calendar: string;
    all: string;
    quiz: string;
    places: string;
    aria: string;
    language: string;
    /** 탭 이름: 제철 · 축제 / 모든 특산물 · 만날 곳 */
    seasonTab: string;
    exploreTab: string;
    tabsAria: string;
  };
  hero: { viewMap: string; pause: string; resume: string };
  /** 첫 화면의 "이렇게 배워요" 네 단계: [제목, 설명] */
  path: { title: string; steps: [string, string][] };
  /** 배우는 부분 뒤의 "더 탐색하기"(제철 · 축제 · 만날 곳) 머리글 */
  explore: { title: string; body: string };
  /** 배운 것 확인하기 (지금 데이터로 만든 퀴즈) */
  quiz: {
    title: string;
    body: string;
    kinds: Record<QuizKind, string>;
    kindsAria: string;
    ask: Record<QuizKind, (subject: string) => string>;
    optionsAria: string;
    correct: string;
    wrong: (answer: string) => string;
    learn: string;
    next: string;
    /** 이 페이지를 연 뒤 지금까지 푼 점수(저장하지 않음 · 새로 열면 0부터) */
    score: (correct: number, total: number) => string;
    reset: string;
    /** 답을 고른 뒤 보여 주는 풀이의 머리말 */
    explain: string;
    none: string;
  };
  /** 퀴즈 탭: 재료와 음식 · 지역과 특산물 · 제철 감각 · 제주 생활 이야기 (lib/quizDeck.ts) */
  deck: {
    title: string;
    body: string;
    types: Record<"food" | "region" | "season" | "life", string>;
    progress: (n: number, total: number) => string;
    optionsAria: string;
    correct: string;
    wrong: (answer: string) => string;
    open: (name: string) => string;
    next: string;
    seeResult: string;
    roundTitle: string;
    roundScore: (correct: number, total: number) => string;
    totalScore: (correct: number, total: number) => string;
    nextRound: string;
    doneTitle: string;
    doneBody: (correct: number, total: number) => string;
    again: string;
    empty: string;
    askRegion: (region: string) => string;
    explainRegion: (region: string, names: string[]) => string;
    askSeason: (month: number, season: string) => string;
    explainSeason: (name: string, range: string) => string;
    seasons: { spring: string; summer: string; autumn: string; winter: string };
  };
  /** 특산물 학습 안내자(챗봇). 답은 서버가 사이트 자료로만 만들고(Gemini), 퀴즈 문제는 lib/quiz.ts 가 만듭니다. */
  chat: {
    open: string;
    title: string;
    close: string;
    intro: string;
    /** AI 답이 틀릴 수 있다는 안내 (늘 보이게) */
    notice: string;
    placeholder: string;
    send: string;
    thinking: string;
    reset: string;
    examples: string[];
    examplesAria: string;
    levelAria: string;
    level: Record<"easy" | "deep", string>;
    errors: Record<"notReady" | "tooFast" | "failed" | "needKey" | "badKey" | "keyLimited", string>;
    retry: string;
    you: string;
    guide: string;
    showRegion: (name: string) => string;
    openSpecialty: (name: string) => string;
    openPlace: (name: string) => string;
    /** kind: 그 언어의 장소 종류 이름(없으면 전체) */
    filterPlaces: (kind: string | null, carFree: boolean) => string;
    showSeason: (month: number) => string;
    hint: string;
    why: string;
    quizTitle: string;
    /** 하루 무료 횟수 · 본인 Gemini 키 */
    key: {
      freeLeft: (left: number, limit: number) => string;
      using: (masked: string) => string;
      add: string;
      change: string;
      title: string;
      why: string;
      get: string;
      label: string;
      save: string;
      remove: string;
      invalid: string;
      shared: string;
    };
  };
  /** publicDomain: 사진 표의 "퍼블릭 도메인"을 그 언어로 (CC 라이선스 이름은 어느 언어든 그대로) */
  photo: { by: string; commons: string; publicDomain: string };
  load: { loading: string; wait: string; errorTitle: string; errorBody: string; retry: string; emptyTitle: string; emptyBody: string };
  map: { title: string; lead: string; counts: (regions: number, places: number) => string; aria: string; pickRegion: string; legend: string; legendAria: string };
  region: {
    guide: string;
    pickPrompt: string;
    pickBody: string;
    publicData: string;
    source: string;
    summary: (category: string, products: number, hasExperience: boolean) => string;
  };
  facts: { citrusLabel: (year: number) => string; tons: (n: number) => string; citrusNote: string; facilitiesLabel: string; facilitiesValue: (n: number) => string; facilitiesNote: string; /** 숫자마다 붙는 기준 · 단위 · 출처 */ citrusSource: (year: number) => string; facilitiesSource: string };
  season: {
    monthOf: (month: number) => string;
    title: string;
    body: string;
    none: string;
    tag: (range: string) => string;
    nowTitle: string;
    nowSr: string;
    barAria: (range: string, month: number) => string;
    yearRound: string;
    /** 일 년 내내 나는 것의 배지("제철" 대신): 연중 */
    yearTag: string;
    month: (month: number) => string;
    rangeSep: string;
    /** 안내자가 다른 달을 골라 보여 줄 때의 제목 · 설명 · 이번 달로 돌아가기 */
    pickedTitle: (month: number) => string;
    pickedBody: string;
    backToNow: string;
  };
  detail: {
    close: string;
    seasonLegend: string;
    history: string;
    nutrients: string;
    nutrientNote: string;
    /** 4단계 첫 줄: "오메기떡을 활용한 특산품 2가지" (조사는 받침에 맞춰 붙입니다) */
    productsTitle: (name: string, n: number) => string;
    experience: string;
    noExperience: string;
    price: (won: string) => string;
    /** 참고 비용이 0원일 때 */
    free: string;
    places: string;
    noPlaces: string;
    viewOnMap: string;
    pinNote: string;
    feelAria: string;
    /** 단계 5 제목 · 단계 1 의 "나는 곳" · 단계 2 아래 안내 · 데이터가 없을 때 */
    more: string;
    whereLabel: string;
    whyNote: (region: string) => string;
    /** 이 특산물과 바로 이어지는 환경 글을 먼저 보이고, 나머지를 접어 둘 때의 제목 */
    whyMore: (region: string) => string;
    pending: string;
    nutrientsMore: string;
    quizLink: string;
    /** 상세 다섯 단계 중 ①~④ 제목. 원재료(기르는 것 · 잡는 것 · 치는 것)와 음식마다 자연스러운 물음이 달라요. */
    steps: Record<StepGroup, [string, string, string, string]>;
  };
  /** kakaoMap: 카카오맵에서 이 장소를 여는 링크 이름 (newTab: 화면 읽기용 "새 창") */
  place: { close: string; specialties: string; kakaoMap: string; newTab: string };
  all: { title: string; count: (n: number) => string };
  places: { title: string; count: (n: number) => string; note: string };
  categories: Record<Category, string>;
  kinds: Record<PlaceKind, string>;
  /** 가는 길 (장소 안내 · 만날 곳 목록) */
  travel: {
    title: string;
    modes: Record<TravelMode, string>;
    carFree: string;
    carFreeOnly: string;
    walk: string;
    olle: (course: string) => string;
    marketDays: (days: string) => string;
    nextMarket: (day: string) => string;
    todayMarket: string;
    note: string;
  };
  /** 지역의 자연환경과 이야기 (지역 설명) */
  life: { why: string; stories: string; factors: Record<EnvFactor, string> };
  /** 축제 달력 */
  calendar: {
    title: string;
    body: string;
    monthsAria: string;
    festivals: (month: number) => string;
    none: string;
    /** 축제가 없는 달에서, 다음으로 축제가 있는 달로 옮기는 버튼 */
    nextFestival: (month: number) => string;
    experiences: string;
    noExperiences: string;
    count: (n: number) => string;
    venue: string;
    themes: string;
    experienceYes: string;
    experienceNo: string;
    usually: string;
    lastDates: string;
    noDates: string;
    past: string;
    official: string;
    source: string;
    checked: (date: string) => string;
    changeNote: string;
    showOnMap: string;
  };
  /** 날짜를 그 언어 모양으로 (예: 12월 7일 (월)) */
  formatDay: (date: Date) => string;
  /** 회원 가입 · 로그인 · 내 정보 · 개인정보 처리방침 (lib/memberText.ts) */
  member: MemberText;
};

const WEEK_KO = ["일", "월", "화", "수", "목", "금", "토"];
const WEEK_JA = ["日", "月", "火", "水", "木", "金", "土"];
const WEEK_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const WEEK_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const EN_MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MESSAGES: Record<Lang, Messages> = {
  ko: {
    htmlLang: "ko",
    brand: {
      name: "제주 곳간",
      tagline: "제주 특산물이 자라고 이어지는 이야기",
      eyebrow: "제주 특산물 배움터 · 학습용",
      greeting: "제주의 땅과 바다가 키운 재료, 사람들의 손으로 이어진 맛.",
      lead: "지역을 고르고, 그곳의 자연이 어떤 재료를 키웠는지, 사람들이 그 재료를 어떻게 먹고 다뤄 왔는지, 오늘 어떤 음식과 특산품으로 이어지는지 차례로 알아보세요.",
      sampleNotice: "학습용 샘플 — 내용은 참고용이에요. 성분 설명은 일반적인 영양 정보이며, 가게 영업 여부는 방문 전에 확인하세요.",
      sampleBadge: "학습용 샘플",
    },
    nav: { map: "지도", season: "제철", calendar: "축제 달력", all: "모든 특산물", quiz: "퀴즈", places: "만날 곳", aria: "주요 메뉴", language: "언어", seasonTab: "제철 · 축제", exploreTab: "특산물 · 만날 곳", tabsAria: "화면 고르기" },
    hero: { viewMap: "지역 고르고 배우기 시작", pause: "배경 움직임 멈추기", resume: "배경 움직임 다시 켜기" },
    path: { title: "이렇게 배워요", steps: [["어디서 날까", "특산물이 나는 지역과 제철"], ["왜 거기서 날까", "그 지역의 바람 · 흙 · 바다"], ["어떻게 써 왔을까", "제주 사람들의 음식과 생활"], ["요즘은 어떻게 즐길까", "음식과 가공 특산품"]] },
    explore: { title: "더 탐색하기", body: "배운 특산물을 제철 · 축제 · 체험, 그리고 시장 · 식당 · 카페 · 박물관에서 직접 만나 보세요." },
    quiz: {
      title: "배운 것 확인하기",
      body: "특산물 설명에서 배운 내용으로 만든 퀴즈예요. 정답은 이 사이트가 소개한 내용을 기준으로 하고, 답을 고르면 풀이와 그 특산물의 설명을 볼 수 있어요.",
      kinds: { environment: "환경 맞히기", nutrient: "성분 맞히기", season: "제철 맞히기" },
      kindsAria: "퀴즈 종류",
      ask: {
        environment: (s) => `${s} — 이 특산물이 잘 자라거나 잡히는 까닭으로 소개한 자연환경은 무엇일까요?`,
        nutrient: (s) => `${s}에 들어 있는 성분으로 소개한 것은 무엇일까요?`,
        season: (m) => `${m}월이 제철인 특산물은 무엇일까요?`,
      },
      optionsAria: "보기",
      correct: "정답이에요!",
      wrong: (a) => `아쉬워요. 정답: ${a}`,
      learn: "이 특산물 자세히 배우기",
      next: "다음 문제",
      score: (c, n) => `지금까지 ${n}문제 중 ${c}개 맞힘`,
      reset: "점수 처음부터",
      explain: "풀이",
      none: "이 종류의 문제를 만들 데이터가 아직 모자라요.",
    },
    photo: { by: "사진", commons: "위키미디어 공용", publicDomain: "퍼블릭 도메인" },
    load: {
      loading: "특산물 지도를 불러오는 중이에요…",
      wait: "잠시만 기다려 주세요.",
      errorTitle: "서버에 연결할 수 없어요.",
      errorBody: "인터넷 연결을 확인하거나 잠시 뒤에 다시 시도해 주세요.",
      retry: "다시 시도",
      emptyTitle: "아직 등록된 특산물이 없어요.",
      emptyBody: "DB 에 특산물 데이터를 넣으면 여기에 나와요.",
    },
    map: {
      title: "지역과 특산물 지도",
      lead: "지도는 어느 지역에서 무엇이 나는지 찾아보는 학습 도구예요. 지역을 누르면 그곳의 자연과 특산물이, 특산물을 누르면 쓰임과 특산품이 이어서 나와요.",
      counts: (r, p) => `${r}개 지역 · ${p}곳`,
      aria: "제주 지역 지도. 지역을 누르면 특산물을, 핀을 누르면 만날 수 있는 곳을 볼 수 있어요.",
      pickRegion: "지역 고르기",
      legend: "만날 수 있는 곳",
      legendAria: "핀 종류 거르기",
    },
    region: {
      guide: "안내",
      pickPrompt: "지도에서 지역을 눌러 보세요.",
      pickBody: "그 지역의 자연환경과 특산물이 나와요. 특산물을 누르면 사람들이 어떻게 써 왔는지, 오늘 어떤 특산품이 되었는지 이어서 볼 수 있어요. 색깔 핀은 특산물을 직접 만나 보는 시장 · 식당 · 카페 · 박물관이에요.",
      publicData: "공공데이터로 본 이 지역",
      source: "공공데이터포털(data.go.kr) 자료예요. 숫자마다 기준 · 단위 · 출처를 따로 적었어요..",
      summary: (c, n, e) => `${c} · 특산품 ${n}가지${e ? " · 체험 있음" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}년 감귤 생산량`,
      tons: (n) => `${n.toLocaleString("ko-KR")}톤`,
      citrusNote: "온주밀감·만감류 등 모두 더한 값",
      facilitiesLabel: "농산물 가공시설 수",
      facilitiesValue: (n) => `${n}곳`,
      facilitiesNote: "이 구역 읍·면·동 주소로 센 시설 수",
      citrusSource: (y) => `기준 연도 ${y}년 · 단위 톤 · 출처: 서귀포시 감귤 생산 정보 (공공데이터포털, 2024-05-13 기준 자료)`,
      facilitiesSource: "기준일 2022-11-03 · 단위 곳 · 출처: 제주 권역별 농산물가공시설 현황 (공공데이터포털)",
    },
    season: {
      monthOf: (m) => `${m}월의 제주`,
      title: "지금이 제철",
      body: "이번 달이 제철인 특산물이에요. 누르면 어디서 나고 어떻게 쓰이는지 볼 수 있어요.",
      none: "이번 달에 제철인 특산물이 아직 없어요.",
      tag: (r) => `제철 ${r}`,
      nowTitle: "지금이 제철이에요",
      nowSr: " (지금 제철)",
      barAria: (r, m) => `제철 ${r}, 지금은 ${m}월`,
      yearRound: "일 년 내내",
      yearTag: "연중",
      month: (m) => `${m}월`,
      rangeSep: "~",
      pickedTitle: (m) => `${m}월이 제철`,
      pickedBody: "안내자가 고른 달의 제철 특산물이에요. 누르면 어디서 나고 어떻게 쓰이는지 볼 수 있어요.",
      backToNow: "이번 달로 돌아가기",
    },
    detail: {
      close: "상세 닫기",
      seasonLegend: "한 해 중 제철 (테두리: 이번 달)",
      history: "제주의 역사와 함께",
      nutrients: "몸에 좋은 성분",
      nutrientNote: "일반적인 영양 정보이며 치료 효과를 뜻하지 않아요.",
      productsTitle: (name, n) => `${name}${objectParticle(name)} 활용한 특산품 ${n}가지`,
      experience: "체험",
      noExperience: "이 특산물은 아직 소개할 체험 프로그램이 없어요.",
      price: (won) => `참고 비용 1인 ${won}`,
      free: "무료",
      places: "만날 수 있는 곳",
      noPlaces: "아직 소개할 곳이 없어요.",
      viewOnMap: "지도에서 보기",
      pinNote: "핀 위치는 그림 지도 위 대략적인 자리예요. 영업 여부는 방문 전에 확인하세요.",
      feelAria: "맛과 느낌",
      more: "더 알아보기",
      whereLabel: "나는 곳",
      whyNote: (r) => `${r}의 땅과 바다 이야기예요. 이 지역 먹을거리가 자라는 공통 바탕이에요.`,
      whyMore: (r) => `${r}의 다른 자연환경 보기`,
      pending: "정보 준비 중이에요.",
      nutrientsMore: "참고: 들어 있는 성분 보기",
      quizLink: "이 특산물 퀴즈로 확인하기",
      steps: {
        grown: ["어디서 자랄까", "왜 거기서 잘 자랄까", "어떻게 써 왔을까", "요즘은 어떻게 즐길까"],
        caught: ["어디서 잡힐까", "왜 거기서 잘 잡힐까", "어떻게 먹어 왔을까", "요즘은 어떻게 즐길까"],
        raised: ["어디서 기를까", "어떻게 이 지역 특산물이 되었을까", "어떻게 먹어 왔을까", "요즘은 어떻게 즐길까"],
        food: ["어느 지역 음식일까", "어떻게 이 지역 음식이 되었을까", "어떻게 먹어 왔을까", "어떻게 상품으로 이어졌을까"],
      },
    },
    place: { close: "장소 안내 닫기", specialties: "만날 수 있는 특산물", kakaoMap: "카카오맵에서 보기", newTab: "새 창에서 열려요" },
    all: { title: "모든 특산물", count: (n) => `${n}가지` },
    places: { title: "직접 만나 보는 곳", count: (n) => `${n}곳`, note: "배운 특산물을 실제로 보고 맛볼 수 있는 이름난 시장·식당가·카페·박물관이에요. 영업 시간과 휴무는 방문 전에 확인하세요." },
    categories: { 과일: "과일", 채소: "채소", 곡물: "곡물", 수산물: "수산물", 축산물: "축산물", 임산물: "임산물", 차: "차", "전통 음식": "전통 음식" },
    kinds: { 시장: "시장", 식당: "식당", 카페: "카페", "체험·전시": "체험·전시" },
    travel: {
      title: "가는 길",
      modes: { 버스: "버스", 도보: "걸어서", 배: "배", 차: "차" },
      carFree: "차 없이 갈 수 있어요",
      carFreeOnly: "차 없이 갈 수 있는 곳만",
      walk: "걸어서 이어 가기",
      olle: (c) => `올레 ${c}코스`,
      marketDays: (d) => `${d}일장`,
      nextMarket: (d) => `다음 장날 ${d}`,
      todayMarket: "오늘 장이 서요",
      note: "버스 노선과 시간은 바뀔 수 있어요. 출발 전에 제주버스정보(bus.jeju.go.kr)에서 확인하세요.",
    },
    deck: {
      title: "둘러보고 알아차리기",
      body: "외운 것을 묻기보다, 사이트를 둘러보며 \"그래서 이 지역과 이어지는구나\"를 알아차리는 퀴즈예요. 한 번에 3문제, 답을 고르면 짧은 풀이가 나와요.",
      types: { food: "재료와 음식", region: "지역과 특산물", season: "제철 감각", life: "제주 생활 이야기" },
      progress: (n, total) => `${n} / ${total}`,
      optionsAria: "보기",
      correct: "맞았어요!",
      wrong: (answer) => `아쉬워요. 정답은 「${answer}」예요.`,
      open: (name) => `${name} 자세히 보기`,
      next: "다음 문제",
      seeResult: "이번에 알게 된 것 보기",
      roundTitle: "이번에 새로 알게 된 것",
      roundScore: (c, n) => `${n}문제 중 ${c}개를 맞혔어요.`,
      totalScore: (c, n) => `지금까지 ${n}문제 중 ${c}개`,
      nextRound: "다음 3문제 풀기",
      doneTitle: "준비한 문제를 모두 풀었어요",
      doneBody: (c, n) => `모두 ${n}문제 중 ${c}개를 맞혔어요. 처음부터 다시 풀어 볼까요?`,
      again: "다시 풀기",
      empty: "지금은 문제를 만들 자료가 없어요.",
      askRegion: (r) => `${r}에서 만날 수 있는 특산물은 무엇일까요?`,
      explainRegion: (r, names) => `${r}에서는 ${names.join(", ")}${objectParticle(names.at(-1) ?? "")} 만날 수 있어요.`,
      askSeason: (m, season) => `지금은 ${m}월, ${season}이에요. 이맘때 제철로 소개되는 특산물은 무엇일까요?`,
      explainSeason: (name, range) => `${name}의 제철은 ${range}이에요.`,
      seasons: { spring: "봄", summer: "여름", autumn: "가을", winter: "겨울" },
    },
    chat: {
      open: "곳간이에게 묻기",
      title: "곳간이",
      close: "닫기",
      intro: "안녕하세요, 저는 제주의 곳간을 지키는 곳간이예요! 제주 특산물을 함께 찾아봐요. 지역 · 제철 · 맛으로 묻거나, 퀴즈를 내 달라고 해 보세요.",
      notice: "이 사이트의 자료로만 답해요. AI 답이라 틀릴 수 있으니 화면의 자료로 한 번 더 확인해 주세요. 대화는 저장하지 않아요.",
      placeholder: "궁금한 것을 적어 주세요",
      send: "보내기",
      thinking: "자료를 찾는 중…",
      reset: "새 대화",
      examples: ["겨울에 제주에서 나는 채소 알려줘", "오메기떡으로 어떤 걸 만들 수 있어?", "구좌 당근과 대정 마늘을 비교해줘", "구좌 당근에 대해 퀴즈 내줘", "차 없이 갈 수 있는 시장만 보여줘"],
      examplesAria: "물어볼 거리",
      levelAria: "설명 수준",
      level: { easy: "쉽게", deep: "더 자세히" },
      errors: {
        notReady: "곳간이가 아직 준비 중이에요. 잠시 뒤에 다시 와 주세요.",
        tooFast: "질문이 조금 빨라요. 잠시 쉬었다가 다시 물어봐 주세요.",
        failed: "답을 받지 못했어요. 다시 시도해 주세요.",
        needKey: "오늘 무료 3번을 다 썼어요. 본인 Gemini API 키를 넣으면 계속 물을 수 있어요.",
        badKey: "Gemini API 키가 맞지 않아요. 키를 다시 확인해 주세요.",
        keyLimited: "질문이 너무 빠르거나, 내 키의 Gemini 사용량이 다 찼어요. 잠시 뒤에 다시 시도해 주세요.",
      },
      retry: "다시 시도",
      you: "나",
      guide: "곳간이",
      showRegion: (n) => `지도에서 ${n} 보기`,
      openSpecialty: (n) => `${n} 자세히 보기`,
      openPlace: (n) => `${n} 지도에서 보기`,
      filterPlaces: (k, c) => `${c ? "차 없이 갈 수 있는 " : ""}${k ?? (c ? "곳" : "만날 수 있는 곳")} 보기`,
      showSeason: (m) => `${m}월 제철 보기`,
      hint: "힌트 줘",
      why: "왜 그게 정답이야?",
      quizTitle: "퀴즈",
      key: {
        freeLeft: (left, limit) => `오늘 무료 ${left}/${limit}번 남음`,
        using: (masked) => `내 키로 묻는 중 (${masked})`,
        add: "내 키 넣기",
        change: "키 바꾸기",
        title: "내 Gemini API 키",
        why: "무료 3번을 다 쓰면 본인 Gemini API 키로 계속 물을 수 있어요. 키는 이 기기에만 저장되고, 질문할 때만 우리 서버를 거쳐 Gemini 로 가요. 서버에는 남기지 않아요.",
        get: "Google AI Studio 에서 무료 키 만들기",
        label: "API 키",
        save: "저장",
        remove: "이 기기에서 키 지우기",
        invalid: "키 모양이 아니에요. 영문 · 숫자로 된 키를 그대로 붙여 넣어 주세요.",
        shared: "여럿이 함께 쓰는 컴퓨터라면 다 쓴 뒤 키를 지워 주세요.",
      },
    },
    life: {
      why: "왜 여기서 잘 자랄까",
      stories: "마을 이야기",
      factors: { 바람: "바람", 흙: "흙", 바다: "바다", 지형: "땅의 생김새", 햇볕: "햇볕과 기온", 물: "물" },
    },
    calendar: {
      title: "축제 달력",
      body: "달마다 열리는 특산물 축제와, 제철에 해 볼 수 있는 체험이에요.",
      monthsAria: "달 고르기",
      festivals: (m) => `${m}월의 축제`,
      nextFestival: (m) => `다음 축제가 있는 ${m}월 보기`,
      none: "이 달에는 소개할 축제가 없어요. 아래 체험을 둘러보세요.",
      experiences: "이 달에 해 볼 수 있는 체험",
      noExperiences: "이 달이 제철인 특산물의 체험이 아직 없어요.",
      count: (n) => `${n}개`,
      venue: "장소",
      themes: "주제 특산물",
      experienceYes: "체험 있음",
      experienceNo: "구경·맛보기",
      usually: "해마다",
      lastDates: "확인한 최근 일정",
      noDates: "날짜를 확인하지 못했어요",
      past: "지난 일정 — 다음 일정은 공식 안내를 확인하세요",
      official: "공식 홈페이지",
      source: "일정 출처",
      checked: (d) => `${d} 확인`,
      changeNote: "축제 일정과 체험은 해마다 바뀔 수 있어요. 가기 전에 공식 안내를 꼭 확인하세요.",
      showOnMap: "지도에서 보기",
    },
    formatDay: (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK_KO[d.getDay()]})`,
    member: MEMBER_TEXT.ko,
  },

  en: {
    htmlLang: "en",
    brand: {
      name: "Jeju Pantry",
      tagline: "How Jeju's land and sea become food",
      eyebrow: "Learn about Jeju specialties · for learning",
      greeting: "Ingredients grown by Jeju's land and sea, carried on as food by people's hands.",
      lead: "Pick a region and follow the story in order: what its nature grows, how people have eaten and handled it, and which dishes and products it becomes today.",
      sampleNotice: "Learning sample — for reference only. Nutrition notes are general information; please check opening hours before you visit.",
      sampleBadge: "Learning sample",
    },
    nav: { map: "Map", season: "In season", calendar: "Festivals", all: "Specialties", quiz: "Quiz", places: "Places", aria: "Main menu", language: "Language", seasonTab: "Seasons & festivals", exploreTab: "Specialties & places", tabsAria: "Choose a view" },
    hero: { viewMap: "Pick a region and start", pause: "Pause background motion", resume: "Resume background motion" },
    path: { title: "How you learn", steps: [["Where is it from?", "The region and its season"], ["Why there?", "Wind, soil and sea of that region"], ["How was it used?", "Food and daily life in Jeju"], ["What is it today?", "Dishes and processed products"]] },
    explore: { title: "Explore further", body: "Meet what you learned in season, at festivals and hands-on programs, and at markets, restaurants, cafés and museums." },
    quiz: {
      title: "Check what you learned",
      body: "A quiz on what the specialty pages teach. Answers follow what this site describes; after you pick, you see the explanation and can open the specialty.",
      kinds: { environment: "Natural setting", nutrient: "Components", season: "Season" },
      kindsAria: "Quiz type",
      ask: {
        environment: (s) => `${s}: which natural condition did we describe as a reason it grows or is caught well there?`,
        nutrient: (s) => `Which component did we describe as found in ${s}?`,
        season: (m) => `Which specialty is in season in ${EN_MONTH_FULL[Number(m) - 1]}?`,
      },
      optionsAria: "Choices",
      correct: "Correct!",
      wrong: (a) => `Not quite. The answer: ${a}`,
      learn: "Learn about this specialty",
      next: "Next question",
      score: (c, n) => `So far: ${c} of ${n} correct`,
      reset: "Reset score",
      explain: "Why",
      none: "There isn't enough data yet for this kind of question.",
    },
    photo: { by: "Photo", commons: "Wikimedia Commons", publicDomain: "Public domain" },
    load: {
      loading: "Loading the specialty map…",
      wait: "Just a moment, please.",
      errorTitle: "We can't reach the server.",
      errorBody: "Check your internet connection or try again in a little while.",
      retry: "Try again",
      emptyTitle: "No specialties yet.",
      emptyBody: "They will appear here once specialty data is added to the database.",
    },
    map: {
      title: "Regions and their specialties",
      lead: "The map is a learning tool for finding what comes from where. Tap a region to see its nature and specialties, then tap a specialty to see how it is used and what it becomes.",
      counts: (r, p) => `${r} regions · ${p} places`,
      aria: "Map of Jeju regions. Tap a region to see its specialties, or a pin to see a place where you can try them.",
      pickRegion: "Choose a region",
      legend: "Where to try them",
      legendAria: "Filter pins by type",
    },
    region: {
      guide: "Guide",
      pickPrompt: "Tap a region on the map.",
      pickBody: "You'll see the region's natural setting and its specialties. Tap a specialty to see how people have used it and what products it has become. Colored pins are markets, restaurants, cafés and museums where you can meet it in person.",
      publicData: "This region in public data",
      source: "From the Public Data Portal (data.go.kr). Each number shows its date, unit and source..",
      summary: (c, n, e) => `${c} · ${n} product${n === 1 ? "" : "s"}${e ? " · experience" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `Tangerine harvest ${y}`,
      tons: (n) => `${n.toLocaleString("en-US")} t`,
      citrusNote: "All citrus incl. satsumas and hybrids",
      facilitiesLabel: "Agricultural processing facilities",
      facilitiesValue: (n) => `${n}`,
      facilitiesNote: "Facilities counted by address in this area",
      citrusSource: (y) => `Year ${y} · unit: tonnes · Source: Seogwipo tangerine production data (Public Data Portal, data as of 2024-05-13)`,
      facilitiesSource: "As of 2022-11-03 · unit: facilities · Source: Jeju agricultural processing facilities by area (Public Data Portal)",
    },
    season: {
      monthOf: (m) => `Jeju in ${EN_MONTHS[m - 1]}`,
      title: "In season now",
      body: "Specialties in season this month. Tap one to see where it comes from and how it is used.",
      none: "Nothing is in season this month yet.",
      tag: (r) => `In season ${r}`,
      nowTitle: "In season now",
      nowSr: " (in season now)",
      barAria: (r, m) => `In season ${r}; this month is ${EN_MONTHS[m - 1]}`,
      yearRound: "all year",
      yearTag: "Year-round",
      month: (m) => EN_MONTHS[m - 1],
      rangeSep: "–",
      pickedTitle: (m) => `In season in ${EN_MONTH_FULL[m - 1]}`,
      pickedBody: "Specialties in season in the month the guide picked. Tap one to see where it comes from and how it is used.",
      backToNow: "Back to this month",
    },
    detail: {
      close: "Close details",
      seasonLegend: "Season through the year (outline: this month)",
      history: "In Jeju's history",
      nutrients: "Good for you",
      nutrientNote: "General nutrition information, not a medical claim.",
      productsTitle: (name, n) => `${n} ${n === 1 ? "product" : "products"} made with ${name}`,
      experience: "Experiences",
      noExperience: "No experience programs to introduce for this specialty yet.",
      price: (won) => `About ${won} per person`,
      free: "Free",
      places: "Where to try it",
      noPlaces: "No places to introduce yet.",
      viewOnMap: "Show on map",
      pinNote: "Pins mark approximate spots on an illustrated map. Please check opening hours before you visit.",
      feelAria: "Taste and texture",
      more: "Learn more",
      whereLabel: "Grown in",
      whyNote: (r) => `The land and sea of ${r} — the shared backdrop for food from this area.`,
      whyMore: (r) => `More about the natural setting of ${r}`,
      pending: "Information coming soon.",
      nutrientsMore: "For reference: what it contains",
      quizLink: "Check yourself with a quiz",
      steps: {
        grown: ["Where does it grow?", "Why does it grow well there?", "How was it used?", "What is it today?"],
        caught: ["Where is it caught?", "Why is it caught there?", "How was it eaten?", "What is it today?"],
        raised: ["Where is it raised?", "How did it become a local specialty?", "How was it eaten?", "What is it today?"],
        food: ["Which region is it from?", "How did it become a local dish?", "How was it eaten?", "How did it become a product?"],
      },
    },
    place: { close: "Close place info", specialties: "Specialties here", kakaoMap: "Open in Kakao Map", newTab: "opens in a new tab" },
    all: { title: "All specialties", count: (n) => `${n}` },
    places: { title: "Meet them in person", count: (n) => `${n} places`, note: "Well-known markets, food streets, cafés and museums where you can see and taste what you learned. Please check opening hours and closing days before you visit." },
    categories: { 과일: "Fruit", 채소: "Vegetables", 곡물: "Grains", 수산물: "Seafood", 축산물: "Meat", 임산물: "Forest produce", 차: "Tea", "전통 음식": "Traditional food" },
    kinds: { 시장: "Market", 식당: "Restaurant", 카페: "Café", "체험·전시": "Experience & museum" },
    travel: {
      title: "Getting there",
      modes: { 버스: "Bus", 도보: "On foot", 배: "Ferry", 차: "Car" },
      carFree: "Easy without a car",
      carFreeOnly: "Only places you can reach without a car",
      walk: "Walk on from here",
      olle: (c) => `Olle Trail ${c}`,
      marketDays: (d) => `Market every 5 days (${d}…)`,
      nextMarket: (d) => `Next market day: ${d}`,
      todayMarket: "Market day today",
      note: "Bus routes and times can change. Check Jeju Bus Information (bus.jeju.go.kr) before you set out.",
    },
    deck: {
      title: "Look around and connect",
      body: "Not a memory test: these questions help you notice how each region and its specialties connect. Three questions at a time, with a short explanation after each answer.",
      types: { food: "Ingredients & dishes", region: "Regions & specialties", season: "Feel the season", life: "Jeju life stories" },
      progress: (n, total) => `${n} / ${total}`,
      optionsAria: "Options",
      correct: "Correct!",
      wrong: (answer) => `Not quite. The answer is "${answer}".`,
      open: (name) => `Open ${name}`,
      next: "Next question",
      seeResult: "See what you learned",
      roundTitle: "What you just learned",
      roundScore: (c, n) => `You got ${c} of ${n} right.`,
      totalScore: (c, n) => `So far: ${c} of ${n}`,
      nextRound: "Next 3 questions",
      doneTitle: "You've finished all the questions",
      doneBody: (c, n) => `You got ${c} of ${n} right in total. Want to start again?`,
      again: "Start again",
      empty: "There is no data to make questions from right now.",
      askRegion: (r) => `Which specialty can you find in ${r}?`,
      explainRegion: (r, names) => `In ${r} you can find ${names.join(", ")}.`,
      askSeason: (m, season) => `It's ${EN_MONTH_FULL[m - 1]}, ${season} in Jeju. Which specialty is in season around now?`,
      explainSeason: (name, range) => `${name} is in season ${range}.`,
      seasons: { spring: "spring", summer: "summer", autumn: "autumn", winter: "winter" },
    },
    chat: {
      open: "Ask Gotgani",
      title: "Gotgani",
      close: "Close",
      intro: "Hi, I'm Gotgani, keeper of Jeju's storehouse! Let's explore Jeju specialties together. Ask by region, season or taste, or ask for a quiz.",
      notice: "Answers use only this site's data. AI can be wrong, so please check the details on the page. Chats are not saved.",
      placeholder: "Ask about Jeju specialties",
      send: "Send",
      thinking: "Looking through the data…",
      reset: "New chat",
      examples: ["Which vegetables grow in Jeju in winter?", "What can be made from omegi-tteok?", "Compare Gujwa carrots and Daejeong garlic", "Give me a quiz about Gujwa carrots", "Show only markets I can reach without a car"],
      examplesAria: "Things to ask",
      levelAria: "Explanation level",
      level: { easy: "Simple", deep: "More detail" },
      errors: {
        notReady: "Gotgani isn't ready yet. Please come back a little later.",
        tooFast: "That was a bit fast. Please wait a moment and ask again.",
        failed: "Couldn't get an answer. Please try again.",
        needKey: "You've used today's 3 free questions. Add your own Gemini API key to keep asking.",
        badKey: "That Gemini API key didn't work. Please check it again.",
        keyLimited: "Too many questions at once, or your key's Gemini quota is used up. Please try again later.",
      },
      retry: "Try again",
      you: "You",
      guide: "Gotgani",
      showRegion: (n) => `Show ${n} on the map`,
      openSpecialty: (n) => `Open ${n}`,
      openPlace: (n) => `Show ${n} on the map`,
      filterPlaces: (k, c) => `Show ${k ?? "places"}${c ? " reachable without a car" : ""}`,
      showSeason: (m) => `In season in ${EN_MONTH_FULL[m - 1]}`,
      hint: "Give me a hint",
      why: "Why is that the answer?",
      quizTitle: "Quiz",
      key: {
        freeLeft: (left, limit) => `${left} of ${limit} free questions left today`,
        using: (masked) => `Using your key (${masked})`,
        add: "Add my key",
        change: "Change key",
        title: "My Gemini API key",
        why: "After the 3 free questions, you can keep asking with your own Gemini API key. It is saved only on this device and passes through our server to Gemini only when you ask. Our server never keeps it.",
        get: "Create a free key in Google AI Studio",
        label: "API key",
        save: "Save",
        remove: "Remove the key from this device",
        invalid: "That doesn't look like a key. Please paste the key exactly as shown.",
        shared: "On a shared computer, remove the key when you're done.",
      },
    },
    life: {
      why: "Why it grows well here",
      stories: "Local stories",
      factors: { 바람: "Wind", 흙: "Soil", 바다: "Sea", 지형: "Landscape", 햇볕: "Sun & warmth", 물: "Water" },
    },
    calendar: {
      title: "Festival calendar",
      body: "Specialty festivals held each month, and hands-on experiences you can try while things are in season.",
      monthsAria: "Choose a month",
      festivals: (m) => `Festivals in ${EN_MONTHS[m - 1]}`,
      nextFestival: (m) => `See the next festival in ${EN_MONTHS[m - 1]}`,
      none: "No festivals to show this month. Take a look at the experiences below.",
      experiences: "Experiences this month",
      noExperiences: "No experiences for this month's seasonal specialties yet.",
      count: (n) => `${n}`,
      venue: "Venue",
      themes: "Featured specialties",
      experienceYes: "Hands-on",
      experienceNo: "Watch & taste",
      usually: "Usually",
      lastDates: "Latest confirmed dates",
      noDates: "Dates not confirmed",
      past: "Past dates — check the official notice for the next edition",
      official: "Official website",
      source: "Date source",
      checked: (d) => `Checked ${d}`,
      changeNote: "Festival dates and programmes change from year to year. Please check the official notice before you go.",
      showOnMap: "Show on map",
    },
    formatDay: (d) => `${WEEK_EN[d.getDay()]}, ${EN_MONTHS[d.getMonth()]} ${d.getDate()}`,
    member: MEMBER_TEXT.en,
  },

  ja: {
    htmlLang: "ja",
    brand: {
      name: "済州の食料庫",
      tagline: "済州の大地と海が食になるまで",
      eyebrow: "済州特産品の学び場・学習用",
      greeting: "済州の大地と海が育てた食材、人の手で受け継がれた味。",
      lead: "地域を選び、その自然がどんな食材を育てたか、人々がそれをどう食べ扱ってきたか、今どんな料理や特産品につながっているかを順に学びましょう。",
      sampleNotice: "学習用サンプルです。内容は参考程度にご覧ください。栄養の説明は一般的な情報で、お店の営業状況は訪問前にご確認ください。",
      sampleBadge: "学習用サンプル",
    },
    nav: { map: "地図", season: "旬", calendar: "祭り", all: "特産品一覧", quiz: "クイズ", places: "出会える場所", aria: "メインメニュー", language: "言語", seasonTab: "旬・祭り", exploreTab: "特産品・出会える場所", tabsAria: "画面を選ぶ" },
    hero: { viewMap: "地域を選んで学び始める", pause: "背景の動きを止める", resume: "背景の動きを再開" },
    path: { title: "学びの順番", steps: [["どこで採れる？", "産地と旬"], ["なぜそこで？", "その地域の風・土・海"], ["どう使ってきた？", "済州の人々の食と暮らし"], ["今は何になる？", "料理と加工特産品"]] },
    explore: { title: "さらに探す", body: "学んだ特産品に、旬・祭り・体験、そして市場・食堂・カフェ・博物館で実際に出会ってみましょう。" },
    quiz: {
      title: "学んだことを確かめる",
      body: "特産品の説明で学んだ内容から作ったクイズです。正解はこのサイトで紹介した内容が基準です。答えを選ぶと解説とその特産品の説明を見られます。",
      kinds: { environment: "環境を当てる", nutrient: "成分を当てる", season: "旬を当てる" },
      kindsAria: "クイズの種類",
      ask: {
        environment: (s) => `「${s}」がよく育つ・獲れる理由として紹介した自然環境はどれでしょう？`,
        nutrient: (s) => `「${s}」に含まれる成分として紹介したのはどれでしょう？`,
        season: (m) => `${m}月が旬の特産品はどれでしょう？`,
      },
      optionsAria: "選択肢",
      correct: "正解です！",
      wrong: (a) => `惜しい！正解：${a}`,
      learn: "この特産品を詳しく学ぶ",
      next: "次の問題",
      score: (c, n) => `ここまで ${n}問中${c}問正解`,
      reset: "スコアをリセット",
      explain: "解説",
      none: "この種類の問題を作るデータがまだ足りません。",
    },
    photo: { by: "写真", commons: "ウィキメディア・コモンズ", publicDomain: "パブリックドメイン" },
    load: {
      loading: "特産品マップを読み込んでいます…",
      wait: "少々お待ちください。",
      errorTitle: "サーバーに接続できません。",
      errorBody: "インターネット接続を確認するか、しばらくしてからもう一度お試しください。",
      retry: "もう一度試す",
      emptyTitle: "まだ特産品が登録されていません。",
      emptyBody: "データベースに特産品を登録すると、ここに表示されます。",
    },
    map: {
      title: "地域と特産品の地図",
      lead:"地図は、どの地域で何が採れるかを探す学習ツールです。地域を押すとその自然と特産品が、特産品を押すと使い方と加工特産品が続いて表示されます。",
      counts: (r, p) => `${r}地域 · ${p}か所`,
      aria: "済州の地域地図。地域を押すと特産品が、ピンを押すと出会える場所が見られます。",
      pickRegion: "地域を選ぶ",
      legend: "出会える場所",
      legendAria: "ピンの種類で絞り込む",
    },
    region: {
      guide: "ご案内",
      pickPrompt: "地図で地域を押してみてください。",
      pickBody: "その地域の自然環境と特産品が表示されます。特産品を押すと、人々がどう使ってきたか、今どんな特産品になったかを続けて見られます。色付きのピンは、特産品に実際に出会える市場・食堂・カフェ・博物館です。",
      publicData: "公共データで見るこの地域",
      source: "公共データポータル（data.go.kr）の資料です。数字ごとに基準・単位・出典を記しました。",
      summary: (c, n, e) => `${c} · 加工品${n}種${e ? " · 体験あり" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}年 みかん生産量`,
      tons: (n) => `${n.toLocaleString("ja-JP")}トン`,
      citrusNote: "温州みかん・中晩柑などの合計",
      facilitiesLabel: "農産物加工施設の数",
      facilitiesValue: (n) => `${n}か所`,
      facilitiesNote: "この区域の邑・面・洞の住所で数えた施設数",
      citrusSource: (y) => `基準年 ${y}年・単位 トン・出典：西帰浦市みかん生産情報（公共データポータル、2024-05-13 基準の資料）`,
      facilitiesSource: "基準日 2022-11-03・単位 か所・出典：済州 圏域別農産物加工施設の現況（公共データポータル）",
    },
    season: {
      monthOf: (m) => `${m}月の済州`,
      title: "今が旬",
      body: "今月が旬の特産品です。押すと、どこで採れてどう使われるかを見られます。",
      none: "今月が旬の特産品はまだありません。",
      tag: (r) => `旬 ${r}`,
      nowTitle: "今が旬です",
      nowSr: "（今が旬）",
      barAria: (r, m) => `旬 ${r}、今は${m}月`,
      yearRound: "通年",
      yearTag: "通年",
      month: (m) => `${m}月`,
      rangeSep: "〜",
      pickedTitle: (m) => `${m}月が旬`,
      pickedBody: "ガイドが選んだ月に旬を迎える特産品です。押すと、どこで採れてどう使われるかを見られます。",
      backToNow: "今月に戻る",
    },
    detail: {
      close: "詳細を閉じる",
      seasonLegend: "一年の旬（枠：今月）",
      history: "済州の歴史とともに",
      nutrients: "体に良い成分",
      nutrientNote: "一般的な栄養情報で、治療効果を意味するものではありません。",
      productsTitle: (name, n) => `${name}を使った特産品 ${n}種`,
      experience: "体験",
      noExperience: "この特産品にはまだご紹介できる体験プログラムがありません。",
      price: (won) => `参考料金 1人 ${won}`,
      free: "無料",
      places: "出会える場所",
      noPlaces: "まだご紹介できる場所がありません。",
      viewOnMap: "地図で見る",
      pinNote: "ピンの位置はイラスト地図上のおおよその場所です。営業状況は訪問前にご確認ください。",
      feelAria: "味と食感",
      more: "もっと知る",
      whereLabel: "産地",
      whyNote: (r) => `${r}の大地と海の話です。この地域の食べ物に共通する土台です。`,
      whyMore: (r) => `${r}のほかの自然環境を見る`,
      pending: "情報は準備中です。",
      nutrientsMore: "参考：含まれる成分を見る",
      quizLink: "クイズで確かめる",
      steps: {
        grown: ["どこで育つ？", "なぜそこでよく育つ？", "どう使ってきた？", "今は何になる？"],
        caught: ["どこで獲れる？", "なぜそこでよく獲れる？", "どう食べてきた？", "今は何になる？"],
        raised: ["どこで育てる？", "どうしてこの地域の特産になった？", "どう食べてきた？", "今は何になる？"],
        food: ["どこの料理？", "どうしてこの地域の料理になった？", "どう食べてきた？", "どう商品につながった？"],
      },
    },
    place: { close: "場所の案内を閉じる", specialties: "ここで出会える特産品", kakaoMap: "カカオマップで見る", newTab: "新しいタブで開きます" },
    all: { title: "すべての特産品", count: (n) => `${n}種` },
    places: { title: "実際に出会える場所", count: (n) => `${n}か所`, note: "学んだ特産品を実際に見て味わえる、有名な市場・飲食店街・カフェ・博物館です。営業時間と定休日は訪問前にご確認ください。" },
    categories: { 과일: "果物", 채소: "野菜", 곡물: "穀物", 수산물: "水産物", 축산물: "畜産物", 임산물: "林産物", 차: "お茶", "전통 음식": "伝統料理" },
    kinds: { 시장: "市場", 식당: "食堂", 카페: "カフェ", "체험·전시": "体験・展示" },
    travel: {
      title: "行き方",
      modes: { 버스: "バス", 도보: "徒歩", 배: "船", 차: "車" },
      carFree: "車なしで行けます",
      carFreeOnly: "車なしで行ける場所だけ",
      walk: "歩いて次へ",
      olle: (c) => `オルレ ${c}コース`,
      marketDays: (d) => `${d}の日の五日市`,
      nextMarket: (d) => `次の市の日 ${d}`,
      todayMarket: "今日は市が立ちます",
      note: "バス路線と時刻は変わることがあります。出発前に済州バス情報(bus.jeju.go.kr)でご確認ください。",
    },
    deck: {
      title: "見て回って気づく",
      body: "覚えたことを問うのではなく、サイトを見て回りながら「だからこの地域とつながるんだ」と気づくクイズです。1回3問、答えを選ぶと短い解説が出ます。",
      types: { food: "材料と料理", region: "地域と特産品", season: "旬の感覚", life: "済州の暮らしの話" },
      progress: (n, total) => `${n} / ${total}`,
      optionsAria: "選択肢",
      correct: "正解です！",
      wrong: (answer) => `残念。正解は「${answer}」です。`,
      open: (name) => `${name}をくわしく見る`,
      next: "次の問題",
      seeResult: "今回わかったことを見る",
      roundTitle: "今回新しくわかったこと",
      roundScore: (c, n) => `${n}問中${c}問正解しました。`,
      totalScore: (c, n) => `これまで${n}問中${c}問`,
      nextRound: "次の3問を解く",
      doneTitle: "用意した問題をすべて解きました",
      doneBody: (c, n) => `全部で${n}問中${c}問正解しました。最初からもう一度解いてみますか？`,
      again: "もう一度解く",
      empty: "いまは問題を作るための情報がありません。",
      askRegion: (r) => `${r}で出会える特産品はどれでしょう？`,
      explainRegion: (r, names) => `${r}では${names.join("、")}に出会えます。`,
      askSeason: (m, season) => `いまは${m}月、${season}です。この時期に旬として紹介されている特産品はどれでしょう？`,
      explainSeason: (name, range) => `${name}の旬は${range}です。`,
      seasons: { spring: "春", summer: "夏", autumn: "秋", winter: "冬" },
    },
    chat: {
      open: "コッカニに聞く",
      title: "コッカニ",
      close: "閉じる",
      intro: "こんにちは、済州の蔵を守るコッカニです！済州の特産物を一緒に探しましょう。地域・旬・味で聞いたり、クイズを頼んだりしてみてください。",
      notice: "このサイトの情報だけで答えます。AIの答えは間違うことがあるので、画面の情報でも確かめてください。会話は保存しません。",
      placeholder: "知りたいことを書いてください",
      send: "送信",
      thinking: "情報を探しています…",
      reset: "新しい会話",
      examples: ["冬に済州でとれる野菜を教えて", "オメギトックで何が作れる？", "旧左のニンジンと大静のニンニクを比べて", "旧左のニンジンのクイズを出して", "車なしで行ける市場だけ見せて"],
      examplesAria: "質問の例",
      levelAria: "説明のくわしさ",
      level: { easy: "やさしく", deep: "くわしく" },
      errors: {
        notReady: "コッカニはまだ準備中です。しばらくしてからまた来てください。",
        tooFast: "質問が少し速すぎます。少し待ってからもう一度どうぞ。",
        failed: "答えを受け取れませんでした。もう一度お試しください。",
        needKey: "今日の無料3回を使い切りました。自分の Gemini API キーを入れると続けて質問できます。",
        badKey: "Gemini API キーが正しくありません。もう一度確かめてください。",
        keyLimited: "質問が速すぎるか、自分のキーの Gemini 利用量が上限に達しました。しばらくしてからお試しください。",
      },
      retry: "もう一度",
      you: "あなた",
      guide: "コッカニ",
      showRegion: (n) => `地図で${n}を見る`,
      openSpecialty: (n) => `${n}をくわしく見る`,
      openPlace: (n) => `地図で${n}を見る`,
      filterPlaces: (k, c) => `${c ? "車なしで行ける" : ""}${k ?? "場所"}を見る`,
      showSeason: (m) => `${m}月の旬を見る`,
      hint: "ヒントをちょうだい",
      why: "どうしてそれが正解？",
      quizTitle: "クイズ",
      key: {
        freeLeft: (left, limit) => `今日の無料 残り${left}/${limit}回`,
        using: (masked) => `自分のキーで質問中 (${masked})`,
        add: "自分のキーを入れる",
        change: "キーを変える",
        title: "自分の Gemini API キー",
        why: "無料3回を使い切ったら、自分の Gemini API キーで続けて質問できます。キーはこの端末にだけ保存され、質問するときだけ私たちのサーバーを通って Gemini に送られます。サーバーには残しません。",
        get: "Google AI Studio で無料のキーを作る",
        label: "API キー",
        save: "保存",
        remove: "この端末からキーを消す",
        invalid: "キーの形ではありません。英数字のキーをそのまま貼り付けてください。",
        shared: "共用のパソコンなら、使い終わったらキーを消してください。",
      },
    },
    life: {
      why: "なぜここでよく育つのか",
      stories: "村の物語",
      factors: { 바람: "風", 흙: "土", 바다: "海", 지형: "地形", 햇볕: "日差しと気温", 물: "水" },
    },
    calendar: {
      title: "祭りカレンダー",
      body: "月ごとに開かれる特産品の祭りと、旬の時期にできる体験です。",
      monthsAria: "月を選ぶ",
      festivals: (m) => `${m}月の祭り`,
      nextFestival: (m) => `次の祭りがある${m}月を見る`,
      none: "この月に紹介する祭りはありません。下の体験をご覧ください。",
      experiences: "この月にできる体験",
      noExperiences: "この月が旬の特産品の体験はまだありません。",
      count: (n) => `${n}件`,
      venue: "場所",
      themes: "テーマの特産品",
      experienceYes: "体験あり",
      experienceNo: "見物・試食",
      usually: "毎年",
      lastDates: "確認した最近の日程",
      noDates: "日付を確認できませんでした",
      past: "終了した日程 — 次回は公式案内をご確認ください",
      official: "公式サイト",
      source: "日程の出典",
      checked: (d) => `${d} 確認`,
      changeNote: "祭りの日程と体験は年ごとに変わることがあります。お出かけ前に必ず公式案内をご確認ください。",
      showOnMap: "地図で見る",
    },
    formatDay: (d) => `${d.getMonth() + 1}月${d.getDate()}日(${WEEK_JA[d.getDay()]})`,
    member: MEMBER_TEXT.ja,
  },

  zh: {
    htmlLang: "zh-Hans",
    brand: {
      name: "济州粮仓",
      tagline: "济州的土地与海洋如何化为美食",
      eyebrow: "济州特产学习站 · 学习用",
      greeting: "济州的土地与海洋孕育的食材，由人们的双手传承的味道。",
      lead: "选择一个地区，依次了解当地自然孕育了哪些食材、人们如何食用和处理它们，以及如今延续成哪些料理和特产。",
      sampleNotice: "学习用示例——内容仅供参考。营养说明为一般信息，店铺营业情况请在前往前确认。",
      sampleBadge: "学习用示例",
    },
    nav: { map: "地图", season: "当季", calendar: "节庆", all: "全部特产", quiz: "测验", places: "去哪里", aria: "主菜单", language: "语言", seasonTab: "时令 · 节庆", exploreTab: "特产 · 去哪里", tabsAria: "选择页面" },
    hero: { viewMap: "选择地区，开始学习", pause: "暂停背景动画", resume: "继续背景动画" },
    path: { title: "学习顺序", steps: [["产自哪里？", "产地与当季"], ["为什么在那里？", "当地的风、土壤与海洋"], ["如何利用？", "济州人的饮食与生活"], ["如今变成什么？", "料理与加工特产"]] },
    explore: { title: "继续探索", body: "在当季、节庆和体验活动中，以及市场、餐厅、咖啡馆和博物馆里，亲身认识学到的特产。" },
    quiz: {
      title: "检验所学",
      body: "根据特产讲解内容制作的测验。答案以本站介绍的内容为准，选择后可以查看解析和这种特产的讲解。",
      kinds: { environment: "猜环境", nutrient: "猜成分", season: "猜当季" },
      kindsAria: "测验类型",
      ask: {
        environment: (s) => `本站介绍的“${s}”长得好或捕得多的自然环境原因是哪一个？`,
        nutrient: (s) => `本站介绍的“${s}”所含成分是哪一个？`,
        season: (m) => `${m}月当季的特产是哪一个？`,
      },
      optionsAria: "选项",
      correct: "答对了！",
      wrong: (a) => `差一点！正确答案：${a}`,
      learn: "详细了解这种特产",
      next: "下一题",
      score: (c, n) => `目前 ${n}题中答对${c}题`,
      reset: "重新计分",
      explain: "解析",
      none: "目前数据还不足以出这类题。",
    },
    photo: { by: "图片", commons: "维基共享资源", publicDomain: "公有领域" },
    load: {
      loading: "正在加载特产地图…",
      wait: "请稍候。",
      errorTitle: "无法连接服务器。",
      errorBody: "请检查网络连接，或稍后再试。",
      retry: "重试",
      emptyTitle: "还没有登记特产。",
      emptyBody: "在数据库中添加特产数据后会显示在这里。",
    },
    map: {
      title: "地区与特产地图",
      lead: "地图是查找各地出产什么的学习工具。点击地区可看到当地的自然与特产，再点击特产可了解它的用法和加工特产。",
      counts: (r, p) => `${r}个地区 · ${p}处`,
      aria: "济州地区地图。点选地区可查看特产，点选图钉可查看能品尝到的地方。",
      pickRegion: "选择地区",
      legend: "能品尝到的地方",
      legendAria: "按类型筛选图钉",
    },
    region: {
      guide: "指南",
      pickPrompt: "请在地图上点选一个地区。",
      pickBody: "这里会显示该地区的自然环境与特产。点击特产，可以继续了解人们如何利用它、如今变成了哪些特产。彩色图钉是能亲身认识特产的市场、餐厅、咖啡馆和博物馆。",
      publicData: "公共数据中的这个地区",
      source: "资料来自公共数据门户（data.go.kr）。每个数字都标明了基准、单位与出处。",
      summary: (c, n, e) => `${c} · 加工品${n}种${e ? " · 有体验" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}年柑橘产量`,
      tons: (n) => `${n.toLocaleString("zh-CN")}吨`,
      citrusNote: "温州蜜柑、杂柑等合计",
      facilitiesLabel: "农产品加工设施数量",
      facilitiesValue: (n) => `${n}处`,
      facilitiesNote: "按本区域邑·面·洞地址统计的设施数",
      citrusSource: (y) => `基准年份 ${y}年 · 单位 吨 · 出处：西归浦市柑橘生产信息（公共数据门户，2024-05-13 基准资料）`,
      facilitiesSource: "基准日 2022-11-03 · 单位 处 · 出处：济州各圈域农产品加工设施现况（公共数据门户）",
    },
    season: {
      monthOf: (m) => `${m}月的济州`,
      title: "正当季",
      body: "本月当季的特产。点击可了解它产自哪里、如何利用。",
      none: "本月还没有当季特产。",
      tag: (r) => `当季 ${r}`,
      nowTitle: "现在正当季",
      nowSr: "（正当季）",
      barAria: (r, m) => `当季 ${r}，现在是${m}月`,
      yearRound: "全年",
      yearTag: "全年",
      month: (m) => `${m}月`,
      rangeSep: "~",
      pickedTitle: (m) => `${m}月当季`,
      pickedBody: "向导所选月份的当季特产。点击可了解它产自哪里、如何利用。",
      backToNow: "回到本月",
    },
    detail: {
      close: "关闭详情",
      seasonLegend: "一年中的时令（边框：本月）",
      history: "与济州历史同行",
      nutrients: "有益成分",
      nutrientNote: "为一般营养信息，并不代表治疗效果。",
      productsTitle: (name, n) => `用${name}制作的特产 ${n}种`,
      experience: "体验",
      noExperience: "这种特产暂时还没有可介绍的体验项目。",
      price: (won) => `参考费用 每人 ${won}`,
      free: "免费",
      places: "能品尝到的地方",
      noPlaces: "暂时还没有可介绍的地方。",
      viewOnMap: "在地图上查看",
      pinNote: "图钉位置是插画地图上的大致位置。营业情况请在前往前确认。",
      feelAria: "味道与口感",
      more: "了解更多",
      whereLabel: "产地",
      whyNote: (r) => `这是${r}的土地与海洋——这一带食物共同的基础。`,
      whyMore: (r) => `查看${r}的其他自然环境`,
      pending: "信息准备中。",
      nutrientsMore: "参考：查看所含成分",
      quizLink: "用测验检验一下",
      steps: {
        grown: ["在哪里生长？", "为什么在那里长得好？", "如何利用？", "如今变成什么？"],
        caught: ["在哪里捕获？", "为什么在那里捕得多？", "过去怎么吃？", "如今变成什么？"],
        raised: ["在哪里饲养？", "怎样成为当地特产？", "过去怎么吃？", "如今变成什么？"],
        food: ["是哪里的料理？", "怎样成为当地料理？", "过去怎么吃？", "怎样变成商品？"],
      },
    },
    place: { close: "关闭地点介绍", specialties: "这里能品尝到的特产", kakaoMap: "在Kakao地图中查看", newTab: "在新标签页中打开" },
    all: { title: "全部特产", count: (n) => `${n}种` },
    places: { title: "亲身认识的地方", count: (n) => `${n}处`, note: "可以亲眼看到、亲口品尝所学特产的知名市场、美食街、咖啡馆和博物馆。营业时间和休息日请在前往前确认。" },
    categories: { 과일: "水果", 채소: "蔬菜", 곡물: "谷物", 수산물: "水产", 축산물: "畜产", 임산물: "林产", 차: "茶", "전통 음식": "传统美食" },
    kinds: { 시장: "市场", 식당: "餐厅", 카페: "咖啡馆", "체험·전시": "体验·展示" },
    travel: {
      title: "交通方式",
      modes: { 버스: "公交", 도보: "步行", 배: "轮渡", 차: "自驾" },
      carFree: "不开车也能去",
      carFreeOnly: "只看不开车也能去的地方",
      walk: "步行可达",
      olle: (c) => `偶来小路 ${c} 号线`,
      marketDays: (d) => `逢${d}日开集`,
      nextMarket: (d) => `下次集日 ${d}`,
      todayMarket: "今天开集",
      note: "公交线路和时间可能变动。出发前请在济州公交信息(bus.jeju.go.kr)确认。",
    },
    deck: {
      title: "边看边发现",
      body: "不是考你记住了多少，而是在浏览网站时发现\u201c原来它和这个地区是这样联系的\u201d。每次 3 题，选好答案后会有简短说明。",
      types: { food: "食材与美食", region: "地区与特产", season: "时令感觉", life: "济州生活故事" },
      progress: (n, total) => `${n} / ${total}`,
      optionsAria: "选项",
      correct: "答对了！",
      wrong: (answer) => `差一点。正确答案是\u201c${answer}\u201d。`,
      open: (name) => `查看${name}详情`,
      next: "下一题",
      seeResult: "看看这次学到了什么",
      roundTitle: "这次新学到的",
      roundScore: (c, n) => `${n} 题中答对了 ${c} 题。`,
      totalScore: (c, n) => `目前 ${n} 题中答对 ${c} 题`,
      nextRound: "再做 3 题",
      doneTitle: "准备的题目都做完了",
      doneBody: (c, n) => `一共 ${n} 题，答对了 ${c} 题。要从头再做一遍吗？`,
      again: "重新开始",
      empty: "现在没有可以出题的资料。",
      askRegion: (r) => `在${r}可以见到哪种特产？`,
      explainRegion: (r, names) => `在${r}可以见到${names.join("、")}。`,
      askSeason: (m, season) => `现在是${m}月，${season}。这个时候当季的特产是哪一种？`,
      explainSeason: (name, range) => `${name}的时令是${range}。`,
      seasons: { spring: "春天", summer: "夏天", autumn: "秋天", winter: "冬天" },
    },
    chat: {
      open: "问问 Gotgani",
      title: "Gotgani",
      close: "关闭",
      intro: "你好，我是守护济州粮仓的 Gotgani！一起来探索济州特产吧。可以按地区、时令或口味提问，也可以让我出题。",
      notice: "只根据本网站的资料回答。AI 可能出错，请再对照页面上的资料确认。对话不会保存。",
      placeholder: "写下你想知道的",
      send: "发送",
      thinking: "正在查找资料…",
      reset: "新对话",
      examples: ["告诉我冬天济州产的蔬菜", "用 Omegi 糕能做什么？", "比较旧左胡萝卜和大静大蒜", "出一道关于旧左胡萝卜的题", "只显示不开车也能去的市场"],
      examplesAria: "可以问的问题",
      levelAria: "讲解深度",
      level: { easy: "简单", deep: "更详细" },
      errors: {
        notReady: "Gotgani 还在准备中，请稍后再来。",
        tooFast: "提问有点快，请稍等再问。",
        failed: "没能收到回答，请再试一次。",
        needKey: "今天的 3 次免费提问已用完。填入你自己的 Gemini API 密钥即可继续提问。",
        badKey: "Gemini API 密钥不正确，请再检查一下。",
        keyLimited: "提问太快，或你的密钥的 Gemini 用量已用完。请稍后再试。",
      },
      retry: "再试一次",
      you: "我",
      guide: "Gotgani",
      showRegion: (n) => `在地图上看${n}`,
      openSpecialty: (n) => `查看${n}详情`,
      openPlace: (n) => `在地图上看${n}`,
      filterPlaces: (k, c) => `查看${c ? "不开车也能去的" : ""}${k ?? "地点"}`,
      showSeason: (m) => `查看${m}月时令`,
      hint: "给个提示",
      why: "为什么那是正确答案？",
      quizTitle: "测验",
      key: {
        freeLeft: (left, limit) => `今天还剩 ${left}/${limit} 次免费提问`,
        using: (masked) => `正在使用你的密钥 (${masked})`,
        add: "填入我的密钥",
        change: "更换密钥",
        title: "我的 Gemini API 密钥",
        why: "3 次免费提问用完后，可以用你自己的 Gemini API 密钥继续提问。密钥只保存在这台设备上，只在提问时经过我们的服务器发送给 Gemini，服务器不会保存。",
        get: "在 Google AI Studio 免费创建密钥",
        label: "API 密钥",
        save: "保存",
        remove: "从这台设备删除密钥",
        invalid: "这不像是密钥。请原样粘贴由字母和数字组成的密钥。",
        shared: "如果是多人共用的电脑，用完后请删除密钥。",
      },
    },
    life: {
      why: "为什么在这里长得好",
      stories: "村落故事",
      factors: { 바람: "风", 흙: "土壤", 바다: "大海", 지형: "地形", 햇볕: "阳光与气温", 물: "水" },
    },
    calendar: {
      title: "节庆日历",
      body: "每月举办的特产节庆，以及应季时可以参加的体验。",
      monthsAria: "选择月份",
      festivals: (m) => `${m}月的节庆`,
      nextFestival: (m) => `查看下一个有节庆的${m}月`,
      none: "这个月没有可介绍的节庆。请看看下面的体验。",
      experiences: "这个月可以参加的体验",
      noExperiences: "这个月应季的特产还没有体验项目。",
      count: (n) => `${n}个`,
      venue: "地点",
      themes: "主题特产",
      experienceYes: "可体验",
      experienceNo: "观赏·品尝",
      usually: "每年",
      lastDates: "已确认的最近日程",
      noDates: "未能确认日期",
      past: "已结束 — 下一届请查看官方通知",
      official: "官方网站",
      source: "日程来源",
      checked: (d) => `${d} 确认`,
      changeNote: "节庆日程和体验每年可能不同。出发前请务必查看官方通知。",
      showOnMap: "在地图上查看",
    },
    formatDay: (d) => `${d.getMonth() + 1}月${d.getDate()}日 (${WEEK_ZH[d.getDay()]})`,
    member: MEMBER_TEXT.zh,
  },
};

/** 원화 금액. 한국어는 "25,000원", 다른 언어는 "₩25,000" */
/** 사진 라이선스를 화면 언어로. 사진 표(photos.ts)는 한국어 "퍼블릭 도메인"으로 적어 두고 보여 줄 때만 바꿉니다.
 *  "CC BY-SA 4.0" 같은 CC 이름은 나라와 상관없는 이름이라 그대로 둡니다. */
export function licenseName(license: string, lang: Lang): string {
  return license === "퍼블릭 도메인" ? MESSAGES[lang].photo.publicDomain : license;
}

/** 사진 저작자 중 기관 이름(과 한글로 옮겨 적은 외국 화가 이름)을 그 언어로. 사진 표는 한국어로 그대로 둡니다.
 *  사람이 직접 올린 사진의 이름(신동혁 · 세미짱 같은 위키미디어 사용자 이름)은 본인이 쓴 이름이라 바꾸지 않습니다. */
const AUTHOR_NAMES: Record<string, Record<Exclude<Lang, "ko">, string>> = {
  "대한민국 정부(Korea.net)": { en: "Government of the Republic of Korea (Korea.net)", ja: "大韓民国政府（Korea.net）", zh: "大韩民国政府（Korea.net）" },
  "Korea.net(해외문화홍보원)": { en: "Korea.net (Korean Culture and Information Service)", ja: "Korea.net（海外文化広報院）", zh: "Korea.net（海外文化宣传院）" },
  "국립국어원": { en: "National Institute of Korean Language", ja: "国立国語院", zh: "国立国语院" },
  "미국 농무부": { en: "U.S. Department of Agriculture", ja: "アメリカ合衆国農務省", zh: "美国农业部" },
  "Peggy Greb (미국 농무부)": { en: "Peggy Greb (U.S. Department of Agriculture)", ja: "Peggy Greb（アメリカ合衆国農務省）", zh: "Peggy Greb（美国农业部）" },
  "가와하라 게이가 (시볼트 수집품)": { en: "Kawahara Keiga (Siebold Collection)", ja: "川原慶賀（シーボルト・コレクション）", zh: "川原庆贺（西博尔德收藏）" },
};

export function authorName(author: string, lang: Lang): string {
  return lang === "ko" ? author : (AUTHOR_NAMES[author]?.[lang] ?? author);
}

export function formatWon(won: number, lang: Lang): string {
  return lang === "ko" ? `${won.toLocaleString("ko-KR")}원` : `₩${won.toLocaleString("en-US")}`;
}

/** 체험의 참고 비용 한 줄. 0원이면 "1인 0원" 대신 "무료". */
export function priceText(won: number, lang: Lang): string {
  const d = MESSAGES[lang].detail;
  return won <= 0 ? d.free : d.price(formatWon(won, lang));
}

/** 제철 달 목록을 그 언어로. [12,1,2] → "12월~2월" / "Dec–Feb" / "12月〜2月" / "12月~2月", 일 년 내내 → "일 년 내내" / "all year" … */
export function formatSeasonIn(months: number[], lang: Lang): string {
  const s = MESSAGES[lang].season;
  if (months.length >= 12) return s.yearRound;
  if (months.length === 0) return "";
  // 달이 이어지지 않으면(예: 3,4,10,11) 끊긴 곳마다 나눠서 적습니다.
  const runs: number[][] = [];
  for (const m of months) {
    const last = runs.at(-1);
    if (last && (last.at(-1)! % 12) + 1 === m) last.push(m);
    else runs.push([m]);
  }
  return runs.map((r) => (r.length === 1 ? s.month(r[0]) : `${s.month(r[0])}${s.rangeSep}${s.month(r.at(-1)!)}`)).join(" · ");
}

/** 괄호 속 풀이를 뺀 짧은 이름. "Omegi-tteok (millet rice cake)" → "Omegi-tteok", 「オメギトック（粟の餅）」→「オメギトック」.
 *  그림 지도처럼 자리가 좁은 곳에 씁니다. 한국어 이름에는 괄호가 없어 그대로입니다. */
/** 한국어 낱말 뒤 목적격 조사: 받침이 있으면 "을", 없으면 "를". 한글로 끝나지 않으면 "을(를)". */
export function objectParticle(word: string): string {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (code < 0xac00 || code > 0xd7a3) return "을(를)";
  return (code - 0xac00) % 28 === 0 ? "를" : "을";
}

/** 상세 단계 제목을 고르는 묶음: 기르는 것 · 잡는 것 · 치는 것(가축) · 음식 */
export type StepGroup = "grown" | "caught" | "raised" | "food";
// 바다풀은 수산물이지만 물고기처럼 잡는 것이 아니라 바다에서 자라는 것이라 "어디서 자랄까"로 묻습니다.
const SEA_PLANTS = new Set(["agar-seaweed"]);
export function stepGroupOf(category: Category, specialtyId = ""): StepGroup {
  if (SEA_PLANTS.has(specialtyId)) return "grown";
  if (category === "수산물") return "caught";
  if (category === "축산물") return "raised";
  if (category === "전통 음식") return "food";
  return "grown";
}

export function shortName(name: string): string {
  return name.replace(/\s*[（(][^)）]*[)）]/g, "").trim() || name;
}
