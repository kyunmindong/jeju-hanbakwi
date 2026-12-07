// 제주 곳간 서버(docs/api.md 의 "제주 곳간")가 주는 데이터 모양.
// 서버는 snake_case(season_months)로 주고, 앱은 camelCase(seasonMonths)로 씁니다.
// 이름 바꾸기를 fromJson 에 모아 두어 서버 없이 테스트합니다(test/models_test.dart).

/// 특산물 분류. 서버는 언제나 한국어 값(과일 · 채소 …)으로 주고, 화면은 언어에 맞게 바꿔 보여 줍니다(i18n.dart).
const categories = ['과일', '채소', '곡물', '수산물', '축산물', '임산물', '차', '전통 음식'];

/// 만날 수 있는 곳의 종류. 범례·거르기 순서이기도 합니다.
const placeKinds = ['시장', '식당', '카페', '체험·전시'];

/// 갈 수 있는 방법. 서버는 한국어 값으로 주고 화면이 언어에 맞게 그림·이름을 붙입니다.
const travelModes = ['버스', '도보', '배', '차'];

/// 특산물이 잘 자라는 까닭의 종류.
const envFactors = ['바람', '흙', '바다', '지형', '햇볕', '물'];

List<int> _ints(Object? v) => [for (final e in (v as List? ?? const [])) (e as num).toInt()];

List<String> _strings(Object? v) => [for (final e in (v as List? ?? const [])) e.toString()];

/// 몸에 좋은 성분 하나와 그 성분이 하는 일.
class Nutrient {
  const Nutrient({required this.name, required this.effect});
  final String name;
  final String effect;

  factory Nutrient.fromJson(Map<String, dynamic> j) =>
      Nutrient(name: j['name'] as String? ?? '', effect: j['effect'] as String? ?? '');
}

List<Nutrient> _nutrients(Object? v) =>
    [for (final e in (v as List? ?? const [])) Nutrient.fromJson(e as Map<String, dynamic>)];

/// 특산물로 만든 특산품(음식·음료·말린 것 등).
class MadeProduct {
  const MadeProduct({
    required this.id,
    required this.name,
    required this.description,
    required this.history,
    required this.nutrients,
  });
  final String id;
  final String name;
  final String description; // 무엇으로 어떻게 만드는지
  final String history; // 제주의 생활·역사와의 관련
  final List<Nutrient> nutrients;

  factory MadeProduct.fromJson(Map<String, dynamic> j) => MadeProduct(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        description: j['description'] as String? ?? '',
        history: j['history'] as String? ?? '',
        nutrients: _nutrients(j['nutrients']),
      );
}

/// 체험 프로그램. 가격은 1인 참고 비용(원).
class Experience {
  const Experience({
    required this.name,
    required this.price,
    required this.duration,
    required this.description,
    this.checkedOn,
    this.sourceUrl = '',
  });
  final String name;
  final int price;
  final String duration;
  final String description;
  final String? checkedOn; // 자료 기준일 YYYY-MM-DD (010 전 서버는 null)
  final String sourceUrl; // 확인한 곳 (없으면 '')

  factory Experience.fromJson(Map<String, dynamic> j) => Experience(
        name: j['name'] as String? ?? '',
        price: (j['price'] as num? ?? 0).toInt(),
        duration: j['duration'] as String? ?? '',
        description: j['description'] as String? ?? '',
        checkedOn: j['checked_on'] as String?,
        sourceUrl: j['source_url'] as String? ?? '',
      );
}

class Specialty {
  const Specialty({
    required this.id,
    required this.name,
    required this.category,
    required this.feel,
    required this.seasonMonths,
    required this.story,
    required this.history,
    required this.nutrients,
    required this.products,
    required this.experiences,
  });
  final String id;
  final String name;
  final String category;
  final List<String> feel; // 맛과 느낌 낱말 (사진 위에 겹쳐 보여 줌)
  final List<int> seasonMonths; // 제철 달 1~12
  final String story;
  final String history;
  final List<Nutrient> nutrients;
  final List<MadeProduct> products;
  final List<Experience> experiences;

  factory Specialty.fromJson(Map<String, dynamic> j) => Specialty(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        category: j['category'] as String? ?? '',
        feel: _strings(j['feel']),
        seasonMonths: [for (final m in (j['season_months'] as List? ?? const [])) (m as num).toInt()],
        story: j['story'] as String? ?? '',
        history: j['history'] as String? ?? '',
        nutrients: _nutrients(j['nutrients']),
        products: [for (final p in (j['products'] as List? ?? const [])) MadeProduct.fromJson(p as Map<String, dynamic>)],
        experiences: [
          for (final e in (j['experiences'] as List? ?? const [])) Experience.fromJson(e as Map<String, dynamic>),
        ],
      );
}

