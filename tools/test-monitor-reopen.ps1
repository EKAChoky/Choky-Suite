param(
    [Parameter(Mandatory=$true)][string]$Shortcut,
    [Parameter(Mandatory=$true)][string]$Revision,
    [ValidateRange(2,3)][int]$Launches = 2,
    [switch]$LeaveRunning
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$link = (Resolve-Path -LiteralPath $Shortcut).Path
$target = (New-Object -ComObject WScript.Shell).CreateShortcut($link).TargetPath
$name = [IO.Path]::GetFileNameWithoutExtension($target)
$byId = New-Object Windows.Automation.PropertyCondition ([Windows.Automation.AutomationElement]::AutomationIdProperty, 'resourceStats')
$desktopHandle = 0
$desktop = (New-Object -ComObject Shell.Application).Windows().FindWindowSW(0, 0, 8, [ref]$desktopHandle, 1)
if (!$desktop) { throw 'La validación requiere el escritorio interactivo de Explorer.' }

function Get-MonitorApp {
    Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $target } | Select-Object -First 1
}

function Get-MonitorReading($App, [string]$Previous = '') {
    $watch = [Diagnostics.Stopwatch]::StartNew()
    do {
        if (!$App -and !$Previous) { $App = Get-MonitorApp }
        if ($App) {
            $App.Refresh()
            if ($App.HasExited) { throw 'Choky Studio se cerró durante la medición.' }
            $handle = $App.MainWindowHandle
            if ($handle -ne [IntPtr]::Zero) {
                try {
                    $window = [Windows.Automation.AutomationElement]::FromHandle($handle)
                    $button = $window.FindFirst([Windows.Automation.TreeScope]::Descendants, $byId)
                    if ($button) {
                        $reading = $button.Current.Name
                        $gpu = $env:CHOKY_REQUIRE_GPU_MONITOR -ne '1' -or $reading -match 'GPU \d+(?:\.\d+)? %$'
                        if ($gpu -and $reading -match '^CPU \d+(?:\.\d+)? % \u00b7 RAM [1-9]\d* MiB \u00b7 GPU ' -and $reading -ne $Previous) {
                            return @{App=$App; Button=$button; Reading=$reading}
                        }
                    }
                } catch [Windows.Automation.ElementNotAvailableException] {
                    # La ventana inicial puede cambiar mientras se monta WebView2.
                }
            }
        }
        Start-Sleep -Milliseconds 300
    } while ($watch.Elapsed.TotalSeconds -lt 18)
    throw "El monitor no actualizó CPU/RAM/GPU. Última lectura: $reading"
}

if (Get-MonitorApp) { throw 'Cierra la instancia existente antes de validar el acceso directo.' }
$completed = $false
try {
    for ($i=1; $i -le $Launches; $i++) {
        $desktop.Document.Application.ShellExecute($link, '', '', 'open', 1)
        $sample = Get-MonitorReading
        $app = $sample.App
        if ($app.MainWindowTitle -notlike "*$Revision*") { throw "Revisión inesperada: $($app.MainWindowTitle)" }
        $parentId = (Get-CimInstance Win32_Process -Filter "ProcessId=$($app.Id)").ParentProcessId
        if ((Get-Process -Id $parentId).Name -ne 'explorer') { throw 'El acceso directo no se ejecutó desde Explorer.' }
        Write-Output "Arranque $i · PID $($app.Id) · $($sample.Reading)"
        if ($i -eq $Launches) {
            $sample.Button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
            $refreshed = Get-MonitorReading $app $sample.Reading
            Write-Output "Refresco manual · $($refreshed.Reading)"
            $completed = $true
        }
        if (!$completed -or !$LeaveRunning) {
            $null = $app.CloseMainWindow()
            if (!$app.WaitForExit(15000)) { throw 'El proceso anterior no se cerró por completo.' }
        }
    }
} finally {
    if (!$completed -or !$LeaveRunning) {
        $open = Get-MonitorApp
        if ($open) { $null = $open.CloseMainWindow() }
    }
}
