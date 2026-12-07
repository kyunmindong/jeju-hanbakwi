// 앱 검색: 특산물 · 만날 곳 · 축제를 한 칸에서 찾습니다 (웹 lib/search.ts · lib/searchText.ts 와 같은 계산 · 글).
// 거르기: 제철 달 · 지역 · 장소 종류. 검색어 없이 거르기만 해도 목록을 보여 줍니다.
//   - 제철 달: 그 달이 제철인 특산물, 그 특산물을 만날 수 있는 곳, 그 달에 열리는 축제
//   - 지역: 그 지역 특산물, 그 지역 특산물을 만날 수 있는 곳, 그 지역 축제 (장소는 좌표만 있어 특산물로 이어 봅니다)
//   - 장소 종류: 만날 곳만 보여 줍니다
import 'i18n.dart';
import 'models/gotgan.dart';

class SearchFilters {
  const SearchFilters({this.month, this.regionId, this.kind});
  final int? month;
  final String? regionId;
  final String? kind; // 서버의 한국어 장소 종류('시장' 등)

  bool get any => month != null || regionId != null || kind != null;

  SearchFilters copyWith({int? Function()? month, String? Function()? regionId, String? Function()? kind}) => SearchFilters(
        month: month == null ? this.month : month(),
        regionId: regionId == null ? this.regionId : regionId(),
        kind: kind == null ? this.kind : kind(),
      );
}

class SearchHit {
  const SearchHit({required this.id, required this.name, required this.sub, this.regionId, this.placeId});
  final String id, name, sub;
  final String? regionId; // 특산물 · 축제
  final String? placeId; // 축제
}

class SearchResult {
  const SearchResult({this.specialties = const [], this.places = const [], this.events = const []});
  final List<SearchHit> specialties, places, events;
  int get total => specialties.length + places.length + events.length;
}

List<String> searchWords(String q) => q.toLowerCase().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();

/// 여러 글 칸을 합쳐 모든 낱말이 들어 있는지
bool matchesAll(List<String> words, Iterable<String?> fields) {
  final text = fields.whereType<String>().where((f) => f.isNotEmpty).join(' ').toLowerCase();
  return words.every(text.contains);
}

/// 검색어도 거르기도 없으면 아무것도 찾지 않습니다. 앱은 화면에서 묶음별로 잘라 보여 주므로 여기서는 다 돌려줍니다.
SearchResult searchAll(
  String q, {
  required List<Region> regions,
  required List<Place> places,
  required List<FestivalEvent> events,
  required Messages t,
  SearchFilters filters = const SearchFilters(),
}) {
  final words = searchWords(q);
  if (words.isEmpty && !filters.any) return const SearchResult();
  String regionName(String id) => regions.where((r) => r.id == id).map((r) => r.name).firstOrNull ?? '';
  final all = [for (final r in regions) for (final s in r.specialties) (s: s, r: r)];
  final month = filters.month, regionId = filters.regionId, kind = filters.kind;
  final seasonalIds = month == null ? null : {for (final x in all) if (x.s.seasonMonths.contains(month)) x.s.id};
  final regionIds = regionId == null ? null : {for (final x in all) if (x.r.id == regionId) x.s.id};
  bool meets(List<String> ids, Set<String>? set) => set == null || ids.any(set.contains);
  final placesOnly = kind != null;

  return SearchResult(
    specialties: [
      if (!placesOnly)
        for (final x in all)
          if ((month == null || x.s.seasonMonths.contains(month)) &&
              (regionId == null || x.r.id == regionId) &&
              matchesAll(words, [x.s.name, x.s.story, x.s.history, t.categories[x.s.category], x.r.name, ...x.s.feel]))
            SearchHit(id: x.s.id, name: x.s.name, sub: '${t.categories[x.s.category] ?? x.s.category} · ${x.r.name}', regionId: x.r.id),
    ],
    places: [
      for (final p in places)
        if ((kind == null || p.kind == kind) &&
            meets(p.specialtyIds, seasonalIds) &&
            meets(p.specialtyIds, regionIds) &&
            matchesAll(words, [p.name, t.kinds[p.kind], p.area, p.description]))
          SearchHit(id: p.id, name: p.name, sub: '${t.kinds[p.kind] ?? p.kind} · ${p.area}'),
    ],
    events: [
      if (!placesOnly)
        for (final e in events)
          if ((month == null || e.months.contains(month)) &&
              (regionId == null || e.regionId == regionId) &&
              matchesAll(words, [e.name, e.venue, e.summary, e.schedule, regionName(e.regionId)]))
            SearchHit(id: e.id, name: e.name, sub: '${e.schedule} · ${e.venue}', regionId: e.regionId, placeId: e.placeId),
    ],
  );
}

