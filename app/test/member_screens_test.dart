// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/member.dart';
import 'package:jeju_hanbakwi/screens/member_screens.dart';
import 'package:jeju_hanbakwi/screens/my_info_screen.dart';

import 'member_controller_test.dart' show MemberApi;

/// 가짜 서버로 앱을 띄워 회원 화면 흐름을 확인합니다: 머리말 단추 → 로그인 → 가입(동의해야 버튼이 켜짐) → 첫 화면 → 내 정보.
void main() {
  Future<void> pumpApp(WidgetTester tester, MemberApi api, {MemoryStore? store}) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    // 첫 화면 사진 바뀌기 때문에 pumpAndSettle 이 끝나지 않으니 "동작 줄이기"를 켭니다(screens_test.dart 와 같음).
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    // 퀴즈 탭이 읽는 문제은행을 진짜 시간에서 먼저 읽어 둡니다(가짜 시계 안에서는 파일 읽기가 끝나지 않아 pumpAndSettle 이 멈춤).
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: api, memberTokens: MemberTokenStore(store ?? MemoryStore())));
    await tester.pumpAndSettle();
  }

  bool enabled(WidgetTester tester, String key) => tester.widget<FilledButton>(find.byKey(Key(key))).onPressed != null;

  Future<void> tapKey(WidgetTester tester, String key) async {
    final f = find.byKey(Key(key));
    await tester.ensureVisible(f);
    await tester.pumpAndSettle();
    await tester.tap(f);
    await tester.pumpAndSettle();
  }

  testWidgets('가입: 칸이 맞아도 필수 동의 둘을 모두 골라야 버튼이 켜지고, 가입하면 첫 화면과 머리말의 닉네임', (tester) async {
    final api = MemberApi();
    final store = MemoryStore();
    await pumpApp(tester, api, store: store);

    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
    await tester.tap(find.text('아직 회원이 아니세요? 회원 가입'));
    await tester.pumpAndSettle();
    expect(find.byType(SignupScreen), findsOneWidget);
    // 동의서는 서버에서 받아 화면에 그대로
    expect(find.text('개인정보 수집 · 이용 동의서'), findsOneWidget);
    expect(find.text('수집 항목'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('signup-id')), 'Jeju_Fan');
    await tester.enterText(find.byKey(const Key('signup-nickname')), '감귤러버');
    await tester.enterText(find.byKey(const Key('signup-password')), 'abcd1234');
    await tester.enterText(find.byKey(const Key('signup-password2')), 'abcd1234');
    await tester.pumpAndSettle();
    expect(enabled(tester, 'signup-submit'), isFalse);

    await tapKey(tester, 'signup-over14');
    expect(enabled(tester, 'signup-submit'), isFalse); // 하나만으로는 안 됨
    await tapKey(tester, 'signup-agree');
    expect(enabled(tester, 'signup-submit'), isTrue);
    // "모두 동의"를 끄면 둘 다 꺼지고 버튼도 꺼짐, 다시 켜면 둘 다
    await tapKey(tester, 'signup-agree-all');
    expect(enabled(tester, 'signup-submit'), isFalse);
    await tapKey(tester, 'signup-agree-all');
    expect(enabled(tester, 'signup-submit'), isTrue);

    await tapKey(tester, 'signup-submit');
    // 가입하면 회원 화면이 모두 닫히고 첫 화면, 머리말에 닉네임
    expect(find.byType(SignupScreen), findsNothing);
    expect(find.byType(LoginScreen), findsNothing);
    expect(find.byType(MyInfoScreen), findsNothing);
    expect(find.descendant(of: find.byType(AppBar), matching: find.text('감귤러버')), findsOneWidget);
    expect(MemberTokenStore(store).read(), isNotNull);

    // 닉네임(머리말 단추)을 누르면 내 정보
    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    expect(find.byType(MyInfoScreen), findsOneWidget);
    expect(find.text('감귤러버 님, 반가워요'), findsOneWidget);
    expect(find.text('jeju_fan'), findsOneWidget);
    expect(find.text('2026-12-04'), findsOneWidget); // 동의한 방침 버전
  });

  testWidgets('다른 탭에서 로그인해도 첫 화면(첫 탭)으로 돌아감', (tester) async {
    final api = MemberApi()..members['jeju_fan'] = (nickname: '감귤', password: 'abcd1234');
    await pumpApp(tester, api);
    await tester.tap(find.byType(NavigationDestination).at(4)); // 퀴즈 탭
    await tester.pumpAndSettle();
    expect(tester.widget<NavigationBar>(find.byType(NavigationBar)).selectedIndex, 4);

    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('login-id')), 'jeju_fan');
    await tester.enterText(find.byKey(const Key('login-password')), 'abcd1234');
    await tester.pumpAndSettle();
    await tapKey(tester, 'login-submit');

    expect(find.byType(LoginScreen), findsNothing);
    expect(find.byType(MyInfoScreen), findsNothing);
    expect(tester.widget<NavigationBar>(find.byType(NavigationBar)).selectedIndex, 0);
    expect(find.descendant(of: find.byType(AppBar), matching: find.text('감귤')), findsOneWidget);
  });

  testWidgets('칸이 틀리면 칸 아래에 이유, 서버가 거절하면 서버의 한국어 설명', (tester) async {
    final api = MemberApi()..members['jeju_fan'] = (nickname: '감귤', password: 'abcd1234');
    await pumpApp(tester, api);
    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('아직 회원이 아니세요? 회원 가입'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('signup-id')), '1ab');
    await tester.enterText(find.byKey(const Key('signup-password')), 'abcd1234');
    await tester.enterText(find.byKey(const Key('signup-password2')), 'abcd12345');
    await tester.pumpAndSettle();
    expect(find.text('아이디는 영문 소문자로 시작하는 영문 소문자 · 숫자 · _ 4~20자로 적어 주세요.'), findsOneWidget);
    expect(find.text('비밀번호가 서로 달라요.'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('signup-id')), 'jeju_fan');
    await tester.enterText(find.byKey(const Key('signup-nickname')), '귤귤');
    await tester.enterText(find.byKey(const Key('signup-password2')), 'abcd1234');
    await tester.pumpAndSettle();
    await tapKey(tester, 'signup-agree-all');
    await tapKey(tester, 'signup-submit');
    expect(find.text('이미 쓰는 아이디예요'), findsOneWidget);
    expect(find.byType(SignupScreen), findsOneWidget);
  });

  testWidgets('로그인 → 내 정보 → 탈퇴(경고와 비밀번호 확인) → 로그아웃 상태로 첫 화면', (tester) async {
    final api = MemberApi()..members['jeju_fan'] = (nickname: '감귤', password: 'abcd1234');
    final store = MemoryStore();
    await pumpApp(tester, api, store: store);
    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();

    expect(enabled(tester, 'login-submit'), isFalse);
    await tester.enterText(find.byKey(const Key('login-id')), 'jeju_fan');
    await tester.enterText(find.byKey(const Key('login-password')), 'abcd1234');
    await tester.pumpAndSettle();
    await tapKey(tester, 'login-submit');
    expect(find.byType(MyInfoScreen), findsNothing); // 로그인하면 첫 화면
    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    expect(find.byType(MyInfoScreen), findsOneWidget);

    await tester.tap(find.byKey(const Key('me-withdraw')));
    await tester.pumpAndSettle();
    expect(find.textContaining('되돌릴 수 없어요'), findsWidgets);
    expect(enabled(tester, 'withdraw-confirm'), isFalse);
    await tester.enterText(find.byKey(const Key('withdraw-password')), 'abcd1234');
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('withdraw-confirm')));
    await tester.pumpAndSettle();

    expect(find.byType(MyInfoScreen), findsNothing);
    expect(api.members, isEmpty);
    expect(store.data, isEmpty);
    expect(find.text('탈퇴했어요. 회원 정보를 모두 지웠어요.'), findsOneWidget);
    expect(find.byKey(const Key('account-button')), findsOneWidget);
  });

  testWidgets('앱을 열 때 저장된 토큰이 끝났으면(401) 지우고 로그아웃 상태', (tester) async {
    final store = MemoryStore({'jeju-gotgan-member-token': 'expired'});
    await pumpApp(tester, MemberApi(), store: store);
    expect(store.data, isEmpty);
    await tester.tap(find.byKey(const Key('account-button')));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
  });
}
