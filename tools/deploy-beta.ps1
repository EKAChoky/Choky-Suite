$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $dir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs\Choky Studio BETA'
    $exe = Join-Path $dir 'ChokyStudioBeta.exe'
    $link = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Choky Studio BETA.lnk'
    $icon = Join-Path $dir 'iconBeta.ico'
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($link)
    if ((Test-Path -LiteralPath $link) -and $shortcut.TargetPath -ne $exe) { throw "Unrelated shortcut at $link" }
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

    # Replace only the executable and icon. Keep the WebView profile and storage.
    [void][IO.Directory]::CreateDirectory($dir)
    Copy-Item -LiteralPath app/iconBeta.ico -Destination $icon -Force
    Copy-Item -LiteralPath dist/ChokyStudioBeta.exe -Destination "$exe.new" -Force
    Move-Item -LiteralPath "$exe.new" -Destination $exe -Force
    $shortcut.TargetPath = $exe
    $shortcut.Arguments = ''
    $shortcut.WorkingDirectory = $dir
    $shortcut.IconLocation = "$icon,0"
    $shortcut.Save()
    Write-Output "$id installed at $exe via $link"
} finally {
    Pop-Location
}
