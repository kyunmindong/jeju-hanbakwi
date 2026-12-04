// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/quiz_deck.dart';
import 'package:jeju_hanbakwi/photos.dart';

import 'support.dart';

/// 첫 화면 사진 돌아가기 (웹의 HeroBackdrop 과 같은 규칙: 7초마다 1.5초 동안 겹쳐 바뀜, 멈춤 버튼, 동작 줄이기면 그대로)
void main() {
  test('첫 화면 사진은 웹과 같은 6장, 차례 · 경로 · 출처가 있다', () {
    expect(heroPhotos.map((p) => p.path), [
      for (final id in ['tangerine-tree', 'hallasan', 'cactus-fruit', 'turban-shell', 'dol-hareubang', 'seongsan'])
        '/photos/hero/$id.jpg',
    ]);
    for (final p in heroPhotos) {
      expect(p.author.trim(), isNotEmpty, reason: p.path);
      expect(p.license.trim(), isNotEmpty, reason: p.path);
      expect(p.page, startsWith('https://commons.wikimedia.org/wiki/File:'), reason: p.path);
    }
  });

  Finder credit(String author) => find.textContaining(author, findRichText: true);

  Future<void> pumpApp(WidgetTester tester, {required bool reduced}) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    tester.platformDispatcher.accessibilityFeaturesTestValue = FakeAccessibilityFeatures(disableAnimations: reduced);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    // 퀴즈 탭이 읽는 문제은행을 진짜 시간에서 먼저 읽어 둡니다(가짜 시계 안에서는 파일 읽기가 끝나지 않아 pumpAndSettle 이 멈춤).
    await tester.runAsync(loadQuizBank);
    await tester.pumpWidget(JejuApp(api: FakeApi()));
    // 움직이는 배경이 있어 pumpAndSettle 대신 시간을 조금씩 넘깁니다.
    for (var i = 0; i < 5; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
  }

  /// 타이머가 남지 않게 앱을 내립니다.
  Future<void> unmount(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  }

  testWidgets('7초마다 다음 사진으로 바뀌고 출처 줄도 바뀐다, 멈추면 그대로', (tester) async {
    await pumpApp(tester, reduced: false);
    expect(credit('Batholith'), findsOneWidget);
    await tester.pump(const Duration(seconds: 7));
    await tester.pump(const Duration(milliseconds: 1600));
    expect(credit('Batholith'), findsNothing);
    expect(credit('Basile Morin'), findsOneWidget);
    await tester.pump(const Duration(seconds: 7));
    await tester.pump(const Duration(milliseconds: 100));
    expect(credit('Petro Stelte'), findsOneWidget);

    // 멈춤: 16초가 지나도 그대로, 다시 켜면 또 바뀜
    await tester.tap(find.byTooltip('배경 움직임 멈추기'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 16));
    expect(credit('Petro Stelte'), findsOneWidget);
    await tester.tap(find.byTooltip('배경 움직임 다시 켜기'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 7));
    await tester.pump(const Duration(milliseconds: 100));
    expect(credit('Σ64'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('동작 줄이기를 켜면 사진이 바뀌지 않고 멈춤 버튼도 없다', (tester) async {
    await pumpApp(tester, reduced: true);
    await tester.pump(const Duration(seconds: 16));
    expect(credit('Batholith'), findsOneWidget);
    expect(find.byTooltip('배경 움직임 멈추기'), findsNothing);
    await unmount(tester);
  });
}
