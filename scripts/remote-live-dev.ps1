param(
  [Parameter(Mandatory = $false)]
  [string]$PublicUrl
)

$ErrorActionPreference = 'Stop'

Write-Host "[1/3] Starting local web server on http://localhost:3000 ..."
$server = Start-Process -FilePath "powershell" -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location 'f:\mobile-app'; npm run dev:web"
) -PassThru

Write-Host "[2/3] Starting localtunnel..."
$tunnel = Start-Process -FilePath "powershell" -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location 'f:\mobile-app'; npm run dev:tunnel"
) -PassThru

Write-Host ""
Write-Host "Local server PID: $($server.Id)"
Write-Host "Tunnel PID: $($tunnel.Id)"
Write-Host ""

if ([string]::IsNullOrWhiteSpace($PublicUrl)) {
  Write-Host "[3/3] Tunnel window에서 발급된 https URL을 확인한 뒤 아래 명령을 실행하세요:"
  Write-Host "`$env:CAP_DEV_SERVER='1'; `$env:CAP_SERVER_URL='https://<your-tunnel-url>'; npm run cap:sync"
  exit 0
}

Write-Host "[3/3] Applying CAP_SERVER_URL to native projects..."
$env:CAP_DEV_SERVER = '1'
$env:CAP_SERVER_URL = $PublicUrl
npm run cap:sync

Write-Host ""
Write-Host "Done. CAP_SERVER_URL=$PublicUrl"
Write-Host "APK를 재설치하지 않았다면, 기존 앱을 종료 후 다시 실행하세요."
