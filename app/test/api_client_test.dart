import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/i18n.dart';

import 'support.dart';

/// 서버 응답 → 모델 바꾸기와 주소·쿼리를 가짜 http 로 확인합니다(진짜 서버 없이).
void main() {
  http.Response jsonResponse(Object body, [int status = 200]) =>
      http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});

  test('getGuideData: /regions 와 /places 를 같은 언어로 함께 부르고 모델로 바꾼다', () async {
    final requested = <Uri>[];
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async {
        requested.add(req.url);
        return req.url.path == '/regions' ? jsonResponse({'items': regionsJson()}) : jsonResponse({'items': placesJson()});
      }),
    );

    final data = await api.getGuideData(lang: Lang.ja);

    expect(requested.map((u) => u.path).toSet(), {'/regions', '/places'});
    expect(requested.every((u) => u.queryParameters['lang'] == 'ja'), isTrue);
    expect(data.regions.map((r) => r.id), ['jeju-city', 'namwon', 'halla']);
    expect(data.places.length, 3);
    // 한글이 깨지지 않는다
    expect(data.regions.first.specialties.first.name, '오메기떡');
  });

  test('getEvents: /events 를 언어와 함께 부르고 축제 모델로 바꾼다', () async {
    Uri? requested;
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async {
        requested = req.url;
        return jsonResponse({'items': eventsJson()});
      }),
    );
    final events = await api.getEvents(lang: Lang.zh);
    expect(requested?.path, '/events');
    expect(requested?.queryParameters['lang'], 'zh');
    expect(events.map((e) => e.id), ['tangerine-festival', 'forest-day']);
    expect(events.first.name, '귤꽃 축제');
  });

  test('서버가 오류를 주면 상태 번호를 담은 ApiException', () async {
    final api = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => jsonResponse({'detail': 'x'}, 422)));
    await expectLater(
      api.getRegions(lang: Lang.en),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 422)),
    );
  });

  test('서버에 닿지 못하면 상태 번호 없는 ApiException (앱이 죽지 않게)', () async {
    final api = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => throw http.ClientException('꺼짐')));
    await expectLater(
      api.getPlaces(),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', isNull)),
    );
  });

  test('JSON 이 아닌 응답도 ApiException 으로', () async {
    final api = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => http.Response('<html>', 200)));
    await expectLater(api.getPlaces(), throwsA(isA<ApiException>()));
  });
}
