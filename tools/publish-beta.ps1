param([string]$GitHubCli = 'gh', [switch]$PrepareOnly)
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
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).appVersion
    $identity = (Get-Item -LiteralPath $installer).VersionInfo
    if ($identity.ProductName -ne 'Choky Studio Windows Installer' -or $identity.ProductVersion -ne "$version+$revision") {
        throw 'Los metadatos del instalador no corresponden a la versión y revisión.'
    }
    $sequence = git show -s --format=%ct HEAD
    if ($LASTEXITCODE -or $sequence -notmatch '^[0-9]+$') { throw 'No se pudo identificar la secuencia de la compilación.' }
    $manifest = 'dist/choky-update.json'
    $info = [ordered]@{
        schema = 1
        product = 'com.chokystudio.beta'
        platform = 'windows-x64'
        channel = 'beta'
        version = $version
        revision = $revision
        sequence = [long]$sequence
        installer = Split-Path -Leaf $installer
        size = (Get-Item -LiteralPath $installer).Length
        sha256 = (Get-FileHash -LiteralPath $installer).Hash.ToLowerInvariant()
    }
    $info | ConvertTo-Json | Set-Content -LiteralPath $manifest -Encoding ascii
    $notes = "Windows x64. Revisión $revision. Consulta los cambios de esta versión en CHANGELOG.md. Si tu instalación aún no tiene actualizador, guarda tu trabajo, cierra Choky Studio y abre el instalador de esta publicación."
    if ($PrepareOnly) {
        Write-Output "$tag · $version · $manifest"
        return
    }
    & $GitHubCli release create $tag $installer $manifest -R EKAChoky/Choky-Suite --target $commit --prerelease '--latest=false' --title "Choky Studio BETA $version - $revision" --notes $notes
    if ($LASTEXITCODE) { throw 'Falló la publicación de la beta.' }
} finally { Pop-Location }
