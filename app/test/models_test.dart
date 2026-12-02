import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';

import 'support.dart';

/// 서버의 snake_case 응답이 앱의 모델로 바르게 바뀌는지.
void main() {
  test('Region: 각도 · 공공데이터 숫자 · 특산물을 옮긴다', () {
    final namwon = Region.fromJson(regionsJson()[1]);
    expect(namwon.angles, (80.0, 105.0));
    expect(namwon.citrusTons, 127474);
    expect(namwon.facilities, 14);
    expect(namwon.specialties.single.seasonMonths, [11, 12, 1]);
  });

  test('Region: 각도가 없거나 두 개가 아니면 null (가운데 원으로 그림)', () {
    expect(Region.fromJson(regionsJson()[2]).angles, isNull);
    final odd = {...regionsJson()[0], 'angles': [1, 2, 3]};
    expect(Region.fromJson(odd).angles, isNull);
  });

  test('Specialty: 특산품 · 성분 · 체험(가격 숫자)', () {
    final omegi = Region.fromJson(regionsJson()[0]).specialties.single;
    expect(omegi.category, '전통 음식');
    expect(omegi.feel, ['새콤함', '달콤함']);
    expect(omegi.products.single.id, 'omegi-product');
    expect(omegi.products.single.nutrients.single.name, '식이섬유');
    expect(omegi.experiences.single.price, 25000);
    expect(omegi.experiences.single.duration, '1시간 30분');
  });

  test('Place: specialty_ids · at(소수로 와도, 정수로 와도)', () {
    final p = Place.fromJson(placesJson()[0]);
    expect(p.specialtyIds, ['omegi', 'tangerine']);
    expect(p.at, (270.0, 0.9));
    expect(Place.fromJson({...placesJson()[2], 'at': [0.0, 0.3]}).at, (0.0, 0.3));
  });

  test('Region: 자라는 까닭과 마을 이야기 (옛 서버처럼 없으면 빈 목록)', () {
    final namwon = Region.fromJson(regionsJson()[1]);
    expect(namwon.environment.map((e) => e.factor), ['바람', '흙']);
    expect(namwon.stories.single.title, '해녀의 마을');
    expect(Region.fromJson(regionsJson()[0]).environment, isEmpty);
    expect(namwon.environment.every((e) => envFactors.contains(e.factor)), isTrue);
  });

  test('Place: 가는 길 (옛 서버처럼 없으면 빈 값)', () {
    final dongmun = Place.fromJson(placesJson()[0]);
    expect(dongmun.modes, ['버스', '도보']);
    expect(dongmun.carFree, isTrue);
    expect(dongmun.olle, ['17', '18']);
    expect(dongmun.marketDays, [2, 7]);
    expect(dongmun.mapUrl, 'https://map.kakao.com/link/search/%EB%8F%99%EB%AC%B8');
    final old = Place.fromJson(placesJson()[2]);
    expect(old.modes, isEmpty);
    expect(old.carFree, isFalse);
    expect(old.howToGet, '');
    expect(old.marketDays, isEmpty);
    expect(old.mapUrl, '');
  });

  test('FestivalEvent: 날짜는 그날로, 비어 있으면 null · place_id 없어도 됨', () {
    final e = FestivalEvent.fromJson(eventsJson()[0]);
    expect(e.months, [4]);
    expect(e.lastStart, DateTime(2026, 4, 18));
    expect(e.lastEnd, DateTime(2026, 4, 19));
    expect(e.placeId, 'namwon-cafe');
    expect(e.checkedOn, '2026-12-02');
    final f = FestivalEvent.fromJson(eventsJson()[1]);
    expect(f.lastStart, isNull);
    expect(f.placeId, isNull);
    expect(f.hasExperience, isFalse);
  });

  test('빈 칸이 빠져 와도 죽지 않는다(빈 목록·빈 글)', () {
    final s = Specialty.fromJson({'id': 'x'});
    expect(s.name, '');
    expect(s.products, isEmpty);
    expect(s.experiences, isEmpty);
  });
}
