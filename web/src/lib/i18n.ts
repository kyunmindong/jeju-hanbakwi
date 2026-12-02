// 화면 문구를 언어별로 한 곳에 모았습니다. (특산물 이름·설명 같은 "내용"은 서버가 ?lang= 으로 번역해 줍니다)
// 새 문구를 더할 때는 Messages 타입에 먼저 적으면, 네 언어 중 빠진 곳을 타입 검사가 알려 줍니다.
// 번역은 AI 로 만든 초안입니다. 원어민 검수를 받으면 여기만 고치면 됩니다.
import type { PlaceKind, TravelMode } from "./places";
import type { EnvFactor } from "./regionStories";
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
  nav: { map: string; season: string; calendar: string; all: string; places: string; aria: string; language: string };
  hero: { viewMap: string; pause: string; resume: string };
  /** publicDomain: 사진 표의 "퍼블릭 도메인"을 그 언어로 (CC 라이선스 이름은 어느 언어든 그대로) */
  photo: { by: string; commons: string; publicDomain: string };
  load: { loading: string; wait: string; errorTitle: string; errorBody: string; retry: string; emptyTitle: string; emptyBody: string };
  map: { title: string; counts: (regions: number, places: number) => string; aria: string; pickRegion: string; legend: string; legendAria: string };
  region: {
    guide: string;
    pickPrompt: string;
    pickBody: string;
    publicData: string;
    source: string;
    summary: (category: string, products: number, hasExperience: boolean) => string;
  };
  facts: { citrusLabel: (year: number) => string; tons: (n: number) => string; citrusNote: string; facilitiesLabel: string; facilitiesValue: (n: number) => string; facilitiesNote: string };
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
    month: (month: number) => string;
    rangeSep: string;
  };
  detail: {
    close: string;
    seasonLegend: string;
    history: string;
    nutrients: string;
    nutrientNote: string;
    productsTitle: (name: string) => string;
    count: (n: number) => string;
    experience: string;
    noExperience: string;
    price: (won: string) => string;
    places: string;
    noPlaces: string;
    viewOnMap: string;
    pinNote: string;
    feelAria: string;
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
};

