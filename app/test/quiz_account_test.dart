// 퀴즈 개선: 틀린 문제 다시 풀기 · 기록 합치기 · 4개 언어 글 · 계정 저장 주소, 그리고 화면(저장 안내 · 다시 풀기 · 지역 버튼 · 계정 저장 켜고 끄기)
import 'dart:convert';

// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/member.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/quiz_record.dart';
import 'package:jeju_hanbakwi/screens/quiz_screen.dart';

import 'member_controller_test.dart' show MemberApi;

/// 계정에 저장한 퀴즈 기록을 기억하는 가짜 서버
class QuizApi extends MemberApi {
  QuizRecord? server;
  final List<String> quizCalls = [];

  @override
  Future<({bool linked, QuizRecord? record})> getQuizRecord(String token) async {
    quizCalls.add('GET');
    return (linked: server != null, record: server);
  }

  @override
  Future<({bool linked, QuizRecord? record})> putQuizRecord(String token, QuizRecord record) async {
    quizCalls.add('PUT');
    server = record;
    return (linked: true, record: record);
  }

  @override
  Future<void> deleteQuizRecord(String token) async {
    quizCalls.add('DELETE');
    server = null;
  }
}

QuizRecord answer(QuizRecord r, String id, bool right, {DeckType type = DeckType.food, String day = '2026-12-04'}) =>
    recordAnswer(r, type: type, specialtyId: id, right: right, day: day);

