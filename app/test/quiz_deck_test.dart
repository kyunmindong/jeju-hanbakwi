import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';
import 'package:jeju_hanbakwi/photos.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';

import 'support.dart';

/// 퀴즈 탭 덱 규칙. 웹의 quizDeck.test.ts 와 같은 것을 확인합니다.
/// 지역 · 제철 문제를 고루 볼 수 있게 실제 데이터와 비슷한 지역 여덟 곳을 만들어 씁니다.
List<Region> deckRegions() {
  Map<String, dynamic> region(String id, String name, List<Map<String, dynamic>> specialties) =>
      {'id': id, 'name': name, 'city': '제주시', 'summary': '$name 소개', 'angles': null, 'specialties': specialties};
  Map<String, dynamic> s(String id, String name, String category, List<int> months) =>
      specialtyJson(id: id, name: name, category: category, months: months);
  final all = List.generate(12, (i) => i + 1);
  return [
    for (final j in [
      region('jeju-city', '제주시내', [s('omegi', '오메기떡', '전통 음식', all), s('black-pork', '흑돼지', '축산물', all)]),
      region('gujwa', '구좌', [s('carrot', '당근', '채소', [12, 1, 2, 3])]),
      region('udo', '우도', [s('peanut', '땅콩', '곡물', [9, 10]), s('agar-seaweed', '우뭇가사리', '수산물', [4, 5, 6])]),
      region('namwon', '남원', [s('tangerine', '감귤', '과일', [11, 12, 1]), s('hallabong', '한라봉', '과일', [1, 2, 3])]),
      region('seogwipo', '서귀포', [
        s('okdom', '옥돔', '수산물', [10, 11, 12, 1]),
        s('hairtail', '갈치', '수산물', [7, 8, 9, 10]),
        s('abalone', '전복', '수산물', [5, 6, 7, 8]),
      ]),
      region('daejeong', '대정', [s('garlic', '마늘', '채소', [5, 6]), s('barley', '보리', '곡물', [5, 6])]),
      region('pyoseon', '표선', [s('buckwheat', '메밀', '곡물', [5, 10]), s('cactus', '백년초', '과일', [8, 9, 10, 11])]),
      region('halla', '한라산', [
        s('bracken', '고사리', '임산물', [4, 5]),
        s('shiitake', '표고버섯', '임산물', [3, 4, 10, 11]),
        s('green-tea', '녹차', '차', [4, 5]),
      ]),
    ])
      Region.fromJson(j),
  ];
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late List<BankItem> bank;
  setUpAll(() async => bank = await loadQuizBank());

  final regions = deckRegions();
  final all = [for (final r in regions) ...r.specialties];
  Specialty byName(String name) => all.firstWhere((s) => s.name == name);
  List<int> near(int m) => [(m + 10) % 12 + 1, m, m % 12 + 1];

  group('퀴즈 덱 만들기', () {
    test('문제은행: 20문제, 네 언어 모두 문제 · 정답 · 오답 2개 · 풀이, 정답 낱말이 문제 글에 그대로 있지 않다', () {
      expect(bank, hasLength(20));
      expect({for (final b in bank) b.type}, {DeckType.food, DeckType.life});
      for (final b in bank) {
        for (final l in Lang.values) {
          final t = b.texts[l];
          expect(t, isNotNull, reason: '${b.id} ${l.code}');
          expect(t!.q.trim(), isNotEmpty);
          expect(t.wrong.length, greaterThanOrEqualTo(2), reason: '${b.id} ${l.code}');
          expect(t.explain.length, greaterThan(5));
          expect(t.q.contains(t.answer), isFalse, reason: '${b.id} ${l.code}');
        }
      }
    });

    test('문제은행의 특산물은 모두 앱이 아는 특산물이다(사진 표의 특산물 id)', () {
      for (final b in bank) {
        expect(specialtyPhotos.containsKey(b.specialty), isTrue, reason: b.id);
      }
    });

    test('문제은행 · 지역 · 이번 달 제철 문제가 모두 들어가고, id 는 겹치지 않는다', () {
      final ids = deckIds(regions, 12, bank);
      expect(ids.toSet().length, ids.length);
      for (final b in bank) {
        expect(ids, contains(b.id));
      }
      expect(ids.where((id) => id.startsWith('region:')).length, greaterThanOrEqualTo(6));
      final season = ids.where((id) => id.startsWith('season:'));
      expect(season, isNotEmpty);
      expect(season.length, lessThanOrEqualTo(seasonMax));
    });

    test('모든 달 · 모든 언어에서 문제마다 보기 3개(서로 다름), 정답은 보기 속에 하나, 풀이가 있다', () {
      for (var month = 1; month <= 12; month++) {
        for (final id in deckIds(regions, month, bank)) {
          for (final lang in Lang.values) {
            final q = makeDeckQuestion(id, regions, lang, month, 7, bank);
            expect(q, isNotNull, reason: '$id ${lang.code}');
            expect(q!.options, hasLength(3));
            expect(q.options.toSet(), hasLength(3), reason: '$id ${lang.code}');
            expect(q.options.where((o) => o == q.answer), hasLength(1));
            expect(q.explain.length, greaterThan(5));
          }
        }
      }
    });

    test('지역 문제: 정답은 그 지역 특산물(전통 음식 제외), 오답은 그 지역에 없는 종류라 그 지역에서도 나는 것이 오답이 되지 않는다', () {
      var asked = 0;
      for (final r in regions) {
        for (final seed in [1, 2, 3, 4, 5]) {
          final q = makeDeckQuestion('region:${r.id}', regions, Lang.ko, 12, seed, bank);
          if (q == null) continue;
          asked++;
          expect(r.specialties.map((s) => s.name), contains(q.answer));
          expect(byName(q.answer).category, isNot('전통 음식'));
          final here = {for (final s in r.specialties) s.category};
          for (final o in q.options.where((o) => o != q.answer)) {
            expect(here.contains(byName(o).category), isFalse, reason: '${r.id} $o');
            expect(byName(o).category, isNot('전통 음식'));
          }
          expect(q.question, contains(r.name));
          expect(q.type, DeckType.region);
        }
      }
      expect(asked, greaterThan(0));
    });

    test('제철 문제: 이번 달을 알려 주고, 정답은 이번 달 제철(일 년 내내 제외), 오답은 앞뒤 달까지 제철이 아니다', () {
      for (var month = 1; month <= 12; month++) {
        for (final id in deckIds(regions, month, bank).where((id) => id.startsWith('season:'))) {
          final q = makeDeckQuestion(id, regions, Lang.ko, month, 5, bank)!;
          expect(q.question, contains('$month월'));
          final answer = byName(q.answer);
          expect(answer.seasonMonths, contains(month));
          expect(answer.seasonMonths.length, lessThan(12));
          for (final o in q.options.where((o) => o != q.answer)) {
            expect(near(month).any((m) => byName(o).seasonMonths.contains(m)), isFalse, reason: '$month $o');
            expect(byName(o).seasonMonths.length, lessThan(12));
          }
        }
      }
      expect(makeDeckQuestion('season:carrot', regions, Lang.en, 12, 5, bank)!.question, contains('December'));
    });

    test('같은 문제 · 같은 씨앗이면 같은 문제, 언어를 바꿔도 문제은행 정답 자리가 같다', () {
      for (final id in deckIds(regions, 4, bank)) {
        final ko = makeDeckQuestion(id, regions, Lang.ko, 4, 11, bank)!;
        final again = makeDeckQuestion(id, regions, Lang.ko, 4, 11, bank)!;
        expect(again.options, ko.options);
        expect(again.answer, ko.answer);
        if (id.contains(':')) continue; // 지역 · 제철은 이름이 데이터에서 오므로 문제은행만 견줌
        for (final lang in [Lang.en, Lang.ja, Lang.zh]) {
          final other = makeDeckQuestion(id, regions, lang, 4, 11, bank)!;
          expect(other.options.indexOf(other.answer), ko.options.indexOf(ko.answer), reason: '$id ${lang.code}');
        }
      }
    });
  });

  group('3문제씩 내기', () {
    test('섞은 덱을 3문제씩 끝까지 내면 모든 문제가 한 번씩만 나오고, 끝나면 빈 판', () {
      final ids = deckIds(regions, 12, bank);
      final order = shuffleDeck(ids, 42);
      expect([...order]..sort(), [...ids]..sort());
      expect(shuffleDeck(ids, 42), order);
      expect(shuffleDeck(ids, 43), isNot(order));
      final seen = <String>[];
      var pos = 0;
      while (true) {
        final round = nextRound(order, pos);
        if (round.ids.isEmpty) break;
        expect(round.ids.length, lessThanOrEqualTo(perRound));
        seen.addAll(round.ids);
        pos = round.pos;
      }
      expect(seen, order);
      expect(seen.toSet().length, ids.length);
    });
  });

  group('한 판씩 풀기 상태', () {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    test('3문제 → 판 결과 → 남은 2문제 → 덱 끝, 점수는 덱 전체로 센다', () {
      var s = startDeck(ids, 1);
      expect(deckPhase(s), DeckPhase.question);
      expect(s.round, hasLength(3));
      for (final right in [true, false, true]) {
        s = choose(s, 0, right);
        s = choose(s, 1, !right); // 두 번 고를 수 없음
        expect(s.chosen, 0);
        s = advance(s);
      }
      expect(deckPhase(s), DeckPhase.result);
      expect(s.picks.map((p) => p.right), [true, false, true]);
      expect([s.correct, s.total], [2, 3]);
      final first = s.round;
      s = playNextRound(s);
      expect(s.round, hasLength(2));
      expect({...first, ...s.round}, hasLength(5)); // 앞 판과 겹치지 않음
      expect(s.picks, isEmpty);
      s = advance(s); // 고르지 않으면 넘어가지 않음
      expect(s.index, 0);
      for (final right in [false, true]) {
        s = advance(choose(s, 2, right));
      }
      expect(deckPhase(s), DeckPhase.done);
      expect([s.correct, s.total], [3, 5]);
      expect(identical(playNextRound(s), s), isTrue);
    });

    test('덱이 비면 바로 끝', () {
      expect(deckPhase(startDeck(const [], 1)), DeckPhase.done);
    });
  });

  test('resetScore: 지금까지 점수만 0, 판 · 문제 자리는 그대로', () {
    final s = choose(startDeck(['a', 'b', 'c', 'd'], 1), 0, true);
    expect(s.total, 1);
    final r = resetScore(s);
    expect([r.correct, r.total], [0, 0]);
    expect([r.index, r.chosen, r.round], [s.index, s.chosen, s.round]);
  });
}
