$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $root = if ($env:CHOKY_WINDOWS_BUILD_ROOT) { $env:CHOKY_WINDOWS_BUILD_ROOT } else { Join-Path $PWD 'test-out/neutralino-native' }
    $source = Join-Path $root 'source'
    $commit = '2cec764ac5e3ccc5b1b44d046d6e6d6c85c3099e'
    if (!(Test-Path -LiteralPath (Join-Path $source '.git'))) {
        git clone --depth 1 --branch v6.9.0 https://github.com/neutralinojs/neutralinojs.git $source
        if ($LASTEXITCODE) { throw 'No se pudo preparar Neutralino 6.9.0.' }
    }
    if ((git -C $source rev-parse HEAD) -ne $commit) { throw 'La revisión de Neutralino no coincide.' }

    $file = 'api/window/window.cpp'
    $original = (git -C $source show "${commit}:$file") -join "`n"
    $include = '#include "api/os/os.h"'
    $navigate = '    nativeWindow->navigate(windowProps.url);'
    if (!$original.Contains($include) -or !$original.Contains($navigate)) { throw 'Cambió el punto de integración de WebView2.' }
    $patched = $original.Replace($include, "$include`n#if defined(_WIN32)`n#include `"choky-downloads.h`"`n#include `"choky-updates.h`"`n#endif")
    $integration = @'
#if defined(_WIN32)
    auto* view = static_cast<ICoreWebView2*>(nativeWindow->wv());
    choky_downloads::attach(view, windowProps.url);
    try {
        const auto globals = settings::getOptionForCurrentMode("globalVariables");
        const auto revision = globals.value("CHOKY_REVISION", "");
        const auto sequence = globals.value("CHOKY_UPDATE_SEQUENCE", int64_t(0));
        const auto release = settings::getConfig().value("version", "");
        if (sequence > 0 && std::regex_match(revision, std::regex("[a-f0-9]{12}"))) {
            choky_updates::attach(view, windowProps.url,
                {choky_updates::version(release), release, revision, sequence},
                [](std::function<void()> task) { nativeWindow->dispatch(std::move(task)); });
        }
    } catch (...) {
        // A development or portable build can start without the updater.
    }
#endif
'@
    $patched = $patched.Replace($navigate, "$integration`n$navigate")
    $target = Join-Path $source $file
    if ([IO.File]::ReadAllText($target) -ne "$patched`n") {
        [IO.File]::WriteAllText($target, "$patched`n", (New-Object Text.UTF8Encoding($false)))
    }
    foreach ($name in 'choky-downloads.h', 'choky-updates.h') {
        $header = Join-Path $source "api/window/$name"
        $input = Join-Path $PSScriptRoot $name
        if (!(Test-Path -LiteralPath $header) -or [IO.File]::ReadAllText($header) -cne [IO.File]::ReadAllText($input)) {
            Copy-Item -LiteralPath $input -Destination $header
        }
    }

    $find = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
    $vs = & $find -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -format json | ConvertFrom-Json | Select-Object -First 1
    if (!$vs) { throw 'Hace falta Visual Studio C++ x64 para compilar la BETA de Windows.' }
    $cmake = Join-Path $vs.installationPath 'Common7/IDE/CommonExtensions/Microsoft/CMake/CMake/bin/cmake.exe'
    $generator = if ($vs.installationVersion -like '18.*') { 'Visual Studio 18 2026' } else { 'Visual Studio 17 2022' }
    & $cmake -S $source -B (Join-Path $root 'build') -G $generator -A x64
    if ($LASTEXITCODE) { throw 'No se pudo configurar Neutralino para Windows.' }
    & $cmake --build (Join-Path $root 'build') --config Release --parallel 8
    if ($LASTEXITCODE) { throw 'No se pudo compilar el host de descargas.' }
} finally { Pop-Location }
