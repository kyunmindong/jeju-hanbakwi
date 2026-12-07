import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../member.dart';
import 'guide_controller.dart' show LoadStatus;
import 'safe_notifier.dart';

/// 사이트 회원 상태: 이 기기의 회원 토큰 · 내 정보 · 가입 화면의 처리방침.
/// 회원은 선택이라, 여기서 무엇이 실패해도 지도 · 퀴즈 · 안내자는 그대로 씁니다.
class MemberController extends ChangeNotifier with SafeNotifier {
  MemberController({required this.api, MemberTokenStore? tokens}) : tokens = tokens ?? MemberTokenStore() {
    _token = this.tokens.read();
  }

  final ApiClient api;
  final MemberTokenStore tokens;

  String? _token;

  /// 이 기기에 회원 토큰이 있으면 로그인한 것으로 봅니다(내 정보는 [member] 로 따로 받음).
  bool get loggedIn => _token != null;

  /// 회원 주소를 부를 때 쓰는 토큰(퀴즈 기록 계정 저장). 로그인하지 않았으면 null.
  String? get token => _token;

  /// 내 정보. 로그인했어도 아직 못 받았으면(서버가 꺼짐 등) null.
  Member? member;

  /// 가입 · 로그인 · 탈퇴를 서버에 묻는 중
  bool busy = false;

  /// 마지막 실패. 화면은 서버의 한국어 설명(detail)을 그대로, 서버에 닿지 못했으면 그 언어의 안내를 보여 줍니다.
  ApiException? error;

  PrivacyDocs? privacy;
  LoadStatus privacyStatus = LoadStatus.loading;

  /// 앱을 열 때 · 내 정보 화면을 열 때: 저장된 토큰으로 내 정보를 받습니다.
  /// 401(토큰이 끝남 · 틀림)이면 토큰을 지워 로그아웃 상태로. 서버에 닿지 못했으면 토큰은 그대로 둡니다.
  Future<void> refresh() async {
    final token = _token;
    if (token == null) return;
    try {
      final me = await api.getMe(token);
      if (isDisposed || token != _token) return;
      member = me;
    } on ApiException catch (e) {
      if (isDisposed || token != _token) return;
      debugPrint('내 정보를 받지 못했어요: $e');
      if (e.statusCode == 401) await _forget();
    }
    notifyListeners();
  }

  /// 처리방침 · 동의서를 받습니다(가입 화면 · 처리방침 화면). 이미 받았으면 다시 부르지 않습니다.
  Future<void> loadPrivacy({bool force = false}) async {
    if (privacy != null && !force) return;
    privacyStatus = LoadStatus.loading;
    notifyListeners();
    try {
      privacy = await api.getPrivacy();
      privacyStatus = LoadStatus.ready;
    } on ApiException catch (e) {
      debugPrint('처리방침을 받지 못했어요: $e');
      privacyStatus = LoadStatus.error;
    }
    notifyListeners();
  }

  /// 가입. 성공하면 토큰을 이 기기에 저장하고 true. 동의서 버전은 받아 둔 [privacy] 의 것을 보냅니다.
  Future<bool> signup({
    required String loginId,
    required String nickname,
    required String password,
    required bool over14,
    required bool agreePrivacy,
  }) =>
      _run(() async {
        final s = await api.signup(
          loginId: loginId,
          nickname: nickname,
          password: password,
          over14: over14,
          agreePrivacy: agreePrivacy,
          privacyVersion: privacy?.version ?? '',
        );
        await _remember(s.token, s.member);
      });

  Future<bool> login({required String loginId, required String password}) => _run(() async {
        final s = await api.login(loginId: loginId, password: password);
        await _remember(s.token, s.member);
      });

  /// 로그아웃: 서버의 토큰을 끝내고(실패해도) 이 기기에서 지웁니다.
  Future<void> logout() async {
    final token = _token;
    if (token == null) return;
    try {
      await api.logout(token);
    } on ApiException catch (e) {
      debugPrint('서버에서 로그아웃하지 못했어요(기기에서는 지움): $e');
    }
    await _forget();
    notifyListeners();
  }

  /// 회원 탈퇴. 비밀번호가 틀리면 false 이고 그대로 로그인 상태.
  Future<bool> withdraw(String password) async {
    final token = _token;
    if (token == null) return false;
    return _run(() async {
      await api.withdraw(token, password);
      await _forget();
    });
  }

  /// 화면을 새로 열 때 지난 오류를 지웁니다.
  void clearError() {
    if (error == null) return;
    error = null;
    notifyListeners();
  }

  Future<bool> _run(Future<void> Function() job) async {
    if (busy) return false;
    busy = true;
    error = null;
    notifyListeners();
    var ok = false;
    try {
      await job();
      ok = true;
    } on ApiException catch (e) {
      error = e;
    }
    busy = false;
    notifyListeners();
    // 가입 · 로그인 응답에는 동의 버전 · 일시가 없어 내 정보를 한 번 더 받습니다.
    if (ok && loggedIn) await refresh();
    return ok;
  }

  Future<void> _remember(String token, Member me) async {
    _token = token;
    member = me;
    await tokens.save(token);
  }

  Future<void> _forget() async {
    _token = null;
    member = null;
    await tokens.clear();
  }
}
