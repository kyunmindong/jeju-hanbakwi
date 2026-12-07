// 서버와 통하는 유일한 문: 화면과 컨트롤러는 http 를 직접 부르지 않고 여기 메서드만 씁니다.
// 새 서버 주소를 쓰려면 docs/api.md 를 먼저 고치고 이 파일에 메서드를 하나 더하세요.

import 'dart:convert';

import 'package:http/http.dart' as http;

import '../chat.dart';
import '../config.dart';
import '../i18n.dart';
import '../member.dart';
import '../models/gotgan.dart';
import '../quiz_record.dart';

/// 서버가 돌려준 오류(또는 서버에 닿지 못한 상황)를 담습니다.
/// 화면에 보여 줄 문구는 언어마다 달라서 여기에는 넣지 않고, 화면이 i18n.dart 의 문구를 씁니다.
class ApiException implements Exception {
  final String message; // 개발자가 읽는 설명(로그용)
  final int? statusCode; // 서버에 닿지 못했으면 null

  /// 서버가 `{detail: "..."}` 로 준 한국어 설명(회원 주소처럼 이유를 화면에 그대로 보여 줄 때). 없으면 null.
  final String? detail;

  const ApiException(this.message, {this.statusCode, this.detail});

  @override
  String toString() => message;
}

/// 제주 곳간 서버(FastAPI)와 통하는 **유일한 문**. docs/api.md 의 "제주 곳간" 주소를 메서드로 만들었습니다.
/// [client] 를 밖에서 넣을 수 있게 해 두면 테스트에서 가짜 서버를 꽂을 수 있습니다.
class ApiClient {
  final http.Client _client;
  final String baseUrl;

