// 배운 것을 확인하는 짧은 퀴즈 (웹의 lib/quiz.ts 와 같은 규칙).
// 새 사실을 지어내지 않도록 문제와 보기는 모두 지금 데이터에서만 만들고, 정답이 둘로 읽힐 수 있는 보기는 넣지 않습니다.
//  - 환경 맞히기: 자연환경 설명 글이 이름으로 직접 말하는 특산물만 묻고(environment.specialties), 보기는 바람 · 흙 · 바다 …
//    오답은 그 지역에 소개된 환경이 아예 없는 것만 씁니다(같은 지역의 다른 환경이 실제로 도움이 될 수 있어서).
//  - 성분 맞히기: 그 특산물에만 소개된 성분을 묻고, 오답은 다른 종류(과일 · 수산물 …) 특산물의 성분에서만 고릅니다.
//  - 제철 맞히기: 일 년 내내 나는 것은 답이 되지 않게 빼고, 오답은 그 달이 제철이 아닌 것만.
// (예전의 "지역 맞히기"는 섬 곳곳에서 먹는 음식이 한 지역의 것처럼 읽혀서, "재료 맞히기"는 오답이 실제 재료이기도 해서 뺐습니다.)
// 화면 없이 테스트하려고 순수 함수로 두고, 무작위는 바깥에서 받습니다(테스트는 Random(씨앗) 을 넘김).
import 'dart:math';

import 'models/gotgan.dart';

enum QuizKind { environment, nutrient, season }

class QuizOption {
  const QuizOption(this.id, this.label);
  final String id;

  /// 환경 맞히기의 label 은 바람 · 흙 같은 값이라 화면이 그 언어 이름으로 바꿔 보여 줍니다.
  final String label;
}

class QuizQuestion {
  const QuizQuestion({
    required this.kind,
    required this.subject,
    required this.options,
    required this.answerId,
    required this.explain,
    required this.specialtyId,
  });
  final QuizKind kind;

  /// 문제에 들어가는 말: 특산물 이름(environment · nutrient) · 달 숫자(season)
  final String subject;
  final List<QuizOption> options;
  final String answerId;

  /// 답을 고른 뒤 보여 줄 풀이(소개한 글 그대로). 없으면 빈 글.
  final String explain;

  /// 답을 고른 뒤 "자세히 배우기"로 열 특산물
  final String specialtyId;
}

const quizWrong = 3; // 보기는 정답 1 + 오답 3

T _pick<T>(List<T> items, Random rand) => items[rand.nextInt(items.length)];

List<T> _shuffled<T>(List<T> items, Random rand) => [...items]..shuffle(rand);

// ── 환경 맞히기 ──

QuizQuestion? _environment(List<Region> regions, Random rand) {
  final usable = [
    for (final r in regions)
      for (final s in r.specialties)
        if (r.environment.any((e) => e.specialties.contains(s.id)) &&
            envFactors.where((f) => !r.environment.any((e) => e.factor == f)).length >= quizWrong)
          (region: r, specialty: s),
  ];
  if (usable.isEmpty) return null;
  final (:region, :specialty) = _pick(usable, rand);
  final env = _pick(region.environment.where((e) => e.specialties.contains(specialty.id)).toList(), rand);
  final wrong = _shuffled(envFactors.where((f) => !region.environment.any((e) => e.factor == f)).toList(), rand).take(quizWrong);
  return QuizQuestion(
    kind: QuizKind.environment,
    subject: specialty.name,
    options: [for (final f in _shuffled([env.factor, ...wrong], rand)) QuizOption(f, f)],
    answerId: env.factor,
    explain: env.text,
    specialtyId: specialty.id,
  );
}

// ── 성분 맞히기 ──

/// "식이섬유 (차조)" → "식이섬유": 괄호 속 설명을 뺀 이름 (같은 성분인지 견줄 때와 보기 글에 씁니다)
String nutrientLabel(String name) => name.replaceAll(RegExp(r'\s*[(（][^)）]*[)）]'), '').trim();
String _key(String name) => nutrientLabel(name).toLowerCase();

