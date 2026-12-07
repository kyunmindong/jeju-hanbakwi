// 퀴즈 탭의 문제 묶음(덱). 웹의 web/src/lib/quizDeck.ts 와 같은 규칙입니다(한쪽을 고치면 함께 고쳐 주세요).
// 외운 것을 묻기보다 "아, 그래서 이 지역과 이어지는구나"를 알아차리게 하는 네 가지 문제:
//  - food(재료와 음식) · life(제주 생활 이야기): 사이트 글을 근거로 직접 쓴 문제은행(assets/quiz-bank.json, 4개 언어)
//  - region(지역과 특산물): 지금 데이터로 만듦. 오답은 그 지역에 없는 "종류"(과일 · 채소 …)의 특산물만 — 실제로 그 지역에서도 나는 것이 오답이 되지 않게.
//  - season(제철 감각): 이번 달을 문제에 알려 주고 고르게 함. 오답은 이번 달과 앞뒤 달 모두 제철이 아닌 것만.
// 보기는 3개(정답 1). 덱을 한 번 섞어 3문제씩 내므로, 덱을 다 풀기 전에는 같은 문제가 다시 나오지 않습니다.
// 문제 id 와 씨앗만 들고 있고 글은 그때그때 그 언어로 만들어서, 풀다가 언어를 바꿔도 같은 문제가 그 언어로 보입니다.
// 무작위는 웹과 똑같은 수열일 필요가 없어 dart:math 의 Random(씨앗) 을 씁니다(같은 씨앗이면 같은 결과).
import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart' show rootBundle;

import 'i18n.dart';
import 'models/gotgan.dart';

enum DeckType { food, region, season, life }

class BankText {
  const BankText({required this.q, required this.answer, required this.wrong, required this.explain});
  final String q, answer, explain;
  final List<String> wrong;

  factory BankText.fromJson(Map<String, dynamic> j) => BankText(
        q: j['q'] as String,
        answer: j['answer'] as String,
        wrong: [for (final w in j['wrong'] as List) w as String],
        explain: j['explain'] as String,
      );
}

/// 문제은행 한 문제. 언어마다 글이 있고, 없는 언어는 한국어로 보여 줍니다.
class BankItem {
  const BankItem({required this.id, required this.type, required this.specialty, required this.texts});
  final String id;
  final DeckType type; // food · life
  final String specialty;
  final Map<Lang, BankText> texts;

  factory BankItem.fromJson(Map<String, dynamic> j) => BankItem(
        id: j['id'] as String,
        type: j['type'] == 'life' ? DeckType.life : DeckType.food,
        specialty: j['specialty'] as String,
        texts: {
          for (final l in Lang.values)
            if (j[l.code] is Map) l: BankText.fromJson((j[l.code] as Map).cast<String, dynamic>()),
        },
      );
}

List<BankItem> parseQuizBank(String json) =>
    [for (final j in jsonDecode(json) as List) BankItem.fromJson((j as Map).cast<String, dynamic>())];

/// 앱에 함께 넣은 문제은행(웹의 content/quiz-bank.json 과 같은 파일)을 읽습니다.
/// 한 번 읽으면 그 결과를 계속 씁니다(탭을 다시 열어도 다시 읽지 않음).
/// 위젯 테스트에서는 파일 읽기가 가짜 시계 안에서 끝나지 않으므로, 테스트가 먼저 tester.runAsync 로 읽어 두고
/// 화면은 이미 읽은 목록([loadedQuizBank])이 있으면 기다리지 않고 바로 씁니다.
Future<List<BankItem>>? _bankCache;
List<BankItem>? _bankLoaded;
List<BankItem>? get loadedQuizBank => _bankLoaded;
Future<List<BankItem>> loadQuizBank() => _bankCache ??= rootBundle.loadString('assets/quiz-bank.json').then((text) {
      final bank = parseQuizBank(text);
      _bankLoaded = bank;
      return bank;
    });

const perRound = 3;

/// 제철 문제는 달마다 이만큼까지만(다른 종류 문제를 가리지 않게)
const seasonMax = 5;

class DeckQuestion {
  const DeckQuestion({
    required this.id,
    required this.type,
    required this.question,
    required this.options,
    required this.answer,
    required this.explain,
    required this.specialtyId,
  });
  final String id;
  final DeckType type;
  final String question;

  /// 보기 3개(섞은 차례)
  final List<String> options;
  final String answer;

  /// 맞고 틀린 까닭: 한두 문장
  final String explain;

  /// "자세히 보기"로 열 특산물
  final String specialtyId;
}

/// 여러 곳에서 먹는 음식이라 "이 지역의 것"으로 묻거나 오답으로 쓰지 않는 종류
const _islandWide = {'전통 음식'};

/// 문제 id 를 씨앗에 섞는 데 쓰는 FNV-1a 해시(32비트)
int _hash(String text) {
  var h = 2166136261;
  for (final c in text.codeUnits) {
    h = ((h ^ c) * 16777619) & 0xffffffff;
  }
  return h;
}

