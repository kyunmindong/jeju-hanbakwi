// 앱 검색: 찾기 · 거르기(제철 달 · 지역 · 장소 종류) · 4개 언어 글, 그리고 머리말 돋보기 → 검색 화면 흐름
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/screens/search_screen.dart';
import 'package:jeju_hanbakwi/screens/specialty_detail_screen.dart';
import 'package:jeju_hanbakwi/search.dart';

import 'support.dart';

void main() {
  final regions = sampleRegions();
  final places = samplePlaces();
  final events = sampleEvents();
  final t = messagesOf(Lang.ko);
  List<String> ids(List<SearchHit> hits) => [for (final h in hits) h.id];
  SearchResult run(String q, [SearchFilters f = const SearchFilters()]) =>
      searchAll(q, regions: regions, places: places, events: events, t: t, filters: f);

  test('검색어도 거르기도 없으면 아무것도 없음', () {
    expect(run('').total, 0);
    expect(run('   ').total, 0);
  });

  test('이름 · 분류 · 지역 이름으로 찾기, 낱말은 모두 맞아야', () {
    expect(ids(run('감귤').specialties), ['tangerine']);
    expect(ids(run('임산물').specialties), ['shiitake']);
    expect(ids(run('남원').events), ['tangerine-festival']);
    expect(ids(run('시장').places), ['dongmun-market']);
    expect(run('감귤 표고').total, 0);
  });

  test('제철 달: 그 달 특산물 · 그 특산물 만날 곳 · 그 달 축제', () {
    final r = run('', const SearchFilters(month: 4));
    // 오메기떡은 사철 제철
    expect(ids(r.specialties), ['omegi', 'shiitake']);
    expect(ids(r.places), containsAll(['dongmun-market', 'forest-museum']));
    expect(ids(r.places), isNot(contains('namwon-cafe')));
    expect(ids(r.events), containsAll(['tangerine-festival', 'forest-day']));
  });

  test('지역: 그 지역 특산물 · 축제, 장소는 그 지역 특산물로 이어서', () {
    final r = run('', const SearchFilters(regionId: 'namwon'));
    expect(ids(r.specialties), ['tangerine']);
    expect(ids(r.places), containsAll(['dongmun-market', 'namwon-cafe']));
    expect(ids(r.events), ['tangerine-festival']);
  });

  test('장소 종류를 고르면 만날 곳만', () {
    final r = run('', const SearchFilters(kind: '카페'));
    expect(r.specialties, isEmpty);
    expect(r.events, isEmpty);
    expect(ids(r.places), ['namwon-cafe']);
  });

  test('copyWith 로 거르기 하나만 풀기', () {
    const f = SearchFilters(month: 4, regionId: 'namwon');
    final g = f.copyWith(month: () => null);
    expect(g.month, isNull);
    expect(g.regionId, 'namwon');
    expect(g.any, isTrue);
    expect(const SearchFilters().any, isFalse);
  });

  test('4개 언어 글', () {
    for (final l in Lang.values) {
      final s = searchTextOf(l);
      expect(s.inSeason(12), isNotEmpty);
      expect(s.more(3), contains('3'));
      expect(s.none('x'), contains('x'));
    }
    expect(searchTextOf(Lang.en).inSeason(12), 'In season in Dec');
  });

  testWidgets('돋보기 → 검색 화면: 찾고, 종류 버튼으로 나눠 보고, 고르면 상세로', (tester) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: FakeApi()));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('search-button')));
    await tester.pumpAndSettle();
    expect(find.byType(SearchScreen), findsOneWidget);
    expect(find.text(searchTextOf(Lang.ko).start), findsOneWidget);

    await tester.enterText(find.byKey(const Key('search-field')), '남원');
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('search-hit-tangerine')), findsOneWidget);
    expect(find.byKey(const Key('search-hit-tangerine-festival')), findsOneWidget);

    // 축제만 보기
    await tester.tap(find.byKey(const Key('search-tab-events')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('search-hit-tangerine')), findsNothing);
    expect(find.byKey(const Key('search-hit-tangerine-festival')), findsOneWidget);

    // 다시 전체 → 특산물 고르면 상세 화면
    await tester.tap(find.byKey(const Key('search-tab-all')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('search-hit-tangerine')));
    await tester.pumpAndSettle();
    expect(find.byType(SpecialtyDetailScreen), findsOneWidget);
  });

  testWidgets('거르기만으로 목록, 맞는 것이 없으면 안내, 거르기 풀기', (tester) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: FakeApi()));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('search-button')));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('search-season')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('search-reset')), findsOneWidget);

    await tester.enterText(find.byKey(const Key('search-field')), '없는말');
    await tester.pumpAndSettle();
    expect(find.text(searchTextOf(Lang.ko).none('없는말')), findsOneWidget);

    await tester.tap(find.byKey(const Key('search-reset')));
    await tester.pumpAndSettle();
    expect(find.text(searchTextOf(Lang.ko).start), findsOneWidget);
  });
}
