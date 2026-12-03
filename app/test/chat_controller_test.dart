import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/controllers/chat_controller.dart';
import 'package:jeju_hanbakwi/controllers/guide_controller.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/quiz.dart';

import 'support.dart';

typedef Reply = ({String reply, ChatLevel level, List<GuideAction> actions});

/// 정해 둔 답을 차례로 돌려주고, 받은 요청을 기억하는 가짜 서버
class ChatApi extends FakeApi {
  final List<Object> replies = []; // Reply 또는 ApiException
  final List<Map<String, Object?>> requests = [];
  Completer<void>? holdChat;

  /// 오늘 남은 무료 횟수(null 이면 서버에 닿지 못함)
  int? usageLeft = 3;
  final List<String> usageCalls = [];

  @override
  Future<int> getGuideUsageLeft(String deviceId) async {
    usageCalls.add(deviceId);
    final left = usageLeft;
    if (left == null) throw const ApiException('꺼짐');
    return left;
  }

  @override
  Future<Reply> postGuideChat({
    required List<Map<String, String>> messages,
    required ChatLevel level,
    required int month,
    Map<String, Object?>? quiz,
    Lang lang = Lang.ko,
    String? deviceId,
    String? userKey,
  }) async {
    requests.add({'messages': messages, 'level': level, 'month': month, 'quiz': quiz, 'lang': lang, 'deviceId': deviceId, 'userKey': userKey});
    final wait = holdChat;
    if (wait != null) await wait.future;
    final r = replies.removeAt(0);
    if (r is ApiException) throw r;
    return r as Reply;
  }
}

Reply answer(String text, [List<GuideAction> actions = const [], ChatLevel level = ChatLevel.easy]) =>
    (reply: text, level: level, actions: actions);

Future<(ChatController, GuideController, ChatApi)> setup() async {
  final api = ChatApi();
  final guide = GuideController(api: api, month: 12);
  await guide.load();
  return (ChatController(api: api, guide: guide, seed: 1), guide, api);
}

