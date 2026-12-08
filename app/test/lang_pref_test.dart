import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/lang_pref.dart';

void main() {
  test('저장된 언어가 없으면 한국어로 연다(기기 언어가 영어여도)', () {
    expect(LangPref(MemoryStore()).load(), Lang.ko);
  });

  test('고른 언어를 저장하면 다음에 그 언어로 연다', () async {
    final store = MemoryStore();
    await LangPref(store).save(Lang.en);
    expect(store.data[langStorageKey], 'en');
    expect(LangPref(store).load(), Lang.en);

    await LangPref(store).save(Lang.ja);
    expect(LangPref(store).load(), Lang.ja);
  });

  test('알 수 없는 값이 저장돼 있으면 한국어', () {
    expect(LangPref(MemoryStore({langStorageKey: 'fr'})).load(), Lang.ko);
  });
}
