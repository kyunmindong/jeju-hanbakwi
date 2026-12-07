// 지도 단계 안내: 지금 단계 · 추천 시작점 · 4개 언어 글
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/map_steps.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';

Map<String, dynamic> _sp(String id, List<int> months) =>
    {'id': id, 'region_id': 'gujwa', 'name': id.toUpperCase(), 'category': '채소', 'season_months': months};

Region _region(List<Map<String, dynamic>> specialties) =>
    Region.fromJson({'id': 'gujwa', 'name': '구좌', 'city': '제주시', 'summary': '', 'angles': null, 'specialties': specialties});

void main() {
  final regions = [_region([])];
  final withSp = [
    _region([_sp('carrot', [12, 1, 2]), _sp('omegi', List.generate(12, (i) => i + 1))]),
  ];

  test('고른 것에 따라 지금 단계', () {
    expect(currentMapStep(null, null), 1);
    expect(currentMapStep('gujwa', null), 2);
    expect(currentMapStep('gujwa', 'carrot'), 3);
  });

  test('추천 시작점: 이번 달 제철(사철 빼고), 없으면 첫 특산물, 지역이 없으면 null', () {
    expect(suggestStart(withSp, 12)?.specialtyId, 'carrot');
    expect(suggestStart(withSp, 6)?.specialtyId, 'carrot');
    expect(suggestStart(regions, 6), isNull);
  });

  test('4개 언어 모두 단계 넷 · 도움말 셋', () {
    for (final l in Lang.values) {
      final s = mapStepsOf(l);
      expect(s.steps, hasLength(4));
      expect(s.hints, hasLength(3));
      expect(s.start('x'), contains('x'));
    }
  });
}
