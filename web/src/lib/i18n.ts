// 화면 문구를 언어별로 한 곳에 모았습니다. (특산물 이름·설명 같은 "내용"은 서버가 ?lang= 으로 번역해 줍니다)
// 새 문구를 더할 때는 Messages 타입에 먼저 적으면, 네 언어 중 빠진 곳을 타입 검사가 알려 줍니다.
// 번역은 AI 로 만든 초안입니다. 원어민 검수를 받으면 여기만 고치면 됩니다.
import type { PlaceKind } from "./places";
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
  nav: { map: string; season: string; all: string; places: string; aria: string; language: string };
  hero: { viewMap: string; pause: string; resume: string };
  photo: { by: string; commons: string };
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
  place: { close: string; specialties: string };
  all: { title: string; count: (n: number) => string };
  places: { title: string; count: (n: number) => string; note: string };
  categories: Record<Category, string>;
  kinds: Record<PlaceKind, string>;
};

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
    nav: { map: "지도", season: "제철", all: "모든 특산물", places: "만날 곳", aria: "주요 메뉴", language: "언어" },
    hero: { viewMap: "지도 보기", pause: "배경 움직임 멈추기", resume: "배경 움직임 다시 켜기" },
    photo: { by: "사진", commons: "위키미디어 공용" },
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
    place: { close: "장소 안내 닫기", specialties: "만날 수 있는 특산물" },
    all: { title: "모든 특산물", count: (n) => `${n}가지` },
    places: { title: "만날 수 있는 곳", count: (n) => `${n}곳`, note: "이름난 시장·식당가·카페·박물관만 골랐어요. 영업 시간과 휴무는 방문 전에 확인하세요." },
    categories: { 과일: "과일", 채소: "채소", 곡물: "곡물", 수산물: "수산물", 축산물: "축산물", 임산물: "임산물", 차: "차", "전통 음식": "전통 음식" },
    kinds: { 시장: "시장", 식당: "식당", 카페: "카페", "체험·전시": "체험·전시" },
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
    nav: { map: "Map", season: "In season", all: "All specialties", places: "Where to go", aria: "Main menu", language: "Language" },
    hero: { viewMap: "See the map", pause: "Pause background motion", resume: "Resume background motion" },
    photo: { by: "Photo", commons: "Wikimedia Commons" },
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
    place: { close: "Close place info", specialties: "Specialties here" },
    all: { title: "All specialties", count: (n) => `${n}` },
    places: { title: "Where to try them", count: (n) => `${n} places`, note: "Only well-known markets, food streets, cafés and museums. Please check opening hours and closing days before you visit." },
    categories: { 과일: "Fruit", 채소: "Vegetables", 곡물: "Grains", 수산물: "Seafood", 축산물: "Meat", 임산물: "Forest produce", 차: "Tea", "전통 음식": "Traditional food" },
    kinds: { 시장: "Market", 식당: "Restaurant", 카페: "Café", "체험·전시": "Experience & museum" },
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
    nav: { map: "地図", season: "旬", all: "すべての特産品", places: "出会える場所", aria: "メインメニュー", language: "言語" },
    hero: { viewMap: "地図を見る", pause: "背景の動きを止める", resume: "背景の動きを再開" },
    photo: { by: "写真", commons: "ウィキメディア・コモンズ" },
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
    place: { close: "場所の案内を閉じる", specialties: "ここで出会える特産品" },
    all: { title: "すべての特産品", count: (n) => `${n}種` },
    places: { title: "出会える場所", count: (n) => `${n}か所`, note: "有名な市場・飲食店街・カフェ・博物館だけを選びました。営業時間と定休日は訪問前にご確認ください。" },
    categories: { 과일: "果物", 채소: "野菜", 곡물: "穀物", 수산물: "水産物", 축산물: "畜産物", 임산물: "林産物", 차: "お茶", "전통 음식": "伝統料理" },
    kinds: { 시장: "市場", 식당: "食堂", 카페: "カフェ", "체험·전시": "体験・展示" },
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
    nav: { map: "地图", season: "当季", all: "全部特产", places: "去哪里", aria: "主菜单", language: "语言" },
    hero: { viewMap: "查看地图", pause: "暂停背景动画", resume: "继续背景动画" },
    photo: { by: "图片", commons: "维基共享资源" },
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
    place: { close: "关闭地点介绍", specialties: "这里能品尝到的特产" },
    all: { title: "全部特产", count: (n) => `${n}种` },
    places: { title: "能品尝到的地方", count: (n) => `${n}处`, note: "只挑选了知名的市场、美食街、咖啡馆和博物馆。营业时间和休息日请在前往前确认。" },
    categories: { 과일: "水果", 채소: "蔬菜", 곡물: "谷物", 수산물: "水产", 축산물: "畜产", 임산물: "林产", 차: "茶", "전통 음식": "传统美食" },
    kinds: { 시장: "市场", 식당: "餐厅", 카페: "咖啡馆", "체험·전시": "体验·展示" },
  },
};

/** 원화 금액. 한국어는 "25,000원", 다른 언어는 "₩25,000" */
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
