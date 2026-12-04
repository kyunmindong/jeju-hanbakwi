import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/controllers/guide_controller.dart' show LoadStatus;
import 'package:jeju_hanbakwi/controllers/member_controller.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/member.dart';

import 'support.dart';

/// 회원 주소만 흉내 내는 가짜 서버(지도 데이터는 FakeApi 그대로). 회원 화면 테스트도 함께 씁니다.
class MemberApi extends FakeApi {
  final Map<String, ({String nickname, String password})> members = {};
  final Map<String, String> sessions = {}; // 토큰 → 아이디
  final List<String> memberCalls = [];
  bool down = false;
  String? lastVersion;

  Member _me(String id) => Member(
        loginId: id,
        nickname: members[id]!.nickname,
        joinedAt: '2026-12-04T10:00:00+00:00',
        privacyVersion: '2026-12-04',
        privacyAgreedAt: '2026-12-04T10:00:00+00:00',
      );

  ({String token, Member member}) _open(String id) {
    final token = 'tok-${sessions.length + 1}';
    sessions[token] = id;
    return (token: token, member: Member(loginId: id, nickname: members[id]!.nickname, joinedAt: '2026-12-04T10:00:00+00:00'));
  }

  void _check() {
    if (down) throw const ApiException('꺼짐');
  }

  @override
  Future<PrivacyDocs> getPrivacy() async {
    memberCalls.add('privacy');
    _check();
    return const PrivacyDocs(
      version: '2026-12-04',
      policy: PrivacyDoc(title: '개인정보 처리방침', sections: [DocSection(heading: '1. 처리하는 개인정보', lines: ['- 아이디'])]),
      consent: PrivacyDoc(title: '개인정보 수집 · 이용 동의서', sections: [DocSection(heading: '수집 항목', lines: ['- 아이디, 닉네임'])]),
    );
  }

  @override
  Future<({String token, Member member})> signup({
    required String loginId,
    required String nickname,
    required String password,
    required bool over14,
    required bool agreePrivacy,
    required String privacyVersion,
  }) async {
    memberCalls.add('signup');
    _check();
    lastVersion = privacyVersion;
    final id = normalizeLoginId(loginId);
    if (members.containsKey(id)) throw const ApiException('x', statusCode: 409, detail: '이미 쓰는 아이디예요');
    members[id] = (nickname: nickname.trim(), password: password);
    return _open(id);
  }

  @override
  Future<({String token, Member member})> login({required String loginId, required String password}) async {
    memberCalls.add('login');
    _check();
    final id = normalizeLoginId(loginId);
    if (members[id]?.password != password) {
      throw const ApiException('x', statusCode: 401, detail: '아이디 또는 비밀번호가 맞지 않아요');
    }
    return _open(id);
  }

  @override
  Future<Member> getMe(String token) async {
    memberCalls.add('me');
    _check();
    final id = sessions[token];
    if (id == null) throw const ApiException('x', statusCode: 401, detail: '로그인이 필요해요');
    return _me(id);
  }

  @override
  Future<void> logout(String token) async {
    memberCalls.add('logout');
    _check();
    sessions.remove(token);
  }

  @override
  Future<void> withdraw(String token, String password) async {
    memberCalls.add('withdraw');
    _check();
    final id = sessions[token];
    if (id == null || members[id]!.password != password) {
      throw const ApiException('x', statusCode: 401, detail: '비밀번호가 맞지 않아요');
    }
    members.remove(id);
    sessions.removeWhere((_, v) => v == id);
  }
}

void main() {
  test('가입: 받아 둔 방침 버전을 보내고, 토큰을 저장하고, 동의 일시까지 담긴 내 정보를 받는다', () async {
    final api = MemberApi();
    final store = MemoryStore();
    final c = MemberController(api: api, tokens: MemberTokenStore(store));
    await c.loadPrivacy();
    expect(c.privacyStatus, LoadStatus.ready);
    expect(await c.signup(loginId: 'jeju_fan', nickname: '감귤러버', password: 'abcd1234', over14: true, agreePrivacy: true), isTrue);
    expect(api.lastVersion, '2026-12-04');
    expect(c.loggedIn, isTrue);
    expect(c.member?.privacyAgreedAt, isNotNull);
    expect(MemberTokenStore(store).read(), 'tok-1');
  });

  test('같은 아이디로 다시 가입하면 false 와 서버의 이유, 로그인 상태는 바뀌지 않음', () async {
    final api = MemberApi()..members['jeju_fan'] = (nickname: '감귤', password: 'abcd1234');
    final c = MemberController(api: api);
    expect(await c.signup(loginId: 'jeju_fan', nickname: '귤', password: 'abcd1234', over14: true, agreePrivacy: true), isFalse);
    expect(c.error?.detail, '이미 쓰는 아이디예요');
    expect(c.loggedIn, isFalse);
  });

  test('저장된 토큰이 끝났으면(401) 지우고 로그아웃 상태로, 서버가 꺼져 있으면 토큰은 남긴다', () async {
    final store = MemoryStore({'jeju-gotgan-member-token': 'old'});
    final expired = MemberController(api: MemberApi(), tokens: MemberTokenStore(store));
    expect(expired.loggedIn, isTrue);
    await expired.refresh();
    expect(expired.loggedIn, isFalse);
    expect(store.data, isEmpty);

    final store2 = MemoryStore({'jeju-gotgan-member-token': 'old'});
    final offline = MemberController(api: MemberApi()..down = true, tokens: MemberTokenStore(store2));
    await offline.refresh();
    expect(offline.loggedIn, isTrue);
    expect(offline.member, isNull);
  });

  test('로그인 → 로그아웃(서버 토큰도 끝냄) · 틀린 비밀번호로는 탈퇴되지 않고, 맞으면 탈퇴 후 토큰 없음', () async {
    final api = MemberApi()..members['jeju_fan'] = (nickname: '감귤', password: 'abcd1234');
    final store = MemoryStore();
    final c = MemberController(api: api, tokens: MemberTokenStore(store));
    expect(await c.login(loginId: 'jeju_fan', password: 'nope1234'), isFalse);
    expect(c.error?.statusCode, 401);
    expect(await c.login(loginId: 'JEJU_FAN', password: 'abcd1234'), isTrue);
    expect(c.member?.nickname, '감귤');
    await c.logout();
    expect(c.loggedIn, isFalse);
    expect(api.sessions, isEmpty);

    await c.login(loginId: 'jeju_fan', password: 'abcd1234');
    expect(await c.withdraw('wrong123'), isFalse);
    expect(c.loggedIn, isTrue);
    expect(api.members, contains('jeju_fan'));
    expect(await c.withdraw('abcd1234'), isTrue);
    expect(c.loggedIn, isFalse);
    expect(c.member, isNull);
    expect(api.members, isEmpty);
    expect(store.data, isEmpty);
  });
}
