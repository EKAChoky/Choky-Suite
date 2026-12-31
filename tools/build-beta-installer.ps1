param(
    [Parameter(Mandatory=$true)]
    [ValidatePattern('^[a-f0-9]{12}(-dirty)?$')]
    [string]$Revision
)
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $metadata = Join-Path $PWD 'dist\beta-revision.txt'
    $installerInfo = Join-Path $PWD 'dist\beta-installer-info.cs'
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).appVersion
    if ($version -notmatch '^(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})$') { throw 'Versión de instalador inválida.' }
    Set-Content -LiteralPath $metadata -Value $Revision -Encoding ascii
    @"
[assembly: System.Reflection.AssemblyProduct("Choky Studio Windows Installer")]
[assembly: System.Reflection.AssemblyFileVersion("$version.0")]
[assembly: System.Reflection.AssemblyInformationalVersion("$version+$Revision")]
"@ | Set-Content -LiteralPath $installerInfo -Encoding ascii
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /r:System.Windows.Forms.dll /r:Microsoft.CSharp.dll /win32icon:app/iconBeta.ico '/resource:dist/ChokyStudioBeta.exe,beta' "/resource:$metadata,revision" /out:dist/Instalar-Choky-Studio-BETA.exe (Join-Path $PSScriptRoot 'beta-installer.cs') $installerInfo
    if ($LASTEXITCODE) { throw 'No se pudo compilar el instalador de beta.' }
} finally { Pop-Location }
