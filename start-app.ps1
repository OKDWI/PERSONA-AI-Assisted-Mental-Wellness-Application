$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

function Assert-File($path, $hint) {
  if (-not (Test-Path $path)) {
    Write-Host "Missing file: $path" -ForegroundColor Red
    Write-Host $hint -ForegroundColor Yellow
    exit 1
  }
}

function Get-EnvValue($filePath, $key) {
  $line = Get-Content $filePath | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
  if (-not $line) { return $null }
  return $line.Substring($key.Length + 1).Trim()
}

function Test-TcpPort($host, $port) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $async = $client.BeginConnect($host, $port, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne(1200, $false)
    $client.Close()
    return $ok
  } catch {
    return $false
  }
}

function Ensure-LocalMongoRunning($mongoUri) {
  if (-not $mongoUri) { return }
  if ($mongoUri -notmatch "localhost|127\.0\.0\.1") { return }

  if (Test-TcpPort "127.0.0.1" 27017) {
    Write-Host "MongoDB already reachable on 127.0.0.1:27017" -ForegroundColor Green
    return
  }

  Write-Host "Local MongoDB URI detected. Attempting to start MongoDB..." -ForegroundColor Cyan

  try {
    $service = Get-Service -Name "MongoDB" -ErrorAction Stop
    if ($service.Status -ne "Running") {
      Start-Service -Name "MongoDB" -ErrorAction Stop
      Start-Sleep -Seconds 2
    }
  } catch {
    $mongod = Get-Command mongod -ErrorAction SilentlyContinue
    if ($mongod) {
      $dbPath = Join-Path $root ".mongo-data"
      if (-not (Test-Path $dbPath)) {
        New-Item -ItemType Directory -Path $dbPath | Out-Null
      }
      Start-Process mongod -ArgumentList "--dbpath `"$dbPath`"" | Out-Null
      Start-Sleep -Seconds 2
    } else {
      Write-Host "Could not auto-start MongoDB service and 'mongod' is not in PATH." -ForegroundColor Yellow
      Write-Host "Install MongoDB or switch MONGO_URI to Atlas in backend-node/.env" -ForegroundColor Yellow
      return
    }
  }

  if (Test-TcpPort "127.0.0.1" 27017) {
    Write-Host "MongoDB is now running." -ForegroundColor Green
  } else {
    Write-Host "MongoDB is still unreachable at 127.0.0.1:27017." -ForegroundColor Red
    Write-Host "Node API may fail to start until MongoDB is available." -ForegroundColor Yellow
  }
}

Assert-File ".env" "Create it from .env.example"
Assert-File "backend-node\.env" "Create it from backend-node/.env.example"
Assert-File "backend-python\.env" "Create it from backend-python/.env.example"

$mongoUri = Get-EnvValue "backend-node\.env" "MONGO_URI"
Ensure-LocalMongoRunning $mongoUri

Write-Host "Starting Mental Wellness app stack..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend-node'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend-python'; python -m uvicorn main:app --reload --port 8000"

Write-Host "Opened 3 terminals:" -ForegroundColor Green
Write-Host "1) Frontend (Vite)  2) Node API  3) Python AI service"
