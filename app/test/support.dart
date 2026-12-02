import 'dart:async';

import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';

/// 테스트에서 쓰는 특산물 JSON (docs/api.md 의 Specialty 모양).
Map<String, dynamic> specialtyJson({
  required String id,
  required String name,
  String category = '과일',
  List<int> months = const [11, 12, 1],
  List<Map<String, dynamic>> experiences = const [],
}) =>
    {
      'id': id,
      'region_id': 'x',
      'name': name,
      'category': category,
      'feel': ['새콤함', '달콤함'],
      'season_months': months,
      'story': '$name 한 줄 소개',
      'history': '$name 의 역사',
      'nutrients': [
        {'name': '비타민 C', 'effect': '몸을 지켜요'},
      ],
      'products': [
        {
          'id': '$id-product',
          'name': '$name 가공품',
          'description': '만드는 법',
          'history': '가공품의 역사',
          'nutrients': [
            {'name': '식이섬유', 'effect': '소화를 도와요'},
          ],
        },
      ],
      'experiences': experiences,
    };

/// 지역 셋: 제주시내(부채꼴) · 남원(좁은 부채꼴, 공공데이터 있음) · 한라산(가운데 원, 각도 없음).
List<Map<String, dynamic>> regionsJson({String suffix = ''}) => [
      {
        'id': 'jeju-city',
        'name': '제주시내$suffix',
        'city': '제주시',
        'summary': '섬의 관문',
        'angles': [240, 290],
        'citrus_tons': null,
        'citrus_farms': null,
        'facilities': 64,
        'specialties': [
          specialtyJson(
            id: 'omegi',
            name: '오메기떡$suffix',
            category: '전통 음식',
            months: List.generate(12, (i) => i + 1),
            experiences: [
              {'name': '오메기떡 빚기', 'price': 25000, 'duration': '1시간 30분', 'description': '직접 빚어요'},
            ],
          ),
        ],
      },
      {
        'id': 'namwon',
        'name': '남원',
        'city': '서귀포시',
        'summary': '귤밭이 가장 넓은 곳',
        'angles': [80, 105],
        'citrus_tons': 127474,
        'citrus_farms': 6010,
        'facilities': 14,
        'specialties': [specialtyJson(id: 'tangerine', name: '노지 감귤')],
      },
      {
        'id': 'halla',
        'name': '한라산 중산간',
        'city': '제주시',
        'summary': '숲과 목장',
        'angles': null,
        'citrus_tons': null,
        'citrus_farms': null,
        'facilities': null,
        'specialties': [specialtyJson(id: 'shiitake', name: '표고버섯', category: '임산물', months: [3, 4, 10, 11])],
      },
    ];

List<Map<String, dynamic>> placesJson() => [
      {
        'id': 'dongmun-market',
        'name': '동문재래시장',
        'kind': '시장',
        'area': '제주시 이도1동',
        'description': '제주에서 가장 오래된 상설 시장',
        'specialty_ids': ['omegi', 'tangerine'],
        'at': [270, 0.9],
      },
      {
        'id': 'namwon-cafe',
        'name': '귤밭 카페',
        'kind': '카페',
        'area': '서귀포시 남원읍',
        'description': '귤밭 안의 카페',
        'specialty_ids': ['tangerine'],
        'at': [95, 0.85],
      },
      {
        'id': 'forest-museum',
        'name': '숲 체험관',
        'kind': '체험·전시',
        'area': '한라산',
        'description': '표고 재배를 배우는 곳',
        'specialty_ids': ['shiitake'],
        'at': [0, 0.3],
      },
    ];

/// 서버 없이 화면·컨트롤러를 시험하기 위한 가짜 ApiClient. 어떤 언어로 불렸는지 기록합니다.
class FakeApi extends ApiClient {
  FakeApi({this.fail = false, this.empty = false}) : super(baseUrl: 'http://fake');

  bool fail;
  bool empty;
  final List<Lang> calls = [];

  /// 정해 두면 응답을 이 Completer 가 끝날 때까지 미룹니다(늦게 온 응답 시험용).
  Completer<void>? hold;

  @override
  Future<GuideData> getGuideData({Lang lang = Lang.ko}) async {
    calls.add(lang);
    final wait = hold;
    if (wait != null) await wait.future;
    if (fail) throw const ApiException('서버 꺼짐');
    if (empty) return GuideData.empty;
    // 언어마다 이름이 달라지는 것을 보려고, 한국어가 아니면 이름 뒤에 언어 표시를 붙입니다.
    final suffix = lang == Lang.ko ? '' : ' (${lang.code})';
    return GuideData(
      regions: [for (final j in regionsJson(suffix: suffix)) Region.fromJson(j)],
      places: [for (final j in placesJson()) Place.fromJson(j)],
    );
  }
}

/// 가짜 응답 데이터를 바로 모델로.
List<Region> sampleRegions() => [for (final j in regionsJson()) Region.fromJson(j)];
List<Place> samplePlaces() => [for (final j in placesJson()) Place.fromJson(j)];