void main() {
  group('틀린 문제 다시 풀기', () {
    DeckState play(List<bool> rights) {
      var s = startDeck(['a', 'b', 'c', 'd', 'e', 'f'], 1);
      for (final r in rights) {
        s = advance(choose(s, 0, r));
      }
      return s;
    }

    test('판이 끝나면 틀린 문제만 한 판으로, 덱의 다음 자리는 그대로', () {
      final s = play([true, false, false]);
      expect(deckPhase(s), DeckPhase.result);
      final r = retryWrong(s);
      expect(r.round, wrongIds(s));
      expect(r.round, hasLength(2));
      expect(r.pos, s.pos);
      expect(deckPhase(r), DeckPhase.question);
      final done = advance(choose(advance(choose(r, 0, true)), 0, true));
      expect(playNextRound(done).round, s.order.sublist(3, 6));
    });

    test('틀린 것이 없거나 아직 푸는 중이면 그대로', () {
      final all = play([true, true, true]);
      expect(identical(retryWrong(all), all), isTrue);
      final mid = play([false]);
      expect(identical(retryWrong(mid), mid), isTrue);
    });
  });

  test('두 기기 기록 합치기: 수는 큰 쪽, 맞힌 특산물 · 푼 날은 합침', () {
    final a = answer(answer(const QuizRecord(), 'tangerine', true, day: '2026-12-05'), 'omegi', false, day: '2026-12-05');
    final b = answer(const QuizRecord(), 'carrot', true, type: DeckType.season, day: '2026-12-01');
    final m = mergeRecords(a, b);
    expect([m.answered, m.correct], [2, 1]);
    expect([m.rightIn(DeckType.food), m.rightIn(DeckType.season)], [1, 1]);
    expect(m.learned, ['tangerine', 'carrot']);
    expect(m.days, ['2026-12-01', '2026-12-05']);
    expect(sameRecord(mergeRecords(a, a), a), isTrue);
  });

  test('4개 언어 모두 저장 안내 · 계정 저장 · 다시 풀기 · 지역 글', () {
    for (final l in Lang.values) {
      final t = quizRecordTextOf(l);
      for (final s in [t.deviceTitle, t.deviceBody, t.guestHint, t.linkConsent, t.link, t.linkedTitle, t.unlink, t.unlinkAsk, t.syncFailed]) {
        expect(s, isNotEmpty);
      }
      expect(t.retryWrong(2), contains('2'));
      expect(t.goRegion('구좌'), contains('구좌'));
    }
  });

  test('계정 저장 주소: GET · PUT(agree: true) · DELETE, 토큰은 머리글로만', () async {
    final seen = <http.Request>[];
    final record = answer(const QuizRecord(), 'omegi', true);
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async {
        seen.add(req);
        if (req.method == 'DELETE') return http.Response('', 204);
        final body = {'linked': true, 'record': record.toJson(), 'agreed_at': 'a', 'updated_at': 'b'};
        return http.Response.bytes(utf8.encode(jsonEncode(body)), 200, headers: {'content-type': 'application/json'});
      }),
    );
    final got = await api.getQuizRecord('tok-1');
    expect(got.linked, isTrue);
    expect(got.record?.learned, ['omegi']);
    await api.putQuizRecord('tok-1', record);
    await api.deleteQuizRecord('tok-1');
    expect(seen.map((r) => '${r.method} ${r.url.path}'), [
      'GET /members/me/quiz-record',
      'PUT /members/me/quiz-record',
      'DELETE /members/me/quiz-record',
    ]);
    expect(jsonDecode(seen[1].body), {'agree': true, 'record': record.toJson()});
    for (final r in seen) {
      expect(r.headers['Authorization'], 'Bearer tok-1');
    }
  });

  group('퀴즈 화면', () {
    Future<void> tapVisible(WidgetTester tester, Finder f) async {
      await tester.scrollUntilVisible(f, 200);
      // 화면 가운데로: 맨 위 가장자리는 위로 올릴 때 다시 나타나는 머리말에 가려질 수 있어서요(home_shell).
      await Scrollable.ensureVisible(tester.element(f), alignment: 0.5);
      await tester.pumpAndSettle();
      await tester.tap(f);
      await tester.pumpAndSettle();
    }

    Future<void> openQuiz(WidgetTester tester, QuizApi api, {MemoryStore? tokens, QuizRecordStore? records}) async {
      tester.view.physicalSize = const Size(390 * 3, 844 * 3);
      tester.view.devicePixelRatio = 3;
      addTearDown(tester.view.reset);
      tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
      addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
      await tester.runAsync(loadQuizBank);
      await tester.pumpWidget(JejuApp(api: api, memberTokens: MemberTokenStore(tokens ?? MemoryStore()), quizRecords: records));
      await tester.pumpAndSettle();
      await tester.tap(find.text('퀴즈'));
      await tester.pumpAndSettle();
    }

    testWidgets('손님: 눈에 띄는 "이 기기에만 저장" 안내, 판이 끝나면 틀린 문제 다시 풀기 · 지역 버튼', (tester) async {
      final api = QuizApi();
      await openQuiz(tester, api);
      final quiz = find.byType(QuizScreen);
      Finder inQuiz(Finder f) => find.descendant(of: quiz, matching: f);

      await tester.scrollUntilVisible(find.byKey(const Key('quiz-storage-device')), 200);
      expect(find.text('이 기기에만 저장돼요'), findsOneWidget);
      expect(find.text('로그인하면 원할 때 내 계정에도 저장할 수 있어요.'), findsOneWidget);
      expect(find.byKey(const Key('quiz-link')), findsNothing);
      expect(api.quizCalls, isEmpty);

      // 답을 고르면 "○○ 지도에서 보기"
      final options = inQuiz(find.byType(OutlinedButton));
      await tester.scrollUntilVisible(options.first, -200);
      await tapVisible(tester, options.first);
      expect(inQuiz(find.textContaining('지도에서 보기')), findsWidgets);

      // 틀린 문제가 나오도록 판이 끝날 때까지 보기 고르기: 첫 보기가 다 맞을 수도 있어 틀린 보기를 고릅니다.
      await tapVisible(tester, inQuiz(find.text('다음 문제')));
      for (var i = 0; i < 2; i++) {
        // 정답이 아닌 보기(답 표시가 붙지 않는 것)를 알 수 없으니 마지막 보기를 고름
        await tapVisible(tester, options.last);
        await tapVisible(tester, inQuiz(find.text(i < 1 ? '다음 문제' : '이번에 알게 된 것 보기')));
      }
      final retry = find.byKey(const Key('quiz-retry-wrong'));
      expect(retry, findsOneWidget); // 마지막 보기를 고르면 이 가짜 자료에서는 틀린 문제가 생김
      {
        await tapVisible(tester, retry);
        // 틀린 문제로 새 판: 다시 보기를 고를 수 있고, 판 결과 화면은 닫힘
        expect(retry, findsNothing);
        expect(inQuiz(find.text('다음 3문제 풀기')), findsNothing);
        expect(options, findsWidgets);
      }
    });

    testWidgets('회원: 동의하고 계정에 저장 → 서버에 합친 기록, 끄기(확인 창) → 서버 기록 지움', (tester) async {
      final api = QuizApi();
      api.members['jeju_fan'] = (nickname: '감귤러버', password: 'abcd1234');
      api.sessions['tok-1'] = 'jeju_fan';
      final tokens = MemoryStore();
      await MemberTokenStore(tokens).save('tok-1');
      final records = QuizRecordStore(MemoryStore());
      await records.save(answer(const QuizRecord(), 'omegi', true));
      await openQuiz(tester, api, tokens: tokens, records: records);

      await tester.scrollUntilVisible(find.byKey(const Key('quiz-link')), 200);
      expect(api.quizCalls, ['GET']); // 연결돼 있는지만 물음
      expect(find.textContaining('동의하면 퀴즈 기록'), findsOneWidget);

      await tapVisible(tester, find.byKey(const Key('quiz-link')));
      expect(api.server?.learned, ['omegi']);
      expect(find.byKey(const Key('quiz-storage-linked')), findsOneWidget);
      expect(find.text('내 계정에 저장 중'), findsOneWidget);

      await tapVisible(tester, find.byKey(const Key('quiz-unlink')));
      await tester.tap(find.byKey(const Key('quiz-unlink-ok')));
      await tester.pumpAndSettle();
      expect(api.server, isNull);
      expect(api.quizCalls.last, 'DELETE');
      expect(find.byKey(const Key('quiz-storage-device')), findsOneWidget);
      // 기기 기록은 남음
      expect(records.load().learned, ['omegi']);
    });

    testWidgets('회원: 이미 계정에 저장돼 있으면 열 때 기기 기록과 합침', (tester) async {
      final api = QuizApi()..server = answer(answer(const QuizRecord(), 'carrot', true), 'tangerine', true);
      api.members['jeju_fan'] = (nickname: '감귤러버', password: 'abcd1234');
      api.sessions['tok-1'] = 'jeju_fan';
      final tokens = MemoryStore();
      await MemberTokenStore(tokens).save('tok-1');
      final records = QuizRecordStore(MemoryStore());
      await records.save(answer(const QuizRecord(), 'omegi', true));
      await openQuiz(tester, api, tokens: tokens, records: records);

      await tester.scrollUntilVisible(find.byKey(const Key('quiz-storage-linked')), 200);
      expect(records.load().learned, containsAll(['omegi', 'carrot', 'tangerine']));
      expect(api.server?.learned, containsAll(['omegi', 'carrot', 'tangerine']));
    });
  });
}
