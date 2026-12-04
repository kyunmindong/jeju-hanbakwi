import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';

/// 회원 주소(docs/api.md 의 "회원")를 가짜 http 로: 주소 · 방법 · 본문 · 토큰 머리글 · 오류의 detail.
void main() {
  http.Response jsonResponse(Object body, [int status = 200]) =>
      http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});

  final session = {
    'token': 'tok-1',
    'member': {'login_id': 'jeju_fan', 'nickname': '감귤러버', 'joined_at': '2026-12-04T10:00:00+00:00'},
  };

  test('signup: 소문자 아이디 · 다듬은 닉네임 · 동의 · 방침 버전을 JSON 으로 보내고 토큰과 회원을 받는다', () async {
    late http.Request seen;
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async {
        seen = req;
        return jsonResponse(session, 201);
      }),
    );
    final s = await api.signup(
      loginId: ' Jeju_Fan ',
      nickname: ' 감귤러버 ',
      password: 'abcd1234',
      over14: true,
      agreePrivacy: true,
      privacyVersion: '2026-12-04',
    );
    expect(seen.method, 'POST');
    expect(seen.url.path, '/members/signup');
    expect(seen.headers['Content-Type'], startsWith('application/json'));
    expect(seen.headers.containsKey('Authorization'), isFalse);
    expect(jsonDecode(seen.body), {
      'login_id': 'jeju_fan',
      'nickname': '감귤러버',
      'password': 'abcd1234',
      'over_14': true,
      'agree_privacy': true,
      'privacy_version': '2026-12-04',
    });
    expect(s.token, 'tok-1');
    expect(s.member.nickname, '감귤러버');
  });

  test('getMe · logout · withdraw: 토큰은 Authorization: Bearer 머리글로만, 탈퇴는 DELETE 본문에 비밀번호', () async {
    final seen = <http.Request>[];
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async {
        seen.add(req);
        if (req.url.path == '/members/me' && req.method == 'GET') {
          return jsonResponse({
            'login_id': 'jeju_fan',
            'nickname': '감귤러버',
            'joined_at': '2026-12-04T10:00:00+00:00',
            'privacy_version': '2026-12-04',
            'privacy_agreed_at': '2026-12-04T10:00:00+00:00',
          });
        }
        return http.Response('', 204);
      }),
    );
    final me = await api.getMe('tok-1');
    expect(me.privacyVersion, '2026-12-04');
    await api.logout('tok-1');
    await api.withdraw('tok-1', 'abcd1234');
    expect(seen.map((r) => '${r.method} ${r.url.path}'), ['GET /members/me', 'POST /members/logout', 'DELETE /members/me']);
    for (final r in seen) {
      expect(r.headers['Authorization'], 'Bearer tok-1');
      expect(r.url.query, isNot(contains('tok-1')));
    }
    expect(jsonDecode(seen[2].body), {'password': 'abcd1234'});
  });

  test('오류면 상태 번호와 서버의 한국어 detail 을 담은 ApiException', () async {
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async => req.url.path == '/members/login'
          ? jsonResponse({'detail': '아이디 또는 비밀번호가 맞지 않아요'}, 401)
          : jsonResponse({'detail': '이미 쓰는 아이디예요'}, 409)),
    );
    await expectLater(
      api.login(loginId: 'jeju_fan', password: 'wrong1234'),
      throwsA(isA<ApiException>()
          .having((e) => e.statusCode, 'statusCode', 401)
          .having((e) => e.detail, 'detail', '아이디 또는 비밀번호가 맞지 않아요')),
    );
    await expectLater(
      api.signup(loginId: 'jeju_fan', nickname: '감귤', password: 'abcd1234', over14: true, agreePrivacy: true, privacyVersion: 'v'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 409).having((e) => e.detail, 'detail', '이미 쓰는 아이디예요')),
    );
  });

  test('서버에 닿지 못하면 상태 번호 없는 ApiException, detail 이 없는 오류는 detail null', () async {
    final down = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => throw http.ClientException('꺼짐')));
    await expectLater(down.login(loginId: 'a', password: 'b'), throwsA(isA<ApiException>().having((e) => e.statusCode, 's', isNull)));
    final html = ApiClient(baseUrl: 'http://api', client: MockClient((_) async => http.Response('<html>', 502)));
    await expectLater(html.getMe('t'), throwsA(isA<ApiException>().having((e) => e.detail, 'detail', isNull)));
  });

  test('getPrivacy: 처리방침과 동의서, 버전을 받는다', () async {
    final api = ApiClient(
      baseUrl: 'http://api',
      client: MockClient((req) async => jsonResponse({
            'version': '2026-12-04',
            'policy': {'title': '개인정보 처리방침', 'sections': []},
            'consent': {
              'title': '개인정보 수집 · 이용 동의서',
              'sections': [
                {'heading': '수집 항목', 'lines': ['- 아이디']},
              ],
            },
          })),
    );
    final docs = await api.getPrivacy();
    expect(docs.version, '2026-12-04');
    expect(docs.consent.sections.single.heading, '수집 항목');
  });
}
