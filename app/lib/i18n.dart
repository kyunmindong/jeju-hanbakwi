// 화면 문구를 언어별로 한 곳에 모았습니다. (특산물 이름·설명 같은 "내용"은 서버가 ?lang= 으로 번역해 줍니다)
// 웹의 web/src/lib/i18n.ts 와 같은 문구입니다. 한쪽을 고치면 다른 쪽도 함께 고쳐 주세요.
// 새 문구를 더할 때는 Messages 에 먼저 필드를 적으면, 네 언어 중 빠진 곳을 분석기가 알려 줍니다.
// 번역은 AI 로 만든 초안입니다. 원어민 검수를 받으면 여기만 고치면 됩니다.

enum Lang {
  ko('한국어'),
  en('English'),
  ja('日本語'),
  zh('中文');

  const Lang(this.label);

  /// 언어 고르기 메뉴에 보여 줄 이름(그 언어로 적은 이름).
  final String label;

  /// 서버의 ?lang= 값과 같습니다.
  String get code => name;
}

/// 기기 언어 목록(예: ['ja-JP', 'en-US'])으로 처음 보여 줄 언어를 고릅니다. 한·일·중이 아니면 영어.
Lang detectLang(List<String> preferred) {
  for (final tag in preferred) {
    final base = tag.toLowerCase().split(RegExp('[-_]')).first;
    for (final l in Lang.values) {
      if (l.code == base) return l;
    }
  }
  return preferred.isEmpty ? Lang.ko : Lang.en;
}

/// 127474 → "127,474" (intl 패키지 없이 세 자리마다 쉼표)
String groupDigits(int n) {
  final s = n.abs().toString();
  final out = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) out.write(',');
    out.write(s[i]);
  }
  return out.toString();
}

/// 원화 금액. 한국어는 "25,000원", 다른 언어는 "₩25,000"
String formatWon(int won, Lang lang) => lang == Lang.ko ? '${groupDigits(won)}원' : '₩${groupDigits(won)}';

/// 제철 달 목록을 그 언어로. [12,1,2] → "12월~2월" / "Dec–Feb", 일 년 내내 → "일 년 내내" / "all year"
String formatSeasonIn(List<int> months, Lang lang) {
  final s = messagesOf(lang).season;
  if (months.length >= 12) return s.yearRound;
  if (months.isEmpty) return '';
  // 달이 이어지지 않으면(예: 3,4,10,11) 끊긴 곳마다 나눠서 적습니다.
  final runs = <List<int>>[];
  for (final m in months) {
    if (runs.isNotEmpty && runs.last.last % 12 + 1 == m) {
      runs.last.add(m);
    } else {
      runs.add([m]);
    }
  }
  return runs
      .map((r) => r.length == 1 ? s.month(r.first) : '${s.month(r.first)}${s.rangeSep}${s.month(r.last)}')
      .join(' · ');
}

/// 괄호 속 풀이를 뺀 짧은 이름. "Omegi-tteok (millet rice cake)" → "Omegi-tteok".
/// 그림 지도처럼 자리가 좁은 곳에 씁니다. 한국어 이름에는 괄호가 없어 그대로입니다.
String shortName(String name) {
  final short = name.replaceAll(RegExp(r'\s*[（(][^)）]*[)）]'), '').trim();
  return short.isEmpty ? name : short;
}

class BrandText {
  const BrandText({
    required this.name,
    required this.tagline,
    required this.eyebrow,
    required this.greeting,
    required this.lead,
    required this.sampleNotice,
    required this.sampleBadge,
  });
  final String name, tagline, eyebrow, greeting, lead, sampleNotice, sampleBadge;
}

class NavText {
  const NavText({required this.map, required this.season, required this.all, required this.places, required this.language});
  final String map, season, all, places, language;
}

class LoadText {
  const LoadText({
    required this.loading,
    required this.wait,
    required this.errorTitle,
    required this.errorBody,
    required this.retry,
    required this.emptyTitle,
    required this.emptyBody,
  });
  final String loading, wait, errorTitle, errorBody, retry, emptyTitle, emptyBody;
}

class MapText {
  const MapText({required this.title, required this.counts, required this.aria, required this.pickRegion, required this.legend});
  final String title;
  final String Function(int regions, int places) counts;
  final String aria, pickRegion, legend;
}

