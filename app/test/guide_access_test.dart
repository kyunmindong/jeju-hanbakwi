import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/guide_access.dart';

const _key = 'AIzaTEST_user_key_0123456789abcdefghijk';
final _uuid = RegExp(r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$');

void main() {
  test('기기 번호: 처음이면 무작위 UUID 를 저장하고 다음부터 같은 번호, 다른 기기는 다른 번호', () {
    final store = MemoryStore();
    final id = GuideAccess(store).deviceId();
    expect(id, matches(_uuid));
    expect(GuideAccess(store).deviceId(), id);
    expect(GuideAccess(MemoryStore()).deviceId(), isNot(id));
  });

  test('저장된 기기 번호가 UUID 모양이 아니면 새로 만든다', () {
    final access = GuideAccess(MemoryStore({'jeju-gotgan-device': "hacked'; --"}));
    expect(access.deviceId(), matches(_uuid));
  });

  test('본인 키: 빈칸 · 줄바꿈은 빼고 키 모양만 저장, 틀린 키로 덮지 않고, 지우면 남지 않음', () async {
    final store = MemoryStore();
    final access = GuideAccess(store);
    expect(await access.saveKey('  ${_key.substring(0, 10)}\n${_key.substring(10)} '), _key);
    expect(access.userKey, _key);
    expect(await access.saveKey('짧음'), isNull);
    expect(await access.saveKey('key;drop${'x' * 20}'), isNull);
    expect(access.userKey, _key);
    await access.clearKey();
    expect(access.userKey, isNull);
    expect(store.data.containsKey('jeju-gotgan-gemini-key'), isFalse);
    expect(GuideAccess(MemoryStore({'jeju-gotgan-gemini-key': '<script>'})).userKey, isNull);
  });

  test('화면에는 앞뒤 4자만, 모양 검사는 서버와 같은 규칙(20~200자)', () {
    expect(maskKey(_key), 'AIza…hijk');
    expect(cleanKey('x' * 19), isNull);
    expect(cleanKey('x' * 20), 'x' * 20);
    expect(cleanKey('x' * 201), isNull);
  });
}