class SearchText {
  const SearchText({
    required this.label,
    required this.placeholder,
    required this.clear,
    required this.specialties,
    required this.places,
    required this.events,
    required this.none,
    required this.count,
    required this.filters,
    required this.inSeason,
    required this.allRegions,
    required this.allKinds,
    required this.reset,
    required this.all,
    required this.noneFiltered,
    required this.more,
    required this.start,
  });
  final String label, placeholder, clear, specialties, places, events, filters, allRegions, allKinds, reset, all, noneFiltered, start;
  final String Function(String q) none;
  final String Function(int n) count;
  final String Function(int month) inSeason;
  final String Function(int n) more;
}

const _enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const _ko = SearchText(
  label: '특산물 · 장소 · 축제 검색',
  placeholder: '예: 감귤, 동문시장, 우도',
  clear: '지우기',
  specialties: '특산물',
  places: '만날 곳',
  events: '축제',
  none: _koNone,
  count: _koCount,
  filters: '거르기',
  inSeason: _koSeason,
  allRegions: '모든 지역',
  allKinds: '모든 장소 종류',
  reset: '거르기 풀기',
  all: '전체',
  noneFiltered: '고른 조건에 맞는 것이 없어요. 거르기를 줄여 보세요.',
  more: _koMore,
  start: '찾을 말을 쓰거나 아래 거르기를 골라 보세요.',
);
String _koNone(String q) => "'$q' 와(과) 맞는 것이 없어요. 다른 말로 찾아 보세요.";
String _koCount(int n) => '$n개 찾음';
String _koSeason(int m) => '$m월 제철';
String _koMore(int n) => '$n개 더 보기';

const _en = SearchText(
  label: 'Search specialties, places and festivals',
  placeholder: 'e.g. tangerine, market, Udo',
  clear: 'Clear',
  specialties: 'Specialties',
  places: 'Places',
  events: 'Festivals',
  none: _enNone,
  count: _enCount,
  filters: 'Filters',
  inSeason: _enSeason,
  allRegions: 'All regions',
  allKinds: 'All place types',
  reset: 'Clear filters',
  all: 'All',
  noneFiltered: 'Nothing matches these filters. Try removing some.',
  more: _enMore,
  start: 'Type a word or pick a filter below.',
);
String _enNone(String q) => "Nothing matches '$q'. Try other words.";
String _enCount(int n) => '$n found';
String _enSeason(int m) => 'In season in ${_enMonths[m - 1]}';
String _enMore(int n) => 'Show $n more';

const _ja = SearchText(
  label: '特産物・スポット・祭りを検索',
  placeholder: '例: みかん、市場、牛島',
  clear: '消す',
  specialties: '特産物',
  places: 'スポット',
  events: '祭り',
  none: _jaNone,
  count: _jaCount,
  filters: '絞り込み',
  inSeason: _jaSeason,
  allRegions: 'すべての地域',
  allKinds: 'すべての種類',
  reset: '絞り込みを解除',
  all: 'すべて',
  noneFiltered: '条件に合うものがありません。絞り込みを減らしてみてください。',
  more: _jaMore,
  start: '言葉を入力するか、下の絞り込みを選んでください。',
);
String _jaNone(String q) => '「$q」に合うものがありません。別の言葉で探してみてください。';
String _jaCount(int n) => '$n件';
String _jaSeason(int m) => '$m月が旬';
String _jaMore(int n) => 'あと$n件を見る';

const _zh = SearchText(
  label: '搜索特产、地点和节庆',
  placeholder: '例如：柑橘、市场、牛岛',
  clear: '清除',
  specialties: '特产',
  places: '地点',
  events: '节庆',
  none: _zhNone,
  count: _zhCount,
  filters: '筛选',
  inSeason: _zhSeason,
  allRegions: '全部地区',
  allKinds: '全部地点类型',
  reset: '清除筛选',
  all: '全部',
  noneFiltered: '没有符合条件的结果，请减少筛选条件。',
  more: _zhMore,
  start: '输入关键词，或选择下方的筛选条件。',
);
String _zhNone(String q) => '没有与"$q"相符的结果，请换个词试试。';
String _zhCount(int n) => '找到 $n 个';
String _zhSeason(int m) => '$m月当季';
String _zhMore(int n) => '再看 $n 个';

SearchText searchTextOf(Lang lang) => switch (lang) {
      Lang.ko => _ko,
      Lang.en => _en,
      Lang.ja => _ja,
      Lang.zh => _zh,
    };