class RegionText {
  const RegionText({
    required this.guide,
    required this.pickPrompt,
    required this.pickBody,
    required this.publicData,
    required this.source,
    required this.summary,
  });
  final String guide, pickPrompt, pickBody, publicData, source;
  final String Function(String category, int products, bool hasExperience) summary;
}

class FactsText {
  const FactsText({
    required this.citrusLabel,
    required this.tons,
    required this.citrusNote,
    required this.facilitiesLabel,
    required this.facilitiesValue,
    required this.facilitiesNote,
  });
  final String Function(int year) citrusLabel;
  final String Function(int n) tons;
  final String citrusNote;
  final String facilitiesLabel;
  final String Function(int n) facilitiesValue;
  final String facilitiesNote;
}

class SeasonText {
  const SeasonText({
    required this.monthOf,
    required this.title,
    required this.body,
    required this.none,
    required this.tag,
    required this.nowSr,
    required this.barAria,
    required this.yearRound,
    required this.month,
    required this.rangeSep,
  });
  final String Function(int month) monthOf;
  final String title, body, none;
  final String Function(String range) tag;
  final String nowSr;
  final String Function(String range, int month) barAria;
  final String yearRound;
  final String Function(int month) month;
  final String rangeSep;
}

class DetailText {
  const DetailText({
    required this.seasonLegend,
    required this.history,
    required this.nutrients,
    required this.nutrientNote,
    required this.productsTitle,
    required this.count,
    required this.experience,
    required this.noExperience,
    required this.price,
    required this.places,
    required this.noPlaces,
    required this.viewOnMap,
    required this.pinNote,
  });
  final String seasonLegend, history, nutrients, nutrientNote;
  final String Function(String name) productsTitle;
  final String Function(int n) count;
  final String experience, noExperience;
  final String Function(String won) price;
  final String places, noPlaces, viewOnMap, pinNote;
}

class Messages {
  const Messages({
    required this.brand,
    required this.nav,
    required this.heroViewMap,
    required this.photoBy,
    required this.photoCommons,
    required this.load,
    required this.map,
    required this.region,
    required this.facts,
    required this.season,
    required this.detail,
    required this.placeClose,
    required this.placeSpecialties,
    required this.allTitle,
    required this.allCount,
    required this.placesTitle,
    required this.placesCount,
    required this.placesNote,
    required this.categories,
    required this.kinds,
  });
  final BrandText brand;
  final NavText nav;
  final String heroViewMap;
  final String photoBy, photoCommons;
  final LoadText load;
  final MapText map;
  final RegionText region;
  final FactsText facts;
  final SeasonText season;
  final DetailText detail;
  final String placeClose, placeSpecialties;
  final String allTitle;
  final String Function(int n) allCount;
  final String placesTitle;
  final String Function(int n) placesCount;
  final String placesNote;
  final Map<String, String> categories; // 서버의 한국어 분류 → 그 언어
  final Map<String, String> kinds; // 서버의 한국어 장소 종류 → 그 언어

  String category(String c) => categories[c] ?? c;
  String kind(String k) => kinds[k] ?? k;
}

Messages messagesOf(Lang lang) => switch (lang) {
      Lang.ko => _ko,
      Lang.en => _en,
      Lang.ja => _ja,
      Lang.zh => _zh,
    };

const _enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

