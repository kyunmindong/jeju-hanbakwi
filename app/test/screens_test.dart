// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/screens/specialty_detail_screen.dart';
import 'package:jeju_hanbakwi/widgets/festival_calendar.dart';

import 'support.dart';

/// 가짜 서버로 앱 전체를 띄워 화면 흐름을 확인합니다. (사진은 테스트에서 못 불러오므로 분류 그림으로 나옵니다)
void main() {
  Future<void> pumpApp(WidgetTester tester, FakeApi api) async {
    // 휴대폰 크기(390 × 844)로 띄웁니다.
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(JejuApp(api: api));
    await tester.pumpAndSettle();
  }

  testWidgets('서버가 꺼져 있으면 안내와 다시 시도 → 되살아나면 지도', (tester) async {
    final api = FakeApi(fail: true);
    await pumpApp(tester, api);
    expect(find.text('서버에 연결할 수 없어요.'), findsOneWidget);

    api.fail = false;
    await tester.tap(find.text('다시 시도'));
    await tester.pumpAndSettle();
    expect(find.text('지도로 보는 특산물'), findsOneWidget);
  });

  testWidgets('데이터가 비어 있으면 빈 결과 안내', (tester) async {
    await pumpApp(tester, FakeApi(empty: true));
    expect(find.text('아직 등록된 특산물이 없어요.'), findsOneWidget);
  });

  testWidgets('지역 이름 버튼 → 지역 설명과 공공데이터 → 특산물 상세', (tester) async {
    await pumpApp(tester, FakeApi());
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
    expect(find.text('제주의 역사와 함께'), findsOneWidget);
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

  Future<void> tapVisible(WidgetTester tester, Finder f) async {
    await tester.scrollUntilVisible(f, 200);
    await tester.ensureVisible(f);
    await tester.pumpAndSettle();
    await tester.tap(f);
    await tester.pumpAndSettle();
  }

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
    expect(find.text('공식 홈페이지'), findsOneWidget); // 공식 주소가 없는 축제는 출처만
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
    expect(find.text('지도로 보는 특산물'), findsOneWidget);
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

  testWidgets('언어를 English 로 바꾸면 메뉴와 내용이 영어로', (tester) async {
    final api = FakeApi();
    await pumpApp(tester, api);
    await tester.tap(find.text('한국어'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English').last);
    await tester.pumpAndSettle();

    expect(find.text('Jeju Pantry'), findsWidgets); // 머리말과 맨 아래 안내
    expect(find.text('Specialties on the map'), findsOneWidget);
    // 인사말도 함께 바뀐다(처음에 const 로 두어 바뀌지 않던 것을 고침)
    expect(find.text('Jeju: a different taste and story in every region.'), findsOneWidget);
    expect(find.widgetWithText(ChoiceChip, '제주시내 (en)'), findsOneWidget);
    expect(api.calls.last.code, 'en');
  });
}
