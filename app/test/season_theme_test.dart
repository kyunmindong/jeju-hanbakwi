import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/painting.dart';
import 'package:jeju_hanbakwi/theme.dart';

void main() {
  test('달마다 계절이 맞다', () {
    expect([1, 2, 3, 5, 6, 8, 9, 11, 12].map(seasonOf).toList(), [
      Season.winter, Season.winter, Season.spring, Season.spring, Season.summer, Season.summer, Season.autumn, Season.autumn, Season.winter,
    ]);
    expect(seasonOf(13), Season.winter);
    expect(seasonOf(0), Season.winter);
  });

  test('한국 시간으로 달을 센다', () {
    expect(kstMonth(DateTime.utc(2026, 2, 28, 20)), 3);
    expect(kstMonth(DateTime.utc(2026, 2, 28, 10)), 2);
  });

  test('계절마다 다른 색, 웹과 같은 값', () {
    expect(SeasonColors.forMonth(12).accent, const Color(0xFFD0741F));
    expect(SeasonColors.forMonth(4).accent, const Color(0xFFC9A227));
    expect({for (final s in Season.values) SeasonColors.of(s).accent}.length, 4);
  });
}
