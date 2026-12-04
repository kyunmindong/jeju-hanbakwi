import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/member.dart';

/// 회원 칸 검사(서버 api/services/members.py 와 같은 규칙) · 가입 버튼 조건 · 토큰 저장 · 오류 문구.
void main() {
  test('아이디: 영문 소문자로 시작, 소문자 · 숫자 · _ 4~20자 (대문자는 소문자로 바꿔 봄)', () {
    expect(checkLoginId('jeju_fan'), isNull);
    expect(checkLoginId('  Jeju1 '), isNull);
    expect(normalizeLoginId('  Jeju1 '), 'jeju1');
    expect(checkLoginId('abc'), FieldIssue.loginId); // 3자
    expect(checkLoginId('a' * 20), isNull);
    expect(checkLoginId('a' * 21), FieldIssue.loginId);
    expect(checkLoginId('1abc'), FieldIssue.loginId); // 숫자로 시작
    expect(checkLoginId('ab-cd'), FieldIssue.loginId);
    expect(checkLoginId('감귤러버'), FieldIssue.loginId);
  });

  test('닉네임: 앞뒤 빈칸을 뺀 2~12자, 이모지 하나는 한 글자, 줄바꿈은 안 됨', () {
    expect(checkNickname('감귤'), isNull);
    expect(checkNickname('  감  '), FieldIssue.nickname);
    expect(checkNickname('가' * 12), isNull);
    expect(checkNickname('가' * 13), FieldIssue.nickname);
    expect(checkNickname('🍊🍊'), isNull);
    expect(checkNickname('감\n귤'), FieldIssue.nickname);
  });

  test('비밀번호: 8~64자, 영문과 숫자 모두, 아이디와 다르게 · 확인 칸은 같아야', () {
    expect(checkPassword('abcd1234', 'jeju_fan'), isNull);
    expect(checkPassword('abc1234', 'jeju_fan'), FieldIssue.password); // 7자
    expect(checkPassword('abcdefgh', 'jeju_fan'), FieldIssue.password); // 숫자 없음
    expect(checkPassword('12345678', 'jeju_fan'), FieldIssue.password); // 영문 없음
    expect(checkPassword('a1' * 33, 'jeju_fan'), FieldIssue.password); // 66자
    expect(checkPassword('Jeju1234', 'jeju1234'), FieldIssue.passwordSameAsId);
    expect(checkPasswordConfirm('abcd1234', 'abcd1234'), isNull);
    expect(checkPasswordConfirm('abcd1234', 'abcd123'), FieldIssue.passwordMismatch);
  });

  test('가입 버튼: 칸이 모두 맞고 필수 동의 둘을 모두 골라야 켜짐', () {
    final valid = signupFieldsValid(loginId: 'jeju_fan', nickname: '감귤러버', password: 'abcd1234', confirm: 'abcd1234');
    expect(valid, isTrue);
    expect(signupFieldsValid(loginId: 'jeju_fan', nickname: '감귤러버', password: 'abcd1234', confirm: 'x'), isFalse);
    expect(canSubmitSignup(fieldsValid: true, over14: true, agreePrivacy: true), isTrue);
    expect(canSubmitSignup(fieldsValid: true, over14: false, agreePrivacy: true), isFalse);
    expect(canSubmitSignup(fieldsValid: true, over14: true, agreePrivacy: false), isFalse);
    expect(canSubmitSignup(fieldsValid: false, over14: true, agreePrivacy: true), isFalse);
  });

  test('토큰 저장: 저장 → 읽기 → 지우면 남지 않음, 빈 글은 없는 것으로', () async {
    final store = MemoryStore();
    final tokens = MemberTokenStore(store);
    expect(tokens.read(), isNull);
    await tokens.save('tok-1');
    expect(MemberTokenStore(store).read(), 'tok-1');
    await tokens.clear();
    expect(tokens.read(), isNull);
    expect(store.data, isEmpty);
    expect(MemberTokenStore(MemoryStore({'jeju-gotgan-member-token': '  '})).read(), isNull);
  });

  test('처리방침 JSON → 모델, 시각은 읽을 수 있으면 날짜 · 시각으로', () {
    final docs = PrivacyDocs.fromJson({
      'version': '2026-12-04',
      'policy': {
        'title': '개인정보 처리방침',
        'sections': [
          {'heading': '1. 처리하는 개인정보', 'lines': ['소개', '- 아이디'],},
        ],
      },
      'consent': {'title': '동의서', 'sections': []},
    });
    expect(docs.version, '2026-12-04');
    expect(docs.policy.sections.single.lines, ['소개', '- 아이디']);
    expect(docs.consent.title, '동의서');
    expect(formatMemberTime('2026-12-04T10:05:00+00:00'), matches(RegExp(r'^2026\.12\.0[45] \d\d:05$')));
    expect(formatMemberTime('모름'), '모름');
  });

  test('오류 문구: 한국어는 서버 detail 그대로, 다른 언어는 상태 번호로, 연결 실패는 그 언어 안내', () {
    const wrong = ApiException('x', statusCode: 401, detail: '아이디 또는 비밀번호가 맞지 않아요');
    expect(messagesOf(Lang.ko).member.errorText(wrong, korean: true), '아이디 또는 비밀번호가 맞지 않아요');
    expect(messagesOf(Lang.en).member.errorText(wrong, korean: false), 'The ID or password is incorrect.');
    // 회원 탈퇴의 401 은 다른 언어에서도 "비밀번호가 틀림"
    expect(messagesOf(Lang.en).member.errorText(wrong, korean: false, withdrawing: true), contains('password is incorrect'));
    expect(messagesOf(Lang.ko).member.errorText(wrong, korean: true, withdrawing: true), wrong.detail);
    for (final lang in Lang.values) {
      expect(messagesOf(lang).member.wrongPassword, isNot(messagesOf(lang).member.byStatus[401]), reason: lang.code);
    }
    expect(messagesOf(Lang.ja).member.errorText(const ApiException('x'), korean: false), contains('サーバー'));
    // 모르는 상태 번호는 서버 설명, 그것도 없으면 일반 안내
    expect(messagesOf(Lang.zh).member.errorText(const ApiException('x', statusCode: 500), korean: false), '请稍后再试。');
    for (final lang in Lang.values) {
      final m = messagesOf(lang).member;
      expect(m.issues.length, FieldIssue.values.length, reason: lang.code);
      expect(m.koreanOriginal.isEmpty, lang == Lang.ko, reason: lang.code);
    }
  });
}