List<T> _shuffled<T>(List<T> items, Random rand) => [...items]..shuffle(rand);

Iterable<({Region region, Specialty specialty})> _all(List<Region> regions) => [
      for (final r in regions)
        for (final s in r.specialties) (region: r, specialty: s),
    ];
bool _inSeason(Specialty s, int m) => s.seasonMonths.contains(m);
bool _yearRound(Specialty s) => s.seasonMonths.length >= 12;
List<int> _around(int m) => [(m + 10) % 12 + 1, m, m % 12 + 1]; // 앞 달 · 이번 달 · 다음 달

List<Specialty> _regionWrongPool(List<Region> regions, Region region) {
  final here = {for (final s in region.specialties) s.category};
  return [
    for (final e in _all(regions))
      if (e.region.id != region.id && !here.contains(e.specialty.category) && !_islandWide.contains(e.specialty.category))
        e.specialty,
  ];
}

List<Specialty> _regionAnswers(Region region) =>
    region.specialties.where((s) => !_islandWide.contains(s.category)).toList();

List<Specialty> _seasonAnswers(List<Region> regions, int month) => [
      for (final e in _all(regions))
        if (_inSeason(e.specialty, month) && !_yearRound(e.specialty)) e.specialty,
    ]..sort((a, b) => a.id.compareTo(b.id));

List<Specialty> _seasonWrongPool(List<Region> regions, int month) => [
      for (final e in _all(regions))
        if (!_yearRound(e.specialty) && !_around(month).any((m) => _inSeason(e.specialty, m))) e.specialty,
    ];

/// 이번 달에 낼 수 있는 모든 문제 id (차례는 섞지 않음)
List<String> deckIds(List<Region> regions, int month, List<BankItem> items) {
  final known = {for (final e in _all(regions)) e.specialty.id};
  final ids = [for (final b in items) if (known.contains(b.specialty)) b.id];
  for (final r in regions) {
    if (_regionAnswers(r).isNotEmpty && _regionWrongPool(regions, r).length >= 2) ids.add('region:${r.id}');
  }
  if (_seasonWrongPool(regions, month).length >= 2) {
    for (final s in _seasonAnswers(regions, month).take(seasonMax)) {
      ids.add('season:${s.id}');
    }
  }
  return ids;
}

/// 덱을 씨앗으로 섞습니다.
List<String> shuffleDeck(List<String> ids, int seed) => _shuffled(ids, Random(seed));

String _seasonName(int month, Lang lang) {
  final names = messagesOf(lang).deck.seasons; // 봄 · 여름 · 가을 · 겨울
  if (month >= 3 && month <= 5) return names[0];
  if (month >= 6 && month <= 8) return names[1];
  if (month >= 9 && month <= 11) return names[2];
  return names[3];
}

/// 문제 id 하나를 그 언어의 문제로. 데이터가 바뀌어 만들 수 없으면 null.
/// 지역 · 제철 문제의 이름은 서버가 그 언어로 준 데이터(regions)에서 가져옵니다.
DeckQuestion? makeDeckQuestion(String id, List<Region> regions, Lang lang, int month, int seed, List<BankItem> items) {
  final rand = Random(_hash(id) ^ seed);
  final d = messagesOf(lang).deck;
  final colon = id.indexOf(':');
  final kind = colon < 0 ? 'bank' : id.substring(0, colon);
  final key = colon < 0 ? id : id.substring(colon + 1);

  switch (kind) {
    case 'bank':
      final item = items.where((b) => b.id == id).firstOrNull;
      final text = item == null ? null : item.texts[lang] ?? item.texts[Lang.ko];
      if (item == null || text == null || text.wrong.length < 2) return null;
      return DeckQuestion(
        id: id,
        type: item.type,
        question: text.q,
        options: _shuffled([text.answer, ...text.wrong.take(2)], rand),
        answer: text.answer,
        explain: text.explain,
        specialtyId: item.specialty,
      );
    case 'region':
      final region = regions.where((r) => r.id == key).firstOrNull;
      if (region == null) return null;
      final answers = _regionAnswers(region);
      final pool = _regionWrongPool(regions, region);
      if (answers.isEmpty || pool.length < 2) return null;
      final answer = answers[rand.nextInt(answers.length)];
      final wrong = _shuffled(pool, rand).take(2);
      return DeckQuestion(
        id: id,
        type: DeckType.region,
        question: d.askRegion(region.name),
        options: _shuffled([answer.name, ...wrong.map((s) => s.name)], rand),
        answer: answer.name,
        explain: '${d.explainRegion(region.name, [for (final s in region.specialties) s.name])} ${region.summary}'.trim(),
        specialtyId: answer.id,
      );
    case 'season':
      final answer = _seasonAnswers(regions, month).where((s) => s.id == key).firstOrNull;
      final pool = _seasonWrongPool(regions, month);
      if (answer == null || pool.length < 2) return null;
      final wrong = _shuffled(pool, rand).take(2);
      return DeckQuestion(
        id: id,
        type: DeckType.season,
        question: d.askSeason(month, _seasonName(month, lang)),
        options: _shuffled([answer.name, ...wrong.map((s) => s.name)], rand),
        answer: answer.name,
        explain: d.explainSeason(answer.name, formatSeasonIn(answer.seasonMonths, lang)),
        specialtyId: answer.id,
      );
  }
  return null;
}

