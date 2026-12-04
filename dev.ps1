<#
제주 곳간 — 내 PC 에서 한 줄로 설치 · 시작 · 종료하기 (Windows)

  .\dev.cmd setup            처음 한 번: 서버 가상환경 · 패키지, 웹 패키지, 앱 패키지, 설정 파일 복사
  .\dev.cmd start            서버(8000) + 웹(3000)을 뒤에서 켬. api\.env 의 Supabase 를 씀
  .\dev.cmd start -LocalDb   Supabase 없이 Docker 로컬 DB 로 켬 (Docker Desktop 필요)
  .\dev.cmd status           켜져 있는지 보기
  .\dev.cmd stop             모두 끔 (-LocalDb 로 켰으면 로컬 DB 도 멈춤)
  .\dev.cmd app              에뮬레이터 · 크롬에 앱 실행 (서버를 먼저 켜 둠)

기록(로그)은 .dev\logs 에 남습니다. .dev 폴더는 git 에 올라가지 않습니다.
#>
param(
    [ValidateSet('setup', 'start', 'stop', 'status', 'app')]
    [string]$Command = 'status',
    [switch]$LocalDb
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$State = Join-Path $Root '.dev'
$Logs = Join-Path $State 'logs'
$Py = Join-Path $Root 'api\.venv\Scripts\python.exe'
$Compose = Join-Path $Root 'dev\docker-compose.yml'

function Say($text, $color = 'Gray') { Write-Host $text -ForegroundColor $color }

function Test-Port($port) {
    try {
        $c = New-Object Net.Sockets.TcpClient
        $c.Connect('127.0.0.1', $port); $c.Close(); return $true
    } catch { return $false }
}

function Wait-Port($port, $seconds) {
    for ($i = 0; $i -lt $seconds; $i++) {
        if (Test-Port $port) { return $true }
        Start-Sleep -Seconds 1
    }
    return $false
}

function Copy-IfMissing($from, $to) {
    if (-not (Test-Path $to)) {
        Copy-Item $from $to
        Say "  만듦: $to  (값을 확인해 채우세요)" 'Yellow'
    }
}

function Invoke-Setup {
    Say '[1/3] 서버 (api)' 'Cyan'
    if (-not (Test-Path $Py)) {
        $base = (Get-Command py -ErrorAction SilentlyContinue)
        if ($base) { & py -3 -m venv (Join-Path $Root 'api\.venv') } else { & python -m venv (Join-Path $Root 'api\.venv') }
    }
    & $Py -m pip install -q --upgrade pip
    & $Py -m pip install -q -r (Join-Path $Root 'api\requirements-dev.txt')
    Copy-IfMissing (Join-Path $Root 'api\.env.example') (Join-Path $Root 'api\.env')

    Say '[2/3] 웹 (web)' 'Cyan'
    Push-Location (Join-Path $Root 'web')
    try { & npm.cmd install --no-fund --no-audit } finally { Pop-Location }
    Copy-IfMissing (Join-Path $Root 'web\.env.local.example') (Join-Path $Root 'web\.env.local')

    Say '[3/3] 앱 (app)' 'Cyan'
    if (Get-Command flutter -ErrorAction SilentlyContinue) {
        Push-Location (Join-Path $Root 'app')
        try { & flutter pub get } finally { Pop-Location }
        Copy-IfMissing (Join-Path $Root 'app\env.example.json') (Join-Path $Root 'app\env.json')
    } else {
        Say '  Flutter 가 없어 앱은 건너뜀 (docs/start.md 의 "앱" 참고)' 'Yellow'
    }
    Say '설치 끝. 다음: .\dev.cmd start' 'Green'
}

function Start-Bg($name, $file, $arguments, $dir) {
    $pidFile = Join-Path $State "$name.pid"
    $p = Start-Process -FilePath $file -ArgumentList $arguments -WorkingDirectory $dir -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $Logs "$name.log") -RedirectStandardError (Join-Path $Logs "$name.err.log")
    Set-Content -Path $pidFile -Value $p.Id
}