final _ko = Messages(
  brand: const BrandText(
    name: '제주 곳간',
    tagline: '지역마다 다른 제주의 맛',
    eyebrow: '제주 지역별 특산물',
    greeting: '제주, 지역마다 다른 맛과 이야기.',
    lead: '열 개의 마을, 열 가지 밭과 바다. 지도에서 지역을 누르면 그곳에서 나는 것과 그것으로 만든 것, 그리고 그 안에 담긴 제주의 이야기를 들려드려요.',
    sampleNotice: '학습용 샘플 — 내용은 참고용이에요. 성분 설명은 일반적인 영양 정보이며, 가게 영업 여부는 방문 전에 확인하세요.',
    sampleBadge: '학습용 샘플',
  ),
  nav: const NavText(map: '지도', season: '제철', all: '모든 특산물', places: '만날 곳', language: '언어'),
  heroViewMap: '지도 보기',
  photoBy: '사진',
  photoCommons: '위키미디어 공용',
  load: const LoadText(
    loading: '특산물 지도를 불러오는 중이에요…',
    wait: '잠시만 기다려 주세요.',
    errorTitle: '서버에 연결할 수 없어요.',
    errorBody: '인터넷 연결을 확인하거나 잠시 뒤에 다시 시도해 주세요.',
    retry: '다시 시도',
    emptyTitle: '아직 등록된 특산물이 없어요.',
    emptyBody: 'DB 에 특산물 데이터를 넣으면 여기에 나와요.',
  ),
  map: MapText(
    title: '지도로 보는 특산물',
    counts: (r, p) => '$r개 지역 · $p곳',
    aria: '제주 지역 지도. 지역을 누르면 특산물을, 핀을 누르면 만날 수 있는 곳을 볼 수 있어요.',
    pickRegion: '지역 고르기',
    legend: '만날 수 있는 곳',
  ),
  region: RegionText(
    guide: '안내',
    pickPrompt: '지도에서 지역을 눌러 보세요.',
    pickBody: '그 지역의 특산물과 그것으로 만든 특산품, 제주의 역사 이야기와 몸에 좋은 성분을 알려 드려요. 색깔 핀은 직접 맛보고 살 수 있는 시장·식당·카페예요.',
    publicData: '공공데이터로 본 이 지역',
    source: '출처: 공공데이터포털(서귀포시 감귤 생산 정보 · 제주 농산물가공시설 현황)',
    summary: (c, n, e) => '$c · 특산품 $n가지${e ? ' · 체험 있음' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y년 감귤 생산량',
    tons: (n) => '${groupDigits(n)}톤',
    citrusNote: '온주밀감·만감류 등 모두 더한 값',
    facilitiesLabel: '농산물 가공시설',
    facilitiesValue: (n) => '$n곳',
    facilitiesNote: '특산물을 특산품으로 만드는 곳',
  ),
  season: SeasonText(
    monthOf: (m) => '$m월의 제주',
    title: '지금이 제철',
    body: '가장 맛있을 때 밭과 바다에서 바로 보내 드려요.',
    none: '이번 달에 제철인 특산물이 아직 없어요.',
    tag: (r) => '제철 $r',
    nowSr: ' (지금 제철)',
    barAria: (r, m) => '제철 $r, 지금은 $m월',
    yearRound: '일 년 내내',
    month: (m) => '$m월',
    rangeSep: '~',
  ),
  detail: DetailText(
    seasonLegend: '한 해 중 제철 (테두리: 이번 달)',
    history: '제주의 역사와 함께',
    nutrients: '몸에 좋은 성분',
    nutrientNote: '일반적인 영양 정보이며 치료 효과를 뜻하지 않아요.',
    productsTitle: (name) => '$name(으)로 만든 특산품',
    count: (n) => '$n가지',
    experience: '체험',
    noExperience: '이 특산물은 아직 소개할 체험 프로그램이 없어요.',
    price: (won) => '참고 비용 1인 $won',
    places: '만날 수 있는 곳',
    noPlaces: '아직 소개할 곳이 없어요.',
    viewOnMap: '지도에서 보기',
    pinNote: '핀 위치는 그림 지도 위 대략적인 자리예요. 영업 여부는 방문 전에 확인하세요.',
  ),
  placeClose: '장소 안내 닫기',
  placeSpecialties: '만날 수 있는 특산물',
  allTitle: '모든 특산물',
  allCount: (n) => '$n가지',
  placesTitle: '만날 수 있는 곳',
  placesCount: (n) => '$n곳',
  placesNote: '이름난 시장·식당가·카페·박물관만 골랐어요. 영업 시간과 휴무는 방문 전에 확인하세요.',
  categories: const {
    '과일': '과일', '채소': '채소', '곡물': '곡물', '수산물': '수산물', //
    '축산물': '축산물', '임산물': '임산물', '차': '차', '전통 음식': '전통 음식',
  },
  kinds: const {'시장': '시장', '식당': '식당', '카페': '카페', '체험·전시': '체험·전시'},
);

