// 회원 토큰 · 본인 Gemini 키처럼 남이 보면 안 되는 값을 기기의 암호화 저장소에 두는 곳.
// 안드로이드는 키스토어로 암호화해 저장합니다. shared_preferences 는 앱 폴더에 글자 그대로 남아,
// 루팅된 기기나 디버그 도구로 열면 바로 읽힙니다(OWASP 모바일 M9 · 안전하지 않은 저장).
//
// KeyValueStore 의 read 는 바로(동기) 돌려줘야 해서, 앱을 열 때 비밀 값을 한 번 읽어 메모리에 두고
// 쓰기 · 지우기는 메모리와 암호화 저장소를 함께 바꿉니다.

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'guide_access.dart' show KeyValueStore;

/// 암호화 저장소의 최소 모양. 앱은 flutter_secure_storage, 테스트는 메모리로 바꿔 끼웁니다.
abstract class SecretBackend {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class FlutterSecretBackend implements SecretBackend {
  FlutterSecretBackend([FlutterSecureStorage? storage]) : storage = storage ?? const FlutterSecureStorage();
  final FlutterSecureStorage storage;

  @override
  Future<String?> read(String key) => storage.read(key: key);
  @override
  Future<void> write(String key, String value) => storage.write(key: key, value: value);
  @override
  Future<void> delete(String key) => storage.delete(key: key);
}

/// 비밀 키(secretKeys)는 암호화 저장소에, 나머지(기기 번호 · 퀴즈 기록)는 원래 저장소(plain)에 둡니다.
class SecureSplitStore implements KeyValueStore {
  SecureSplitStore._(this.backend, this.plain, this.secretKeys, this._cache);

  final SecretBackend backend;
  final KeyValueStore plain;
  final Set<String> secretKeys;
  final Map<String, String> _cache;

  /// 비밀 값을 미리 읽어 둡니다. 예전 버전이 shared_preferences 에 남긴 값은 암호화 저장소로 옮기고 지웁니다.
  /// (업데이트해도 로그인 · 저장한 키가 그대로 남게)
  static Future<SecureSplitStore> open({
    required SecretBackend backend,
    required KeyValueStore plain,
    required Set<String> secretKeys,
  }) async {
    final cache = <String, String>{};
    for (final key in secretKeys) {
      var value = await backend.read(key);
      final legacy = plain.read(key);
      if (legacy != null) {
        if (value == null) {
          await backend.write(key, legacy);
          value = legacy;
        }
        // 암호화 저장소에 들어간 뒤에만 글자 그대로의 사본을 지웁니다(옮기다 실패하면 다음 실행에 다시).
        await plain.remove(key);
      }
      if (value != null) cache[key] = value;
    }
    return SecureSplitStore._(backend, plain, secretKeys, cache);
  }

  @override
  String? read(String key) => secretKeys.contains(key) ? _cache[key] : plain.read(key);

  @override
  Future<void> write(String key, String value) async {
    if (!secretKeys.contains(key)) return plain.write(key, value);
    _cache[key] = value;
    await backend.write(key, value);
  }

  @override
  Future<void> remove(String key) async {
    if (!secretKeys.contains(key)) return plain.remove(key);
    _cache.remove(key);
    await backend.delete(key);
  }
}

/// 메모리에만 두는 비밀 저장소. 테스트용이고, 앱에서는 암호화 저장소를 못 열 때 대신 씁니다
/// (그때는 비밀 값을 글자 그대로 남기느니 앱을 연 동안만 기억합니다).
class MemorySecretBackend implements SecretBackend {
  MemorySecretBackend([Map<String, String>? init]) : data = {...?init};
  final Map<String, String> data;

  @override
  Future<String?> read(String key) async => data[key];
  @override
  Future<void> write(String key, String value) async => data[key] = value;
  @override
  Future<void> delete(String key) async => data.remove(key);
}
