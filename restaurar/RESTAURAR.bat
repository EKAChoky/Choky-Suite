@echo off
chcp 65001 >nul
setlocal EnableExtensions
title Restaurar ChokyStream (Choky Studio v4.5)
rem ---------------------------------------------------------------------------
rem  Solo para Windows.
rem  Partes automaticas y SEGURAS de la reinstalacion (los pasos estan en RESTAURAR_TODO.md):
rem   1. Instala solo para tu usuario las fuentes que encuentre (sin permisos de administrador)
rem   2. Crea accesos directos en el escritorio (Choky Studio, Streamer.bot, carpeta ChokyStream)
rem   3. Comprueba que esta instalado (OBS, Voicemod, WebView2, .NET 4.8, Python)
rem   4. Abre las guias
rem  NUNCA borra ni sobrescribe nada: lo que ya existe se deja como esta.
rem  RESTAURAR.bat /prueba  = solo dice lo que haria, sin cambiar nada.
rem ---------------------------------------------------------------------------
set "CHOKY_ROOT=%~dp0"
set "CHOKY_PRUEBA="
if /i "%~1"=="/prueba" set "CHOKY_PRUEBA=1"
set "CHOKY_SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CHOKY_SELF,[Text.Encoding]::UTF8); $i=$t.LastIndexOf('#INICIO-POWERSHELL'); Invoke-Expression $t.Substring($i)"
if errorlevel 1 echo. & echo Algo fallo: lee los mensajes de arriba. No se ha borrado nada.
echo.
if not defined CHOKY_PRUEBA pause
goto :eof

#INICIO-POWERSHELL
$ErrorActionPreference = 'Continue'
$root = $env:CHOKY_ROOT.TrimEnd('\'); $prueba = [bool]$env:CHOKY_PRUEBA
function Paso($s){ Write-Host ''; Write-Host "== $s ==" -ForegroundColor Cyan }
function Hecho($s){ if($prueba){ Write-Host "  [prueba] haria: $s" -ForegroundColor Yellow } else { Write-Host "  OK  $s" -ForegroundColor Green } }
function Info($s){ Write-Host "  $s" }
if($prueba){ Write-Host 'MODO PRUEBA: no se cambia nada.' -ForegroundColor Yellow }
Write-Host "Carpeta del stream: $root"

# ---------- 1. Fuentes ----------
Paso '1. Fuentes (solo para tu usuario)'
$videos = [Environment]::GetFolderPath('MyVideos')
$bases = @("$root", "$root\Copia de seguridad", "$videos\Botones de suscripcion")
$carpetas = @("$root\Fuentes")
foreach($b in $bases){ if(Test-Path -LiteralPath $b){ Get-ChildItem -LiteralPath $b -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -like 'ChokyStudio_*' } | ForEach-Object { $carpetas += (Join-Path $_.FullName 'Fuentes') } } }
$hay = @($carpetas | Where-Object { Test-Path -LiteralPath $_ })
if($hay.Count -eq 0){
  # copia completa en .zip: se descomprime (en una carpeta NUEVA) la mas reciente
  $zips = foreach($b in $bases){ if(Test-Path -LiteralPath $b){ Get-ChildItem -LiteralPath $b -File -Filter 'ChokyStudio_MiSetup_*.zip' -ErrorAction SilentlyContinue } }
  $z = $zips | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if($z){ $dest = Join-Path $z.DirectoryName ($z.BaseName + ' (descomprimida)')
    if(Test-Path -LiteralPath $dest){ Info "Ya existe $dest (no se toca)." } else { Hecho "descomprimir $($z.Name) en $dest"; if(-not $prueba){ Expand-Archive -LiteralPath $z.FullName -DestinationPath $dest } }
    $carpetas += (Join-Path $dest 'Fuentes'); $hay = @($carpetas | Where-Object { Test-Path -LiteralPath $_ }) } }
$dst = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'; $reg = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'; $n = 0; $ya = 0
if($hay.Count -eq 0){ Info "No hay fuentes para instalar. Pon tus .ttf / .otf en $root\Fuentes (o usa la copia completa de Choky Studio) y vuelve a ejecutarlo." }
else {
  if(-not $prueba){ New-Item -ItemType Directory -Force -Path $dst | Out-Null; if(-not (Test-Path $reg)){ New-Item -Path $reg -Force | Out-Null } }
  $hechas = @{}
  foreach($c in $hay){ Get-ChildItem -LiteralPath $c -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -match '^\.(ttf|otf|ttc)$' } | ForEach-Object {
    if($hechas[$_.Name]){ return }; $hechas[$_.Name] = 1
    $to = Join-Path $dst $_.Name
    if(Test-Path -LiteralPath $to){ $ya++; return }
    Hecho "instalar la fuente $($_.Name)"
    if(-not $prueba){ Copy-Item -LiteralPath $_.FullName -Destination $to
      $tipo = if($_.Extension -ieq '.otf'){ 'OpenType' } else { 'TrueType' }
      New-ItemProperty -Path $reg -Name "$($_.BaseName) ($tipo)" -Value $to -PropertyType String -Force | Out-Null }
    $n++ } }
  Info "$n fuentes nuevas, $ya ya estaban instaladas. (Cierra y abre OBS para que las vea.)" }

