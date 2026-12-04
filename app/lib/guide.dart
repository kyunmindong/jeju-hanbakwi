// 특산물 안내 화면에서 쓰는 계산(순수 함수). 화면과 떼어 두어야 화면 없이 테스트할 수 있습니다.
// 웹의 web/src/lib/guide.ts 와 같은 일을 합니다.
import 'i18n.dart';
import 'models/gotgan.dart';

/// 감귤 생산량 자료의 해(공공데이터: 서귀포시 감귤 생산 정보).
const citrusYear = 2022;

/// 지금 달이 제철인지. 일 년 내내 나는 것도 제철로 봅니다.
bool isInSeason(List<int> months, int month) => months.contains(month);

Region? findRegion(List<Region> regions, String? id) {
  for (final r in regions) {
    if (r.id == id) return r;
  }
  return null;
}

/// 특산물 id 로 그 특산물과 속한 지역을 함께 찾습니다. (특산물을 누르면 지도의 지역도 함께 고르려고)
({Region region, Specialty specialty})? findSpecialty(List<Region> regions, String id) {
  for (final region in regions) {
    for (final s in region.specialties) {
      if (s.id == id) return (region: region, specialty: s);
    }
  }
  return null;
}

/// 모든 특산물을 (지역, 특산물) 쌍으로.
List<({Region region, Specialty specialty})> allSpecialties(List<Region> regions) => [
      for (final region in regions)
        for (final specialty in region.specialties) (region: region, specialty: specialty),
    ];

/// 분류별 특산물 개수(처음 나온 차례대로). "과일 3" 처럼 보여 줍니다.
List<({String category, int count})> countByCategory(List<Region> regions) {
  final counts = <String, int>{};
  for (final r in regions) {
    for (final s in r.specialties) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
  }
  return [for (final e in counts.entries) (category: e.key, count: e.value)];
}

/// '모든 특산물' 화면의 묶음. 한 가지뿐인 분류(예: 차 · 축산물 · 전통 음식)는 묶음 하나로 모아,
/// 한 줄짜리 칸이 여럿 생기지 않게 합니다. 데이터의 분류는 그대로이고 보여 주는 묶음만 합칩니다.
/// 모든 분류가 한 가지씩이면(묶을 기준이 없으면) 그대로 둡니다. (웹 categoryGroups 와 같은 규칙)
List<({List<String> categories, int count})> categoryGroups(List<Region> regions) {
  final counts = countByCategory(regions);
  final singles = counts.where((c) => c.count == 1).toList();
  if (singles.length < 2 || singles.length == counts.length) {
    return [for (final c in counts) (categories: [c.category], count: c.count)];
  }
  return [
    for (final c in counts.where((c) => c.count > 1)) (categories: [c.category], count: c.count),
    (categories: [for (final c in singles) c.category], count: singles.length),
  ];
}

/// 이번 달이 제철인 특산물 (일 년 내내 나는 것은 빼서 '제철'의 의미를 살립니다)
List<({Region region, Specialty specialty})> inSeason(List<Region> regions, int month) => [
      for (final x in allSpecialties(regions))
        if (x.specialty.seasonMonths.length < 12 && x.specialty.seasonMonths.contains(month)) x,
    ];

Place? findPlace(List<Place> places, String? id) {
  for (final p in places) {
    if (p.id == id) return p;
  }
  return null;
}

/// 상세 ② "왜 거기서": 이 특산물을 이름으로 말하는 환경 글(linked)과 지역의 나머지 글(others). (웹 environmentFor 와 같음)
({List<RegionEnvironment> linked, List<RegionEnvironment> others}) environmentFor(Region region, String specialtyId) {
  final linked = region.environment.where((e) => e.specialties.contains(specialtyId)).toList();
  return (linked: linked, others: region.environment.where((e) => !linked.contains(e)).toList());
}

/// 이 특산물을 만날 수 있는 곳들
List<Place> placesFor(List<Place> places, String specialtyId) =>
    places.where((p) => p.specialtyIds.contains(specialtyId)).toList();

/// 그린 지도에서 한라산(가운데 원)으로 보는 거리. 해안까지를 1 로 봅니다. (웹 guide.ts 와 같은 값)
const double hallaReach = 0.35;

/// 장소가 그린 지도에서 이 지역 구역 안에 있는지 (각도 구역, 한라산은 가운데 원)
bool placeInRegion(Place place, Region region) {
  final (deg, dist) = place.at;
  final angles = region.angles;
  if (angles == null) return dist < hallaReach;
  if (dist < hallaReach) return false;
  final (from, to) = angles;
  final d = ((deg % 360) + 360) % 360;
  return from < to ? d >= from && d < to : d >= from || d < to; // 345 → 25 처럼 동쪽(0도)을 지나는 구역
}

/// 이 지역 안에 있으면서 이 지역 특산물을 하나라도 만날 수 있는 곳들 (지역을 고르면 지도에서 함께 크게 표시).
/// 다른 지역에 있는 곳은 빼서, 지역 경계가 잘못된 것처럼 보이지 않게 합니다.
List<Place> placesForRegion(List<Place> places, Region region) {
  final ids = {for (final s in region.specialties) s.id};
  return places.where((p) => placeInRegion(p, region) && p.specialtyIds.any(ids.contains)).toList();
}

/// 종류로 거르기. null 이면 전부
List<Place> placesOfKind(List<Place> places, String? kind) =>
    kind == null ? places : places.where((p) => p.kind == kind).toList();

/// 특산물 id → 이름 (장소 목록에 "오메기떡 · 감귤" 처럼 적을 때). 모르는 id 는 그대로.
String specialtyName(List<Region> regions, String id) => findSpecialty(regions, id)?.specialty.name ?? id;

// ── 공공데이터로 본 지역 ──

class RegionFact {
  const RegionFact({required this.label, required this.value, this.note, required this.source});
  final String label;
  final String value;
  final String? note;

  /// 그 숫자 하나의 기준 · 단위 · 출처. 여러 자료를 한 줄에 몰아 적지 않고 숫자 옆에 둡니다.
  final String source;
}

/// 지역의 공공데이터 숫자를 "라벨 · 값" 줄로 바꿉니다. 자료에 없는 지역(한라산 등)은 빈 목록.
List<RegionFact> regionFacts(Region region, FactsText t) => [
      if (region.citrusTons != null)
        RegionFact(label: t.citrusLabel(citrusYear), value: t.tons(region.citrusTons!), note: t.citrusNote, source: t.citrusSource(citrusYear)),
      if (region.facilities != null && region.facilities! > 0)
        RegionFact(label: t.facilitiesLabel, value: t.facilitiesValue(region.facilities!), note: t.facilitiesNote, source: t.facilitiesSource),
    ];
