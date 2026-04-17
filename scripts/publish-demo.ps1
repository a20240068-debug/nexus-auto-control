param(
  [int]$Port = 3000
)

$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $projectRoot '.runtime'
$serverOut = Join-Path $runtimeDir 'server.out.log'
$serverErr = Join-Path $runtimeDir 'server.err.log'

New-Item -ItemType Directory -Force $runtimeDir | Out-Null

Write-Host "Iniciando Nexus Auto Control en http://localhost:$Port ..."
$server = Start-Process node -ArgumentList 'server.js' -WorkingDirectory $projectRoot -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr -PassThru

Start-Sleep -Seconds 2

if ($server.HasExited) {
  Write-Host 'El servidor no pudo iniciar.' -ForegroundColor Red
  if (Test-Path $serverErr) {
    Get-Content $serverErr
  }
  exit 1
}

Write-Host "Servidor local activo en http://localhost:$Port"
Write-Host 'Solicitando URL publica temporal...'
Write-Host 'Cuando quieras cerrar la publicacion, presiona Ctrl + C.'
Write-Host ''

$sshArgs = @(
  '-T',
  '-o', 'StrictHostKeyChecking=no',
  '-o', 'UserKnownHostsFile=NUL',
  '-o', 'ServerAliveInterval=30',
  '-R', "80:127.0.0.1:$Port",
  'nokey@localhost.run'
)

try {
  & ssh.exe @sshArgs
}
finally {
  if (Get-Process -Id $server.Id -ErrorAction SilentlyContinue) {
    Stop-Process -Id $server.Id -Force
  }
}
