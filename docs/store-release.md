# 앱 스토어 출시 안내 — 구글 플레이 · 앱 스토어

> **지금 상태 (2026-12-04): 출시 취소.** 이번에는 스토어에 올리지 않기로 했습니다. 준비해 둔 것(업로드 키 · 출시용 서명 설정 · `dev/sign_aab.py` · 이 안내)은 나중을 위해 남겨 두었고, `.aab` 를 만드는 GitHub Actions(`app-bundle`)는 저절로 돌지 않게 꺼 두었습니다. 다시 출시하려면 `.github/workflows/app-bundle.yml` 맨 위 설명대로 푸시 조건을 되살린 뒤 아래 순서를 따릅니다.

Flutter 로 만든 앱은 한 코드로 안드로이드(구글 플레이)와 iOS(앱 스토어)에 낼 수 있습니다.
다만 스토어마다 **개발자 등록 · 비용 · 올리는 조건**이 있습니다. 아래 비용과 조건은 2026년 12월에 확인한 것이니, 올리기 전에 각 스토어의 공식 안내에서 다시 확인하세요.

| | 구글 플레이 (안드로이드) | 앱 스토어 (iOS) |
|---|---|---|
| 개발자 등록 | Google Play Console 계정 | Apple Developer Program |
| 비용 | 한 번 25달러 | 해마다 99달러 |
| 빌드할 PC | Windows 가능 (지금 이 PC) | **Mac 필요** (Xcode 26 이상) |
| 올리는 파일 | `.aab` (Android App Bundle) | `.ipa` |
| 개인 계정의 첫 출시 조건 | 비공개 테스트에 **테스터 12명 이상이 14일 동안 계속 참여**한 뒤 프로덕션 신청 | 심사 통과 |
| 꼭 필요한 것 | 개인정보 처리방침 주소 · 데이터 보안 설문 · 콘텐츠 등급 · 대상 연령 · 스크린샷 · 대상 API 36 이상 | 개인정보 처리방침 주소 · 앱 개인정보(영양 성분표) · 스크린샷 · 심사용 계정 |
| 회원 가입이 있는 앱 | 앱 안과 웹에서 **계정 삭제**를 할 수 있어야 함 | 앱 안에서 **계정 삭제**를 할 수 있어야 함 |

제주 곳간은 이미 갖춘 것이 많습니다.

- 개인정보 처리방침: 서버 `GET /members/privacy` 의 원문을 웹 · 앱 화면이 보여 줍니다. 스토어에는 **웹의 처리방침 주소**를 적습니다.
- 계정 삭제: 웹 · 앱의 "내 정보 > 회원 탈퇴" (비밀번호 확인 뒤 바로 지움).
- 대상 API: Flutter 3.50 기본값이 36 이라 조건을 맞춥니다(`flutter.targetSdkVersion`).

---

## 1. 업로드 키 (이미 만들어 둠)

구글 플레이에 올리는 `.aab` 는 **업로드 키**로 서명해야 합니다. 2026-12-04 에 만들어 두었습니다.

| 파일 | 위치 | git |
|---|---|---|
| 키 파일 | `C:\Users\user\.jeju-gotgan-keys\upload-keystore.jks` | 올리지 않음 (저장소 밖) |
| 비밀번호 · 별칭 | `C:\Users\user\.jeju-gotgan-keys\key.properties` (백업용 원본) | 올리지 않음 |
| 빌드가 읽는 설정 | `app/android/key.properties` (위 파일을 복사한 것) | 올리지 않음 (`app/android/.gitignore`) |

- **백업하세요.** 두 파일(`upload-keystore.jks`, `key.properties`)을 USB 나 나만 보는 클라우드 폴더에 복사해 둡니다. 채팅 · 메일 · 깃허브에는 올리지 않습니다.
- 다른 PC(또는 이 저장소를 새로 받은 폴더)에서 빌드할 때는 `key.properties` 를 `app/android/key.properties` 로 복사하고, 그 안의 `storeFile` 경로가 키 파일 위치와 맞는지 봅니다.
- `key.properties` 가 없으면 `build.gradle.kts` 가 예전처럼 디버그 키로 서명합니다(빌드는 되지만 플레이에 올릴 수 없음).
- 키를 잃어버리면: 플레이의 "Play 앱 서명"을 쓰므로(기본값), Play Console > 앱 무결성에서 **업로드 키 재설정**을 요청할 수 있습니다. 그래도 시간이 걸리니 백업이 가장 좋습니다.