final _en = Messages(
  brand: const BrandText(
    name: 'Jeju Pantry',
    tagline: 'Every corner of Jeju tastes different',
    eyebrow: 'Jeju specialties by region',
    greeting: 'Jeju: a different taste and story in every region.',
    lead: 'Ten villages, ten kinds of fields and seas. Tap a region on the map to see what grows there, what people make from it, and the Jeju stories behind it.',
    sampleNotice: 'Learning sample — for reference only. Nutrition notes are general information; please check opening hours before you visit.',
    sampleBadge: 'Learning sample',
  ),
  nav: const NavText(map: 'Map', season: 'In season', all: 'All specialties', places: 'Where to go', language: 'Language'),
  heroViewMap: 'See the map',
  photoBy: 'Photo',
  photoCommons: 'Wikimedia Commons',
  load: const LoadText(
    loading: 'Loading the specialty map…',
    wait: 'Just a moment, please.',
    errorTitle: "We can't reach the server.",
    errorBody: 'Check your internet connection or try again in a little while.',
    retry: 'Try again',
    emptyTitle: 'No specialties yet.',
    emptyBody: 'They will appear here once specialty data is added to the database.',
  ),
  map: MapText(
    title: 'Specialties on the map',
    counts: (r, p) => '$r regions · $p places',
    aria: 'Map of Jeju regions. Tap a region to see its specialties, or a pin to see a place where you can try them.',
    pickRegion: 'Choose a region',
    legend: 'Where to try them',
  ),
  region: RegionText(
    guide: 'Guide',
    pickPrompt: 'Tap a region on the map.',
    pickBody: "You'll see the region's specialties and the products made from them, stories from Jeju's history, and their nutrients. Colored pins are markets, restaurants and cafés where you can taste and buy them.",
    publicData: 'This region in public data',
    source: 'Source: Public Data Portal (Seogwipo tangerine production · Jeju agricultural processing facilities)',
    summary: (c, n, e) => '$c · $n product${n == 1 ? '' : 's'}${e ? ' · experience' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => 'Tangerine harvest $y',
    tons: (n) => '${groupDigits(n)} t',
    citrusNote: 'All citrus incl. satsumas and hybrids',
    facilitiesLabel: 'Food processing facilities',
    facilitiesValue: (n) => '$n',
    facilitiesNote: 'Where specialties become products',
  ),
  season: SeasonText(
    monthOf: (m) => 'Jeju in ${_enMonths[m - 1]}',
    title: 'In season now',
    body: 'Straight from the fields and sea when they taste best.',
    none: 'Nothing is in season this month yet.',
    tag: (r) => 'In season $r',
    nowSr: ' (in season now)',
    barAria: (r, m) => 'In season $r; this month is ${_enMonths[m - 1]}',
    yearRound: 'all year',
    month: (m) => _enMonths[m - 1],
    rangeSep: '–',
  ),
  detail: DetailText(
    seasonLegend: 'Season through the year (outline: this month)',
    history: "In Jeju's history",
    nutrients: 'Good for you',
    nutrientNote: 'General nutrition information, not a medical claim.',
    productsTitle: (name) => 'Made from $name',
    count: (n) => '$n',
    experience: 'Experiences',
    noExperience: 'No experience programs to introduce for this specialty yet.',
    price: (won) => 'About $won per person',
    places: 'Where to try it',
    noPlaces: 'No places to introduce yet.',
    viewOnMap: 'Show on map',
    pinNote: 'Pins mark approximate spots on an illustrated map. Please check opening hours before you visit.',
  ),
  placeClose: 'Close place info',
  placeSpecialties: 'Specialties here',
  allTitle: 'All specialties',
  allCount: (n) => '$n',
  placesTitle: 'Where to try them',
  placesCount: (n) => '$n places',
  placesNote: 'Only well-known markets, food streets, cafés and museums. Please check opening hours and closing days before you visit.',
  categories: const {
    '과일': 'Fruit', '채소': 'Vegetables', '곡물': 'Grains', '수산물': 'Seafood', //
    '축산물': 'Meat', '임산물': 'Forest produce', '차': 'Tea', '전통 음식': 'Traditional food',
  },
  kinds: const {'시장': 'Market', '식당': 'Restaurant', '카페': 'Café', '체험·전시': 'Experience & museum'},
);