const WEEK_KO = ["일", "월", "화", "수", "목", "금", "토"];
const WEEK_JA = ["日", "月", "火", "水", "木", "金", "土"];
const WEEK_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const WEEK_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MESSAGES: Record<Lang, Messages> = {
  ko: {
    htmlLang: "ko",
    brand: {
      name: "제주 곳간",
      tagline: "지역마다 다른 제주의 맛",
      eyebrow: "제주 지역별 특산물",
      greeting: "제주, 지역마다 다른 맛과 이야기.",
      lead: "열 개의 마을, 열 가지 밭과 바다. 지도에서 지역을 누르면 그곳에서 나는 것과 그것으로 만든 것, 그리고 그 안에 담긴 제주의 이야기를 들려드려요.",
      sampleNotice: "학습용 샘플 — 내용은 참고용이에요. 성분 설명은 일반적인 영양 정보이며, 가게 영업 여부는 방문 전에 확인하세요.",
      sampleBadge: "학습용 샘플",
    },
    nav: { map: "지도", season: "제철", calendar: "축제 달력", all: "모든 특산물", places: "만날 곳", aria: "주요 메뉴", language: "언어" },
    hero: { viewMap: "지도 보기", pause: "배경 움직임 멈추기", resume: "배경 움직임 다시 켜기" },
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
      title: "지도로 보는 특산물",
      counts: (r, p) => `${r}개 지역 · ${p}곳`,
      aria: "제주 지역 지도. 지역을 누르면 특산물을, 핀을 누르면 만날 수 있는 곳을 볼 수 있어요.",
      pickRegion: "지역 고르기",
      legend: "만날 수 있는 곳",
      legendAria: "핀 종류 거르기",
    },
    region: {
      guide: "안내",
      pickPrompt: "지도에서 지역을 눌러 보세요.",
      pickBody: "그 지역의 특산물과 그것으로 만든 특산품, 제주의 역사 이야기와 몸에 좋은 성분을 알려 드려요. 색깔 핀은 직접 맛보고 살 수 있는 시장·식당·카페예요.",
      publicData: "공공데이터로 본 이 지역",
      source: "출처: 공공데이터포털(서귀포시 감귤 생산 정보 · 제주 농산물가공시설 현황)",
      summary: (c, n, e) => `${c} · 특산품 ${n}가지${e ? " · 체험 있음" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}년 감귤 생산량`,
      tons: (n) => `${n.toLocaleString("ko-KR")}톤`,
      citrusNote: "온주밀감·만감류 등 모두 더한 값",
      facilitiesLabel: "농산물 가공시설",
      facilitiesValue: (n) => `${n}곳`,
      facilitiesNote: "특산물을 특산품으로 만드는 곳",
    },
    season: {
      monthOf: (m) => `${m}월의 제주`,
      title: "지금이 제철",
      body: "가장 맛있을 때 밭과 바다에서 바로 보내 드려요.",
      none: "이번 달에 제철인 특산물이 아직 없어요.",
      tag: (r) => `제철 ${r}`,
      nowTitle: "지금이 제철이에요",
      nowSr: " (지금 제철)",
      barAria: (r, m) => `제철 ${r}, 지금은 ${m}월`,
      yearRound: "일 년 내내",
      month: (m) => `${m}월`,
      rangeSep: "~",
    },
    detail: {
      close: "상세 닫기",
      seasonLegend: "한 해 중 제철 (테두리: 이번 달)",
      history: "제주의 역사와 함께",
      nutrients: "몸에 좋은 성분",
      nutrientNote: "일반적인 영양 정보이며 치료 효과를 뜻하지 않아요.",
      productsTitle: (name) => `${name}(으)로 만든 특산품`,
      count: (n) => `${n}가지`,
      experience: "체험",
      noExperience: "이 특산물은 아직 소개할 체험 프로그램이 없어요.",
      price: (won) => `참고 비용 1인 ${won}`,
      places: "만날 수 있는 곳",
      noPlaces: "아직 소개할 곳이 없어요.",
      viewOnMap: "지도에서 보기",
      pinNote: "핀 위치는 그림 지도 위 대략적인 자리예요. 영업 여부는 방문 전에 확인하세요.",
      feelAria: "맛과 느낌",
    },
    place: { close: "장소 안내 닫기", specialties: "만날 수 있는 특산물", kakaoMap: "카카오맵에서 보기", newTab: "새 창에서 열려요" },
    all: { title: "모든 특산물", count: (n) => `${n}가지` },
    places: { title: "만날 수 있는 곳", count: (n) => `${n}곳`, note: "이름난 시장·식당가·카페·박물관만 골랐어요. 영업 시간과 휴무는 방문 전에 확인하세요." },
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
  },

  en: {
    htmlLang: "en",
    brand: {
      name: "Jeju Pantry",
      tagline: "Every corner of Jeju tastes different",
      eyebrow: "Jeju specialties by region",
      greeting: "Jeju: a different taste and story in every region.",
      lead: "Ten villages, ten kinds of fields and seas. Tap a region on the map to see what grows there, what people make from it, and the Jeju stories behind it.",
      sampleNotice: "Learning sample — for reference only. Nutrition notes are general information; please check opening hours before you visit.",
      sampleBadge: "Learning sample",
    },
    nav: { map: "Map", season: "In season", calendar: "Festivals", all: "All specialties", places: "Where to go", aria: "Main menu", language: "Language" },
    hero: { viewMap: "See the map", pause: "Pause background motion", resume: "Resume background motion" },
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
      title: "Specialties on the map",
      counts: (r, p) => `${r} regions · ${p} places`,
      aria: "Map of Jeju regions. Tap a region to see its specialties, or a pin to see a place where you can try them.",
      pickRegion: "Choose a region",
      legend: "Where to try them",
      legendAria: "Filter pins by type",
    },
    region: {
      guide: "Guide",
      pickPrompt: "Tap a region on the map.",
      pickBody: "You'll see the region's specialties and the products made from them, stories from Jeju's history, and their nutrients. Colored pins are markets, restaurants and cafés where you can taste and buy them.",
      publicData: "This region in public data",
      source: "Source: Public Data Portal (Seogwipo tangerine production · Jeju agricultural processing facilities)",
      summary: (c, n, e) => `${c} · ${n} product${n === 1 ? "" : "s"}${e ? " · experience" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `Tangerine harvest ${y}`,
      tons: (n) => `${n.toLocaleString("en-US")} t`,
      citrusNote: "All citrus incl. satsumas and hybrids",
      facilitiesLabel: "Food processing facilities",
      facilitiesValue: (n) => `${n}`,
      facilitiesNote: "Where specialties become products",
    },
    season: {
      monthOf: (m) => `Jeju in ${EN_MONTHS[m - 1]}`,
      title: "In season now",
      body: "Straight from the fields and sea when they taste best.",
      none: "Nothing is in season this month yet.",
      tag: (r) => `In season ${r}`,
      nowTitle: "In season now",
      nowSr: " (in season now)",
      barAria: (r, m) => `In season ${r}; this month is ${EN_MONTHS[m - 1]}`,
      yearRound: "all year",
      month: (m) => EN_MONTHS[m - 1],
      rangeSep: "–",
    },
    detail: {
      close: "Close details",
      seasonLegend: "Season through the year (outline: this month)",
      history: "In Jeju's history",
      nutrients: "Good for you",
      nutrientNote: "General nutrition information, not a medical claim.",
      productsTitle: (name) => `Made from ${name}`,
      count: (n) => `${n}`,
      experience: "Experiences",
      noExperience: "No experience programs to introduce for this specialty yet.",
      price: (won) => `About ${won} per person`,
      places: "Where to try it",
      noPlaces: "No places to introduce yet.",
      viewOnMap: "Show on map",
      pinNote: "Pins mark approximate spots on an illustrated map. Please check opening hours before you visit.",
      feelAria: "Taste and texture",
    },
    place: { close: "Close place info", specialties: "Specialties here", kakaoMap: "Open in Kakao Map", newTab: "opens in a new tab" },
    all: { title: "All specialties", count: (n) => `${n}` },
    places: { title: "Where to try them", count: (n) => `${n} places`, note: "Only well-known markets, food streets, cafés and museums. Please check opening hours and closing days before you visit." },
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
  },

  ja: {
    htmlLang: "ja",
    brand: {
      name: "済州の食料庫",
      tagline: "地域ごとに違う済州の味",
      eyebrow: "済州 地域別の特産品",
      greeting: "済州、地域ごとに違う味と物語。",
      lead: "十の村、十の畑と海。地図で地域を押すと、そこで採れるもの、それで作るもの、そしてその中にある済州の物語をお伝えします。",
      sampleNotice: "学習用サンプルです。内容は参考程度にご覧ください。栄養の説明は一般的な情報で、お店の営業状況は訪問前にご確認ください。",
      sampleBadge: "学習用サンプル",
    },
    nav: { map: "地図", season: "旬", calendar: "祭り", all: "すべての特産品", places: "出会える場所", aria: "メインメニュー", language: "言語" },
    hero: { viewMap: "地図を見る", pause: "背景の動きを止める", resume: "背景の動きを再開" },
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
      title: "地図で見る特産品",
      counts: (r, p) => `${r}地域 · ${p}か所`,
      aria: "済州の地域地図。地域を押すと特産品が、ピンを押すと出会える場所が見られます。",
      pickRegion: "地域を選ぶ",
      legend: "出会える場所",
      legendAria: "ピンの種類で絞り込む",
    },
    region: {
      guide: "ご案内",
      pickPrompt: "地図で地域を押してみてください。",
      pickBody: "その地域の特産品と加工品、済州の歴史の話、体に良い成分をご紹介します。色付きのピンは、実際に味わって買える市場・食堂・カフェです。",
      publicData: "公共データで見るこの地域",
      source: "出典：公共データポータル（西帰浦市みかん生産情報・済州農産物加工施設の現況）",
      summary: (c, n, e) => `${c} · 加工品${n}種${e ? " · 体験あり" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}年 みかん生産量`,
      tons: (n) => `${n.toLocaleString("ja-JP")}トン`,
      citrusNote: "温州みかん・中晩柑などの合計",
      facilitiesLabel: "農産物加工施設",
      facilitiesValue: (n) => `${n}か所`,
      facilitiesNote: "特産品を加工品にする場所",
    },
    season: {
      monthOf: (m) => `${m}月の済州`,
      title: "今が旬",
      body: "いちばんおいしい時期に、畑と海からそのまま。",
      none: "今月が旬の特産品はまだありません。",
      tag: (r) => `旬 ${r}`,
      nowTitle: "今が旬です",
      nowSr: "（今が旬）",
      barAria: (r, m) => `旬 ${r}、今は${m}月`,
      yearRound: "通年",
      month: (m) => `${m}月`,
      rangeSep: "〜",
    },
    detail: {
      close: "詳細を閉じる",
      seasonLegend: "一年の旬（枠：今月）",
      history: "済州の歴史とともに",
      nutrients: "体に良い成分",
      nutrientNote: "一般的な栄養情報で、治療効果を意味するものではありません。",
      productsTitle: (name) => `${name}で作った加工品`,
      count: (n) => `${n}種`,
      experience: "体験",
      noExperience: "この特産品にはまだご紹介できる体験プログラムがありません。",
      price: (won) => `参考料金 1人 ${won}`,
      places: "出会える場所",
      noPlaces: "まだご紹介できる場所がありません。",
      viewOnMap: "地図で見る",
      pinNote: "ピンの位置はイラスト地図上のおおよその場所です。営業状況は訪問前にご確認ください。",
      feelAria: "味と食感",
    },
    place: { close: "場所の案内を閉じる", specialties: "ここで出会える特産品", kakaoMap: "カカオマップで見る", newTab: "新しいタブで開きます" },
    all: { title: "すべての特産品", count: (n) => `${n}種` },
    places: { title: "出会える場所", count: (n) => `${n}か所`, note: "有名な市場・飲食店街・カフェ・博物館だけを選びました。営業時間と定休日は訪問前にご確認ください。" },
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
  },

  zh: {
    htmlLang: "zh-Hans",
    brand: {
      name: "济州粮仓",
      tagline: "各地不同的济州风味",
      eyebrow: "济州各地特产",
      greeting: "济州，每个地区都有不同的味道与故事。",
      lead: "十个村落，十种田野与海洋。在地图上点选地区，就能看到那里出产的食材、用它们制作的特产，以及其中蕴含的济州故事。",
      sampleNotice: "学习用示例——内容仅供参考。营养说明为一般信息，店铺营业情况请在前往前确认。",
      sampleBadge: "学习用示例",
    },
    nav: { map: "地图", season: "当季", calendar: "节庆", all: "全部特产", places: "去哪里", aria: "主菜单", language: "语言" },
    hero: { viewMap: "查看地图", pause: "暂停背景动画", resume: "继续背景动画" },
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
      title: "地图上的特产",
      counts: (r, p) => `${r}个地区 · ${p}处`,
      aria: "济州地区地图。点选地区可查看特产，点选图钉可查看能品尝到的地方。",
      pickRegion: "选择地区",
      legend: "能品尝到的地方",
      legendAria: "按类型筛选图钉",
    },
    region: {
      guide: "指南",
      pickPrompt: "请在地图上点选一个地区。",
      pickBody: "为您介绍该地区的特产和加工品、济州的历史故事以及对身体有益的成分。彩色图钉是可以亲自品尝和购买的市场、餐厅和咖啡馆。",
      publicData: "公共数据中的这个地区",
      source: "来源：公共数据门户（西归浦市柑橘生产信息 · 济州农产品加工设施现状）",
      summary: (c, n, e) => `${c} · 加工品${n}种${e ? " · 有体验" : ""}`,
    },
    facts: {
      citrusLabel: (y) => `${y}年柑橘产量`,
      tons: (n) => `${n.toLocaleString("zh-CN")}吨`,
      citrusNote: "温州蜜柑、杂柑等合计",
      facilitiesLabel: "农产品加工设施",
      facilitiesValue: (n) => `${n}处`,
      facilitiesNote: "把特产做成加工品的地方",
    },
    season: {
      monthOf: (m) => `${m}月的济州`,
      title: "正当季",
      body: "在最美味的时候，从田野和大海直接送到您手中。",
      none: "本月还没有当季特产。",
      tag: (r) => `当季 ${r}`,
      nowTitle: "现在正当季",
      nowSr: "（正当季）",
      barAria: (r, m) => `当季 ${r}，现在是${m}月`,
      yearRound: "全年",
      month: (m) => `${m}月`,
      rangeSep: "~",
    },
    detail: {
      close: "关闭详情",
      seasonLegend: "一年中的时令（边框：本月）",
      history: "与济州历史同行",
      nutrients: "有益成分",
      nutrientNote: "为一般营养信息，并不代表治疗效果。",
      productsTitle: (name) => `用${name}制作的特产`,
      count: (n) => `${n}种`,
      experience: "体验",
      noExperience: "这种特产暂时还没有可介绍的体验项目。",
      price: (won) => `参考费用 每人 ${won}`,
      places: "能品尝到的地方",
      noPlaces: "暂时还没有可介绍的地方。",
      viewOnMap: "在地图上查看",
      pinNote: "图钉位置是插画地图上的大致位置。营业情况请在前往前确认。",
      feelAria: "味道与口感",
    },
    place: { close: "关闭地点介绍", specialties: "这里能品尝到的特产", kakaoMap: "在Kakao地图中查看", newTab: "在新标签页中打开" },
    all: { title: "全部特产", count: (n) => `${n}种` },
    places: { title: "能品尝到的地方", count: (n) => `${n}处`, note: "只挑选了知名的市场、美食街、咖啡馆和博物馆。营业时间和休息日请在前往前确认。" },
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
export function shortName(name: string): string {
  return name.replace(/\s*[（(][^)）]*[)）]/g, "").trim() || name;
}