// 오답 보기로 쓰지 않는 특산물: 그 성분(불포화지방산 · 비타민 E · 베타글루칸 · 타우린 · 구연산)이
// 다른 많은 먹을거리에도 실제로 들어 있어, 오답으로 내면 정답이 둘로 읽힐 수 있어요. 정답으로는 물을 수 있습니다.
const _notAsWrong = {'peanut', 'barley', 'abalone', 'hallabong'};
// 종류가 달라도 실제로 같은 성분이 들어 있는 짝(메밀의 루틴은 귤껍질에도, 무의 아밀레이스는 보리 엿기름에도).
const _overlap = [('buckwheat', 'tangerine'), ('buckwheat', 'hallabong'), ('radish', 'barley')];
bool _overlaps(String a, String b) => _overlap.any((p) => (p.$1 == a && p.$2 == b) || (p.$1 == b && p.$2 == a));

Iterable<Nutrient> _allNutrients(Specialty s) => [...s.nutrients, for (final p in s.products) ...p.nutrients];

QuizQuestion? _nutrient(List<Region> regions, Random rand) {
  final all = [for (final r in regions) ...r.specialties];
  // 특산물마다 "그 특산물에만 소개된 성분" (특산품의 성분까지 견줘 한 특산물에만 나오는 것)
  final owners = <String, Set<String>>{};
  for (final s in all) {
    for (final n in _allNutrients(s)) {
      owners.putIfAbsent(_key(n.name), () => {}).add(s.id);
    }
  }
  final signature = {for (final s in all) s.id: s.nutrients.where((n) => owners[_key(n.name)]!.length == 1).toList()};
  Set<String> own(Specialty s) => {for (final n in _allNutrients(s)) _key(n.name)};
  List<Specialty> wrongPool(Specialty s) => all
      .where((o) =>
          o.category != s.category &&
          !_notAsWrong.contains(o.id) &&
          !_overlaps(o.id, s.id) &&
          signature[o.id]!.any((n) => !own(s).contains(_key(n.name))))
      .toList();

  final usable = all.where((s) => signature[s.id]!.isNotEmpty && wrongPool(s).length >= quizWrong).toList();
  if (usable.isEmpty) return null;
  final specialty = _pick(usable, rand);
  final answer = _pick(signature[specialty.id]!, rand);
  final mine = own(specialty);
  // 한 특산물에서 하나씩만 골라, 오답끼리도 서로 다른 특산물의 것이 되게 합니다.
  final wrong = [
    for (final o in _shuffled(wrongPool(specialty), rand).take(quizWrong))
      _pick(signature[o.id]!.where((n) => !mine.contains(_key(n.name))).toList(), rand),
  ];
  return QuizQuestion(
    kind: QuizKind.nutrient,
    subject: specialty.name,
    options: [for (final n in _shuffled([answer, ...wrong], rand)) QuizOption(_key(n.name), nutrientLabel(n.name))],
    answerId: _key(answer.name),
    explain: '${answer.name}: ${answer.effect}',
    specialtyId: specialty.id,
  );
}

// ── 제철 맞히기 ──

/// "○월이 제철인 특산물은?" — 일 년 내내 나는 것은 답이 되지 않게 빼고, 오답은 그 달이 제철이 아닌 것만
QuizQuestion? _season(List<Region> regions, Random rand) {
  final all = [for (final r in regions) ...r.specialties];
  List<Specialty> yes(int m) => all.where((s) => s.seasonMonths.contains(m) && s.seasonMonths.length < 12).toList();
  List<Specialty> no(int m) => all.where((s) => !s.seasonMonths.contains(m)).toList();
  final months = [for (var m = 1; m <= 12; m++) if (yes(m).isNotEmpty && no(m).length >= quizWrong) m];
  if (months.isEmpty) return null;
  final month = _pick(months, rand);
  final answer = _pick(yes(month), rand);
  final wrong = _shuffled(no(month), rand).take(quizWrong);
  return QuizQuestion(
    kind: QuizKind.season,
    subject: '$month',
    options: [for (final s in _shuffled([answer, ...wrong], rand)) QuizOption(s.id, s.name)],
    answerId: answer.id,
    explain: '',
    specialtyId: answer.id,
  );
}

/// 고른 종류의 문제 하나. 데이터가 모자라 만들 수 없으면 null (화면은 안내만 보여 줌).
QuizQuestion? makeQuestion(List<Region> regions, QuizKind kind, Random rand) => switch (kind) {
      QuizKind.environment => _environment(regions, rand),
      QuizKind.nutrient => _nutrient(regions, rand),
      QuizKind.season => _season(regions, rand),
    };
