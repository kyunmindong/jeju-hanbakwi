import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/controllers/guide_controller.dart';
import 'package:jeju_hanbakwi/i18n.dart';

import 'support.dart';

/// 특산물 안내 상태(GuideController)를 화면 없이 시험합니다. 웹의 useGuide 와 같은 규칙입니다.
void main() {
  test('load: 처음은 불러오는 중, 받으면 ready 와 지역·장소', () async {
    final c = GuideController(api: FakeApi());
    expect(c.status, LoadStatus.loading);
    await c.load();
    expect(c.status, LoadStatus.ready);
    expect(c.regions.length, 3);
    expect(c.places.length, 3);
  });

  test('서버가 꺼져 있으면 error, 다시 시도해서 되면 ready', () async {
    final api = FakeApi(fail: true);
    final c = GuideController(api: api);
    await c.load();
    expect(c.status, LoadStatus.error);
    api.fail = false;
    await c.load();
    expect(c.status, LoadStatus.ready);
  });

  test('지역 고르기: 같은 지역을 다시 누르면 해제, 지역을 바꾸면 특산물·장소는 닫힘', () async {
    final c = GuideController(api: FakeApi());
    await c.load();
    c.selectRegion('namwon');
    expect(c.region?.id, 'namwon');
    expect(c.highlightedPlaceIds, {'namwon-cafe'}); // 남원 감귤을 파는 동문시장은 제주시내에 있어 켜지지 않음
    expect(c.facts.length, 2);

    c.selectSpecialty('tangerine');
    c.selectPlace('namwon-cafe');
    c.selectRegion('halla');
    expect(c.specialty, isNull);
    expect(c.place, isNull);

    c.selectRegion('halla');
    expect(c.region, isNull);
    expect(c.highlightedPlaceIds, isEmpty);
  });

  test('특산물을 고르면 그 지역도 함께 골라지고, 그 특산물의 장소만 크게', () async {
    final c = GuideController(api: FakeApi());
    await c.load();
    c.selectSpecialty('omegi');
    expect(c.region?.id, 'jeju-city');
    expect(c.highlightedPlaceIds, {'dongmun-market'});
    c.closeSpecialty();
    expect(c.specialty, isNull);
    expect(c.region?.id, 'jeju-city');
  });

  test('장소: selectPlace 는 다시 누르면 닫고, showPlace 는 늘 연다', () async {
    final c = GuideController(api: FakeApi());
    await c.load();
    c.selectPlace('namwon-cafe');
    c.selectPlace('namwon-cafe');
    expect(c.place, isNull);
    c.showPlace('namwon-cafe');
    c.showPlace('namwon-cafe');
    expect(c.place?.id, 'namwon-cafe');
  });

  test('범례 거르기: 같은 종류를 다시 누르면 전부', () {
    final c = GuideController(api: FakeApi());
    c.toggleKind('카페');
    expect(c.kind, '카페');
    c.toggleKind('카페');
    expect(c.kind, isNull);
  });

  test('언어를 바꾸면 그 언어로 다시 부르고, 고른 지역·특산물은 남는다', () async {
    final api = FakeApi();
    final c = GuideController(api: api);
    await c.load();
    c.selectSpecialty('omegi');

    await c.setLang(Lang.en);

    expect(api.calls, [Lang.ko, Lang.en]);
    expect(c.t.nav.map, 'Map');
    expect(c.specialty?.name, '오메기떡 (en)');
    expect(c.region?.id, 'jeju-city');
  });

  test('언어를 빠르게 바꾸면 늦게 온 앞 요청이 새 데이터를 덮지 않는다', () async {
    final api = FakeApi()..hold = Completer<void>();
    final c = GuideController(api: api);
    final first = c.load(); // ko — 멈춰 있음
    final hold = api.hold!;
    api.hold = null;
    await c.setLang(Lang.ja); // ja — 바로 옴
    hold.complete(); // 이제서야 ko 가 옴
    await first;
    expect(c.regions.first.name, '제주시내 (ja)');
  });

  test('제철 기준 달은 넣어 준 달을 쓴다(테스트용)', () {
    expect(GuideController(api: FakeApi(), month: 4).month, 4);
    // 기준 날만 주면 그 날의 달이 제철 기준 달
    expect(GuideController(api: FakeApi(), today: DateTime(2026, 12, 2)).month, 12);
  });

  test('차 없이 거르기: 켰다 끄기', () {
    final c = GuideController(api: FakeApi());
    expect(c.carFreeOnly, isFalse);
    c.toggleCarFree();
    expect(c.carFreeOnly, isTrue);
    c.toggleCarFree();
    expect(c.carFreeOnly, isFalse);
  });

  test('축제의 "지도에서 보기": 지역과 장소를 열고, 다시 눌러도 닫히지 않음 · 고른 특산물은 닫힘', () async {
    final c = GuideController(api: FakeApi());
    await c.load();
    c.selectSpecialty('omegi');
    c.showOnMap('namwon', 'namwon-cafe');
    expect(c.region?.id, 'namwon');
    expect(c.place?.id, 'namwon-cafe');
    expect(c.specialty, isNull);
    c.showOnMap('namwon', 'namwon-cafe');
    expect(c.region?.id, 'namwon');
    c.showOnMap('halla', null); // 장소 없는 축제는 지역만
    expect(c.region?.id, 'halla');
    expect(c.place, isNull);
  });

  test('학습 안내자 동작: 없는 지역 · 장소 · 종류는 무시, 제철 달 바꾸기와 이번 달로 돌아가기', () async {
    final c = GuideController(api: FakeApi(), month: 12);
    await c.load();
    c.applyGuideAction(const SelectRegion('nowhere'));
    c.applyGuideAction(const OpenPlace('nowhere'));
    expect(c.region, isNull);
    expect(c.place, isNull);
    c.applyGuideAction(const SelectRegion('namwon'));
    c.applyGuideAction(const SelectRegion('namwon')); // 다시 와도 풀리지 않음
    expect(c.region?.id, 'namwon');
    c.applyGuideAction(const OpenPlace('namwon-cafe'));
    expect(c.place?.id, 'namwon-cafe');
    c.applyGuideAction(const FilterPlaces('우주정거장', true));
    expect(c.kind, isNull);
    expect(c.carFreeOnly, isTrue);
    c.applyGuideAction(const ShowSeason(4));
    expect(c.seasonMonth, 4);
    c.resetSeason();
    expect(c.seasonMonth, 12);
  });
}
