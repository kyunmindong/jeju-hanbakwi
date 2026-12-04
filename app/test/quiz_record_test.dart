import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/quiz_record.dart';

QuizRecord answer(QuizRecord r, String id, bool right, {DeckType type = DeckType.food, String day = '2026-12-04'}) =>
    recordAnswer(r, type: type, specialtyId: id, right: right, day: day);

List<BadgeId> earned(QuizRecord r) => [for (final b in badgeStatus(r)) if (b.earned) b.id];

void main() {
  test('문제를 풀면 푼 수 · 맞힌 수 · 유형별 · 맞힌 특산물 · 푼 날이 쌓임(같은 특산물 · 같은 날은 한 번)', () {
    var r = const QuizRecord();
    r = answer(r, 'gamgyul', true);
    r = answer(r, 'gamgyul', true, type: DeckType.region);
    r = answer(r, 'bangeo', false, type: DeckType.season, day: '2026-12-05');
    expect([r.answered, r.correct], [3, 2]);
    expect(r.learned, ['gamgyul']);
    expect(r.days, ['2026-12-04', '2026-12-05']);
    expect([for (final t in DeckType.values) r.rightIn(t)], [1, 1, 0, 0]);
  });

  test('판을 끝내면 판 수, 다 맞혔으면 만점 판. 빈 판은 세지 않음', () {
    var r = recordRound(const QuizRecord(), const [Pick('a', true), Pick('b', false)]);
    r = recordRound(r, const [Pick('c', true), Pick('d', true), Pick('e', true)]);
    r = recordRound(r, const []);
    expect([r.rounds, r.perfect], [2, 1]);
  });

  test('배지 여섯 개: 처음엔 없고, 조건을 채우면 받음. 진행도는 목표를 넘지 않음', () {
    expect(earned(const QuizRecord()), isEmpty);
    var r = recordRound(const QuizRecord(), const [Pick('a', true)]);
    expect(earned(r), [BadgeId.first, BadgeId.perfect]);

    for (final (i, t) in DeckType.values.indexed) {
      r = answer(r, 's$i', true, type: t, day: '2026-12-0${i + 1}');
    }
    expect(earned(r), [BadgeId.first, BadgeId.perfect, BadgeId.allTypes, BadgeId.days]);

    for (var i = 4; i < 30; i++) {
      r = answer(r, 's$i', i.isEven);
    }
    expect(earned(r), BadgeId.values);
    final expert = badgeStatus(r).firstWhere((b) => b.id == BadgeId.expert);
    expect([expert.value, expert.goal], [10, 10]);
  });

  test('새로 받은 배지만 알려 줌', () {
    final before = recordRound(const QuizRecord(), const [Pick('a', false)]);
    final after = recordRound(before, const [Pick('b', true)]);
    expect(newBadges(const QuizRecord(), before), [BadgeId.first]);
    expect(newBadges(before, after), [BadgeId.perfect]);
    expect(newBadges(after, after), isEmpty);
  });

  test('저장 · 읽기 · 지우기, 웹과 같은 저장 모양, 이상한 저장 글은 빈 기록', () async {
    final mem = MemoryStore();
    final store = QuizRecordStore(mem);
    expect(store.load().answered, 0);
    final r = recordRound(answer(const QuizRecord(), 'gamgyul', true), const [Pick('a', true)]);
    await store.save(r);
    expect(store.load().toJson(), r.toJson());
    expect(mem.data['jeju-gotgan-quiz-record'], contains('"byType":{"food":1,"region":0,"season":0,"life":0}'));
    await store.clear();
    expect(store.load().answered, 0);

    expect(QuizRecord.parse('{깨진 글').answered, 0);
    final odd = QuizRecord.parse('{"answered":-3,"correct":"x","learned":["a","a",1],"byType":{"food":2}}');
    expect([odd.answered, odd.correct, odd.rightIn(DeckType.food), odd.rightIn(DeckType.region)], [0, 0, 2, 0]);
    expect(odd.learned, ['a']);
  });

  test('날짜는 이 기기 날짜 YYYY-MM-DD', () {
    expect(dayKey(DateTime(2026, 1, 5, 23, 59)), '2026-01-05');
  });

  test('4개 언어 모두 배지 여섯 개의 이름 · 조건', () {
    for (final lang in Lang.values) {
      final t = quizRecordTextOf(lang);
      for (final id in BadgeId.values) {
        expect(t.badges[id]!.name, isNotEmpty, reason: '${lang.name} $id');
        expect(t.badges[id]!.how, isNotEmpty, reason: '${lang.name} $id');
        expect(badgeIcons[id], isNotNull);
      }
    }
  });
}
