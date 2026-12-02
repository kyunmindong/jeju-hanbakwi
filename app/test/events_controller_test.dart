import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/controllers/events_controller.dart';
import 'package:jeju_hanbakwi/controllers/guide_controller.dart';
import 'package:jeju_hanbakwi/i18n.dart';

import 'support.dart';

/// 축제 달력 상태(EventsController)를 화면 없이 시험합니다. 웹의 useEvents 와 같은 규칙입니다.
void main() {
  test('처음 달은 정해 준 달(앱에서는 이번 달), 받으면 ready', () async {
    final c = EventsController(api: FakeApi(), month: 4);
    expect(c.month, 4);
    expect(c.status, LoadStatus.loading);
    await c.load();
    expect(c.status, LoadStatus.ready);
    expect(c.events.length, 2);
  });

  test('축제를 못 받으면 error, 다시 시도해서 되면 ready', () async {
    final api = FakeApi(failEvents: true);
    final c = EventsController(api: api);
    await c.load();
    expect(c.status, LoadStatus.error);
    api.failEvents = false;
    await c.load();
    expect(c.status, LoadStatus.ready);
  });

  test('달 고르기: 1~12 밖은 무시, 같은 달이면 알리지 않음', () {
    final c = EventsController(api: FakeApi(), month: 4);
    var notified = 0;
    c.addListener(() => notified++);
    c.setMonth(11);
    c.setMonth(11);
    c.setMonth(13);
    c.setMonth(0);
    expect(c.month, 11);
    expect(notified, 1);
  });

  test('언어를 바꾸면 그 언어로 다시 받고, 고른 달은 그대로', () async {
    final api = FakeApi();
    final c = EventsController(api: api, month: 4);
    await c.load();
    c.setMonth(5);
    await c.setLang(Lang.ja);
    expect(api.eventCalls, [Lang.ko, Lang.ja]);
    expect(c.events.first.name, '귤꽃 축제 (ja)');
    expect(c.month, 5);
    await c.setLang(Lang.ja); // 같은 언어면 다시 부르지 않음
    expect(api.eventCalls.length, 2);
  });

  test('닫힌 뒤 늦게 온 응답은 무시(오류 없이)', () async {
    final c = EventsController(api: FakeApi());
    final pending = c.load();
    c.dispose();
    await pending;
    expect(c.isDisposed, isTrue);
  });
}
