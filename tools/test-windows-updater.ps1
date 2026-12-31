param([string]$Revision = (git rev-parse --short=12 HEAD))
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
    $vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    & (Join-Path $vs 'Common7/Tools/Launch-VsDevShell.ps1') -Arch amd64 -HostArch amd64 -SkipAutomaticLocation
    $root = if ($env:CHOKY_WINDOWS_BUILD_ROOT) { $env:CHOKY_WINDOWS_BUILD_ROOT } else { 'test-out/neutralino-native' }
    $lib = Join-Path $root 'source/lib'
    $test = 'test-out/windows-updater.test.exe'
    & cl.exe /nologo /EHsc /std:c++17 /DNOMINMAX "/I$lib" "/I$lib/webview/windows" "/Fe$test" /Fotest-out/windows-updater.test.obj tools/windows-updater.test.cpp /link ole32.lib shell32.lib uuid.lib
    if ($LASTEXITCODE) { throw 'No se pudo compilar la prueba del actualizador.' }
    $installer = 'dist/Instalar-Choky-Studio-BETA.exe'
    $manifest = 'dist/choky-update.json'
    $info = Get-Content -Raw -LiteralPath $manifest | ConvertFrom-Json
    if ($info.revision -ne $Revision) { throw 'El manifiesto no corresponde a la revisión probada.' }
    & $test $installer $manifest
    if ($LASTEXITCODE) { throw 'Falló la prueba del actualizador.' }
} finally { Pop-Location }
