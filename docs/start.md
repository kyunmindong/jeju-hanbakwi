# 시작하는 방법 — 다음에 이 프로젝트를 다시 열 때

이 문서만 보고 처음부터 다시 켤 수 있게 적었습니다. (Windows 기준)

## 0. 설치 없이 바로 보기

| 무엇 | 주소 |
|---|---|
| 웹 | <https://jeju-gotgan-web.vercel.app> |
| 서버 (직접 눌러 보기) | <https://jeju-gotgan-api.vercel.app/docs> |
| 저장소 | <https://github.com/kyunmindong/jeju-hanbakwi> — **`my-jeju` 브랜치**가 제주 곳간 (`main` 은 수업 샘플) |

## 1. 준비물 (한 번만)

| 도구 | 버전 | 어디에 씀 |
|---|---|---|
| Git | 아무거나 | 저장소 받기 |
| Python | 3.12 이상 | 서버 (api) |
| Node.js | 22 이상 | 웹 (web) |
| Flutter | 3.50 이상 | 앱 (app). Android Studio 로 에뮬레이터를 한 번 만들어 둠 |
| Docker Desktop | 선택 | Supabase 없이 내 PC 에 DB 를 띄울 때 |

폴더는 `C:\work\jeju\jeju-hanbakwi` 처럼 **영문 경로**에 둡니다.

## 2. 받기와 설치 (한 번만)

```powershell
git clone https://github.com/kyunmindong/jeju-hanbakwi.git C:\work\jeju\jeju-hanbakwi
cd C:\work\jeju\jeju-hanbakwi
git checkout my-jeju
.\dev.cmd setup
```

**커밋 작성자 정하기 (PC 마다 한 번):** 커밋에 적히는 이메일로 GitHub 이 "누구의 활동"인지 정합니다.
수업 PC 에 남아 있던 다른 사람의 git 설정을 그대로 쓰면 내 커밋이 그 사람 계정의 활동으로 보입니다(2026-11-30 ~ 12-08 의 커밋이 그렇게 되어, 12-08 에 기록을 다시 써서 바로잡음).
이 저장소에만 내 GitHub 계정의 noreply 주소를 넣습니다(실제 이메일을 드러내지 않음).

```powershell
git config --local user.name kyunmj
git config --local user.email 362883342+kyunmindong@users.noreply.github.com
git config user.email                      # 확인: 위 주소가 나와야 함
```

`setup` 이 하는 일: 서버 가상환경(`api\.venv`)과 패키지, 웹 패키지(`npm install`), 앱 패키지(`flutter pub get`), 그리고 아래 설정 파일이 없으면 예시에서 복사.

| 설정 파일 | 넣을 것 | git |
|---|---|---|
| `api\.env` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(Supabase > Project Settings > API), `GEMINI_API_KEY`(Google AI Studio) | 올리지 않음 |
| `web\.env.local` | `NEXT_PUBLIC_API_URL=http://localhost:8000` (그대로 둠) | 올리지 않음 |
| `app\env.json` | `API_URL` · `WEB_URL` — 에뮬레이터로 내 PC 서버를 쓰면 `http://10.0.2.2:8000`, 배포 서버를 쓰면 배포 주소 | 올리지 않음 |

> 비밀 키는 `api\.env` 에만 둡니다. 채팅 · 캡처 · 커밋에 넣지 않습니다.
> 키 없이 연습만 할 때는 아래 `-LocalDb` 로 켜면 됩니다(곳간이(안내자 챗봇)만 "준비 전"으로 나옴).

## 3. 시작 · 종료 (매일)

```powershell
.\dev.cmd start            # 서버 http://localhost:8000/docs + 웹 http://localhost:3000 을 뒤에서 켬
.\dev.cmd status           # 켜져 있는지
.\dev.cmd stop             # 모두 끔
```

