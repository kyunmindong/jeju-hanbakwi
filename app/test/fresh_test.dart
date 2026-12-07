// 자료 기준일: 장소 · 체험의 checked_on · source_url 받기, 4개 언어 안내 글
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/fresh_i18n.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';

void main() {
  test('장소 · 체험의 기준일과 확인한 곳, 옛 서버(칸 없음)는 null · 빈칸', () {
    final base = {'id': 'x', 'name': 'x', 'kind': '시장', 'at': [0, 0.5]};
    final p = Place.fromJson({...base, 'checked_on': '2026-12-02', 'source_url': 'https://a.org'});
    expect(p.checkedOn, '2026-12-02');
    expect(p.sourceUrl, 'https://a.org');
    final old = Place.fromJson(base);
    expect(old.checkedOn, isNull);
    expect(old.sourceUrl, '');
    final e = Experience.fromJson({'name': '빚기', 'price': 25000, 'duration': '1시간', 'checked_on': '2026-12-02'});
    expect(e.checkedOn, '2026-12-02');
    expect(Experience.fromJson({'name': '빚기', 'price': 0, 'duration': ''}).checkedOn, isNull);
  });

  test('기준일 글: 있으면 날짜, 없으면 확인 중 / 4개 언어 모두 안내 글', () {
    expect(freshOf(Lang.ko).label('2026-12-02'), '자료 기준일 2026-12-02');
    expect(freshOf(Lang.en).label(null), 'Date being checked');
    for (final l in Lang.values) {
      final f = freshOf(l);
      for (final s in [f.place, f.experience, f.season, f.festival, f.source, f.noDate]) {
        expect(s, isNotEmpty);
      }
      expect(identical(messagesOf(l).fresh, f), isTrue); // t.fresh 로 같은 언어의 글
    }
  });
}
