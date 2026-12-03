import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';
import 'package:jeju_hanbakwi/quiz.dart';

import 'support.dart';

List<Map<String, String>> _n(List<String> names) => [for (final n in names) {'name': n, 'effect': '$n 이 하는 일'}];

/// 퀴즈를 넉넉히 만들 수 있는 작은 데이터 (실제 데이터와 같은 모양):
/// 지역 5곳, 특산물 6가지(하나는 일 년 내내), 환경 글이 이름으로 말하는 특산물은 specialties 로 이어 둡니다.
List<Region> quizRegions() {
  Map<String, dynamic> region(String id, List<Map<String, dynamic>> env, List<Map<String, dynamic>> specialties) =>
      {'id': id, 'name': '$id 지역', 'city': '제주시', 'summary': '', 'angles': [0, 30], 'environment': env, 'specialties': specialties};
  return [
    for (final j in [
      region('jeju-city', [
        {'factor': '물', 'text': '논이 드물어 조로 떡을 빚었어요.'},
      ], [
        specialtyJson(id: 'omegi', name: '오메기떡', category: '전통 음식', months: [for (var m = 1; m <= 12; m++) m], nutrients: _n(['식이섬유 (차조)'])),
      ]),
      region('namwon', [
        {'factor': '햇볕', 'text': '해가 오래 들어 귤이 달게 익어요.', 'specialties': ['tangerine']},
        {'factor': '바람', 'text': '방풍림이 귤밭을 지켜요.', 'specialties': ['tangerine']},
      ], [
        specialtyJson(id: 'tangerine', name: '노지 감귤', months: [11, 12, 1], nutrients: _n(['헤스페리딘', '비타민 C'])),
      ]),
      region('andeok', [
        {'factor': '흙', 'text': '차나무는 산성 흙을 좋아해요.', 'specialties': ['green-tea']},
        {'factor': '물', 'text': '안개가 잦아 찻잎이 부드러워요.', 'specialties': ['green-tea']},
        {'factor': '지형', 'text': '곶자왈 숲이 이어져요.'},
      ], [
        specialtyJson(id: 'green-tea', name: '녹차', category: '차', months: [4, 5], nutrients: _n(['카테킨', '테아닌'])),
      ]),
      region('halla', [
        {'factor': '물', 'text': '습기가 많아 표고버섯이 잘 자라요.', 'specialties': ['shiitake']},
      ], [
        specialtyJson(id: 'shiitake', name: '표고버섯', category: '임산물', months: [3, 4, 10, 11], nutrients: _n(['에르고스테롤', '구아닐산'])),
      ]),
      region('daejeong', [
        {'factor': '햇볕', 'text': '겨울이 따뜻해 마늘과 보리가 겨울을 나요.', 'specialties': ['garlic', 'barley']},
        {'factor': '바람', 'text': '바람이 아주 세요.'},
      ], [
        specialtyJson(id: 'garlic', name: '대정 마늘', category: '채소', months: [5, 6], nutrients: _n(['알리신'])),
        specialtyJson(id: 'barley', name: '청보리', category: '곡물', months: [5, 6], nutrients: _n(['베타글루칸'])),
      ]),
    ])
      Region.fromJson(j),
  ];
}

