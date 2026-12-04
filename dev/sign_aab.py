"""GitHub Actions(app-bundle)가 만든 .aab 를 내 PC 의 업로드 키로 다시 서명합니다.

왜: 이 PC 는 Windows 스마트 앱 컨트롤 때문에 flutter build appbundle 이 막히고,
    업로드 키는 GitHub 에 올리지 않기로 했기 때문입니다. (docs/store-release.md)

사용 (저장소 폴더에서):
    gh run download <실행 번호> -n app-release-unsigned-upload -D C:\\gotgan\\ci
    api\\.venv\\Scripts\\python.exe dev\\sign_aab.py C:\\gotgan\\ci\\app-release.aab C:\\gotgan\\jeju-gotgan-1.0.0-1.aab

키 위치 · 비밀번호는 app/android/key.properties 에서 읽고, 화면에 출력하지 않습니다.
"""

import os
import re
import subprocess
import sys
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent.parent
JARSIGNER = Path(r"C:\Program Files\Android\Android Studio\jbr\bin\jarsigner.exe")
OLD_SIGNATURE = re.compile(r"META-INF/(MANIFEST\.MF|[^/]+\.(SF|RSA|DSA|EC))$")


def read_props(path: Path) -> dict:
    lines = path.read_text(encoding="utf-8").splitlines()
    return dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("사용: python dev/sign_aab.py <받은 .aab> <서명해 저장할 .aab>")
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    props = read_props(ROOT / "app" / "android" / "key.properties")

    # 1) 디버그 키로 된 옛 서명을 뺀 사본
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(out, "w") as zout:
        for item in zin.infolist():
            if not OLD_SIGNATURE.match(item.filename):
                zout.writestr(item, zin.read(item.filename))

    # 2) 업로드 키로 서명 (비밀번호는 환경 변수로만 넘김)
    env = {**os.environ, "JEJU_SP": props["storePassword"], "JEJU_KP": props["keyPassword"]}
    cmd = [str(JARSIGNER), "-keystore", props["storeFile"], "-storepass:env", "JEJU_SP", "-keypass:env", "JEJU_KP",
           "-sigalg", "SHA256withRSA", "-digestalg", "SHA-256", str(out), props["keyAlias"]]
    if subprocess.run(cmd, env=env, capture_output=True).returncode != 0:
        sys.exit("서명하지 못했습니다. key.properties 의 경로와 비밀번호를 확인하세요.")

    # 3) 확인
    check = subprocess.run([str(JARSIGNER), "-verify", str(out)], capture_output=True, text=True)
    print("서명 확인:", "성공" if "jar verified" in check.stdout else "실패", "→", out)


if __name__ == "__main__":
    main()
