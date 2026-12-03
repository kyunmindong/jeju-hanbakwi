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
  List<Map<String, String>> nutrients = const [
    {'name': '비타민 C', 'effect': '몸을 지켜요'},
  ],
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
      'nutrients': nutrients,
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
        'environment': [
          {'factor': '바람', 'text': '한라산이 북풍을 막아 따뜻해요'},
          // 글이 특산물을 이름으로 말하면 specialties 로 이어 둡니다(퀴즈의 환경 맞히기).
          {'factor': '흙', 'text': '물이 잘 빠지는 화산 흙', 'specialties': ['tangerine']},
        ],
        'stories': [
          {'title': '해녀의 마을', 'text': '바다밭을 함께 나눠요'},
        ],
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
        'modes': ['버스', '도보'],
        'car_free': true,
        'how_to_get': '시내버스로 동문시장 정류장',
        'walk_tip': '산지천을 따라 바다까지 걸어요',
        'olle': ['17', '18'],
        'market_days': [2, 7],
        'map_url': 'https://map.kakao.com/link/search/%EB%8F%99%EB%AC%B8',
      },
      {
        'id': 'namwon-cafe',
        'name': '귤밭 카페',
        'kind': '카페',
        'area': '서귀포시 남원읍',
        'description': '귤밭 안의 카페',
        'specialty_ids': ['tangerine'],
        'at': [95, 0.85],
        'modes': ['차'],
        'car_free': false,
        'how_to_get': '버스가 드물어 차로 가는 편이 좋아요',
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

/// 축제 둘: 4월(체험 있음, 지난 일정, 장소 있음) · 4~5월(체험 없음, 날짜 모름). docs/api.md 의 Event 모양.
List<Map<String, dynamic>> eventsJson({String suffix = ''}) => [
      {
        'id': 'tangerine-festival',
        'name': '귤꽃 축제$suffix',
        'months': [4],
        'region_id': 'namwon',
        'place_id': 'namwon-cafe',
        'venue': '남원 귤밭',
        'summary': '귤꽃 향기 속 축제',
        'specialty_ids': ['tangerine'],
        'has_experience': true,
        'experience': '귤꽃 차 만들기',
        'schedule': '해마다 4월 셋째 주',
        'last_start': '2026-04-18',
        'last_end': '2026-04-19',
        'official_url': 'https://example.org/festival',
        'source_url': 'https://example.org/news',
        'checked_on': '2026-12-02',
      },
      {
        'id': 'forest-day',
        'name': '숲 잔치$suffix',
        'months': [4, 5],
        'region_id': 'halla',
        'place_id': null,
        'venue': '한라산 숲길',
        'summary': '표고를 맛보는 날',
        'specialty_ids': ['shiitake'],
        'has_experience': false,
        'experience': '',
        'schedule': '봄',
        'last_start': null,
        'last_end': null,
        'official_url': '',
        'source_url': 'https://example.org/forest',
        'checked_on': '2026-12-02',
      },
    ];

/// 서버 없이 화면·컨트롤러를 시험하기 위한 가짜 ApiClient. 어떤 언어로 불렸는지 기록합니다.
class FakeApi extends ApiClient {
  FakeApi({this.fail = false, this.empty = false, this.failEvents = false}) : super(baseUrl: 'http://fake');

  bool fail;
  bool empty;
  bool failEvents; // 축제만 실패 (지도·특산물은 그대로 보여야 함)
  final List<Lang> calls = [];
  final List<Lang> eventCalls = [];

  /// 정해 두면 응답을 이 Completer 가 끝날 때까지 미룹니다(늦게 온 응답 시험용).
  Completer<void>? hold;

  // 진짜 서버를 부르지 않도록, 남은 무료 횟수는 늘 3번
  @override
  Future<int> getGuideUsageLeft(String deviceId) async => 3;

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

  @override
  Future<List<FestivalEvent>> getEvents({Lang lang = Lang.ko}) async {
    eventCalls.add(lang);
    if (fail || failEvents) throw const ApiException('서버 꺼짐');
    final suffix = lang == Lang.ko ? '' : ' (${lang.code})';
    return [for (final j in eventsJson(suffix: suffix)) FestivalEvent.fromJson(j)];
  }
}

/// 가짜 응답 데이터를 바로 모델로.
List<Region> sampleRegions() => [for (final j in regionsJson()) Region.fromJson(j)];
List<Place> samplePlaces() => [for (final j in placesJson()) Place.fromJson(j)];
List<FestivalEvent> sampleEvents() => [for (final j in eventsJson()) FestivalEvent.fromJson(j)];
