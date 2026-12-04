import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/jeju_map.dart';
import 'package:jeju_hanbakwi/widgets/jeju_map_view.dart';

import 'support.dart';

/// 그린 지도의 모양 계산(jeju_map.dart). 웹의 jejuMap.test.ts 와 같은 결과여야 웹과 앱의 지도가 같아집니다.
void main() {
  double dist(Pt a, Pt b) => math.sqrt(math.pow(a.$1 - b.$1, 2) + math.pow(a.$2 - b.$2, 2));

  test('mapPoint: 배율 0 이면 가운데, 동쪽은 오른쪽 · 서쪽은 왼쪽 · 남쪽은 아래', () {
    expect(mapPoint(90, 0), (392.0, 192.0));
    expect(mapPoint(0).$1, greaterThan(392));
    expect(mapPoint(180).$1, lessThan(392));
    expect(mapPoint(90).$2, greaterThan(192));
  });

  test('섬 둘레의 점은 그림 안에 들어온다', () {
    for (var deg = 0; deg < 360; deg += 10) {
      final (x, y) = mapPoint(deg.toDouble(), 1.05);
      expect(x, inInclusiveRange(0, mapWidth));
      expect(y, inInclusiveRange(0, mapHeight));
    }
  });

  test('동쪽(0도)을 지나는 구역도 거꾸로 돌지 않고 그려진다', () {
    expect(wedgeOutline((345, 25)).length, lessThan(80));
    expect(wedgeOutline((0, 30)).first, (392.0, 192.0));
  });

  test('이웃한 두 구역이 같은 경계선을 쓴다 (385도 = 25도)', () {
    final a = borderLine(385);
    final b = borderLine(25);
    expect(a.length, b.length);
    for (var i = 0; i < a.length; i++) {
      expect(dist(a[i], b[i]), lessThan(0.2));
    }
  });

  test('지역 이름 줄 나누기 (웹과 같은 결과)', () {
    // 레코드 안의 목록은 == 로 비교되지 않아서 줄과 크기를 나눠 봅니다.
    void lines(({List<String> lines, bool small}) got, List<String> want, bool small) {
      expect(got.lines, want);
      expect(got.small, small);
    }

    lines(mapLabelLines('안덕'), ['안덕'], false);
    lines(mapLabelLines('서귀포 시내·중문', 6), ['서귀포 시내', '중문'], false);
    lines(mapLabelLines('Seogwipo Downtown·Jungmun'), ['Seogwipo', 'Downtown', 'Jungmun'], true);
    expect(labelMaxLength((80, 105)), 6);
    expect(labelMaxLength((240, 290)), 10);
    expect(mapSubLabel(['모슬포 방어', '대정 마늘', '청보리']), '모슬포 방어 · 대정 마늘 · 청보리');
    expect(mapSubLabel(['Hallabong·Cheonhyehyang', 'Silver Hairtail']), isNull);
    expect(mapSubLabel(['Gujwa Carrots', 'Abalone', 'Turban Shell']), 'Gujwa Carrots +2');
    expect(mapLabelLines('Jeju City Center').lines, ['Jeju City', 'Center']);
  });

  test('regionAt: 누른 자리의 지역 (한라산이 가운데 위, 바다는 null)', () {
    final regions = sampleRegions();
    expect(regionAt(regions, labelPoint(null)), 'halla');
    expect(regionAt(regions, labelPoint((240, 290))), 'jeju-city');
    expect(regionAt(regions, labelPoint((80, 105))), 'namwon');
    expect(regionAt(regions, (5, 5)), isNull); // 왼쪽 위 바다
  });

  test('우도 · 우도 핀과 섬 둘레의 핀이 지도 안쪽 테두리선(가장자리 10) 안에 들어온다', () {
    expect(udoCenter.$1 + udoRadius, lessThan(800 - 10));
    expect(mapPoint(352, 1.1).$1 + 10, lessThan(800 - 10)); // 우도 항구 카페 핀(반지름 10)
    for (var deg = 0; deg < 360; deg += 10) {
      final (x, _) = mapPoint(deg.toDouble(), 1);
      expect(x - 10, greaterThan(10), reason: '$deg');
      expect(x + 10, lessThan(800 - 10), reason: '$deg');
    }
  });

  test('pointInPolygon: 네모 안과 밖', () {
    const square = <Pt>[(0, 0), (10, 0), (10, 10), (0, 10)];
    expect(pointInPolygon((5, 5), square), isTrue);
    expect(pointInPolygon((15, 5), square), isFalse);
  });
}
