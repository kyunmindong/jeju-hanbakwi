import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/guide.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';

import 'support.dart';

/// 화면 없이 계산(guide.dart)만 시험합니다. 웹의 guide.test.ts 와 같은 규칙입니다.
void main() {
  final regions = sampleRegions();
  final places = samplePlaces();

  test('findSpecialty: 특산물과 속한 지역을 함께 찾는다', () {
    final hit = findSpecialty(regions, 'tangerine');
    expect(hit?.region.id, 'namwon');
    expect(hit?.specialty.name, '노지 감귤');
    expect(findSpecialty(regions, 'nope'), isNull);
  });

  test('inSeason: 이번 달 제철만, 일 년 내내 나는 것(오메기떡)은 뺀다', () {
    expect(inSeason(regions, 12).map((x) => x.specialty.id), ['tangerine']);
    expect(inSeason(regions, 4).map((x) => x.specialty.id), ['shiitake']);
    expect(inSeason(regions, 7), isEmpty);
  });

  test('categoryGroups: 한 가지뿐인 분류는 맨 뒤 묶음 하나로, 모두 한 가지씩이면 그대로', () {
    // 테스트 자료는 세 분류가 모두 한 가지씩이라 합치지 않음
    expect(categoryGroups(regions).map((g) => g.categories.length), [1, 1, 1]);
    final more = [
      ...regions,
      Region.fromJson({
        'id': 'extra', 'name': '더', 'city': '', 'summary': '', 'angles': [0, 10],
        'specialties': [specialtyJson(id: 'a', name: 'A', category: '과일', months: [1])],
      }),
    ];
    final groups = categoryGroups(more);
    expect(groups.first.categories, ['과일']);
    expect(groups.first.count, 2);
    expect(groups.last.categories, ['전통 음식', '임산물']);
    expect(groups.last.count, 2);
  });

  test('countByCategory: 처음 나온 차례대로 분류별 개수', () {
    expect(countByCategory(regions).map((c) => '${c.category} ${c.count}'), ['전통 음식 1', '과일 1', '임산물 1']);
  });

  test('placesFor / placesForRegion: 특산물 · 지역으로 장소 찾기', () {
    expect(placesFor(places, 'tangerine').map((p) => p.id), ['dongmun-market', 'namwon-cafe']);
    expect(placesForRegion(places, regions[2]).map((p) => p.id), ['forest-museum']);
  });

  test('placesForRegion: 다른 지역에 있는 곳은 특산물이 같아도 빼고, 장소마다 한 지역에만 속한다', () {
    // 남원 감귤을 파는 동문시장(제주시내 자리)은 남원을 골라도 켜지지 않음
    expect(placesForRegion(places, regions[1]).map((p) => p.id), ['namwon-cafe']);
    for (final p in places) {
      expect(regions.where((r) => placeInRegion(p, r)).length, 1, reason: p.id);
    }
  });

  test('placesOfKind: null 이면 전부, 아니면 그 종류만', () {
    expect(placesOfKind(places, null).length, 3);
    expect(placesOfKind(places, '카페').single.id, 'namwon-cafe');
  });

  test('regionFacts: 공공데이터가 있는 지역만, 그 언어로', () {
    final ko = regionFacts(regions[1], messagesOf(Lang.ko).facts);
    expect(ko.map((f) => f.value), ['127,474톤', '14곳']);
    expect(ko.first.label, '2022년 감귤 생산량');
    expect(regionFacts(regions[1], messagesOf(Lang.en).facts).first.value, '127,474 t');
    // 감귤 자료가 없는 제주시내는 가공시설만, 한라산은 아무것도
    expect(regionFacts(regions[0], messagesOf(Lang.ko).facts).map((f) => f.value), ['64곳']);
    expect(regionFacts(regions[2], messagesOf(Lang.ko).facts), isEmpty);
  });

  test('regionFacts: 숫자마다 자기 기준 · 단위 · 출처만 (가공시설에 감귤 자료를 섞지 않음)', () {
    final ko = regionFacts(regions[1], messagesOf(Lang.ko).facts);
    expect(ko.first.source, contains('기준 연도 2022년'));
    expect(ko.first.source, contains('서귀포시 감귤 생산 정보'));
    expect(ko.last.source, contains('기준일 2022-11-03'));
    expect(ko.last.source, isNot(contains('감귤')));
    final city = regionFacts(regions[0], messagesOf(Lang.ko).facts);
    expect(city.single.source, contains('농산물가공시설 현황'));
  });

  test('specialtyName: 모르는 id 는 그대로', () {
    expect(specialtyName(regions, 'omegi'), '오메기떡');
    expect(specialtyName(regions, 'nope'), 'nope');
  });

  test('environmentFor: 이 특산물을 직접 말하는 환경 글을 먼저, 나머지는 따로 (웹과 같음)', () {
    const region = Region(
      id: 'r',
      name: 'r',
      city: 'c',
      summary: '',
      angles: null,
      environment: [
        RegionEnvironment(factor: '흙', text: 'a', specialties: ['carrot']),
        RegionEnvironment(factor: '바람', text: 'b'),
      ],
      specialties: [],
    );
    final env = environmentFor(region, 'carrot');
    expect(env.linked.map((e) => e.text), ['a']);
    expect(env.others.map((e) => e.text), ['b']);
    expect(environmentFor(region, 'none').linked, isEmpty);
  });
}