### 처음부터 다시 만들 때 (새 PC 등)

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
  -keystore C:\Users\<사용자>\.jeju-gotgan-keys\upload-keystore.jks -storetype JKS `
  -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

물어보는 비밀번호와 이름을 넣은 뒤, `app/android/key.properties` 를 이렇게 만듭니다(비밀번호는 실제 값).

```properties
storePassword=<키 저장소 비밀번호>
keyPassword=<키 비밀번호>
keyAlias=upload
storeFile=C:/Users/<사용자>/.jeju-gotgan-keys/upload-keystore.jks
```

## 2. 출시용 파일 만들기

**이 PC 에서는** Windows 스마트 앱 컨트롤이 릴리스 빌드 도구(`gen_snapshot`)를 막아 `flutter build appbundle` 이 실패합니다(2026-12-04 확인). 그래서 GitHub 서버가 만들고, 내 PC 에서 업로드 키로 서명합니다. 키는 GitHub 에 올리지 않습니다.

1. `app/pubspec.yaml` 의 버전을 올려(`1.0.0+1` → `1.0.0+2`) `my-jeju` 에 푸시하면 GitHub Actions 의 **app-bundle** 이 `.aab` 를 만듭니다(약 5분, `.github/workflows/app-bundle.yml`).
2. 받아서 서명합니다(저장소 폴더에서).

   ```powershell
   gh run list --workflow app-bundle.yml -L 1                # 실행 번호 보기
   gh run download <실행 번호> -n app-release-unsigned-upload -D C:\gotgan\ci
   api\.venv\Scripts\python.exe dev\sign_aab.py C:\gotgan\ci\app-release.aab C:\gotgan\jeju-gotgan-1.0.0-2.aab
   ```

   "서명 확인: 성공" 이 나오면 그 파일을 플레이 콘솔에 올립니다.
3. 2026-12-04 에 만든 첫 파일: `C:\gotgan\jeju-gotgan-1.0.0-1.aab` (업로드 키 `CN=Jeju Gotgan` 으로 서명됨).

스마트 앱 컨트롤이 없는 PC(또는 Mac)에서는 바로 만들 수 있습니다.

```powershell
cd app
flutter build appbundle --release --dart-define-from-file=env.json
```

- 결과: `app/build/app/outputs/bundle/release/app-release.aab` (`key.properties` 가 있으면 업로드 키로 서명됨)
- `env.json` 의 `API_URL` · `WEB_URL` 이 **배포 주소**인지 먼저 봅니다(`http://10.0.2.2:8000` 이면 에뮬레이터용이라 실제 폰에서 안 됩니다).
- 올릴 때마다 `app/pubspec.yaml` 의 `version: 1.0.0+1` 에서 `+` 뒤 숫자(버전 코드)를 하나씩 올립니다. 같은 번호는 다시 올릴 수 없습니다.

## 3. 출시 전에 정할 것 — 패키지 이름

지금 패키지 이름은 `com.goldmagnet.jeju_hanbakwi` 로, 수업 샘플에서 온 이름입니다. **플레이에 한 번 올리면 바꿀 수 없습니다.**
내 이름으로 바꾸려면 올리기 전에 아래 세 곳을 같은 이름으로 고칩니다(예: `io.github.kyunmindong.jejugotgan`).

1. `app/android/app/build.gradle.kts` 의 `namespace` 와 `applicationId`
2. `app/android/app/src/main/kotlin/...` 의 `MainActivity.kt` 맨 위 `package` 줄과 폴더 이름
3. iOS 는 Xcode 의 Bundle Identifier

바꾸면 기기에 있던 앱과 다른 앱이 되므로 다시 설치합니다.

## 4. 구글 플레이에 올리는 순서

1. <https://play.google.com/console> 에서 개발자 계정 만들기(25달러, 신원 확인).
2. **앱 만들기**: 앱 이름 "제주 곳간", 기본 언어 한국어, 앱 · 무료.
3. **앱 콘텐츠** 채우기
   - 개인정보 처리방침: <https://jeju-gotgan-web.vercel.app/privacy>
   - 데이터 보안: 수집하는 것 = 사용자 ID(아이디 · 닉네임, 계정 관리용, 필수 아님 · 가입한 사람만). 전송은 HTTPS 로 암호화. 사용자가 삭제 요청 가능(회원 탈퇴). 광고 없음, 다른 곳에 판매 · 공유 없음
   - 계정 삭제: 앱 안 "내 정보 > 회원 탈퇴", 웹은 <https://jeju-gotgan-web.vercel.app/account> (로그인 뒤 회원 탈퇴)
   - 콘텐츠 등급 설문, 대상 연령(만 14세 미만은 가입 불가 — 처리방침과 맞춤), 광고 없음
4. **스토어 등록정보**: 짧은 설명 · 자세한 설명, 앱 아이콘(512×512), 그래픽 이미지(1024×500), 휴대폰 스크린샷 2장 이상.
5. **테스트 > 비공개 테스트** 트랙에 `.aab` 올리기 → 테스터 이메일 목록(12명 이상) → 14일 동안 참여 유지.
6. 14일이 지나면 **프로덕션 액세스 신청** → 프로덕션 트랙에 출시 → 검토(며칠).

## 5. 앱 스토어(iOS)에 올리는 순서

iOS 는 Windows 에서 빌드할 수 없습니다. Mac 과 Xcode 가 있을 때 합니다.

1. <https://developer.apple.com/programs/> 가입(해마다 99달러).
2. Mac 에서 저장소를 받고 `cd app && flutter pub get`, `open ios/Runner.xcworkspace` → Signing & Capabilities 에서 팀과 Bundle Identifier 지정.
3. `flutter build ipa --release --dart-define-from-file=env.json`
4. Xcode Organizer 또는 Transporter 앱으로 `build/ios/ipa/*.ipa` 업로드.
5. App Store Connect 에서 앱 정보 · 개인정보 처리방침 주소 · 앱 개인정보 · 스크린샷 · **심사용 테스트 계정**(가입해 둔 아이디 · 비밀번호) 입력 → 심사 제출.

## 6. 올리기 전 마지막 확인

- [ ] `env.json` 이 배포 주소
- [ ] 버전 코드 올림
- [ ] 실제 안드로이드 폰에서 설치해 첫 화면 · 회원 가입 · 탈퇴 · 안내자 확인
- [ ] 배포 Supabase 에 `supabase/migrations/008_members.sql` 실행됨(회원 표)
- [ ] 업로드 키 백업