/// 특산물이 이 지역에서 잘 자라거나 잡히는 까닭 하나. [factor] 는 [envFactors] 중 하나.
class RegionEnvironment {
  const RegionEnvironment({required this.factor, required this.text, this.specialties = const []});
  final String factor;
  final String text;

  /// 설명 글이 이름으로 직접 말하는 특산물 id. 퀴즈의 "환경 맞히기"가 씁니다. 옛 서버는 주지 않아 빈 목록.
  final List<String> specialties;

  factory RegionEnvironment.fromJson(Map<String, dynamic> j) => RegionEnvironment(
        factor: j['factor'] as String? ?? '',
        text: j['text'] as String? ?? '',
        specialties: [for (final id in j['specialties'] as List? ?? const []) id as String],
      );
}

/// 해녀 · 오일장처럼 지역 생활과 이어지는 이야기.
class RegionStory {
  const RegionStory({required this.title, required this.text});
  final String title;
  final String text;

  factory RegionStory.fromJson(Map<String, dynamic> j) =>
      RegionStory(title: j['title'] as String? ?? '', text: j['text'] as String? ?? '');
}

/// 지역 하나. [angles] 는 그린 지도 위 구역의 [시작, 끝] 각도(0 = 동쪽, 90 = 남쪽), 한라산처럼 가운데 원이면 null.
class Region {
  const Region({
    required this.id,
    required this.name,
    required this.city,
    required this.summary,
    required this.angles,
    required this.specialties,
    this.citrusTons,
    this.citrusFarms,
    this.facilities,
    this.environment = const [],
    this.stories = const [],
  });
  final String id;
  final String name;
  final String city;
  final String summary;
  final (double, double)? angles;
  final List<Specialty> specialties;

  // 공공데이터 숫자. 자료가 없는 지역은 null.
  final int? citrusTons;
  final int? citrusFarms;
  final int? facilities;

  // 새로 더한 칸: 옛 서버는 주지 않을 수 있어 빈 목록이 기본입니다.
  final List<RegionEnvironment> environment;
  final List<RegionStory> stories;

  factory Region.fromJson(Map<String, dynamic> j) {
    final a = j['angles'] as List?;
    return Region(
      id: j['id'] as String,
      name: j['name'] as String? ?? '',
      city: j['city'] as String? ?? '',
      summary: j['summary'] as String? ?? '',
      // 각도는 [시작, 끝] 두 개만 뜻이 있습니다. 모양이 다르면 가운데 원(한라산)처럼 그립니다.
      angles: (a != null && a.length == 2) ? ((a[0] as num).toDouble(), (a[1] as num).toDouble()) : null,
      specialties: [
        for (final s in (j['specialties'] as List? ?? const [])) Specialty.fromJson(s as Map<String, dynamic>),
      ],
      citrusTons: (j['citrus_tons'] as num?)?.toInt(),
      citrusFarms: (j['citrus_farms'] as num?)?.toInt(),
      facilities: (j['facilities'] as num?)?.toInt(),
      environment: [
        for (final e in (j['environment'] as List? ?? const [])) RegionEnvironment.fromJson(e as Map<String, dynamic>),
      ],
      stories: [for (final s in (j['stories'] as List? ?? const [])) RegionStory.fromJson(s as Map<String, dynamic>)],
    );
  }
}

/// 특산물을 만날 수 있는 곳. [at] 은 그린 지도 위 대략적인 자리 (각도, 해안까지를 1 로 본 거리).
/// 가는 길([modes] ~ [marketDays])은 옛 서버가 주지 않을 수 있어 빈 값이 기본입니다.
class Place {
  const Place({
    required this.id,
    required this.name,
    required this.kind,
    required this.area,
    required this.description,
    required this.specialtyIds,
    required this.at,
    this.modes = const [],
    this.carFree = false,
    this.howToGet = '',
    this.walkTip = '',
    this.olle = const [],
    this.marketDays = const [],
    this.mapUrl = '',
    this.checkedOn,
    this.sourceUrl = '',
  });
  final String id;
  final String name;
  final String kind;
  final String area;
  final String description;
  final List<String> specialtyIds;
  final (double, double) at;

