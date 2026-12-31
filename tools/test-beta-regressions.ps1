param([Parameter(Mandatory=$true)][string]$Revision)
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    foreach ($tool in 'node', 'ffmpeg', 'ffprobe') {
        if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { throw "La validación BETA requiere $tool en PATH." }
    }
    $candidate = (Resolve-Path -LiteralPath 'dist/ChokyStudioBeta.exe').Path
    $runId = [guid]::NewGuid().ToString('N')
    $testDir = Join-Path $PWD ('test-out/beta-regression-' + $runId)
    New-Item -ItemType Directory -Path $testDir | Out-Null
    $testExe = Join-Path $testDir 'ChokyBetaRegression.exe'
    Copy-Item -LiteralPath $candidate -Destination $testExe
    function Get-TestPort {
        $listener = New-Object Net.Sockets.TcpListener -ArgumentList @([Net.IPAddress]::Loopback, 0)
        $listener.Start()
        try { return $listener.LocalEndpoint.Port }
        finally { $listener.Stop() }
    }
    $appPort = Get-TestPort
    do { $debugPort = Get-TestPort } while ($debugPort -eq $appPort)
    $endpoint = "http://127.0.0.1:$debugPort"
    $processInfo = New-Object Diagnostics.ProcessStartInfo
    $processInfo.FileName = $testExe
    $processInfo.WorkingDirectory = $testDir
    $processInfo.Arguments = "--port=$appPort"
    $processInfo.UseShellExecute = $false
    $processInfo.EnvironmentVariables['WEBVIEW2_USER_DATA_FOLDER'] = Join-Path $testDir 'WebView2'
    $processInfo.EnvironmentVariables['WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS'] = "--remote-debugging-port=$debugPort"
    $app = [Diagnostics.Process]::Start($processInfo)
    try {
        $ready = $false
        for ($i=0; $i -lt 35 -and !$app.HasExited; $i++) {
            try {
                $targets = Invoke-RestMethod "$endpoint/json/list" -TimeoutSec 1
                $ready = @($targets | Where-Object { $_.url -like "http://127.0.0.1:$appPort/*" -or $_.url -like "http://localhost:$appPort/*" }).Count -gt 0
                if ($ready) { break }
            } catch {}
            Start-Sleep -Milliseconds 300
        }
        if (!$ready) { throw 'La BETA de prueba no abrió WebView2.' }
        node tools/run.mjs tools/resource-monitor.test.mjs $endpoint
        if ($LASTEXITCODE) { throw 'Falló el monitor de recursos en la BETA.' }
        node tools/run.mjs tools/native-downloads.test.mjs $endpoint --project
        if ($LASTEXITCODE) { throw 'Fallaron Descargas nativas o los formatos MOV.' }
    } finally {
        if (!$app.HasExited) {
            $null = $app.CloseMainWindow()
            if (!$app.WaitForExit(3000)) { $app.Kill() }
        }
        $app.Dispose()
    }
    $testShortcut = Join-Path $testDir 'Choky Monitor QA.lnk'
    # WebView2 usa el nombre del ejecutable para su perfil predeterminado.
    $explorerExe = Join-Path $testDir ("ChokyMonitor-" + $runId.Substring(0,12) + ".exe")
    Copy-Item -LiteralPath $candidate -Destination $explorerExe
    $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($testShortcut)
    $shortcut.TargetPath = $explorerExe
    $shortcut.WorkingDirectory = $testDir
    $shortcut.Arguments = "--port=$appPort --data-location=app --storage-location=app"
    $shortcut.Save()
    & (Join-Path $PSScriptRoot 'test-monitor-reopen.ps1') -Shortcut $testShortcut -Revision $Revision
    node tools/run.mjs tools/projects.test.mjs
    if ($LASTEXITCODE) { throw 'Falló la persistencia de proyectos o presets.' }
    & (Join-Path $PSScriptRoot 'test-windows-updater.ps1') -Revision $Revision
} finally {
    Pop-Location
}