void main() {
  final regions = quizRegions();
  final all = [for (final r in regions) ...r.specialties];
  Specialty byId(String id) => all.firstWhere((s) => s.id == id);
  Region regionOf(String id) => regions.firstWhere((r) => r.specialties.any((s) => s.id == id));
  Set<String> ownKeys(Specialty s) =>
      {for (final n in [...s.nutrients, for (final p in s.products) ...p.nutrients]) nutrientLabel(n.name).toLowerCase()};

  test('같은 씨앗이면 같은 문제 (언어를 바꿔도 같은 문제를 그 언어로 다시 보여 주려고)', () {
    for (final kind in QuizKind.values) {
      final a = makeQuestion(regions, kind, Random(7))!;
      final b = makeQuestion(regions, kind, Random(7))!;
      expect(a.subject, b.subject);
      expect([for (final o in a.options) o.id], [for (final o in b.options) o.id]);
    }
  });

  test('어느 종류든 보기는 4개, 겹치지 않고, 정답이 보기 안에 있다', () {
    for (final kind in QuizKind.values) {
      for (var seed = 1; seed <= 200; seed++) {
        final q = makeQuestion(regions, kind, Random(seed));
        expect(q, isNotNull, reason: '$kind $seed');
        final ids = [for (final o in q!.options) o.id];
        expect(ids.length, quizWrong + 1);
        expect(ids.toSet().length, quizWrong + 1);
        expect(ids, contains(q.answerId));
      }
    }
  });

  test('환경 맞히기: 글이 그 특산물을 직접 말하고, 오답 환경은 그 지역에 소개되지 않은 것', () {
    final asked = <String>{};
    for (var seed = 1; seed <= 200; seed++) {
      final q = makeQuestion(regions, QuizKind.environment, Random(seed))!;
      asked.add(q.specialtyId);
      final region = regionOf(q.specialtyId);
      final env = region.environment.firstWhere((e) => e.text == q.explain);
      expect(env.factor, q.answerId);
      expect(env.specialties, contains(q.specialtyId));
      for (final o in q.options.where((o) => o.id != q.answerId)) {
        expect(region.environment.any((e) => e.factor == o.id), isFalse, reason: '$seed ${o.id}');
      }
    }
    expect(asked, isNot(contains('omegi'))); // 글에 이름이 나오지 않는 것은 묻지 않음
  });

  test('성분 맞히기: 정답은 그 특산물에만 소개된 성분, 오답은 다른 종류 특산물의 것이며 정답 특산물에는 없다', () {
    for (var seed = 1; seed <= 200; seed++) {
      final q = makeQuestion(regions, QuizKind.nutrient, Random(seed))!;
      final s = byId(q.specialtyId);
      expect(ownKeys(s), contains(q.answerId));
      for (final o in all.where((o) => o.id != s.id)) {
        expect(ownKeys(o), isNot(contains(q.answerId)), reason: '$seed ${o.id}');
      }
      for (final o in q.options.where((o) => o.id != q.answerId)) {
        expect(ownKeys(s), isNot(contains(o.id)));
        expect(o.id, isNot('베타글루칸')); // 보리처럼 다른 먹을거리에도 흔한 성분은 오답으로 내지 않음
      }
      expect(q.explain, contains(':'));
    }
  });

  test('제철 맞히기: 정답만 그 달이 제철이고, 일 년 내내 나는 것은 정답이 되지 않는다', () {
    for (var seed = 1; seed <= 200; seed++) {
      final q = makeQuestion(regions, QuizKind.season, Random(seed))!;
      final month = int.parse(q.subject);
      final answer = byId(q.answerId);
      expect(answer.seasonMonths, contains(month));
      expect(answer.seasonMonths.length, lessThan(12));
      for (final o in q.options.where((o) => o.id != q.answerId)) {
        expect(byId(o.id).seasonMonths, isNot(contains(month)));
      }
    }
  });

  test('nutrientLabel: 괄호 속 설명을 뺀 이름', () {
    expect(nutrientLabel('식이섬유 (차조)'), '식이섬유');
    expect(nutrientLabel('アミラーゼ（消化酵素）'), 'アミラーゼ');
    expect(nutrientLabel('알리신'), '알리신');
  });

  test('데이터가 모자라면 문제를 지어내지 않고 null — 옛 서버처럼 환경 연결이 없을 때도', () {
    for (final kind in QuizKind.values) {
      expect(makeQuestion(const [], kind, Random(1)), isNull);
    }
    final unlinked = [
      for (final r in regions)
        Region.fromJson({
          'id': r.id,
          'name': r.name,
          'city': r.city,
          'summary': '',
          'angles': [0, 30],
          'environment': [for (final e in r.environment) {'factor': e.factor, 'text': e.text}],
          'specialties': const [],
        }),
    ];
    expect(makeQuestion(unlinked, QuizKind.environment, Random(1)), isNull);
  });
}
