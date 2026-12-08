import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/guide_access.dart';
import 'package:jeju_hanbakwi/member.dart';
import 'package:jeju_hanbakwi/secure_store.dart';

const _secrets = {memberTokenStorageKey, geminiKeyStorageKey};

/// 쓰기가 실패하는 암호화 저장소(옮기기 도중 실패를 흉내)
class _BrokenWriteBackend extends MemorySecretBackend {
  @override
  Future<void> write(String key, String value) async => throw Exception('키스토어 고장');
}

void main() {
  test('회원 토큰 · 본인 키는 암호화 저장소에만, 기기 번호는 원래 저장소에', () async {
    final plain = MemoryStore();
    final secret = MemorySecretBackend();
    final store = await SecureSplitStore.open(backend: secret, plain: plain, secretKeys: _secrets);

    await MemberTokenStore(store).save('token-abc');
    final access = GuideAccess(store);
    await access.saveKey('AIza${'x' * 30}');
    final device = access.deviceId();

    expect(secret.data[memberTokenStorageKey], 'token-abc');
    expect(secret.data[geminiKeyStorageKey], 'AIza${'x' * 30}');
    expect(plain.data.containsKey(memberTokenStorageKey), isFalse);
    expect(plain.data.containsKey(geminiKeyStorageKey), isFalse);
    expect(plain.data.values, contains(device));
  });

  test('예전 버전이 글자 그대로 남긴 토큰 · 키는 암호화 저장소로 옮기고 지운다(업데이트해도 로그인 유지)', () async {
    final plain = MemoryStore({memberTokenStorageKey: 'old-token', geminiKeyStorageKey: 'AIza${'y' * 30}', 'other': 'keep'});
    final secret = MemorySecretBackend();
    final store = await SecureSplitStore.open(backend: secret, plain: plain, secretKeys: _secrets);

    expect(MemberTokenStore(store).read(), 'old-token');
    expect(GuideAccess(store).userKey, 'AIza${'y' * 30}');
    expect(secret.data[memberTokenStorageKey], 'old-token');
    expect(plain.data.keys, ['other']);
  });

  test('암호화 저장소에 이미 값이 있으면 그 값을 쓰고, 남은 예전 사본만 지운다', () async {
    final plain = MemoryStore({memberTokenStorageKey: 'stale'});
    final secret = MemorySecretBackend({memberTokenStorageKey: 'fresh'});
    final store = await SecureSplitStore.open(backend: secret, plain: plain, secretKeys: _secrets);

    expect(MemberTokenStore(store).read(), 'fresh');
    expect(plain.data, isEmpty);
  });

  test('로그아웃 · 키 지우기는 메모리와 암호화 저장소 모두에서 지운다', () async {
    final secret = MemorySecretBackend({memberTokenStorageKey: 't', geminiKeyStorageKey: 'AIza${'z' * 30}'});
    final store = await SecureSplitStore.open(backend: secret, plain: MemoryStore(), secretKeys: _secrets);

    await MemberTokenStore(store).clear();
    await GuideAccess(store).clearKey();

    expect(MemberTokenStore(store).read(), isNull);
    expect(GuideAccess(store).userKey, isNull);
    expect(secret.data, isEmpty);
  });

  test('다시 열면(앱 재시작) 암호화 저장소의 값을 그대로 읽는다', () async {
    final secret = MemorySecretBackend();
    final first = await SecureSplitStore.open(backend: secret, plain: MemoryStore(), secretKeys: _secrets);
    await MemberTokenStore(first).save('kept');

    final second = await SecureSplitStore.open(backend: secret, plain: MemoryStore(), secretKeys: _secrets);
    expect(MemberTokenStore(second).read(), 'kept');
  });

  test('옮기다 암호화 저장소 쓰기가 실패하면 예전 사본을 지우지 않는다(다음 실행에 다시)', () async {
    final plain = MemoryStore({memberTokenStorageKey: 'old-token'});
    await expectLater(
      SecureSplitStore.open(backend: _BrokenWriteBackend(), plain: plain, secretKeys: _secrets),
      throwsException,
    );
    expect(plain.data[memberTokenStorageKey], 'old-token');
  });
}
