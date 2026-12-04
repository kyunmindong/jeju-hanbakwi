import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';
import 'package:jeju_hanbakwi/travel.dart';

import 'support.dart';

/// 오일장 · 차 없이 거르기 · 축제 달력 계산. 웹의 travel.test.ts 와 같은 결과가 나와야 합니다.
void main() {
  String? ymd(DateTime? d) => d == null
      ? null
      : '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  group('오일장 날', () {
    bool on(int y, int m, int d, List<int> days) => isMarketDay(DateTime(y, m, d), days);

    test('끝자리로 장날을 고른다', () {
      expect([2, 7, 12, 17, 22, 27].every((d) => on(2026, 12, d, [2, 7])), isTrue);
      expect(on(2026, 12, 3, [2, 7]), isFalse);
      expect([5, 10, 15, 20, 25, 30].every((d) => on(2026, 11, d, [5, 0])), isTrue);
    });

    test('1·6일장은 31일에 서고 다음 날 1일은 쉰다 (30일까지인 달 다음의 1일은 선다)', () {
      expect(on(2026, 12, 31, [1, 6]), isTrue);
      expect(on(2027, 1, 1, [1, 6]), isFalse);
      expect(on(2026, 12, 1, [1, 6]), isTrue); // 11월은 30일까지
      expect(on(2026, 12, 31, [2, 7]), isFalse);
    });

    test('오늘이 장날이면 오늘, 아니면 다음 장날', () {
      expect(ymd(nextMarketDay(DateTime(2026, 12, 2, 18, 30), [2, 7])), '2026-12-02'); // 시간은 보지 않음
      expect(ymd(nextMarketDay(DateTime(2026, 12, 3), [2, 7])), '2026-12-07');
    });

    test('달을 넘어간다', () {
      expect(ymd(nextMarketDay(DateTime(2026, 12, 27), [1, 6])), '2026-12-31');
      expect(ymd(nextMarketDay(DateTime(2027, 1, 1), [1, 6])), '2027-01-06');
      expect(ymd(nextMarketDay(DateTime(2026, 12, 28), [4, 9])), '2026-12-29');
      expect(ymd(nextMarketDay(DateTime(2026, 12, 30), [4, 9])), '2027-01-04');
    });

    test('장날 이름: 끝자리 0 은 10일로', () {
      expect(marketDaysLabel([5, 0]), '5·10');
      expect(marketDaysLabel([2, 7]), '2·7');
    });

    test('오일장이 아니면 null', () {
      expect(nextMarketDay(DateTime(2026, 12, 2), []), isNull);
    });
  });

  test('차 없이 갈 수 있는 곳: 켜면 carFree 인 곳만, 끄면 모두', () {
    final places = samplePlaces();
    expect(placesWithoutCar(places, false), hasLength(3));
    expect(placesWithoutCar(places, true).map((p) => p.id), ['dongmun-market']);
  });

  group('달력', () {
    test('그 달의 축제와 달마다의 개수', () {
      final events = sampleEvents();
      expect(eventsInMonth(events, 4).map((e) => e.id), ['tangerine-festival', 'forest-day']);
      expect(eventsInMonth(events, 7), isEmpty);
      expect(eventCountsByMonth(events), [0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0, 0]);
    });

    test('그 달이 제철인 특산물의 체험만 (오메기떡은 일 년 내내 → 어느 달이든)', () {
      final regions = sampleRegions();
      expect(experiencesInMonth(regions, 7).map((x) => x.experience.name), ['오메기떡 빚기']);
      // 체험이 없는 특산물(감귤 · 표고)은 제철이어도 나오지 않는다
      expect(experiencesInMonth(regions, 11).map((x) => x.specialty.id), ['omegi']);
    });

    test('확인한 회차가 지났는지 (끝난 날 다음 날부터 지남, 날짜 모르면 지나지 않음)', () {
      final events = sampleEvents();
      expect(isPast(events[0], DateTime(2026, 12, 2)), isTrue);
      expect(isPast(events[0], DateTime(2026, 4, 19, 23)), isFalse);
      expect(isPast(events[1], DateTime(2026, 12, 2)), isFalse);
    });
  });

  test('날짜 글자를 그날로 (잘못된 모양은 null)', () {
    expect(ymd(parseDay('2026-04-18')), '2026-04-18');
    expect(parseDay('4월 18일'), isNull);
    expect(parseDay(null), isNull);
  });

  test('날짜를 네 언어 모양으로 (요일 포함)', () {
    final d = DateTime(2026, 12, 7); // 월요일
    expect(messagesOf(Lang.ko).formatDay(d), '12월 7일 (월)');
    expect(messagesOf(Lang.en).formatDay(d), 'Mon, Dec 7');
    expect(messagesOf(Lang.ja).formatDay(d), '12月7日(月)');
    expect(messagesOf(Lang.zh).formatDay(d), '12月7日 (周一)');
    expect(messagesOf(Lang.ko).formatDay(DateTime(2026, 12, 6)), '12월 6일 (일)'); // 일요일 = weekday 7
  });

  test('nextFestivalMonth: 고른 달 다음으로 축제가 있는 달, 해를 넘겨 돌고, 하나도 없으면 null', () {
    const counts = [0, 0, 0, 2, 1, 0, 0, 0, 0, 1, 0, 0];
    expect(nextFestivalMonth(counts, 1), 4);
    expect(nextFestivalMonth(counts, 6), 10);
    expect(nextFestivalMonth(counts, 11), 4); // 12월 → 다음 해 4월
    expect(nextFestivalMonth(List.filled(12, 0), 3), isNull);
    for (final lang in Lang.values) {
      expect(messagesOf(lang).calendar.nextFestival(4), matches(RegExp('4|Apr')));
    }
  });
}
