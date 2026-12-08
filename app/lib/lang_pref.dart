import 'guide_access.dart';
import 'i18n.dart';

/// 휴대폰에 저장하는 "고른 언어" 이름표.
const langStorageKey = 'app_lang';

/// 앱을 열 때 보여 줄 언어를 정하고, 사용자가 고른 언어를 기억합니다.
///
/// 기기 언어를 따르면 영어로 설정된 휴대폰(에뮬레이터 포함)에서 늘 영어가 먼저 떠서,
/// 한국어 학습 앱답게 처음은 한국어로 열고 사용자가 바꾼 언어만 다음에도 이어 씁니다.
class LangPref {
  LangPref(this._store);
  final KeyValueStore _store;

  /// 저장된 언어가 있으면 그것, 없거나 알 수 없는 값이면 한국어.
  Lang load() {
    final saved = _store.read(langStorageKey);
    for (final l in Lang.values) {
      if (l.code == saved) return l;
    }
    return Lang.ko;
  }

  Future<void> save(Lang lang) async {
    if (_store.read(langStorageKey) == lang.code) return;
    await _store.write(langStorageKey, lang.code);
  }
}
