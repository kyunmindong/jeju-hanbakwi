import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';
import 'package:jeju_hanbakwi/quiz.dart';

import 'support.dart';

/// 퀴즈를 넉넉히 만들 수 있는 작은 데이터: 지역 4곳, 특산물 5가지(하나는 일 년 내내).
List<Region> quizRegions() => [
      for (final (id, specialties) in [
        ('jeju-city', [specialtyJson(id: 'omegi', name: '오메기떡', category: '전통 음식', months: [for (var m = 1; m <= 12; m++) m])]),
        ('namwon', [specialtyJson(id: 'tangerine', name: '노지 감귤', months: [11, 12, 1])]),
        ('halla', [specialtyJson(id: 'shiitake', name: '표고버섯', category: '임산물', months: [3, 4, 10, 11])]),
        ('andeok', [specialtyJson(id: 'tea', name: '녹차', category: '차', months: [4, 5]), specialtyJson(id: 'barley', name: '청보리', category: '곡물', months: [5, 6])]),
      ])
        Region.fromJson({'id': id, 'name': '$id 지역', 'city': '제주시', 'summary': '', 'angles': [0, 30], 'specialties': specialties}),
    ];

void main() {
  final regions = quizRegions();
  final all = [for (final r in regions) ...r.specialties];
  Specialty byId(String id) => all.firstWhere((s) => s.id == id);

  test('같은 씨앗이면 같은 문제 (언어를 바꿔도 같은 문제를 그 언어로 다시 보여 주려고)', () {
    final a = makeQuestion(regions, QuizKind.region, Random(7))!;
    final b = makeQuestion(regions, QuizKind.region, Random(7))!;
    expect(a.subject, b.subject);
    expect([for (final o in a.options) o.id], [for (final o in b.options) o.id]);
  });

  test('어느 종류든 보기는 3개, 겹치지 않고, 정답이 보기 안에 있다', () {
    for (final kind in QuizKind.values) {
      for (var seed = 1; seed <= 200; seed++) {
        final q = makeQuestion(regions, kind, Random(seed));
        expect(q, isNotNull, reason: '$kind $seed');
        final ids = [for (final o in q!.options) o.id];
        expect(ids.length, 3);
        expect(ids.toSet().length, 3);
        expect(ids, contains(q.answerId));
      }
    }
  });

  test('지역 맞히기: 정답 지역에만 그 특산물이 있다', () {
    for (var seed = 1; seed <= 200; seed++) {
      final q = makeQuestion(regions, QuizKind.region, Random(seed))!;
      for (final o in q.options) {
        final has = regions.firstWhere((r) => r.id == o.id).specialties.any((s) => s.id == q.specialtyId);
        expect(has, o.id == q.answerId, reason: '$seed ${o.id}');
      }
      expect(q.subject, byId(q.specialtyId).name);
    }
  });

  test('재료 맞히기: 문제의 특산품은 정답 특산물로 만든 것이다', () {
    for (var seed = 1; seed <= 200; seed++) {
      final q = makeQuestion(regions, QuizKind.material, Random(seed))!;
      expect([for (final p in byId(q.answerId).products) p.name], contains(q.subject));
      for (final o in q.options.where((o) => o.id != q.answerId)) {
        expect([for (final p in byId(o.id).products) p.name], isNot(contains(q.subject)));
      }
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

  test('데이터가 모자라면 문제를 지어내지 않고 null', () {
    for (final kind in QuizKind.values) {
      expect(makeQuestion(const [], kind, Random(1)), isNull);
    }
    expect(makeQuestion(regions.take(1).toList(), QuizKind.region, Random(1)), isNull);
  });
}
