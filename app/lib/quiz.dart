// 배운 것을 확인하는 짧은 퀴즈 (웹의 lib/quiz.ts 와 같은 규칙).
// 새 사실을 지어내지 않도록 문제와 보기는 모두 지금 데이터(지역 · 특산물 · 특산품 · 제철)에서만 만듭니다.
// 화면 없이 테스트하려고 순수 함수로 두고, 무작위는 바깥에서 받습니다(테스트는 Random(씨앗) 을 넘김).
import 'dart:math';

import 'models/gotgan.dart';

enum QuizKind { region, material, season }

class QuizOption {
  const QuizOption(this.id, this.label);
  final String id;
  final String label;
}

class QuizQuestion {
  const QuizQuestion({
    required this.kind,
    required this.subject,
    required this.options,
    required this.answerId,
    required this.specialtyId,
  });
  final QuizKind kind;

  /// 문제에 들어가는 말: 특산물 이름(region) · 특산품 이름(material) · 달 숫자(season)
  final String subject;
  final List<QuizOption> options;
  final String answerId;

  /// 답을 고른 뒤 "자세히 배우기"로 열 특산물
  final String specialtyId;
}

const _wrong = 2; // 보기는 정답 1 + 오답 2

T _pick<T>(List<T> items, Random rand) => items[rand.nextInt(items.length)];

List<T> _shuffled<T>(List<T> items, Random rand) => [...items]..shuffle(rand);

/// 정답이 아닌 것 중에서 n 개를 겹치지 않게 고릅니다.
List<T> _others<T>(List<T> items, int n, Random rand) => _shuffled(items, rand).take(n).toList();

/// "이 특산물은 어느 지역에서 날까?" — 보기는 지역 이름
QuizQuestion? _region(List<Region> regions, Random rand) {
  final withSpecialties = regions.where((r) => r.specialties.isNotEmpty).toList();
  if (regions.length <= _wrong || withSpecialties.isEmpty) return null;
  final region = _pick(withSpecialties, rand);
  final specialty = _pick(region.specialties, rand);
  final wrong = _others(regions.where((r) => r.id != region.id).toList(), _wrong, rand);
  return QuizQuestion(
    kind: QuizKind.region,
    subject: specialty.name,
    options: [for (final r in _shuffled([region, ...wrong], rand)) QuizOption(r.id, r.name)],
    answerId: region.id,
    specialtyId: specialty.id,
  );
}

/// "이 특산품은 어떤 재료로 만들까?" — 보기는 특산물 이름
QuizQuestion? _material(List<Region> regions, Random rand) {
  final all = [for (final r in regions) ...r.specialties];
  final withProducts = all.where((s) => s.products.isNotEmpty).toList();
  if (withProducts.isEmpty || all.length <= _wrong) return null;
  final specialty = _pick(withProducts, rand);
  final product = _pick(specialty.products, rand);
  final wrong = _others(all.where((s) => s.id != specialty.id).toList(), _wrong, rand);
  return QuizQuestion(
    kind: QuizKind.material,
    subject: product.name,
    options: [for (final s in _shuffled([specialty, ...wrong], rand)) QuizOption(s.id, s.name)],
    answerId: specialty.id,
    specialtyId: specialty.id,
  );
}

/// "○월이 제철인 특산물은?" — 일 년 내내 나는 것은 답이 되지 않게 빼고, 오답은 그 달이 제철이 아닌 것만
QuizQuestion? _season(List<Region> regions, Random rand) {
  final all = [for (final r in regions) ...r.specialties];
  List<Specialty> yes(int m) => all.where((s) => s.seasonMonths.contains(m) && s.seasonMonths.length < 12).toList();
  List<Specialty> no(int m) => all.where((s) => !s.seasonMonths.contains(m)).toList();
  final months = [for (var m = 1; m <= 12; m++) if (yes(m).isNotEmpty && no(m).length >= _wrong) m];
  if (months.isEmpty) return null;
  final month = _pick(months, rand);
  final answer = _pick(yes(month), rand);
  final wrong = _others(no(month), _wrong, rand);
  return QuizQuestion(
    kind: QuizKind.season,
    subject: '$month',
    options: [for (final s in _shuffled([answer, ...wrong], rand)) QuizOption(s.id, s.name)],
    answerId: answer.id,
    specialtyId: answer.id,
  );
}

/// 고른 종류의 문제 하나. 데이터가 모자라 만들 수 없으면 null (화면은 안내만 보여 줌).
QuizQuestion? makeQuestion(List<Region> regions, QuizKind kind, Random rand) => switch (kind) {
      QuizKind.region => _region(regions, rand),
      QuizKind.material => _material(regions, rand),
      QuizKind.season => _season(regions, rand),
    };
