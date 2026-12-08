// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/quiz_record.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/screens/specialty_detail_screen.dart';
import 'package:jeju_hanbakwi/widgets/festival_calendar.dart';
import 'package:jeju_hanbakwi/screens/quiz_screen.dart';

import 'support.dart';

/// 가짜 서버로 앱 전체를 띄워 화면 흐름을 확인합니다. (사진은 테스트에서 못 불러오므로 분류 그림으로 나옵니다)
void main() {
  /// 화면 밖에 있으면 내려서 보이게 한 뒤 누릅니다.
  Future<void> tapVisible(WidgetTester tester, Finder f) async {
    await tester.scrollUntilVisible(f, 200);
    // 화면 가운데로: 맨 위 가장자리는 위로 올릴 때 다시 나타나는 머리말에 가려질 수 있어서요(home_shell).
    await Scrollable.ensureVisible(tester.element(f), alignment: 0.5);
    await tester.pumpAndSettle();
    await tester.tap(f);
    await tester.pumpAndSettle();
  }

  /// 상세 화면 안에서만 찾습니다(첫 화면의 "이렇게 배워요"에도 같은 단계 제목이 있어서).
  Finder inDetail(String text) => find.descendant(of: find.byType(SpecialtyDetailScreen), matching: find.text(text));

  Future<void> pumpApp(WidgetTester tester, FakeApi api, {QuizRecordStore? records}) async {
    // 휴대폰 크기(390 × 844)로 띄웁니다.
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    // 첫 화면 사진이 7초마다 바뀌고 천천히 움직이면 pumpAndSettle 이 끝나지 않아, 기기의 "동작 줄이기"를 켠 채로 띄웁니다.
    // (사진 바뀌기 자체는 hero_test.dart 에서 따로 확인)
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    // 퀴즈 탭이 읽는 문제은행을 진짜 시간에서 먼저 읽어 둡니다(가짜 시계 안에서는 파일 읽기가 끝나지 않아 pumpAndSettle 이 멈춤).
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: api, quizRecords: records));
    await tester.pumpAndSettle();
  }

  testWidgets('서버가 꺼져 있으면 안내와 다시 시도 → 되살아나면 지도', (tester) async {
    final api = FakeApi(fail: true);
    await pumpApp(tester, api);
    expect(find.text('서버에 연결할 수 없어요.'), findsOneWidget);

    api.fail = false;
    await tester.tap(find.text('다시 시도'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('지역과 특산물 지도'), 200);
    expect(find.text('지역과 특산물 지도'), findsOneWidget);
  });

  testWidgets('데이터가 비어 있으면 빈 결과 안내', (tester) async {
    await pumpApp(tester, FakeApi(empty: true));
    expect(find.text('아직 등록된 특산물이 없어요.'), findsOneWidget);
  });

  testWidgets('지역 이름 버튼 → 지역 설명과 공공데이터 → 특산물 상세', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.scrollUntilVisible(find.text('지도에서 지역을 눌러 보세요.'), 200);
    expect(find.text('지도에서 지역을 눌러 보세요.'), findsOneWidget);

    // 지역 이름 버튼은 인사말·지도 아래에 있어 먼저 화면에 보이게 내립니다.
    final chip = find.widgetWithText(ChoiceChip, '남원');
    await tester.scrollUntilVisible(chip, 200);
    await tester.ensureVisible(chip);
    await tester.pumpAndSettle();
    await tester.tap(chip);
    await tester.pumpAndSettle();
    expect(find.text('귤밭이 가장 넓은 곳'), findsOneWidget);
    expect(find.text('127,474톤'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('노지 감귤'), 200);
    await tester.ensureVisible(find.text('노지 감귤'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('노지 감귤'));
    await tester.pumpAndSettle();
    expect(find.byType(SpecialtyDetailScreen), findsOneWidget);
    // ③ 어떻게 써 왔을까: 단계가 늘어 아래쪽에 있으므로 내려서 확인합니다.
    await tester.scrollUntilVisible(inDetail('노지 감귤 의 역사'), 200);
    expect(inDetail('노지 감귤 의 역사'), findsOneWidget);
  });

  testWidgets('첫 화면: 교육 목적 인사말과 "이렇게 배워요" 네 단계', (tester) async {
    await pumpApp(tester, FakeApi());
    expect(find.text('제주의 땅과 바다가 키운 재료, 사람들의 손으로 이어진 맛.'), findsOneWidget);
    expect(find.text('이렇게 배워요'), findsOneWidget);
    for (final step in ['어디서 날까', '왜 거기서 날까', '어떻게 써 왔을까', '요즘은 어떻게 즐길까']) {
      expect(find.textContaining(step, findRichText: true), findsOneWidget, reason: step);
    }
    // 지도는 "찾아보는 학습 도구"라는 설명
    await tester.scrollUntilVisible(find.textContaining('학습 도구'), 200);
    expect(find.textContaining('학습 도구'), findsOneWidget);
  });

  testWidgets('특산물 상세: 다섯 단계가 차례대로, 성분은 접힌 참고 정보', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('모든 특산물'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('노지 감귤'));
    await tester.pumpAndSettle();

    // ① 나는 곳: 지역 이름은 글자 모양을 섞은 Text.rich 라 findRichText 로 찾습니다.
    expect(find.descendant(of: find.byType(SpecialtyDetailScreen), matching: find.textContaining('남원', findRichText: true)), findsWidgets);
    // 노지 감귤은 기르는 과일이라 "자랄까"로 묻습니다(음식 · 수산물은 다른 물음).
    final titles = ['어디서 자랄까', '왜 거기서 잘 자랄까', '어떻게 써 왔을까', '요즘은 어떻게 즐길까', '더 알아보기'];
    // 아래로만 내리며 차례로 찾으므로, 찾아지면 위에서 아래로 이 순서대로 있다는 뜻입니다.
    for (final title in titles) {
      await tester.scrollUntilVisible(inDetail(title), 100); // 200 씩이면 ② 가 접혀 짧아진 뒤 ④ 제목을 건너뛰어 지나침
      expect(inDetail(title), findsOneWidget, reason: title);
    }

    // 성분은 처음에 접혀 있고, 누르면 보이며 "치료 효과가 아님" 안내가 함께 나옵니다.
    // 성분 이름은 Text.rich 라 findRichText 로 찾습니다.
    final vitamin = find.descendant(of: find.byType(SpecialtyDetailScreen), matching: find.textContaining('비타민 C', findRichText: true));
    expect(vitamin, findsNothing);
    await tapVisible(tester, inDetail('참고: 들어 있는 성분 보기'));
    expect(vitamin, findsOneWidget);
    expect(inDetail('일반적인 영양 정보이며 치료 효과를 뜻하지 않아요.'), findsOneWidget);
  });

  testWidgets('상세의 "퀴즈로 확인하기" → 퀴즈 탭으로 옮긴다', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('모든 특산물'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('노지 감귤'));
    await tester.pumpAndSettle();
    await tapVisible(tester, inDetail('퀴즈로 확인하기'));
    expect(find.byType(SpecialtyDetailScreen), findsNothing);
    expect(find.text('둘러보고 알아차리기'), findsOneWidget);
  });

  testWidgets('퀴즈 기록 · 배지: 첫 판을 끝내면 새 배지 알림, 기록 카드에 쌓이고 저장 → 기록 지우기', (tester) async {
    final records = QuizRecordStore(MemoryStore());
    await pumpApp(tester, FakeApi(), records: records);
    await tester.tap(find.text('퀴즈'));
    await tester.pumpAndSettle();
    final quiz = find.byType(QuizScreen);
    Finder inQuiz(Finder f) => find.descendant(of: quiz, matching: f);
    final options = inQuiz(find.byType(OutlinedButton));

    // 처음: 빈 기록 안내, 배지는 모두 아직
    await tester.scrollUntilVisible(find.byKey(const Key('quiz-record')), 200);
    expect(find.textContaining('아직 푼 문제가 없어요'), findsOneWidget);
    expect(find.text('받음'), findsNothing);

    await tester.scrollUntilVisible(options.first, -200);
    for (var i = 0; i < 3; i++) {
      await tapVisible(tester, options.first);
      await tapVisible(tester, inQuiz(find.text(i < 2 ? '다음 문제' : '이번에 알게 된 것 보기')));
    }
    expect(find.byKey(const Key('quiz-new-badges')), findsOneWidget);
    expect(find.text('새 배지를 받았어요!'), findsOneWidget);
    expect(find.textContaining('🌱 첫걸음'), findsOneWidget);

    final saved = records.load();
    expect([saved.answered, saved.rounds], [3, 1]);
    await tester.scrollUntilVisible(find.byKey(const Key('badge-first')), 200);
    expect(find.descendant(of: find.byKey(const Key('badge-first')), matching: find.text('받음')), findsOneWidget);
    expect(find.descendant(of: find.byKey(const Key('badge-steady')), matching: find.text('3 / 30')), findsOneWidget);

    // 다음 판으로 가면 새 배지 알림은 사라짐
    await tapVisible(tester, inQuiz(find.text('다음 3문제 풀기')));
    expect(find.byKey(const Key('quiz-new-badges')), findsNothing);

    // 기록 지우기(확인 창) → 빈 기록
    await tapVisible(tester, find.byKey(const Key('quiz-record-clear')));
    await tester.tap(find.byKey(const Key('quiz-record-clear-ok')));
    await tester.pumpAndSettle();
    expect(find.textContaining('아직 푼 문제가 없어요'), findsOneWidget);
    expect(records.load().answered, 0);
  });

  testWidgets('저장된 퀴즈 기록은 앱을 다시 열어도 보임', (tester) async {
    final records = QuizRecordStore(MemoryStore());
    await records.save(recordRound(
        recordAnswer(const QuizRecord(), type: DeckType.food, specialtyId: 'gamgyul', right: true, day: '2026-12-04'),
        const [Pick('x', true)]));
    await pumpApp(tester, FakeApi(), records: records);
    await tester.tap(find.text('퀴즈'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.byKey(const Key('badge-perfect')), 200);
    expect(find.text('100%'), findsOneWidget);
    expect(find.descendant(of: find.byKey(const Key('badge-perfect')), matching: find.text('받음')), findsOneWidget);
  });

  testWidgets('퀴즈 탭: 3문제씩 풀고 → 새로 알게 된 것 · 점수 → 덱을 다 풀면 다시 풀기, 자세히 보기 → 상세', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('퀴즈'));
    await tester.pumpAndSettle();
    final quiz = find.byType(QuizScreen);
    Finder inQuiz(Finder f) => find.descendant(of: quiz, matching: f);
    final options = inQuiz(find.byType(OutlinedButton));

    // 가짜 데이터(오메기떡 · 감귤 · 표고)로는 문제은행 4문제가 나옵니다: 3문제 + 1문제.
    Future<void> answerAll(int n) async {
      for (var i = 0; i < n; i++) {
        expect(inQuiz(find.text('${i + 1} / $n')), findsOneWidget);
        expect(options, findsNWidgets(3));
        await tapVisible(tester, options.first);
        // 맞혔든 틀렸든 결과 글과 그 특산물 "자세히 보기"가 나오고, 보기는 더 누를 수 없습니다.
        expect(inQuiz(find.textContaining(RegExp('맞았어요|아쉬워요'))), findsOneWidget);
        expect(inQuiz(find.textContaining('자세히 보기')), findsOneWidget);
        await tester.tap(options.last, warnIfMissed: false);
        await tester.pumpAndSettle();
        expect(inQuiz(find.textContaining(RegExp('맞았어요|아쉬워요'))), findsOneWidget);
        await tapVisible(tester, inQuiz(find.text(i + 1 < n ? '다음 문제' : '이번에 알게 된 것 보기')));
      }
    }

    await answerAll(3);
    expect(inQuiz(find.text('이번에 새로 알게 된 것')), findsOneWidget);
    expect(inQuiz(find.textContaining(RegExp(r'^3문제 중 \d개를 맞혔어요'))), findsOneWidget);
    expect(inQuiz(find.textContaining('지금까지 3문제 중')), findsOneWidget);
    expect(inQuiz(find.textContaining('자세히 보기')), findsNWidgets(3));
    await tapVisible(tester, inQuiz(find.text('다음 3문제 풀기')));

    await answerAll(1);
    expect(inQuiz(find.text('준비한 문제를 모두 풀었어요')), findsOneWidget);
    expect(inQuiz(find.textContaining(RegExp(r'^모두 4문제 중 \d개를 맞혔어요'))), findsOneWidget);
    await tapVisible(tester, inQuiz(find.text('다시 풀기')));
    // 첫 문제로 돌아옴(아래 기록 카드의 배지 진행도 '꾸준함 1 / 3' 과 글이 같아서 굵은 문제 번호만 봄)
    expect(inQuiz(find.byWidgetPredicate((w) => w is Text && w.data == '1 / 3' && w.style?.fontWeight == FontWeight.w700)), findsOneWidget);

    // 고른 뒤 "○○ 자세히 보기"(특산물 이름) → 그 특산물 상세
    await tapVisible(tester, options.first);
    await tapVisible(tester, inQuiz(find.textContaining('자세히 보기')));
    expect(find.byType(SpecialtyDetailScreen), findsOneWidget);
  });

  testWidgets('상세의 "만날 수 있는 곳" → 지도 탭에서 그 장소 안내가 열린다', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('모든 특산물'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('노지 감귤'));
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(find.text('귤밭 카페'), 300);
    await tester.ensureVisible(find.text('귤밭 카페'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('귤밭 카페'));
    await tester.pumpAndSettle();

    expect(find.byType(SpecialtyDetailScreen), findsNothing);
    expect(find.text('귤밭 안의 카페'), findsOneWidget); // 장소 안내 카드
    expect(find.text('만날 수 있는 특산물'), findsOneWidget);
    // 카카오맵 링크가 없는 장소(옛 서버)는 버튼을 숨김
    expect(find.text('카카오맵에서 보기'), findsNothing);
  });

  testWidgets('장소 안내 카드: 카카오맵 링크가 있으면 "카카오맵에서 보기" 버튼', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('만날 곳'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('동문재래시장'));
    await tester.pumpAndSettle();
    expect(find.text('제주에서 가장 오래된 상설 시장'), findsWidgets);
    await tester.scrollUntilVisible(find.text('카카오맵에서 보기'), 200);
    expect(find.text('카카오맵에서 보기'), findsOneWidget);
  });

  testWidgets('만날 곳 탭: 종류 거르기', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('만날 곳'));
    await tester.pumpAndSettle();
    expect(find.text('3곳'), findsOneWidget);

    await tester.tap(find.text('카페').last);
    await tester.pumpAndSettle();
    expect(find.text('1곳'), findsOneWidget);
    expect(find.text('동문재래시장'), findsNothing);
  });

  testWidgets('제철·축제 탭: 4월을 고르면 축제 카드(날짜 · 장소 · 체험 · 공식 링크 · 확인한 날)', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('제철·축제'));
    await tester.pumpAndSettle();

    final april = find.descendant(of: find.byType(FestivalCalendar), matching: find.text('4월'));
    await tapVisible(tester, april);
    await tester.scrollUntilVisible(find.text('귤꽃 축제'), 200);
    expect(find.text('4월의 축제'), findsOneWidget);
    expect(find.text('확인한 최근 일정: 2026 · 4월 18일 (토) – 4월 19일 (일)'), findsOneWidget);
    expect(find.text('체험 있음'), findsOneWidget);
    expect(find.text('구경·맛보기'), findsOneWidget); // 체험 없는 축제
    expect(find.text('날짜를 확인하지 못했어요'), findsOneWidget);
    expect(find.text('공식 안내'), findsOneWidget); // 공식 주소가 없는 축제는 출처만
    expect(find.text('일정 출처'), findsNWidgets(2));
    expect(find.text('2026-12-02 확인'), findsNWidgets(2));
  });

  testWidgets('축제의 "지도에서 보기" → 지도 탭에서 그 지역 설명과 장소의 가는 길', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('제철·축제'));
    await tester.pumpAndSettle();
    await tapVisible(tester, find.descendant(of: find.byType(FestivalCalendar), matching: find.text('4월')));
    await tapVisible(tester, find.text('지도에서 보기').first);

    expect(find.text('귤밭 안의 카페'), findsOneWidget); // 장소 안내 카드
    expect(find.text('가는 길'), findsOneWidget);
    expect(find.text('버스가 드물어 차로 가는 편이 좋아요'), findsOneWidget);
    // 지역 설명: 왜 여기서 잘 자랄까 · 마을 이야기
    await tester.scrollUntilVisible(find.text('해녀의 마을'), 300);
    expect(find.text('왜 여기서 잘 자랄까'), findsOneWidget);
    expect(find.text('한라산이 북풍을 막아 따뜻해요'), findsOneWidget);
  });

  testWidgets('만날 곳 탭: 차 없이 갈 수 있는 곳만 · 가는 방법과 장날', (tester) async {
    await pumpApp(tester, FakeApi());
    await tester.tap(find.text('만날 곳'));
    await tester.pumpAndSettle();
    expect(find.text('3곳'), findsOneWidget);
    expect(find.text('걸어서'), findsOneWidget);
    expect(find.textContaining('2·7일장'), findsOneWidget);

    await tester.tap(find.text('차 없이 갈 수 있는 곳만'));
    await tester.pumpAndSettle();
    expect(find.text('1곳'), findsOneWidget);
    expect(find.text('귤밭 카페'), findsNothing);
  });

  testWidgets('축제만 못 받아도 지도는 그대로, 달력 자리에 다시 시도', (tester) async {
    final api = FakeApi(failEvents: true);
    await pumpApp(tester, api);
    await tester.scrollUntilVisible(find.text('지역과 특산물 지도'), 200);
    expect(find.text('지역과 특산물 지도'), findsOneWidget);
    await tester.tap(find.text('제철·축제'));
    await tester.pumpAndSettle();

    final retry = find.descendant(of: find.byType(FestivalCalendar), matching: find.text('다시 시도'));
    api.failEvents = false;
    await tapVisible(tester, retry);
    await tapVisible(tester, find.descendant(of: find.byType(FestivalCalendar), matching: find.text('4월')));
    await tester.scrollUntilVisible(find.text('귤꽃 축제'), 200);
    expect(find.text('귤꽃 축제'), findsOneWidget);
  });

  testWidgets('언어를 바꾸면 축제 달력도 그 언어로 다시 받는다', (tester) async {
    final api = FakeApi();
    await pumpApp(tester, api);
    await tester.tap(find.text('한국어'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('日本語').last);
    await tester.pumpAndSettle();
    expect(api.eventCalls.last.code, 'ja');
    expect(find.text('旬・祭り'), findsOneWidget);
  });

  testWidgets('머리말: 서비스 이름은 가운데, 언어는 왼쪽 · 검색 · 회원은 오른쪽', (tester) async {
    await pumpApp(tester, FakeApi());
    final title = find.descendant(of: find.byType(AppBar), matching: find.text('제주 곳간'));
    expect(tester.getCenter(title).dx, closeTo(390 / 2, 4)); // 글꼴 여백 몇 px 은 봐줍니다
    expect(tester.getCenter(find.text('한국어')).dx, lessThan(390 / 2));
    expect(tester.getCenter(find.byKey(const Key('search-button'))).dx, greaterThan(390 / 2));
    expect(tester.getCenter(find.byKey(const Key('account-button'))).dx, greaterThan(390 / 2));
  });

  testWidgets('언어를 English 로 바꾸면 메뉴와 내용이 영어로', (tester) async {
    final api = FakeApi();
    await pumpApp(tester, api);
    await tester.tap(find.text('한국어'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English').last);
    await tester.pumpAndSettle();

    expect(find.text('Jeju Pantry'), findsWidgets); // 머리말과 맨 아래 안내
    // 인사말도 함께 바뀐다(처음에 const 로 두어 바뀌지 않던 것을 고침)
    expect(find.text("Ingredients grown by Jeju's land and sea, carried on as food by people's hands."), findsOneWidget);
    expect(find.text('How you learn'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Regions and their specialties'), 200);
    expect(find.text('Regions and their specialties'), findsOneWidget);
    expect(find.widgetWithText(ChoiceChip, '제주시내 (en)'), findsOneWidget);
    expect(api.calls.last.code, 'en');
  });
}