/// 덱에서 다음 판(최대 perRound 문제)을 꺼냅니다. 덱이 끝났으면 빈 목록.
({List<String> ids, int pos}) nextRound(List<String> order, int pos) {
  final ids = order.skip(pos).take(perRound).toList();
  return (ids: ids, pos: pos + ids.length);
}

// ── 한 판씩 풀기(퀴즈 탭 화면이 쓰는 상태). 화면은 아래 함수들로만 상태를 바꿉니다.

class Pick {
  const Pick(this.id, this.right);
  final String id;
  final bool right;
}

enum DeckPhase { question, result, done }

class DeckState {
  const DeckState({
    required this.seed,
    required this.order,
    required this.pos,
    required this.round,
    required this.index,
    required this.chosen,
    required this.picks,
    required this.correct,
    required this.total,
  });
  final int seed;
  final List<String> order;

  /// 덱에서 다음에 꺼낼 자리
  final int pos;

  /// 이번 판 문제 id
  final List<String> round;

  /// 이번 판에서 지금 풀고 있는 문제 차례
  final int index;

  /// 지금 문제에서 고른 보기 차례(언어를 바꿔도 같은 자리), 아직이면 null
  final int? chosen;

  /// 이번 판에서 푼 문제
  final List<Pick> picks;

  /// 덱 전체에서 맞힌 수 · 푼 수
  final int correct, total;

  DeckState _copy({List<String>? round, int? pos, int? index, int? chosen, bool clearChosen = false, List<Pick>? picks, int? correct, int? total}) =>
      DeckState(
        seed: seed,
        order: order,
        pos: pos ?? this.pos,
        round: round ?? this.round,
        index: index ?? this.index,
        chosen: clearChosen ? null : chosen ?? this.chosen,
        picks: picks ?? this.picks,
        correct: correct ?? this.correct,
        total: total ?? this.total,
      );
}

DeckState startDeck(List<String> ids, int seed) {
  final order = shuffleDeck(ids, seed);
  final first = nextRound(order, 0);
  return DeckState(seed: seed, order: order, pos: first.pos, round: first.ids, index: 0, chosen: null, picks: const [], correct: 0, total: 0);
}

/// 문제 · 판 결과 · 덱 끝 중 어디인지. 판 결과에서 덱이 끝났으면 done(점수와 다시 풀기 안내).
DeckPhase deckPhase(DeckState s) {
  if (s.round.isNotEmpty && s.index < s.round.length) return DeckPhase.question;
  return s.pos >= s.order.length ? DeckPhase.done : DeckPhase.result;
}

/// 보기 고르기(한 문제에 한 번만).
DeckState choose(DeckState s, int option, bool right) {
  if (s.chosen != null || deckPhase(s) != DeckPhase.question) return s;
  return s._copy(
    chosen: option,
    picks: [...s.picks, Pick(s.round[s.index], right)],
    correct: s.correct + (right ? 1 : 0),
    total: s.total + 1,
  );
}

/// "지금까지 n문제 중 m개" 점수만 0 으로(기록 지우기와 함께). 지금 풀던 판 · 문제 자리는 그대로. (웹 resetScore 와 같음)
DeckState resetScore(DeckState s) => s._copy(correct: 0, total: 0);

/// 다음 문제로(마지막 문제였으면 판 결과로).
DeckState advance(DeckState s) => s.chosen == null ? s : s._copy(index: s.index + 1, clearChosen: true);

/// 다음 판(3문제). 덱이 끝났으면 그대로.
DeckState playNextRound(DeckState s) {
  final next = nextRound(s.order, s.pos);
  if (next.ids.isEmpty) return s;
  return s._copy(round: next.ids, pos: next.pos, index: 0, clearChosen: true, picks: const []);
}

/// 이번 판에서 틀린 문제 id
List<String> wrongIds(DeckState s) => [for (final p in s.picks) if (!p.right) p.id];

/// 틀린 문제만 다시 한 판으로. 덱의 다음 자리(pos)는 그대로라, 다 풀면 원래 덱을 이어 갑니다. 틀린 것이 없으면 그대로. (웹 retryWrong 과 같음)
DeckState retryWrong(DeckState s) {
  final ids = wrongIds(s);
  if (ids.isEmpty || deckPhase(s) == DeckPhase.question) return s;
  return s._copy(round: ids, index: 0, clearChosen: true, picks: const []);
}