  ApiClient({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        baseUrl = baseUrl ?? Config.apiUrl;

  /// 지역 10곳과 지역별 특산물·공공데이터 숫자. [lang] 으로 번역한 글을 받습니다.
  Future<List<Region>> getRegions({Lang lang = Lang.ko}) async {
    final json = await _get('/regions', query: {'lang': lang.code}) as Map<String, dynamic>;
    return [for (final r in json['items'] as List) Region.fromJson(r as Map<String, dynamic>)];
  }

  /// 특산물을 만날 수 있는 곳.
  Future<List<Place>> getPlaces({Lang lang = Lang.ko}) async {
    final json = await _get('/places', query: {'lang': lang.code}) as Map<String, dynamic>;
    return [for (final p in json['items'] as List) Place.fromJson(p as Map<String, dynamic>)];
  }

  /// 특산물 안내 화면에 필요한 것을 한 번에: 지역과 만날 수 있는 곳을 함께 부릅니다.
  Future<GuideData> getGuideData({Lang lang = Lang.ko}) async {
    final results = await Future.wait([getRegions(lang: lang), getPlaces(lang: lang)]);
    return GuideData(regions: results[0] as List<Region>, places: results[1] as List<Place>);
  }

  /// 특산물 축제(달력). 날짜는 해마다 바뀌어 확인한 최근 회차와 확인한 날을 함께 받습니다.
  Future<List<FestivalEvent>> getEvents({Lang lang = Lang.ko}) async {
    final json = await _get('/events', query: {'lang': lang.code}) as Map<String, dynamic>;
    return [for (final e in json['items'] as List) FestivalEvent.fromJson(e as Map<String, dynamic>)];
  }

  /// 누구 몫으로 묻나: 기기 번호(하루 무료 횟수) · 본인 Gemini 키(있으면 무료 횟수를 쓰지 않음). guide_access.dart
  static Map<String, String> accessHeaders({String? deviceId, String? userKey}) => {
        if (deviceId != null && deviceId.isNotEmpty) 'X-Device-Id': deviceId,
        if (userKey != null && userKey.isNotEmpty) 'X-Gemini-Key': userKey,
      };

  /// 학습 안내자에게 묻기. 앱은 Gemini 를 직접 부르지 않고 이 서버 주소만 부릅니다(본인 키도 서버를 거쳐 그 요청에만 쓰임).
  /// [messages] 는 chat.dart 의 historyForServer, [quiz] 는 quizForServer 로 만듭니다.
  Future<({String reply, ChatLevel level, List<GuideAction> actions})> postGuideChat({
    required List<Map<String, String>> messages,
    required ChatLevel level,
    required int month,
    Map<String, Object?>? quiz,
    Lang lang = Lang.ko,
    String? deviceId,
    String? userKey,
  }) async {
    final path = '/guide/chat';
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: {'lang': lang.code});
    final http.Response res;
    try {
      res = await _client
          .post(
            uri,
            headers: {'Content-Type': 'application/json', ...accessHeaders(deviceId: deviceId, userKey: userKey)},
            body: jsonEncode({'messages': messages, 'level': level.name, 'month': month, 'quiz': quiz}),
          )
          .timeout(const Duration(seconds: 40));
    } catch (e) {
      throw ApiException('서버에 연결할 수 없어요 ($uri): $e');
    }
    if (res.statusCode >= 400) {
      throw ApiException('$path → ${res.statusCode}', statusCode: res.statusCode);
    }
    try {
      final json = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      return (
        reply: (json['reply'] as String?) ?? '',
        level: json['level'] == 'deep' ? ChatLevel.deep : ChatLevel.easy,
        actions: toGuideActions(json['actions']),
      );
    } on FormatException {
      throw ApiException('$path → 응답이 JSON 이 아니에요', statusCode: res.statusCode);
    }
  }

  /// 이 기기의 오늘 남은 무료 횟수 (0~한도)
  Future<int> getGuideUsageLeft(String deviceId) async {
    final json = await _get('/guide/usage', headers: accessHeaders(deviceId: deviceId)) as Map<String, dynamic>;
    final limit = (json['limit'] as num?)?.toInt() ?? 0;
    return ((json['left'] as num?)?.toInt() ?? 0).clamp(0, limit);
  }

  // ── 회원 (docs/api.md 의 "회원") ──
  // 회원 토큰은 Authorization 머리글로만 보냅니다(주소 · 본문에 넣지 않음).

  static Map<String, String> _bearer(String token) => {'Authorization': 'Bearer $token'};

  /// 개인정보 처리방침과 수집 · 이용 동의서 (한국어 원문)
  Future<PrivacyDocs> getPrivacy() async =>
      PrivacyDocs.fromJson(await _get('/members/privacy') as Map<String, dynamic>);

  /// 가입 → 바로 로그인. 만 14세 확인 · 동의는 화면에서 고른 값을 그대로 보냅니다(서버가 다시 확인).
  Future<({String token, Member member})> signup({
    required String loginId,
    required String nickname,
    required String password,
    required bool over14,
    required bool agreePrivacy,
    required String privacyVersion,
  }) async {
    final json = await _send('POST', '/members/signup', body: {
      'login_id': normalizeLoginId(loginId),
      'nickname': nickname.trim(),
      'password': password,
      'over_14': over14,
      'agree_privacy': agreePrivacy,
      'privacy_version': privacyVersion,
    }) as Map<String, dynamic>;
    return _session(json);
  }

  Future<({String token, Member member})> login({required String loginId, required String password}) async {
    final json = await _send('POST', '/members/login', body: {'login_id': normalizeLoginId(loginId), 'password': password})
        as Map<String, dynamic>;
    return _session(json);
  }

  Future<Member> getMe(String token) async =>
      Member.fromJson(await _get('/members/me', headers: _bearer(token)) as Map<String, dynamic>);

  /// 이 기기의 토큰을 끝냅니다(토큰이 이미 없어도 서버는 204).
  Future<void> logout(String token) => _send('POST', '/members/logout', token: token);

  /// 회원 탈퇴. 비밀번호가 틀리면 401 이고 지우지 않습니다.
  Future<void> withdraw(String token, String password) =>
      _send('DELETE', '/members/me', token: token, body: {'password': password});

  // ── 퀴즈 기록 계정 저장 (선택, docs/api.md "퀴즈 기록 계정 연결") ──

  /// 계정에 저장한 퀴즈 기록. 연결하지 않았으면 linked: false.
  Future<({bool linked, QuizRecord? record})> getQuizRecord(String token) async =>
      _quizView(await _get('/members/me/quiz-record', headers: _bearer(token)));

  /// 켤 때와 문제를 풀 때마다. agree 는 화면에서 동의 글을 보여 주고 누른 뒤에만 true 로 보냅니다.
  Future<({bool linked, QuizRecord? record})> putQuizRecord(String token, QuizRecord record) async =>
      _quizView(await _send('PUT', '/members/me/quiz-record', token: token, body: {'agree': true, 'record': record.toJson()}));

  /// 연결 끊기: 서버의 퀴즈 기록을 바로 지웁니다(이 기기의 기록은 남음).
  Future<void> deleteQuizRecord(String token) => _send('DELETE', '/members/me/quiz-record', token: token);

  ({bool linked, QuizRecord? record}) _quizView(Object? json) {
    final m = json is Map ? json : const {};
    final linked = m['linked'] == true;
    return (linked: linked, record: linked ? QuizRecord.parse(jsonEncode(m['record'])) : null);
  }

  ({String token, Member member}) _session(Map<String, dynamic> json) => (
        token: (json['token'] as String?) ?? '',
        member: Member.fromJson((json['member'] as Map<String, dynamic>?) ?? const {}),
      );

  /// JSON 본문을 보내는 요청(POST · DELETE). 204 처럼 본문이 없으면 null.
  Future<Object?> _send(String method, String path, {Map<String, Object?>? body, String? token}) async {
    final uri = Uri.parse('$baseUrl$path');
    final http.Response res;
    try {
      final req = http.Request(method, uri)
        ..headers.addAll({'Content-Type': 'application/json', if (token != null) ..._bearer(token)});
      if (body != null) req.body = jsonEncode(body);
      res = await http.Response.fromStream(await _client.send(req).timeout(const Duration(seconds: 20)));
    } catch (e) {
      throw ApiException('서버에 연결할 수 없어요 ($uri): $e');
    }
    return _decode(path, res, allowEmpty: true);
  }

  /// 오류면 서버의 detail 을 담은 ApiException, 아니면 JSON. [allowEmpty] 면 빈 본문(204)은 null.
  Object? _decode(String path, http.Response res, {bool allowEmpty = false}) {
    Object? json;
    try {
      // 한글이 깨지지 않게 바이트를 직접 UTF-8 로 풉니다.
      json = res.bodyBytes.isEmpty && allowEmpty ? null : jsonDecode(utf8.decode(res.bodyBytes));
    } on FormatException {
      if (res.statusCode < 400) throw ApiException('$path → 응답이 JSON 이 아니에요', statusCode: res.statusCode);
    }
    if (res.statusCode >= 400) {
      final detail = json is Map && json['detail'] is String ? json['detail'] as String : null;
      throw ApiException('$path → ${res.statusCode}', statusCode: res.statusCode, detail: detail);
    }
    return json;
  }

  Future<Object?> _get(String path, {Map<String, String>? query, Map<String, String>? headers}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: query);
    final http.Response res;
    try {
      // 서버가 꺼져 있거나 느릴 때 화면이 계속 "불러오는 중"에 머물지 않게 시간 제한을 둡니다.
      res = await _client.get(uri, headers: headers).timeout(const Duration(seconds: 20));
    } catch (e) {
      throw ApiException('서버에 연결할 수 없어요 ($uri): $e');
    }
    return _decode(path, res);
  }
}