| 명령 | 하는 일 |
|---|---|
| `.\dev.cmd start` | `api\.env` 의 Supabase(배포와 같은 DB)로 서버 + 웹 켜기 |
| `.\dev.cmd start -LocalDb` | Docker 로 내 PC 에 DB 를 띄우고 그 DB 로 켜기 (키 필요 없음, 처음 켤 때 표와 데이터가 자동으로 들어감) |
| `.\dev.cmd stop` | 서버 · 웹 끄기 (`-LocalDb` 로 켰으면 로컬 DB 도 멈춤, 데이터는 남음) |
| `.\dev.cmd app` | 켜진 에뮬레이터(없으면 고르라고 물음)에 앱 실행. 서버를 먼저 켜 둠 |

- 기록은 `.dev\logs\` 에 있습니다. 켜지지 않으면 `api.err.log` · `web.err.log` 를 봅니다.
- PowerShell 대신 명령 프롬프트에서도 `dev start` 처럼 똑같이 됩니다.
- VS Code 를 쓰면 `Ctrl+Shift+P` → `Tasks: Run Task` 에서 "서버 + 웹 함께 실행"을 골라도 됩니다.

## 4. 앱 켜기

```powershell
flutter emulators                    # 만들어 둔 에뮬레이터 이름 보기
flutter emulators --launch <이름>    # 켜기
.\dev.cmd app                        # 또는: cd app; flutter run --dart-define-from-file=env.json
```

- 에뮬레이터에서 내 PC 서버는 `10.0.2.2:8000` 입니다(`app\env.json`).
- **앱이 "Test starting..." 화면에서 멈춰 있으면**: 에뮬레이터에서 테스트를 돌리면 테스트용 앱이 진짜 앱 자리를 덮어씁니다. 진짜 앱을 다시 설치합니다.

  ```powershell
  cd app
  flutter build apk --debug --dart-define-from-file=env.json
  & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r build\app\outputs\flutter-apk\app-debug.apk
  ```

## 5. 고친 뒤 검사

```powershell
# 저장소 폴더에서 한 줄씩
cd api; .\.venv\Scripts\python.exe -m pytest -q; cd ..        # 서버
cd web; npm run lint; npm run typecheck; npm test; cd ..     # 웹
cd app; flutter analyze; cd ..                               # 앱 (테스트는 아래)
```

앱 테스트(`flutter test`)는 이 PC 의 Windows 스마트 앱 컨트롤이 막아서, 에뮬레이터에서 돌리거나 GitHub Actions 결과를 봅니다.

## 6. 배포 (올리기)

- `my-jeju` 브랜치에 푸시해도 **커밋 메시지에 `[deploy]` 가 있을 때만** Vercel 이 서버와 웹을 다시 배포합니다(1~2분). 자세한 것은 [배포 안내](deploy.md#다시-배포하기).

  ```powershell
  git commit --allow-empty -m "chore: 배포 [deploy]"
  git push origin my-jeju
  ```

- DB 표가 바뀌면(`supabase\migrations\` 에 새 파일): Supabase 대시보드 > **SQL Editor** 에 그 파일을 붙여 넣고 실행합니다. 번호 순서대로, 이미 실행한 것은 다시 하지 않습니다.
- 서버의 비밀 키는 Vercel 프로젝트(jeju-gotgan-api) > Settings > Environment Variables 에 있습니다.
- 앱 스토어 출시는 이번에 취소했습니다. 다시 할 때 [앱 스토어 출시 안내](store-release.md).

## 7. 막힐 때

| 증상 | 해결 |
|---|---|
| `dev.cmd start` 가 "8000 이 이미 켜져 있어 그대로 둠" | 다른 창에서 켠 서버가 있음. 그 창을 끄거나 그대로 씀 |
| 웹은 뜨는데 내용이 안 나옴 | 서버가 꺼졌거나 `web\.env.local` 의 `NEXT_PUBLIC_API_URL` 확인 |
| 서버 기록에 `SUPABASE_URL ... 넣어 주세요` | `api\.env` 를 채우거나 `-LocalDb` 로 켬 |
| 회원 가입이 500 | 그 DB 에 `008_members.sql` 을 아직 실행하지 않음 |
| 에뮬레이터가 바로 꺼짐 | `emulator -avd <이름> -no-snapshot -gpu swiftshader_indirect` |
| 곳간이(안내자)가 "준비 전" | `api\.env` 의 `GEMINI_API_KEY` 가 비어 있음 |
