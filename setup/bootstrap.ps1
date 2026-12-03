# koubo-kit bootstrap for Windows: download the project, then run setup\install.ps1
#
#   irm https://raw.githubusercontent.com/guoxuxin888-lab/koubo-kit/main/setup/bootstrap.ps1 | iex
#
# Options: set these in the same PowerShell window before the line above.
#   $env:KOUBO_DIR = 'D:\koubo-kit'   where to put the project (default: $HOME\koubo-kit; ASCII path without spaces)
#   $env:KOUBO_GLOBAL = '1'           overseas network (default is mainland China mirrors)
#   $env:KOUBO_AGENT = 'claude'       which agents get the skills: claude,codex,kimi,workbuddy,doubao (default auto)
& {
  $ErrorActionPreference = 'Continue'
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072
  $repo = 'guoxuxin888-lab/koubo-kit'
  $dir = if ($env:KOUBO_DIR) { $env:KOUBO_DIR } else { Join-Path $HOME 'koubo-kit' }
  if ($dir -match '[^\x00-\x7F]') { throw "Use an ASCII-only folder (the speech engine cannot open non-ASCII paths): `$env:KOUBO_DIR = 'D:\koubo-kit'" }
  $hasGit = [bool](Get-Command git -ErrorAction SilentlyContinue)

  if (Test-Path (Join-Path $dir 'koubo\koubo.mjs')) {
    Write-Host "==> Using the existing project at $dir" -ForegroundColor Cyan
    if ($hasGit -and (Test-Path (Join-Path $dir '.git'))) { & git -C $dir pull --ff-only; if ($LASTEXITCODE -ne 0) { Write-Host '    git pull failed, keeping the current copy' -ForegroundColor Yellow } }
  } else {
    if ((Test-Path $dir) -and (Get-ChildItem $dir -Force | Select-Object -First 1)) { throw "$dir exists and is not a koubo-kit project. Set `$env:KOUBO_DIR to another folder." }
    $parent = Split-Path -Parent $dir
    New-Item -ItemType Directory -Force -Path $parent | Out-Null
    $cloned = $false
    if ($hasGit) {
      Write-Host "==> git clone https://github.com/$repo" -ForegroundColor Cyan
      & git clone --depth 1 "https://github.com/$repo.git" $dir
      $cloned = ($LASTEXITCODE -eq 0)
    }
    if (-not $cloned) {
      Write-Host '==> Downloading the project ZIP from GitHub' -ForegroundColor Cyan
      $tmp = Join-Path $parent ('.koubo-download-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
      New-Item -ItemType Directory -Force -Path $tmp | Out-Null
      $zip = Join-Path $tmp 'main.zip'
      & curl.exe -L --fail --retry 3 -o $zip "https://codeload.github.com/$repo/zip/refs/heads/main"
      if ($LASTEXITCODE -ne 0) { throw 'Download failed. Try another network, or download the ZIP in a browser and unzip it.' }
      & tar.exe -xf $zip -C $tmp
      if ((Test-Path $dir) -and -not (Get-ChildItem $dir -Force | Select-Object -First 1)) { Remove-Item $dir }
      Move-Item (Join-Path $tmp 'koubo-kit-main') $dir -ErrorAction Stop
      Remove-Item $zip; Remove-Item $tmp
    }
    Write-Host "    Project is at $dir" -ForegroundColor Green
  }

  $a = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $dir 'setup\install.ps1'))
  if ($env:KOUBO_GLOBAL -ne '1') { $a += '-China' }
  if ($env:KOUBO_AGENT) { $a += @('-Agent', $env:KOUBO_AGENT) }
  & powershell @a
  if ($LASTEXITCODE -ne 0) { Write-Host "Setup stopped. Fix the problem shown above, then run: powershell -NoProfile -ExecutionPolicy Bypass -File $(Join-Path $dir 'setup\install.ps1') -China" -ForegroundColor Red }
}