function Invoke-Start {
    if (-not (Test-Path $Py)) { Say '먼저 .\dev.cmd setup 을 실행하세요.' 'Red'; exit 1 }
    New-Item -ItemType Directory -Force $Logs | Out-Null

    if ($LocalDb) {
        Say '로컬 DB (Docker) 켜는 중...' 'Cyan'
        & docker compose -f $Compose up -d
        $env:SUPABASE_URL = 'http://localhost:54321'
        $env:SUPABASE_SERVICE_ROLE_KEY = 'local.dev.key'
        Set-Content -Path (Join-Path $State 'localdb') -Value '1'
    } elseif (-not (Test-Path (Join-Path $Root 'api\.env'))) {
        Say 'api\.env 가 없습니다. .\dev.cmd setup 뒤 값을 채우거나 -LocalDb 로 켜세요.' 'Red'; exit 1
    }

    if (Test-Port 8000) { Say '서버: 8000 이 이미 켜져 있어 그대로 둠' 'Yellow' }
    else { Start-Bg 'api' $Py '-m uvicorn main:app --port 8000' (Join-Path $Root 'api') }

    if (Test-Port 3000) { Say '웹: 3000 이 이미 켜져 있어 그대로 둠' 'Yellow' }
    else { Start-Bg 'web' 'cmd.exe' '/c npm.cmd run dev' (Join-Path $Root 'web') }

    $api = Wait-Port 8000 30
    $web = Wait-Port 3000 60
    if ($api) { Say '서버  http://localhost:8000/docs' 'Green' } else { Say '서버가 켜지지 않음 → .dev\logs\api.err.log' 'Red' }
    if ($web) { Say '웹    http://localhost:3000' 'Green' } else { Say '웹이 켜지지 않음 → .dev\logs\web.err.log' 'Red' }
    Say '끄기: .\dev.cmd stop'
}

function Invoke-Stop {
    foreach ($name in 'web', 'api') {
        $pidFile = Join-Path $State "$name.pid"
        if (Test-Path $pidFile) {
            $id = Get-Content $pidFile
            & taskkill.exe /PID $id /T /F 2>$null | Out-Null
            Remove-Item $pidFile -Force
            Say "$name 끔" 'Green'
        }
    }
    $flag = Join-Path $State 'localdb'
    if ($LocalDb -or (Test-Path $flag)) {
        & docker compose -f $Compose stop
        if (Test-Path $flag) { Remove-Item $flag -Force }
        Say '로컬 DB 멈춤 (데이터는 남음)' 'Green'
    }
    if (Test-Port 8000) { Say '8000 이 아직 켜져 있습니다(이 명령으로 켠 것이 아님).' 'Yellow' }
    if (Test-Port 3000) { Say '3000 이 아직 켜져 있습니다(이 명령으로 켠 것이 아님).' 'Yellow' }
}

function Show-Status {
    $api = if (Test-Port 8000) { '켜짐  http://localhost:8000/docs' } else { '꺼짐' }
    $web = if (Test-Port 3000) { '켜짐  http://localhost:3000' } else { '꺼짐' }
    $db = if (Test-Port 54321) { '켜짐  (Docker 로컬 DB)' } else { '꺼짐  (api\.env 의 Supabase 를 쓰면 상관없음)' }
    Say "서버    $api"; Say "웹      $web"; Say "로컬 DB $db"
}

function Start-App {
    if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) { Say 'Flutter 가 없습니다.' 'Red'; exit 1 }
    Push-Location (Join-Path $Root 'app')
    try { & flutter run --dart-define-from-file=env.json } finally { Pop-Location }
}

switch ($Command) {
    'setup' { Invoke-Setup }
    'start' { Invoke-Start }
    'stop' { Invoke-Stop }
    'status' { Show-Status }
    'app' { Start-App }
}
