// 사이트 회원(아이디 · 닉네임 · 비밀번호)에 쓰는 순수 함수와 모델. 화면 없이 테스트합니다(test/member_test.dart).
// 칸 검사 규칙은 서버 api/services/members.py 의 _check_signup 과 같게 둡니다. 한쪽을 고치면 함께 고쳐 주세요.
// (화면에서 먼저 막는 것은 편하라고 하는 것이고, 진짜 검사는 서버가 다시 합니다)

import 'guide_access.dart' show KeyValueStore, MemoryStore;

/// 칸마다 무엇이 틀렸는지. 화면 문구는 언어마다 달라서 member_i18n.dart 가 이 값으로 고릅니다.
enum FieldIssue { loginId, nickname, password, passwordSameAsId, passwordMismatch }

final _loginId = RegExp(r'^[a-z][a-z0-9_]{3,19}$');
final _letter = RegExp('[A-Za-z]');
final _digit = RegExp('[0-9]');

/// 서버가 받는 모양으로: 앞뒤 빈칸을 빼고 소문자로 (서버도 대문자를 소문자로 바꿔 받음)
String normalizeLoginId(String raw) => raw.trim().toLowerCase();

/// 아이디: 영문 소문자로 시작, 영문 소문자 · 숫자 · _ 4~20자
FieldIssue? checkLoginId(String raw) => _loginId.hasMatch(normalizeLoginId(raw)) ? null : FieldIssue.loginId;

/// 닉네임: 앞뒤 빈칸을 뺀 2~12자, 줄바꿈 같은 제어 문자는 안 됨.
/// 글자 수는 runes 로 셉니다(서버 파이썬의 len 과 같게 — 이모지 하나도 한 글자).
FieldIssue? checkNickname(String raw) {
  final runes = raw.trim().runes;
  final ok = runes.length >= 2 && runes.length <= 12 && runes.every((c) => c >= 32);
  return ok ? null : FieldIssue.nickname;
}

/// 비밀번호: 8~64자, 영문과 숫자를 모두 넣고, 아이디와 같으면 안 됨
FieldIssue? checkPassword(String password, String loginId) {
  final n = password.runes.length;
  if (n < 8 || n > 64 || !_letter.hasMatch(password) || !_digit.hasMatch(password)) return FieldIssue.password;
  if (password.toLowerCase() == normalizeLoginId(loginId)) return FieldIssue.passwordSameAsId;
  return null;
}

/// 비밀번호 확인 칸
FieldIssue? checkPasswordConfirm(String password, String confirm) =>
    password == confirm ? null : FieldIssue.passwordMismatch;

/// 가입 칸 넷이 모두 맞는지 (가입 버튼을 켜는 조건의 절반. 나머지 절반은 필수 동의 둘)
bool signupFieldsValid({required String loginId, required String nickname, required String password, required String confirm}) =>
    checkLoginId(loginId) == null &&
    checkNickname(nickname) == null &&
    checkPassword(password, loginId) == null &&
    checkPasswordConfirm(password, confirm) == null;

/// 가입 버튼을 켜도 되는지: 칸이 모두 맞고, 필수 동의 둘(만 14세 이상 · 수집 · 이용 동의)을 모두 골랐을 때만.
bool canSubmitSignup({required bool fieldsValid, required bool over14, required bool agreePrivacy}) =>
    fieldsValid && over14 && agreePrivacy;

/// 서버의 시각 글("2026-12-04T10:00:00+00:00")을 이 기기 시간대의 "2026.12.04 19:00" 으로. 못 읽으면 받은 그대로.
String formatMemberTime(String iso) {
  final t = DateTime.tryParse(iso)?.toLocal();
  if (t == null) return iso;
  String two(int n) => n.toString().padLeft(2, '0');
  return '${t.year}.${two(t.month)}.${two(t.day)} ${two(t.hour)}:${two(t.minute)}';
}

/// 내 정보 (GET /members/me). 가입 · 로그인 응답의 member 에는 동의 버전 · 일시가 없어 null 입니다.
class Member {
  const Member({
    required this.loginId,
    required this.nickname,
    required this.joinedAt,
    this.privacyVersion,
    this.privacyAgreedAt,
  });

  final String loginId;
  final String nickname;
  final String joinedAt;
  final String? privacyVersion;
  final String? privacyAgreedAt;

  factory Member.fromJson(Map<String, dynamic> json) => Member(
        loginId: (json['login_id'] as String?) ?? '',
        nickname: (json['nickname'] as String?) ?? '',
        joinedAt: (json['joined_at'] as String?) ?? '',
        privacyVersion: json['privacy_version'] as String?,
        privacyAgreedAt: json['privacy_agreed_at'] as String?,
      );
}

/// 처리방침 · 동의서의 한 묶음(제목과 줄들). "- " 로 시작하는 줄은 목록 한 칸입니다.
class DocSection {
  const DocSection({required this.heading, required this.lines});
  final String heading;
  final List<String> lines;

  factory DocSection.fromJson(Map<String, dynamic> json) => DocSection(
        heading: (json['heading'] as String?) ?? '',
        lines: [for (final l in (json['lines'] as List?) ?? const []) l.toString()],
      );
}

class PrivacyDoc {
  const PrivacyDoc({required this.title, required this.sections});
  final String title;
  final List<DocSection> sections;

  factory PrivacyDoc.fromJson(Map<String, dynamic> json) => PrivacyDoc(
        title: (json['title'] as String?) ?? '',
        sections: [for (final s in (json['sections'] as List?) ?? const []) DocSection.fromJson(s as Map<String, dynamic>)],
      );
}

/// GET /members/privacy: 처리방침과 동의서(한국어 원문), 그리고 가입할 때 함께 보낼 버전.
class PrivacyDocs {
  const PrivacyDocs({required this.version, required this.policy, required this.consent});
  final String version;
  final PrivacyDoc policy;
  final PrivacyDoc consent;

  factory PrivacyDocs.fromJson(Map<String, dynamic> json) => PrivacyDocs(
        version: (json['version'] as String?) ?? '',
        policy: PrivacyDoc.fromJson((json['policy'] as Map<String, dynamic>?) ?? const {}),
        consent: PrivacyDoc.fromJson((json['consent'] as Map<String, dynamic>?) ?? const {}),
      );
}

/// 회원 토큰을 저장하는 이름(main.dart 가 암호화 저장소로 보냄)
const memberTokenStorageKey = 'jeju-gotgan-member-token';

/// 회원 토큰을 이 기기에만 저장하는 곳(앱은 암호화 저장소 secure_store.dart, 테스트는 메모리).
/// 토큰 원문은 서버에 다시 보낼 때만 쓰고, 화면에 보여 주지 않습니다.
class MemberTokenStore {
  MemberTokenStore([KeyValueStore? store]) : store = store ?? MemoryStore();
  final KeyValueStore store;

  String? read() {
    final t = store.read(memberTokenStorageKey);
    return t == null || t.trim().isEmpty ? null : t;
  }

  Future<void> save(String token) => store.write(memberTokenStorageKey, token);
  Future<void> clear() => store.remove(memberTokenStorageKey);
}
