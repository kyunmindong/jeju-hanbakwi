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

  test('빈 칸이 빠져 와도 죽지 않는다(빈 목록·빈 글)', () {
    final s = Specialty.fromJson({'id': 'x'});
    expect(s.name, '');
    expect(s.products, isEmpty);
    expect(s.experiences, isEmpty);
  });
}