final _ja = Messages(
  brand: const BrandText(
    name: '済州の食料庫',
    tagline: '地域ごとに違う済州の味',
    eyebrow: '済州 地域別の特産品',
    greeting: '済州、地域ごとに違う味と物語。',
    lead: '十の村、十の畑と海。地図で地域を押すと、そこで採れるもの、それで作るもの、そしてその中にある済州の物語をお伝えします。',
    sampleNotice: '学習用サンプルです。内容は参考程度にご覧ください。栄養の説明は一般的な情報で、お店の営業状況は訪問前にご確認ください。',
    sampleBadge: '学習用サンプル',
  ),
  nav: const NavText(map: '地図', season: '旬', all: 'すべての特産品', places: '出会える場所', language: '言語'),
  heroViewMap: '地図を見る',
  photoBy: '写真',
  photoCommons: 'ウィキメディア・コモンズ',
  load: const LoadText(
    loading: '特産品マップを読み込んでいます…',
    wait: '少々お待ちください。',
    errorTitle: 'サーバーに接続できません。',
    errorBody: 'インターネット接続を確認するか、しばらくしてからもう一度お試しください。',
    retry: 'もう一度試す',
    emptyTitle: 'まだ特産品が登録されていません。',
    emptyBody: 'データベースに特産品を登録すると、ここに表示されます。',
  ),
  map: MapText(
    title: '地図で見る特産品',
    counts: (r, p) => '$r地域 · $pか所',
    aria: '済州の地域地図。地域を押すと特産品が、ピンを押すと出会える場所が見られます。',
    pickRegion: '地域を選ぶ',
    legend: '出会える場所',
  ),
  region: RegionText(
    guide: 'ご案内',
    pickPrompt: '地図で地域を押してみてください。',
    pickBody: 'その地域の特産品と加工品、済州の歴史の話、体に良い成分をご紹介します。色付きのピンは、実際に味わって買える市場・食堂・カフェです。',
    publicData: '公共データで見るこの地域',
    source: '出典：公共データポータル（西帰浦市みかん生産情報・済州農産物加工施設の現況）',
    summary: (c, n, e) => '$c · 加工品$n種${e ? ' · 体験あり' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y年 みかん生産量',
    tons: (n) => '${groupDigits(n)}トン',
    citrusNote: '温州みかん・中晩柑などの合計',
    facilitiesLabel: '農産物加工施設',
    facilitiesValue: (n) => '$nか所',
    facilitiesNote: '特産品を加工品にする場所',
  ),
  season: SeasonText(
    monthOf: (m) => '$m月の済州',
    title: '今が旬',
    body: 'いちばんおいしい時期に、畑と海からそのまま。',
    none: '今月が旬の特産品はまだありません。',
    tag: (r) => '旬 $r',
    nowSr: '（今が旬）',
    barAria: (r, m) => '旬 $r、今は$m月',
    yearRound: '通年',
    month: (m) => '$m月',
    rangeSep: '〜',
  ),
  detail: DetailText(
    seasonLegend: '一年の旬（枠：今月）',
    history: '済州の歴史とともに',
    nutrients: '体に良い成分',
    nutrientNote: '一般的な栄養情報で、治療効果を意味するものではありません。',
    productsTitle: (name) => '$nameで作った加工品',
    count: (n) => '$n種',
    experience: '体験',
    noExperience: 'この特産品にはまだご紹介できる体験プログラムがありません。',
    price: (won) => '参考料金 1人 $won',
    places: '出会える場所',
    noPlaces: 'まだご紹介できる場所がありません。',
    viewOnMap: '地図で見る',
    pinNote: 'ピンの位置はイラスト地図上のおおよその場所です。営業状況は訪問前にご確認ください。',
  ),
  placeClose: '場所の案内を閉じる',
  placeSpecialties: 'ここで出会える特産品',
  allTitle: 'すべての特産品',
  allCount: (n) => '$n種',
  placesTitle: '出会える場所',
  placesCount: (n) => '$nか所',
  placesNote: '有名な市場・飲食店街・カフェ・博物館だけを選びました。営業時間と定休日は訪問前にご確認ください。',
  categories: const {
    '과일': '果物', '채소': '野菜', '곡물': '穀物', '수산물': '水産物', //
    '축산물': '畜産物', '임산물': '林産物', '차': 'お茶', '전통 음식': '伝統料理',
  },
  kinds: const {'시장': '市場', '식당': '食堂', '카페': 'カフェ', '체험·전시': '体験・展示'},
);

