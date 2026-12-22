param([string]$GitHubCli = 'gh')
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $revision = git rev-parse --short=12 HEAD
    if ($LASTEXITCODE) { throw 'No se pudo identificar HEAD.' }
    $commit = git rev-parse HEAD
    $changes = git status --porcelain
    if ($LASTEXITCODE -or $changes) { throw 'Publica desde un checkout limpio.' }
    $installer = 'dist/Instalar-Choky-Studio-BETA.exe'
    # Read managed resources without executing the downloaded setup program.
    $assembly = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes((Resolve-Path $installer)))
    $reader = New-Object IO.StreamReader($assembly.GetManifestResourceStream('revision'))
    try { if ($reader.ReadToEnd().Trim() -ne $revision) { throw 'El instalador no corresponde a HEAD.' } }
    finally { $reader.Dispose() }
    $resource = $assembly.GetManifestResourceStream('beta')
    try { $payload = (Get-FileHash -InputStream $resource).Hash }
    finally { $resource.Dispose() }
    $installed = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs\Choky Studio BETA\ChokyStudioBeta.exe'
    if ($payload -ne (Get-FileHash -LiteralPath $installed).Hash) { throw 'El instalador no coincide con la beta desplegada.' }
    $tag = "beta-$revision"
    $notes = "Beta de Windows x64. Revisión del título: $revision. Cierra la beta, descarga Instalar-Choky-Studio-BETA.exe en Assets y ábrelo. Conserva tus ajustes y presets."
    & $GitHubCli release create $tag $installer -R EKAChoky/Choky-Suite --target $commit --prerelease '--latest=false' --title "Choky Studio BETA - $revision" --notes $notes
    if ($LASTEXITCODE) { throw 'Falló la publicación de la beta.' }
} finally { Pop-Location }