  final List<String> modes; // 버스 · 도보 · 배 · 차
  final bool carFree; // 차 없이 다녀오기 쉬운가
  final String howToGet;
  final String walkTip; // 걸어서 이어 가기 좋은 길·곳
  final List<String> olle; // 제주올레 코스 번호
  final List<int> marketDays; // 오일장 날의 끝자리 (예: [2, 7])
  final String mapUrl; // 카카오맵에서 이 장소를 찾는 링크. 없으면 '' (버튼을 숨김)
  final String? checkedOn; // 자료 기준일 YYYY-MM-DD (010 전 서버는 null)
  final String sourceUrl; // 정보를 확인한 곳 (없으면 '')

  factory Place.fromJson(Map<String, dynamic> j) {
    final at = j['at'] as List? ?? const [0, 0];
    return Place(
      id: j['id'] as String,
      name: j['name'] as String? ?? '',
      kind: j['kind'] as String? ?? '',
      area: j['area'] as String? ?? '',
      description: j['description'] as String? ?? '',
      specialtyIds: _strings(j['specialty_ids']),
      at: ((at[0] as num).toDouble(), (at[1] as num).toDouble()),
      modes: _strings(j['modes']),
      carFree: j['car_free'] as bool? ?? false,
      howToGet: j['how_to_get'] as String? ?? '',
      walkTip: j['walk_tip'] as String? ?? '',
      olle: _strings(j['olle']),
      marketDays: _ints(j['market_days']),
      mapUrl: j['map_url'] as String? ?? '',
      checkedOn: j['checked_on'] as String?,
      sourceUrl: j['source_url'] as String? ?? '',
    );
  }
}

/// 특산물 축제 하나(docs/api.md 의 Event). 날짜는 해마다 바뀌어, 확인한 최근 회차와 확인한 날을 함께 둡니다.
class FestivalEvent {
  const FestivalEvent({
    required this.id,
    required this.name,
    required this.months,
    required this.regionId,
    required this.placeId,
    required this.venue,
    required this.summary,
    required this.specialtyIds,
    required this.hasExperience,
    required this.experience,
    required this.schedule,
    required this.lastStart,
    required this.lastEnd,
    required this.officialUrl,
    required this.sourceUrl,
    required this.checkedOn,
  });
  final String id;
  final String name;
  final List<int> months; // 보통 열리는 달
  final String regionId;
  final String? placeId;
  final String venue;
  final String summary;
  final List<String> specialtyIds;
  final bool hasExperience;
  final String experience;
  final String schedule; // 해마다 열리는 때 (글)
  final DateTime? lastStart; // 확인한 가장 최근 회차
  final DateTime? lastEnd;
  final String officialUrl;
  final String sourceUrl; // 날짜를 확인한 기사·안내
  final String checkedOn; // 'YYYY-MM-DD' 그대로 보여 줍니다

  factory FestivalEvent.fromJson(Map<String, dynamic> j) => FestivalEvent(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        months: _ints(j['months']),
        regionId: j['region_id'] as String? ?? '',
        placeId: j['place_id'] as String?,
        venue: j['venue'] as String? ?? '',
        summary: j['summary'] as String? ?? '',
        specialtyIds: _strings(j['specialty_ids']),
        hasExperience: j['has_experience'] as bool? ?? false,
        experience: j['experience'] as String? ?? '',
        schedule: j['schedule'] as String? ?? '',
        lastStart: parseDay(j['last_start'] as String?),
        lastEnd: parseDay(j['last_end'] as String?),
        officialUrl: j['official_url'] as String? ?? '',
        sourceUrl: j['source_url'] as String? ?? '',
        checkedOn: j['checked_on'] as String? ?? '',
      );
}

/// 'YYYY-MM-DD' 를 그날의 DateTime 으로. 모양이 틀리면 null. (시간대 때문에 하루 밀리지 않게 직접 나눕니다)
DateTime? parseDay(String? value) {
  final m = value == null ? null : RegExp(r'^(\d{4})-(\d{2})-(\d{2})$').firstMatch(value);
  if (m == null) return null;
  return DateTime(int.parse(m[1]!), int.parse(m[2]!), int.parse(m[3]!));
}

/// 특산물 안내 화면에 필요한 것 한 묶음: 지역(+특산물·공공데이터)과 만날 수 있는 곳.
class GuideData {
  const GuideData({required this.regions, required this.places});
  final List<Region> regions;
  final List<Place> places;

  static const empty = GuideData(regions: [], places: []);
}