void main() {
  test('보내면 답이 붙고, 동작을 지도 · 장소 · 제철 상태에 바로 적용한다(종류마다 첫 번째만)', () async {
    final (chat, guide, api) = await setup();
    api.replies.add(answer('남원 감귤이에요.', const [
      OpenSpecialty('tangerine'),
      OpenSpecialty('shiitake'),
      FilterPlaces('시장', true),
      ShowSeason(3),
    ], ChatLevel.deep));
    final sending = chat.send('  남원 귤 알려줘  ');
    expect(chat.pending, isTrue);
    expect((chat.messages.single as UserMessage).text, '남원 귤 알려줘');
    await sending;
    expect(chat.pending, isFalse);
    expect(chat.level, ChatLevel.deep);
    final reply = chat.messages.last as GuideMessage;
    expect(reply.text, '남원 감귤이에요.');
    expect(reply.actions, hasLength(4)); // 버튼으로는 모두 남김
    expect(guide.specialty?.id, 'tangerine'); // 첫 번째만 적용
    expect(guide.region?.id, 'namwon');
    expect(guide.kind, '시장');
    expect(guide.carFreeOnly, isTrue);
    expect(guide.seasonMonth, 3);
    expect(api.requests.single['month'], 12);
    expect(api.requests.single['messages'], [{'role': 'user', 'text': '남원 귤 알려줘'}]);
  });

  test('퀴즈 내기는 대화 속 문제 칸으로, 힌트를 부탁하면 지금 퀴즈를 함께 보낸다(고르기 전 chosen=null)', () async {
    final (chat, _, api) = await setup();
    api.replies.add(answer('한 문제 낼게요.', const [StartQuiz('tangerine', QuizKind.environment)]));
    await chat.send('감귤 퀴즈 내줘');
    final quiz = chat.messages.last as QuizMessage;
    expect(quiz.quiz.question.specialtyId, 'tangerine');
    expect((chat.messages[1] as GuideMessage).actions, isEmpty); // start_quiz 는 버튼으로 두지 않음

    api.replies.add(answer('해와 관련 있어요.'));
    await chat.send('힌트 줘');
    final sent = api.requests.last;
    expect((sent['quiz'] as Map)['chosen'], isNull);
    expect((sent['quiz'] as Map)['specialty_id'], 'tangerine');
    expect(sent['messages'], hasLength(3)); // 퀴즈 칸은 빼고 글만

    final index = chat.messages.indexWhere((m) => m is QuizMessage);
    final wrong = quiz.quiz.question.options.firstWhere((o) => o.id != quiz.quiz.question.answerId);
    chat.choose(index, wrong.id);
    chat.choose(index, quiz.quiz.question.answerId); // 한 번만 고를 수 있음
    expect((chat.messages[index] as QuizMessage).quiz.chosen, wrong.id);
    api.replies.add(answer('풀이예요.'));
    await chat.send('왜 그게 정답이야?');
    expect((api.requests.last['quiz'] as Map)['chosen'], isNotNull);

    chat.nextQuiz('tangerine');
    expect(chat.messages.last, isA<QuizMessage>());
  });

  test('실패하면 글은 남기고 오류 종류를 보여 주며, 다시 시도할 수 있다', () async {
    final (chat, _, api) = await setup();
    api.replies.add(const ApiException('준비 안 됨', statusCode: 503));
    await chat.send('안녕');
    expect(chat.error, ChatErrorKind.notReady);
    expect(chat.messages.single, isA<UserMessage>());
    api.replies.add(answer('안녕하세요'));
    await chat.retry();
    expect(chat.error, isNull);
    expect((chat.messages.last as GuideMessage).text, '안녕하세요');

    api.replies.add(const ApiException('빠름', statusCode: 429));
    await chat.send('또');
    expect(chat.error, ChatErrorKind.tooFast);
  });

  test('새 대화를 누른 뒤 늦게 온 답은 버리고, 수준은 쉽게로 돌아간다', () async {
    final (chat, _, api) = await setup();
    chat.setLevel(ChatLevel.deep);
    api.holdChat = Completer<void>();
    api.replies.add(answer('늦은 답'));
    final sending = chat.send('질문');
    chat.reset();
    api.holdChat!.complete();
    await sending;
    expect(chat.messages, isEmpty);
    expect(chat.pending, isFalse);
    expect(chat.level, ChatLevel.easy);
  });

  test('빈 글 · 기다리는 중에는 보내지 않는다', () async {
    final (chat, _, api) = await setup();
    await chat.send('   ');
    expect(api.requests, isEmpty);
  });

  test('기기 번호를 늘 보내고, 답을 받으면 남은 무료가 1 줄며, 다 쓰면(402) 키 넣기 안내와 0번', () async {
    final (chat, _, api) = await setup();
    await chat.refreshUsage();
    expect(chat.freeLeft, 3);
    api.replies.add(answer('네'));
    await chat.send('안녕');
    expect(chat.freeLeft, 2);
    expect(api.requests.last['deviceId'], chat.access.deviceId());
    expect(api.requests.last['userKey'], isNull);

    api.replies.add(const ApiException('다 씀', statusCode: 402));
    await chat.send('또');
    expect(chat.error, ChatErrorKind.needKey);
    expect(chat.freeLeft, 0);
  });

  test('키를 넣으면 못 받은 질문을 그 키로 바로 다시 묻고, 무료 횟수는 줄지 않음', () async {
    final (chat, _, api) = await setup();
    await chat.refreshUsage();
    api.replies.add(const ApiException('다 씀', statusCode: 402));
    await chat.send('겨울 채소');
    expect(await chat.saveKey('짧음'), isFalse);
    expect(api.requests, hasLength(1)); // 틀린 모양이면 다시 묻지 않음
    api.replies.add(answer('월동무예요'));
    expect(await chat.saveKey('AIzaTEST_user_key_0123456789abcdefghijk'), isTrue);
    expect(api.requests.last['userKey'], 'AIzaTEST_user_key_0123456789abcdefghijk');
    expect((chat.messages.last as GuideMessage).text, '월동무예요');
    expect(chat.error, isNull);
    expect(chat.freeLeft, 0);
  });

  test('본인 키로 물을 때 400 은 틀린 키, 429 는 키 한도. 키를 지우면 그 안내는 거둠', () async {
    final (chat, _, api) = await setup();
    await chat.saveKey('AIzaTEST_user_key_0123456789abcdefghijk');
    api.replies.add(const ApiException('틀림', statusCode: 400));
    await chat.send('안녕');
    expect(chat.error, ChatErrorKind.badKey);
    api.replies.add(const ApiException('한도', statusCode: 429));
    await chat.retry();
    expect(chat.error, ChatErrorKind.keyLimited);
    await chat.clearKey();
    expect(chat.userKey, isNull);
    expect(chat.error, isNull);
  });

  test('남은 횟수를 못 받으면 모르는 채로(null) 두고 대화는 그대로', () async {
    final (chat, _, api) = await setup();
    api.usageLeft = null;
    await chat.refreshUsage();
    expect(chat.freeLeft, isNull);
    api.replies.add(answer('네'));
    await chat.send('안녕');
    expect(chat.freeLeft, isNull);
  });
}
