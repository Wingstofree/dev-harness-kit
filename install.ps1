# dev-harness-kit one-command installer (Windows)
# Usage: irm https://raw.githubusercontent.com/Wingstofree/dev-harness-kit/main/install.ps1 | iex
# Optional env:
#   DHK_ZIP_URL   custom zip URL (for restricted networks)
#   DHK_REPO_DIR  path to an existing local checkout
$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}

$SkillName  = 'dev-harness-kit'
$RepoApi    = 'https://api.github.com/repos/Wingstofree/dev-harness-kit'
$DefaultDir = Join-Path $env:USERPROFILE '.dev-harness-kit'
$SkillsDir  = Join-Path $env:USERPROFILE '.agents\skills'
$Link       = Join-Path $SkillsDir $SkillName

function Fail([string]$msg) {
  Write-Host "[ERROR] $msg" -ForegroundColor Red
  throw 'dev-harness-kit install aborted'
}

Write-Host '============================================'
Write-Host "  $SkillName installer (Windows one-command)"
Write-Host '============================================'

$repoDir = $null
if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'manifest.json'))) {
  $repoDir = $PSScriptRoot
} elseif ($env:DHK_REPO_DIR -and (Test-Path (Join-Path $env:DHK_REPO_DIR 'manifest.json'))) {
  $repoDir = (Resolve-Path $env:DHK_REPO_DIR).Path
} elseif (Test-Path (Join-Path $DefaultDir 'manifest.json')) {
  $repoDir = $DefaultDir
} else {
  $zipUrl = if ($env:DHK_ZIP_URL) { $env:DHK_ZIP_URL } else { "$RepoApi/zipball/main" }
  $zip = Join-Path $env:TEMP ('dhk-' + [guid]::NewGuid().ToString('N') + '.zip')
  $tmp = Join-Path $env:TEMP ('dhk-' + [guid]::NewGuid().ToString('N'))
  Write-Host "[DOWNLOAD] $zipUrl"
  try {
    Invoke-WebRequest -Uri $zipUrl -OutFile $zip -UseBasicParsing -TimeoutSec 120
  } catch {
    Fail "Download failed: $($_.Exception.Message). If github is unreachable, set `$env:DHK_ZIP_URL to a reachable zip and retry."
  }
  try {
    Expand-Archive -Path $zip -DestinationPath $tmp -Force
  } catch {
    Fail "Extract failed: $($_.Exception.Message)"
  }
  $inner = Get-ChildItem -Path $tmp -Directory | Select-Object -First 1
  if (-not $inner) { Fail 'Unexpected archive layout' }
  if (Test-Path $DefaultDir) { Fail "Default dir exists but is not a valid kit: $DefaultDir. Remove it and retry." }
  New-Item -ItemType Directory -Path $DefaultDir -Force | Out-Null
  Copy-Item -Path (Join-Path $inner.FullName '*') -Destination $DefaultDir -Recurse -Force
  Remove-Item -Path $zip -Force -ErrorAction SilentlyContinue
  Remove-Item -Path $tmp -Recurse -Force -ErrorAction SilentlyContinue
  $repoDir = $DefaultDir
}

if (-not (Test-Path (Join-Path $repoDir 'manifest.json'))) {
  Fail "Not a valid dev-harness-kit repo: $repoDir"
}
Write-Host "[REPO] $repoDir"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host '[WARN] node not found. Hooks and doctor require Node.js.' -ForegroundColor Yellow
}

New-Item -ItemType Directory -Path $SkillsDir -Force | Out-Null
if (Test-Path $Link) {
  $item = Get-Item -LiteralPath $Link -Force
  if ($item.LinkType) {
    $target = ($item.Target | Select-Object -First 1)
    if ($target -and ($target.TrimEnd('\') -ieq $repoDir.TrimEnd('\'))) {
      Write-Host "[SKIP] Skill already installed: $Link"
    } else {
      Write-Host "[SKIP] A skill link pointing elsewhere exists: $Link -> $target"
      Write-Host "       To switch: cmd /c rmdir `"$Link`""
    }
  } else {
    Fail "A real directory exists at $Link. Remove it manually and retry."
  }
} else {
  New-Item -ItemType Junction -Path $Link -Target $repoDir | Out-Null
  Write-Host "[LINK] $Link -> $repoDir"
}

if (-not (Test-Path (Join-Path $Link 'SKILL.md'))) {
  Fail 'Verification failed: SKILL.md missing'
}
$manifest = Get-Content -Raw -LiteralPath (Join-Path $repoDir 'manifest.json') | ConvertFrom-Json
Write-Host "[VERSION] $($manifest.version)"
Write-Host ''
Write-Host '[DONE] Open a new CLI session in your target project and run:'
Write-Host '       /dev-harness-kit'
Write-Host '       or say: bootstrap the AI work layer'
