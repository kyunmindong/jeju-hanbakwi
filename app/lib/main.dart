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
import 'secure_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 한글 글꼴을 먼저 다 불러온 뒤 화면을 그립니다.
  // 글꼴이 늦게 오면 첫 화면의 칩·버튼 너비가 잘못 계산되어 글자가 잘립니다(웹 실행에서 발생).
  await _loadFonts();

  // 처음 언어는 기기 언어로 고릅니다(한·일·중이 아니면 영어). 앱 안에서 언제든 바꿀 수 있습니다.
  final locales = WidgetsBinding.instance.platformDispatcher.locales;
  final lang = detectLang([for (final l in locales) l.toLanguageTag()]);

  // 학습 안내자의 기기 번호 · 퀴즈 기록은 이 휴대폰(shared_preferences)에, 회원 토큰 · 본인 Gemini 키는 암호화 저장소에 둡니다.
  // 저장소를 못 열면 앱을 연 동안만 기억합니다.
  KeyValueStore plain;
  try {
    plain = PrefsStore(await SharedPreferences.getInstance());
  } catch (_) {
    plain = MemoryStore();
  }
  const secretKeys = {memberTokenStorageKey, geminiKeyStorageKey};
  KeyValueStore store;
  try {
    store = await SecureSplitStore.open(backend: FlutterSecretBackend(), plain: plain, secretKeys: secretKeys);
  } catch (_) {
    // 암호화 저장소가 고장이면 비밀 값은 앱을 연 동안만 기억합니다(글자 그대로 남은 예전 사본도 지움 → 다시 로그인).
    store = await SecureSplitStore.open(backend: MemorySecretBackend(), plain: plain, secretKeys: secretKeys);
  }
  final access = GuideAccess(store);
  final memberTokens = MemberTokenStore(store);
  final quizRecords = QuizRecordStore(store);

  runApp(JejuApp(api: ApiClient(), lang: lang, access: access, memberTokens: memberTokens, quizRecords: quizRecords));
}

Future<void> _loadFonts() async {
  final loader = FontLoader('Pretendard')
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Regular.otf'))
    ..addFont(rootBundle.load('assets/fonts/Pretendard-Bold.otf'));
  await loader.load();
}
