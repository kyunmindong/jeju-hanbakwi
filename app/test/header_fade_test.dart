// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/header_fade.dart';

import 'support.dart';

void main() {
  group('HeaderFade (순수 계산)', () {
    test('맨 위 근처에서는 늘 보인다', () {
      final h = HeaderFade();
      expect(h.update(30), isFalse);
      expect(h.visible, isTrue);
    });

    test('아래로 내리면 사라지고, 위로 올리면 다시 나타난다', () {
      final h = HeaderFade();
      expect(h.update(200), isTrue);
      expect(h.visible, isFalse);
      expect(h.update(300), isFalse); // 계속 내려도 그대로
      expect(h.update(280), isTrue); // 12 넘게 올리면 다시
      expect(h.visible, isTrue);
    });

    test('조금 떨리는 정도로는 바뀌지 않는다', () {
      final h = HeaderFade()..update(200);
      expect(h.update(195), isFalse); // 5 만 올림
      expect(h.update(203), isFalse);
      expect(h.visible, isFalse);
    });

    test('천천히 조금씩 내려도 쌓이면 사라진다', () {
      final h = HeaderFade()..update(60);
      for (var y = 62.0; y <= 80; y += 2) {
        h.update(y);
      }
      expect(h.visible, isFalse);
    });

    test('다시 맨 위로 오면 보이고, reset 하면 처음처럼', () {
      final h = HeaderFade()..update(400);
      h.update(10);
      expect(h.visible, isTrue);
      h
        ..update(400)
        ..reset();
      expect(h.visible, isTrue);
    });
  });

  double headerOpacity(WidgetTester tester) =>
      tester.widget<AnimatedOpacity>(find.byKey(const Key('fading-header'))).opacity;

  Future<void> pumpApp(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    // 첫 화면 사진이 계속 움직여 pumpAndSettle 이 끝나지 않으므로 "동작 줄이기"를 켭니다(screens_test 와 같음).
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await tester.pumpWidget(JejuApp(api: FakeApi()));
    await tester.pumpAndSettle();
  }

  testWidgets('지도를 아래로 내리면 머리말이 흐려지고, 위로 올리면 다시 보인다', (tester) async {
    await pumpApp(tester);
    expect(headerOpacity(tester), 1);

    await tester.drag(find.byType(ListView).first, const Offset(0, -400));
    await tester.pumpAndSettle();
    expect(headerOpacity(tester), 0);
    // 사라진 동안에는 머리말 단추가 눌리지 않습니다.
    expect(find.byKey(const Key('search-button')).hitTestable(), findsNothing);

    await tester.drag(find.byType(ListView).first, const Offset(0, 100));
    await tester.pumpAndSettle();
    expect(headerOpacity(tester), 1);
    expect(find.byKey(const Key('search-button')).hitTestable(), findsOneWidget);
  });
}