final _zh = Messages(
  brand: const BrandText(
    name: '济州粮仓',
    tagline: '各地不同的济州风味',
    eyebrow: '济州各地特产',
    greeting: '济州，每个地区都有不同的味道与故事。',
    lead: '十个村落，十种田野与海洋。在地图上点选地区，就能看到那里出产的食材、用它们制作的特产，以及其中蕴含的济州故事。',
    sampleNotice: '学习用示例——内容仅供参考。营养说明为一般信息，店铺营业情况请在前往前确认。',
    sampleBadge: '学习用示例',
  ),
  nav: const NavText(map: '地图', season: '当季', all: '全部特产', places: '去哪里', language: '语言'),
  heroViewMap: '查看地图',
  photoBy: '图片',
  photoCommons: '维基共享资源',
  load: const LoadText(
    loading: '正在加载特产地图…',
    wait: '请稍候。',
    errorTitle: '无法连接服务器。',
    errorBody: '请检查网络连接，或稍后再试。',
    retry: '重试',
    emptyTitle: '还没有登记特产。',
    emptyBody: '在数据库中添加特产数据后会显示在这里。',
  ),
  map: MapText(
    title: '地图上的特产',
    counts: (r, p) => '$r个地区 · $p处',
    aria: '济州地区地图。点选地区可查看特产，点选图钉可查看能品尝到的地方。',
    pickRegion: '选择地区',
    legend: '能品尝到的地方',
  ),
  region: RegionText(
    guide: '指南',
    pickPrompt: '请在地图上点选一个地区。',
    pickBody: '为您介绍该地区的特产和加工品、济州的历史故事以及对身体有益的成分。彩色图钉是可以亲自品尝和购买的市场、餐厅和咖啡馆。',
    publicData: '公共数据中的这个地区',
    source: '来源：公共数据门户（西归浦市柑橘生产信息 · 济州农产品加工设施现状）',
    summary: (c, n, e) => '$c · 加工品$n种${e ? ' · 有体验' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y年柑橘产量',
    tons: (n) => '${groupDigits(n)}吨',
    citrusNote: '温州蜜柑、杂柑等合计',
    facilitiesLabel: '农产品加工设施',
    facilitiesValue: (n) => '$n处',
    facilitiesNote: '把特产做成加工品的地方',
  ),
  season: SeasonText(
    monthOf: (m) => '$m月的济州',
    title: '正当季',
    body: '在最美味的时候，从田野和大海直接送到您手中。',
    none: '本月还没有当季特产。',
    tag: (r) => '当季 $r',
    nowSr: '（正当季）',
    barAria: (r, m) => '当季 $r，现在是$m月',
    yearRound: '全年',
    month: (m) => '$m月',
    rangeSep: '~',
  ),
  detail: DetailText(
    seasonLegend: '一年中的时令（边框：本月）',
    history: '与济州历史同行',
    nutrients: '有益成分',
    nutrientNote: '为一般营养信息，并不代表治疗效果。',
    productsTitle: (name) => '用$name制作的特产',
    count: (n) => '$n种',
    experience: '体验',
    noExperience: '这种特产暂时还没有可介绍的体验项目。',
    price: (won) => '参考费用 每人 $won',
    places: '能品尝到的地方',
    noPlaces: '暂时还没有可介绍的地方。',
    viewOnMap: '在地图上查看',
    pinNote: '图钉位置是插画地图上的大致位置。营业情况请在前往前确认。',
  ),
  placeClose: '关闭地点介绍',
  placeSpecialties: '这里能品尝到的特产',
  allTitle: '全部特产',
  allCount: (n) => '$n种',
  placesTitle: '能品尝到的地方',
  placesCount: (n) => '$n处',
  placesNote: '只挑选了知名的市场、美食街、咖啡馆和博物馆。营业时间和休息日请在前往前确认。',
  categories: const {
    '과일': '水果', '채소': '蔬菜', '곡물': '谷物', '수산물': '水产', //
    '축산물': '畜产', '임산물': '林产', '차': '茶', '전통 음식': '传统美食',
  },
  kinds: const {'시장': '市场', '식당': '餐厅', '카페': '咖啡馆', '체험·전시': '体验·展示'},
);
