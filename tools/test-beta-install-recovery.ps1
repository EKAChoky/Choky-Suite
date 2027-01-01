param([string]$Installer = 'dist/Instalar-Choky-Studio-BETA.exe')
$ErrorActionPreference = 'Stop'

$assembly = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Installer)))
$install = $assembly.GetType('BetaInstaller', $true).GetMethod('Install', [Reflection.BindingFlags]'Static,NonPublic')
$payload = $assembly.GetManifestResourceStream('beta')
try { $expected = (Get-FileHash -InputStream $payload).Hash }
finally { $payload.Dispose() }

$root = Join-Path (Split-Path $PSScriptRoot) ("test-out/install-recovery-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $root | Out-Null
$dir = Join-Path $root 'Programs'
$link = Join-Path $root 'Choky Studio BETA.lnk'
$exe = Join-Path $dir 'ChokyStudioBeta.exe'
$previous = "$exe.previous"
$sentinel = Join-Path $dir 'profile-fixture.json'
$installArgs = [string[]]@($dir, $link)

$install.Invoke($null, $installArgs)
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
if ((Get-FileHash -LiteralPath $exe).Hash -ne $expected -or $shortcut.TargetPath -ne $exe) {
    throw 'La primera instalación no entregó el binario o el acceso directo esperados.'
}
$linkHash = (Get-FileHash -LiteralPath $link).Hash
Write-Output 'Instalación nueva y acceso directo: OK'

[IO.File]::WriteAllText($exe, 'version saliente')
[IO.File]::WriteAllText($previous, 'respaldo antiguo')
[IO.File]::WriteAllText($sentinel, 'datos de prueba')
[IO.File]::SetAttributes($previous, [IO.FileAttributes]::ReadOnly)
$handle = [IO.File]::Open($previous, 'Open', 'Read', 'Read')
try { $install.Invoke($null, $installArgs) }
finally { $handle.Dispose() }
$backup = @(Get-ChildItem -LiteralPath $dir -Filter 'ChokyStudioBeta.exe.previous-*')
if ($backup.Count -ne 1 -or [IO.File]::ReadAllText($backup[0].FullName) -ne 'version saliente' -or
    [IO.File]::ReadAllText($previous) -ne 'respaldo antiguo' -or (Get-FileHash -LiteralPath $exe).Hash -ne $expected) {
    throw 'La actualización no conservó ambas versiones anteriores o no instaló el binario esperado.'
}
Write-Output 'Actualización con respaldo bloqueado y de solo lectura: OK'

$handle = [IO.File]::Open($backup[0].FullName, 'Open', 'Read', 'Read')
try { $install.Invoke($null, $installArgs) }
finally { $handle.Dispose() }
$allBackups = @(Get-ChildItem -LiteralPath $dir -Filter 'ChokyStudioBeta.exe.previous-*')
$newBackup = @($allBackups | Where-Object FullName -ne $backup[0].FullName)
if ($allBackups.Count -ne 2 -or (Get-FileHash -LiteralPath $newBackup[0].FullName).Hash -ne $expected -or
    [IO.File]::ReadAllText($backup[0].FullName) -ne 'version saliente' -or
    (Get-FileHash -LiteralPath $link).Hash -ne $linkHash -or
    [IO.File]::ReadAllText($sentinel) -ne 'datos de prueba' -or
    @(Get-ChildItem -LiteralPath $dir -Filter '*.tmp').Count -ne 0) {
    throw 'La actualización sucesiva no conservó respaldos, datos o acceso directo.'
}
Write-Output 'Actualización sucesiva, respaldos, datos y acceso directo: OK'
