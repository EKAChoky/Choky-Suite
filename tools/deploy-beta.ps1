$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    if (Get-Process ChokyStudioBeta -ErrorAction SilentlyContinue) { throw 'Close Choky Studio BETA before updating.' }
    $id = git rev-parse --short=12 HEAD
    if ($LASTEXITCODE) { throw 'Cannot identify revision' }
    $changes = git status --porcelain
    if ($LASTEXITCODE) { throw 'Cannot check working tree' }
    if ($changes) { $id += '-dirty' }
    node build.mjs
    if ($LASTEXITCODE) { throw 'Build failed' }
    node tools/build-beta.mjs $id
    if ($LASTEXITCODE) { throw 'Packaging failed' }

    & (Join-Path $PSScriptRoot 'build-beta-installer.ps1') -Revision $id
    if (!$changes) {
        & (Join-Path $PSScriptRoot 'publish-beta.ps1') -ValidateOnly
    }
    $installer = Start-Process -FilePath (Join-Path $PWD 'dist/Instalar-Choky-Studio-BETA.exe') -ArgumentList '/quiet' -Wait -PassThru -WindowStyle Hidden
    if ($installer.ExitCode) { throw 'No se pudo instalar la beta. Comprueba que este cerrada y que el acceso directo sea correcto.' }
    Write-Output "Beta $id instalada."
} finally {
    Pop-Location
}
