// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api/api_client.dart';
import 'app.dart';
import 'guide_access.dart';
import 'i18n.dart';
import 'member.dart';
import 'quiz_record.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 한글 글꼴을 먼저 다 불러온 뒤 화면을 그립니다.
  // 글꼴이 늦게 오면 첫 화면의 칩·버튼 너비가 잘못 계산되어 글자가 잘립니다(웹 실행에서 발생).
  await _loadFonts();

  // 처음 언어는 기기 언어로 고릅니다(한·일·중이 아니면 영어). 앱 안에서 언제든 바꿀 수 있습니다.
  final locales = WidgetsBinding.instance.platformDispatcher.locales;
  final lang = detectLang([for (final l in locales) l.toLanguageTag()]);

  // 학습 안내자의 기기 번호 · 본인 키는 이 휴대폰에만 저장합니다. 저장소를 못 열면 앱을 연 동안만 기억합니다.
  // 회원 토큰도 같은 저장소에 둡니다.
  GuideAccess access;
  MemberTokenStore memberTokens;
  QuizRecordStore quizRecords;
  try {
    final store = PrefsStore(await SharedPreferences.getInstance());
    access = GuideAccess(store);
    memberTokens = MemberTokenStore(store);
    quizRecords = QuizRecordStore(store);
  } catch (_) {
    access = GuideAccess();
    memberTokens = MemberTokenStore();
    quizRecords = QuizRecordStore();
  }

  runApp(JejuApp(api: ApiClient(), lang: lang, access: access, memberTokens: memberTokens, quizRecords: quizRecords));
}

Future<void> _loadFonts() async {
  final loader = FontLoader('Pretendard')
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Regular.otf'))
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Bold.otf'));
  await loader.load();
}
