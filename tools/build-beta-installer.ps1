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
    Set-Content -LiteralPath $metadata -Value $Revision -Encoding ascii
    & $compiler /nologo /target:winexe /optimize+ /r:System.Windows.Forms.dll /r:Microsoft.CSharp.dll /win32icon:app/iconBeta.ico '/resource:dist/ChokyStudioBeta.exe,beta' "/resource:$metadata,revision" /out:dist/Instalar-Choky-Studio-BETA.exe (Join-Path $PSScriptRoot 'beta-installer.cs')
    if ($LASTEXITCODE) { throw 'No se pudo compilar el instalador de beta.' }
} finally { Pop-Location }