# ---------- 2. Accesos directos ----------
Paso '2. Accesos directos en el escritorio'
$desk = [Environment]::GetFolderPath('Desktop'); $sh = New-Object -ComObject WScript.Shell
function Acceso($nombre, $destino, $carpeta){
  if(-not $destino -or -not (Test-Path -LiteralPath $destino)){ Info "No encuentro $nombre (sin acceso directo)."; return }
  $lnk = Join-Path $desk "$nombre.lnk"
  if(Test-Path -LiteralPath $lnk){ Info "Ya existe el acceso directo «$nombre» (no se toca)."; return }
  Hecho "crear el acceso directo «$nombre» -> $destino"
  if(-not $prueba){ $s = $sh.CreateShortcut($lnk); $s.TargetPath = $destino; $s.WorkingDirectory = $(if($carpeta){ $destino } else { Split-Path $destino }); $s.Save() } }
$choky = @(Get-ChildItem -LiteralPath "$root\Programas\botones-suscripcion-proyecto\botones-suscripcion\releases" -Recurse -Filter 'BotonesSuscripcion-v*.exe' -ErrorAction SilentlyContinue |
  Sort-Object { [version](($_.BaseName -replace '^BotonesSuscripcion-v','') + '.0.0' -replace '^(\d+\.\d+\.\d+).*','$1') } -Descending) | Select-Object -First 1
$chokyExe = if($choky){ $choky.FullName } elseif(Test-Path "$root\Programas\BotonesSuscripcion-PC\BotonesSuscripcion.exe"){ "$root\Programas\BotonesSuscripcion-PC\BotonesSuscripcion.exe" } else { $null }
$sb = Get-ChildItem -LiteralPath "$root\05_StreamerBot" -Directory -Filter 'Streamer.bot*' -ErrorAction SilentlyContinue | Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'Streamer.bot.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
Acceso 'Choky Studio' $chokyExe $false
Acceso 'Streamer.bot' $sb $false
Acceso 'ChokyStream' $root $true

# ---------- 3. Comprobaciones (solo lectura) ----------
Paso '3. Que esta instalado'
function Mira($nombre, $ok, $falta){ if($ok){ Write-Host "  [si] $nombre" -ForegroundColor Green } else { Write-Host "  [NO] $nombre -> $falta" -ForegroundColor Red } }
Mira 'OBS Studio' (Test-Path "$env:ProgramFiles\obs-studio\bin\64bit\obs64.exe") 'instalalo de obsproject.com (paso 1 de la guia)'
Mira 'Voicemod' ((Test-Path "$env:ProgramFiles\Voicemod V3\Voicemod.exe") -or (Test-Path "$env:ProgramFiles\Voicemod Desktop\VoicemodDesktop.exe")) 'instalalo de voicemod.net (paso 3)'
$wv = (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv
Mira 'WebView2 (lo usan Choky Studio y Streamer.bot)' ([bool]$wv) 'Windows lo instala solo; si no, descarga «WebView2 Runtime» de Microsoft'
$net = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full' -ErrorAction SilentlyContinue).Release
Mira '.NET Framework 4.8 (Streamer.bot)' ($net -ge 528040) 'instalalo de la web de Microsoft'
Mira 'Python (contadores)' ([bool](Get-Command python -ErrorAction SilentlyContinue)) 'instalalo de python.org marcando «Add to PATH» (paso 7)'
Mira 'Streamer.bot (portable)' ([bool]$sb) "no esta en $root\05_StreamerBot"
Mira 'Choky Studio' ([bool]$chokyExe) 'no encuentro el .exe'

# ---------- 4. Guias ----------
Paso '4. Guias'
foreach($g in @("$root\RESTAURAR_TODO.md", "$root\05_StreamerBot\CONFIGURAR.md")){ if(Test-Path -LiteralPath $g){ Hecho "abrir $g"; if(-not $prueba){ Start-Process notepad.exe -ArgumentList "`"$g`"" } } }
Write-Host ''; Write-Host 'Listo. Sigue los pasos de RESTAURAR_TODO.md. No se ha borrado nada.' -ForegroundColor Cyan
