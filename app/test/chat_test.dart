import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/quiz.dart';

import 'quiz_test.dart' show quizRegions;

String factor(String f) => '[$f]';

http.Response jsonResponse(Object body, int status) =>
    http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});

void main() {
  group('안내자 응답의 동작 읽기', () {
    test('서버가 뺀 칸은 null · 거짓으로, 모르는 동작과 id 없는 동작은 버린다', () {
      expect(
        toGuideActions([
          {'type': 'select_region', 'id': 'gujwa'},
          {'type': 'open_specialty', 'id': 'carrot'},
          {'type': 'open_place'},
          {'type': 'filter_places', 'car_free': true},
          {'type': 'filter_places', 'kind': '시장'},
          {'type': 'show_season', 'month': 12},
          {'type': 'show_season', 'month': 0},
          {'type': 'start_quiz', 'specialty_id': 'carrot', 'quiz_kind': 'nutrient'},
          {'type': 'start_quiz', 'quiz_kind': 'riddle'},
          {'type': 'launch'},
          null,
        ]),
        const [
          SelectRegion('gujwa'),
          OpenSpecialty('carrot'),
          FilterPlaces(null, true),
          FilterPlaces('시장', false),
          ShowSeason(12),
          StartQuiz('carrot', QuizKind.nutrient),
          StartQuiz(null, null),
        ],
      );
      expect(toGuideActions(null), isEmpty);
    });

    test('바로 적용할 동작은 종류마다 첫 번째만', () {
      expect(
        actionsToApply(const [OpenSpecialty('carrot'), SelectRegion('gujwa'), OpenSpecialty('radish'), ShowSeason(12)]),
        const [OpenSpecialty('carrot'), SelectRegion('gujwa'), ShowSeason(12)],
      );
    });
  });

  group('서버로 보낼 대화', () {
    test('퀴즈 칸은 빼고 글만, 최근 12개, 마지막이 사용자 글일 때만', () {
      final msgs = <ChatMessage>[
        for (var i = 0; i < 10; i++) ...[UserMessage('질문 $i'), GuideMessage('답 $i', const [])],
        QuizMessage(ChatQuiz(chatQuestion(quizRegions(), null, QuizKind.season, 1)!)),
        const UserMessage('힌트 줘'),
      ];
      final h = historyForServer(msgs);
      expect(h, hasLength(12));
      expect(h.last, {'role': 'user', 'text': '힌트 줘'});
      expect(historyForServer(const [GuideMessage('안녕', [])]), isEmpty);
    });

    test('긴 글은 서버 제한(사용자 500자 · 안내자 2000자)에 맞춰 자른다', () {
      final h = historyForServer([GuideMessage('가' * 3000, const []), UserMessage('나' * 800)]);
      expect(h[0]['text']!.length, 2000);
      expect(h[1]['text']!.length, 500);
    });
  });

  group('대화 속 퀴즈', () {
    test('특산물을 정하면 그 특산물에 대한 문제를 낸다', () {
      for (final id in ['tangerine', 'green-tea']) {
        expect(chatQuestion(quizRegions(), id, null, 1)?.specialtyId, id);
      }
      final q = chatQuestion(quizRegions(), 'tangerine', QuizKind.environment, 5)!;
      expect(q.kind, QuizKind.environment);
      expect(q.specialtyId, 'tangerine');
    });

    test('그 특산물로 낼 문제가 없으면 아무 문제나, 데이터가 없으면 null', () {
      final q = chatQuestion(quizRegions(), 'omegi', QuizKind.environment, 1);
      expect(q?.kind, QuizKind.environment);
      expect(chatQuestion(const [], 'omegi', null, 1), isNull);
    });

    test('힌트용 퀴즈: 고르기 전에는 chosen 이 null, 환경 보기는 그 언어 이름으로', () {
      final question = chatQuestion(quizRegions(), 'green-tea', QuizKind.environment, 1)!;
      final before = quizForServer(ChatQuiz(question), '물음', factor);
      expect(before['chosen'], isNull);
      expect(before['answer'], anyOf('[흙]', '[물]')); // 녹차 환경 글은 흙 · 물 두 가지
      expect(before['options'], hasLength(4));
      final wrong = question.options.firstWhere((o) => o.id != question.answerId);
      expect(quizForServer(ChatQuiz(question).choose(wrong.id), 'q', factor)['chosen'], '[${wrong.label}]');
    });
  });

  group('안내자 부르기', () {
    test('POST /guide/chat?lang= 로 보내고 동작을 앱용으로 바꿔 돌려준다', () async {
      late Uri sent;
      late Map<String, dynamic> body;
      final api = ApiClient(
        baseUrl: 'http://api',
        client: MockClient((req) async {
          sent = req.url;
          body = jsonDecode(req.body) as Map<String, dynamic>;
          return jsonResponse({'reply': '구좌예요', 'level': 'deep', 'actions': [{'type': 'select_region', 'id': 'gujwa'}]}, 200);
        }),
      );
      final out = await api.postGuideChat(messages: const [{'role': 'user', 'text': '구좌'}], level: ChatLevel.easy, month: 12, lang: Lang.en);
      expect(sent.path, '/guide/chat');
      expect(sent.queryParameters['lang'], 'en');
      expect(body['month'], 12);
      expect(body['level'], 'easy');
      expect(out.reply, '구좌예요');
      expect(out.level, ChatLevel.deep);
      expect(out.actions, const [SelectRegion('gujwa')]);
    });

    test('실패하면 오류 번호를 담아 던지고, 503 · 429 는 안내를 따로 한다', () async {
      final api = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => jsonResponse({'detail': 'x'}, 503)));
      await expectLater(
        api.postGuideChat(messages: const [{'role': 'user', 'text': 'a'}], level: ChatLevel.easy, month: 1),
        throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 503)),
      );
      expect(chatErrorKind(503), ChatErrorKind.notReady);
      expect(chatErrorKind(429), ChatErrorKind.tooFast);
      expect(chatErrorKind(502), ChatErrorKind.failed);
      expect(chatErrorKind(null), ChatErrorKind.failed);
    });
  });
}
