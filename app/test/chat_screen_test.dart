// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/app_scope.dart';
import 'package:jeju_hanbakwi/chat.dart';
import 'package:jeju_hanbakwi/screens/chat_screen.dart';
import 'package:jeju_hanbakwi/screens/home_shell.dart';

import 'chat_controller_test.dart' show ChatApi, answer;

/// 가짜 서버로 앱을 띄워 학습 안내자 화면 흐름을 확인합니다. (진짜 Gemini 는 부르지 않음)
void main() {
  Future<void> pumpApp(WidgetTester tester, ChatApi api) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    // 첫 화면 사진이 7초마다 바뀌고 천천히 움직이면 pumpAndSettle 이 끝나지 않아, 기기의 "동작 줄이기"를 켠 채로 띄웁니다.
    // (사진 바뀌기 자체는 hero_test.dart 에서 따로 확인)
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    // 퀴즈 탭이 읽는 문제은행을 진짜 시간에서 먼저 읽어 둡니다(가짜 시계 안에서는 파일 읽기가 끝나지 않아 pumpAndSettle 이 멈춤).
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: api));
    await tester.pumpAndSettle();
  }

  AppScope scopeOf(WidgetTester tester) => AppScope.of(tester.element(find.byType(HomeShell, skipOffstage: false)));

  Future<void> openChat(WidgetTester tester) async {
    await tester.tap(find.text('곳간이에게 묻기'));
    await tester.pumpAndSettle();
  }

  testWidgets('열면 소개 · AI 안내 · 예시 질문, 예시를 누르면 답과 동작 버튼, 지도 버튼 → 대화를 닫고 지도에서 그 지역', (tester) async {
    final api = ChatApi()
      ..replies.add(answer('남원은 귤이 유명해요.', const [SelectRegion('namwon'), OpenSpecialty('tangerine')]));
    await pumpApp(tester, api);
    expect(find.byKey(const Key('gotgani-face')), findsOneWidget); // 여는 버튼의 곳간이 얼굴
    await openChat(tester);
    expect(find.byType(ChatScreen), findsOneWidget);
    expect(find.text('곳간이'), findsOneWidget); // 대화 화면 제목
    expect(find.textContaining('저는 제주의 곳간을 지키는 곳간이예요'), findsOneWidget);
    expect(find.textContaining('AI 답이라 틀릴 수 있으니'), findsOneWidget);

    await tester.tap(find.text('겨울에 제주에서 나는 채소 알려줘'));
    await tester.pumpAndSettle();
    expect(find.text('남원은 귤이 유명해요.'), findsOneWidget);
    // 제목 옆 + 답 옆에 곳간이 얼굴
    expect(find.byKey(const Key('gotgani-face')), findsNWidgets(2));
    expect(find.text('노지 감귤 자세히 보기'), findsOneWidget);
    // 답이 오면 상태는 바로 바뀜(종류마다 첫 번째)
    expect(scopeOf(tester).guide.specialty?.id, 'tangerine');

    await tester.tap(find.textContaining('지도에서 남원'));
    await tester.pumpAndSettle();
    expect(find.byType(ChatScreen), findsNothing);
    expect(scopeOf(tester).shell.tab, ShellController.mapTab);
    expect(scopeOf(tester).guide.region?.id, 'namwon');
  });

  testWidgets('차 없이 시장 버튼 → 만날 곳 탭, 제철 버튼 → 제철 탭에 "n월이 제철"과 이번 달로 돌아가기', (tester) async {
    final api = ChatApi()..replies.add(answer('시장이에요.', const [FilterPlaces('시장', true), ShowSeason(4)]));
    await pumpApp(tester, api);
    final thisMonth = scopeOf(tester).guide.month;
    await openChat(tester);
    await tester.enterText(find.byType(TextField), '차 없이 갈 수 있는 시장');
    await tester.tap(find.byTooltip('보내기'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('차 없이 갈 수 있는 시장 보기'));
    await tester.pumpAndSettle();
    expect(scopeOf(tester).shell.tab, ShellController.placesTab);
    expect(scopeOf(tester).guide.carFreeOnly, isTrue);
    expect(scopeOf(tester).guide.kind, '시장');

    await openChat(tester);
    await tester.tap(find.text('4월 제철 보기'));
    await tester.pumpAndSettle();
    expect(scopeOf(tester).shell.tab, ShellController.seasonTab);
    if (thisMonth != 4) {
      expect(find.text('4월이 제철'), findsOneWidget);
      await tester.tap(find.text('이번 달로 돌아가기'));
      await tester.pumpAndSettle();
      expect(scopeOf(tester).guide.seasonMonth, thisMonth);
    }
  });

  testWidgets('대화 속 퀴즈: 보기를 고르면 결과와 풀이, 힌트 버튼은 "왜 그게 정답이야?"로 바뀜', (tester) async {
    final api = ChatApi()..replies.add(answer('한 문제 낼게요.', const [StartQuiz('tangerine', null)]));
    await pumpApp(tester, api);
    await openChat(tester);
    await tester.tap(find.text('구좌 당근에 대해 퀴즈 내줘'));
    await tester.pumpAndSettle();
    expect(find.text('퀴즈'), findsOneWidget);
    expect(find.text('힌트 줘'), findsOneWidget);

    final chat = scopeOf(tester).chat;
    final quiz = (chat.messages.last as QuizMessage).quiz.question;
    final answerLabel = quiz.options.firstWhere((o) => o.id == quiz.answerId).label;
    await tester.tap(find.widgetWithText(OutlinedButton, answerLabel));
    await tester.pumpAndSettle();
    expect(find.textContaining('정답'), findsWidgets);
    expect(find.text('왜 그게 정답이야?'), findsOneWidget);

    api.replies.add(answer('그래서 정답이에요.'));
    await tester.tap(find.text('왜 그게 정답이야?'));
    await tester.pumpAndSettle();
    expect(find.text('그래서 정답이에요.'), findsOneWidget);
    expect((api.requests.last['quiz'] as Map)['chosen'], isNotNull);
  });

  testWidgets('준비 안 됨(503)이면 안내만, 실패(502)면 다시 시도 버튼', (tester) async {
    final api = ChatApi()
      ..replies.add(const ApiException('x', statusCode: 503))
      ..replies.add(const ApiException('x', statusCode: 502))
      ..replies.add(answer('이제 답해요.'));
    await pumpApp(tester, api);
    await openChat(tester);
    await tester.tap(find.text('오메기떡으로 어떤 걸 만들 수 있어?'));
    await tester.pumpAndSettle();
    expect(find.text('곳간이가 아직 준비 중이에요. 잠시 뒤에 다시 와 주세요.'), findsOneWidget);
    expect(find.text('다시 시도'), findsNothing);

    await tester.enterText(find.byType(TextField), '다시');
    await tester.testTextInput.receiveAction(TextInputAction.send);
    await tester.pumpAndSettle();
    expect(find.text('답을 받지 못했어요. 다시 시도해 주세요.'), findsOneWidget);
    await tester.tap(find.text('다시 시도'));
    await tester.pumpAndSettle();
    expect(find.text('이제 답해요.'), findsOneWidget);
  });

  testWidgets('남은 무료 줄 → 다 쓰면(402) 안내와 "내 키 넣기" → 키 칸에 넣고 저장하면 그 키로 바로 답, 줄은 "내 키로 묻는 중"', (tester) async {
    final api = ChatApi()
      ..replies.add(const ApiException('다 씀', statusCode: 402))
      ..replies.add(answer('내 키로 답해요.'));
    await pumpApp(tester, api);
    await openChat(tester);
    expect(find.text('오늘 무료 3/3번 남음'), findsOneWidget);

    await tester.tap(find.text('오메기떡으로 어떤 걸 만들 수 있어?'));
    await tester.pumpAndSettle();
    expect(find.text('오늘 무료 3번을 다 썼어요. 본인 Gemini API 키를 넣으면 계속 물을 수 있어요.'), findsOneWidget);
    expect(find.text('오늘 무료 0/3번 남음'), findsOneWidget);
    expect(find.text('다시 시도'), findsNothing);

    await tester.tap(find.widgetWithText(TextButton, '내 키 넣기').last);
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const ValueKey('chat-key-input')), 'abc');
    await tester.tap(find.text('저장'));
    await tester.pumpAndSettle();
    expect(find.textContaining('키 모양이 아니에요'), findsOneWidget);

    await tester.enterText(find.byKey(const ValueKey('chat-key-input')), 'AIzaTEST_user_key_0123456789abcdefghijk');
    await tester.tap(find.text('저장'));
    await tester.pumpAndSettle();
    expect(find.text('내 키로 답해요.'), findsOneWidget);
    expect(find.text('내 키로 묻는 중 (AIza…hijk)'), findsOneWidget);
    expect(api.requests.last['userKey'], 'AIzaTEST_user_key_0123456789abcdefghijk');
  });
}
