// 학습 안내자를 누구 몫으로 쓰는지: 무료 횟수를 세는 기기 번호 · 사용자 본인의 Gemini 키. (웹의 lib/guideAccess.ts 와 같은 규칙)
// 기기 번호는 이 휴대폰(shared_preferences)에, 본인 키는 암호화 저장소(secure_store.dart)에 둡니다. 키는 질문할 때만 우리 서버를 거쳐 Gemini 로 가고, 서버는 저장 · 기록하지 않습니다.

import 'dart:math';

import 'package:shared_preferences/shared_preferences.dart';

/// 하루 무료 횟수 (서버 services/guide.py 의 FREE_PER_DAY 와 같게)
const freePerDay = 3;

const _deviceKey = 'jeju-gotgan-device';
/// 본인 Gemini 키를 저장하는 이름(main.dart 가 암호화 저장소로 보냄)
const geminiKeyStorageKey = 'jeju-gotgan-gemini-key';

/// 서버(deps.py)와 같은 키 모양: 영문 · 숫자 · - _ 20~200자
final _keyPattern = RegExp(r'^[A-Za-z0-9_-]{20,200}$');
final _uuidPattern = RegExp(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');

/// 붙여 넣은 글에서 빈칸 · 줄바꿈을 빼고, 키 모양이면 돌려줍니다.
String? cleanKey(String raw) {
  final key = raw.replaceAll(RegExp(r'\s+'), '');
  return _keyPattern.hasMatch(key) ? key : null;
}

/// 화면에 보일 때는 앞 4자 · 뒤 4자만
String maskKey(String key) => '${key.substring(0, 4)}…${key.substring(key.length - 4)}';

/// 무작위 UUID(4판). 누구인지 알 수 없는 번호로, 무료 횟수를 세는 데만 씁니다.
String newDeviceId([Random? random]) {
  final r = random ?? Random.secure();
  final b = List<int>.generate(16, (_) => r.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}

/// 글자 값을 저장하는 곳. 앱은 shared_preferences, 테스트는 메모리.
abstract class KeyValueStore {
  String? read(String key);
  Future<void> write(String key, String value);
  Future<void> remove(String key);
}

class MemoryStore implements KeyValueStore {
  MemoryStore([Map<String, String>? init]) : data = {...?init};
  final Map<String, String> data;

  @override
  String? read(String key) => data[key];
  @override
  Future<void> write(String key, String value) async => data[key] = value;
  @override
  Future<void> remove(String key) async => data.remove(key);
}

class PrefsStore implements KeyValueStore {
  PrefsStore(this.prefs);
  final SharedPreferences prefs;

  @override
  String? read(String key) => prefs.getString(key);
  @override
  Future<void> write(String key, String value) => prefs.setString(key, value);
  @override
  Future<void> remove(String key) => prefs.remove(key);
}

/// 기기 번호와 본인 키를 읽고 쓰는 곳.
class GuideAccess {
  GuideAccess([KeyValueStore? store]) : store = store ?? MemoryStore();
  final KeyValueStore store;

  /// 이 기기의 번호. 처음이면 만들어 저장합니다(저장이 끝나길 기다리지 않아도 이번 실행에서는 같은 번호).
  String deviceId() {
    final saved = store.read(_deviceKey)?.toLowerCase();
    if (saved != null && _uuidPattern.hasMatch(saved)) return saved;
    final id = newDeviceId();
    store.write(_deviceKey, id);
    return id;
  }

  String? get userKey {
    final key = store.read(geminiKeyStorageKey);
    return key != null && _keyPattern.hasMatch(key) ? key : null;
  }

  /// 키 모양이면 저장하고 돌려줍니다. 아니면 null(저장하지 않음).
  Future<String?> saveKey(String raw) async {
    final key = cleanKey(raw);
    if (key != null) await store.write(geminiKeyStorageKey, key);
    return key;
  }

  Future<void> clearKey() => store.remove(geminiKeyStorageKey);
}
