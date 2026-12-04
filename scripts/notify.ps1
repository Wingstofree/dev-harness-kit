# Qoder CLI Stop hook: the balloon pops the instant the model stops and hands control back.
# The sound is played AFTER the balloon and asynchronously — a blocking PlaySync on a
# multi-second ringtone used to delay the popup by ~5s.
# Only Stop pops; every other event exits silently. Always exits 0, never writes stdout
# (stdout is parsed as JSON, and a Stop hook printing a decision or exiting 2 blocks the agent).

$ErrorActionPreference = 'SilentlyContinue'
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$BalloonSeconds = 12
$LogFile = Join-Path $env:USERPROFILE '.qoder\hook-state\notify.log'

try {
    # Hook stdin is UTF-8; Windows PowerShell would decode it with the OEM codepage.
    $reader = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), [System.Text.Encoding]::UTF8)
    $raw = $reader.ReadToEnd()
    $reader.Dispose()
    $raw = $raw -replace "^\uFEFF", ''
    if ([string]::IsNullOrWhiteSpace($raw)) { exit 0 }

    $data = $raw | ConvertFrom-Json
    if (([string]$data.hook_event_name) -ne 'Stop') { exit 0 }

    $project = [string]$data.cwd
    if ($project) { $project = (Get-Item -Path $project -ErrorAction SilentlyContinue).Name }
    if (-not $project) { $project = 'Qoder' }

    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing

    $icon = New-Object System.Windows.Forms.NotifyIcon
    $icon.Icon = [System.Drawing.SystemIcons]::Information
    $icon.BalloonTipIcon = [System.Windows.Forms.ToolTipIcon]::Info
    $icon.BalloonTipTitle = "Qoder · 任务完成 · $project"
    $icon.BalloonTipText = '模型已停止，轮到你操作了。'
    $icon.Visible = $true
    $icon.ShowBalloonTip($BalloonSeconds * 1000)

    if (-not (Test-Path $LogFile)) { New-Item -ItemType Directory -Path (Split-Path $LogFile -Parent) -Force | Out-Null }
    Add-Content -Encoding UTF8 -Path $LogFile -Value ('{0} POPUP {1} 弹窗耗时 {2}ms' -f (Get-Date).ToString('HH:mm:ss'), $project, $stopwatch.ElapsedMilliseconds)

    $wav = @('C:/Windows/Media/ding.wav', 'C:/Windows/Media/notify.wav', 'C:/Windows/Media/chimes.wav', 'C:/Windows/Media/Ring01.wav') |
        Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($wav) {
        $player = New-Object System.Media.SoundPlayer $wav
        $player.Play()
    } else {
        [System.Media.SystemSounds]::Exclamation.Play()
    }

    Start-Sleep -Seconds ($BalloonSeconds + 1)
    $icon.Visible = $false
    $icon.Dispose()
    exit 0
} catch {
    exit 0
}
