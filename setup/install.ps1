# koubo-kit 一键安装（Windows）
# 用法：双击 setup\install-windows.cmd，或在仓库根目录运行：
#   powershell -NoProfile -ExecutionPolicy Bypass -File setup\install.ps1 -China          # 国内网络（推荐）：npm、浏览器、识别模型都走国内镜像
#   powershell -NoProfile -ExecutionPolicy Bypass -File setup\install.ps1                 # 海外网络
# 选项：-Agent claude,codex,kimi,workbuddy,doubao（默认 auto：本机有哪个装哪个）  -WithLandscape（顺便装横版工程）
#       -WithNarration（顺便装人不出镜的配音片工程，会连横版一起装）  -SkipCheck（不试渲）
# 会做：Node 20+ → FFmpeg（要带 whisper 识别）→ 竖版工程依赖 → 渲染浏览器 → 识别模型 → koubo doctor 自检 → 试渲 demo 一帧 → 把技能装进你的 AI。
# 已经装好的步骤会跳过；中途失败了改好再跑一遍就行。
param([switch]$China, [switch]$SkipCheck, [switch]$WithLandscape, [switch]$WithNarration, [string]$Agent = 'auto')
# 不用 Stop：Windows PowerShell 5.1 会把 npm、winget 写到 stderr 的提示当成错误；外部命令都看退出码
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Step($m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok($m) { Write-Host "    OK  $m" -ForegroundColor Green }
function Warn($m) { Write-Host "    !!  $m" -ForegroundColor Yellow }
function Fail($m) { Write-Host "`n安装没有完成：$m" -ForegroundColor Red; Write-Host '改好以后再运行一次本脚本，装好的步骤会跳过。手动分步见 AI-INSTALL.md。'; exit 1 }
function Refresh-Path { $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') }
function Node-Major { try { $v = (& node -v) 2>$null; if ($v -match '^v(\d+)') { return [int]$Matches[1] } } catch {} ; return 0 }
function Has($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Winget-Install($id, $name) {
  if (-not (Has 'winget')) { Fail "没有找到 winget，没法自动装 $name。从 Microsoft Store 装“应用安装程序”，或去官网手动装好再运行。" }
  Write-Host "    正在用 winget 安装 $name（第一次可能要几分钟）..."
  & winget install -e --id $id --accept-source-agreements --accept-package-agreements --silent
  Refresh-Path
}
# 下载：用 Windows 自带的 curl.exe（有进度、能续传），失败返回 $false
function Download($url, $out) {
  Write-Host "    下载 $url"
  & curl.exe -L --fail --retry 3 --connect-timeout 20 -o $out $url
  return ($LASTEXITCODE -eq 0 -and (Test-Path $out))
}

if ($root -match '[^\x00-\x7F]') { Fail "仓库放在有中文的路径里（$root）。识别引擎打不开中文路径，把整个文件夹挪到纯英文路径（比如 D:\koubo-kit）再运行。" }
if ($root -match '\s') { Warn "仓库路径里有空格（$root），个别工具会出错，最好挪到没有空格的路径。" }

Step '1/8 Node.js（要 20 以上）'
$major = Node-Major
if ($major -ge 20) { Ok "已安装 Node $(& node -v)" }
else {
  if ($major -gt 0) { Warn "现在的 Node 太旧：$(& node -v)" }
  Winget-Install 'OpenJS.NodeJS.LTS' 'Node.js LTS'
  if ((Node-Major) -lt 20) { Fail '装完还是找不到 Node 20+。关掉这个窗口重新打开再运行；还不行就从 https://nodejs.org 下载 LTS 版安装。' }
  Ok "已安装 Node $(& node -v)"
}

Step '2/8 FFmpeg（要带 whisper 识别）'
function Has-Whisper { if (-not (Has 'ffmpeg')) { return $false }; $f = (& ffmpeg -hide_banner -filters 2>$null) -join "`n"; return ($f -match '\swhisper\s') }
if (Has-Whisper) { Ok ((& ffmpeg -version | Select-Object -First 1)) }
else {
  if (Has 'ffmpeg') { Warn '现有的 ffmpeg 没带 whisper 识别（要 8.0 以上的 full 版），装一个新的' }
  Winget-Install 'Gyan.FFmpeg' 'FFmpeg（full 版）'
  if (-not (Has-Whisper)) { Fail 'FFmpeg 装完还是没有 whisper 识别。关掉窗口重新打开再运行；还不行从 https://www.gyan.dev/ffmpeg/builds/ 下 ffmpeg-release-full.7z，把 bin 目录加进 PATH。' }
  Ok '已安装 FFmpeg'
}

# 配音片工程借横版的依赖和动效库，所以 -WithNarration 也要装横版
$apps = @('portrait'); if ($WithLandscape -or $WithNarration) { $apps += 'landscape' }
Step "3/8 安装工程依赖（$($apps -join '、')）"
foreach ($a in $apps) {
  Push-Location (Join-Path $root $a)
  if ($China) { & npm config set registry https://registry.npmmirror.com --location=project; Ok "$a 的 npm 改用国内镜像（写在 $a\.npmrc，不影响别的项目）" }
  if (Test-Path 'node_modules\remotion\package.json') { Ok "$a 已经装过依赖" }
  else {
    & npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "$a 的 npm install 失败。网络慢就加 -China 再运行。" }
    Ok "$a 依赖装好了"
  }
  Pop-Location
}

Step '4/8 渲染用的浏览器（chrome-headless-shell）'
# 每个装了依赖的工程都要一份（Remotion 在各自的 node_modules\.remotion 里找）；zip 只下载一次
$verFile = Join-Path $root 'portrait\node_modules\@remotion\renderer\dist\browser\get-chrome-download-url.js'
$ver = if (Test-Path $verFile) { ([regex]::Match((Get-Content $verFile -Raw), "TESTED_VERSION = '([\d.]+)'")).Groups[1].Value } else { '' }
if (-not $ver) { Fail '读不到 Remotion 要的浏览器版本，先确认第 3 步装好了。' }
$zip = Join-Path $root 'out\chrome-headless-shell-win64.zip'
foreach ($a in $apps) {
  $dest = Join-Path $root "$a\node_modules\.remotion\chrome-headless-shell\win64"
  $exe = Join-Path $dest 'chrome-headless-shell-win64\chrome-headless-shell.exe'
  if (Test-Path $exe) { Ok "$a 的浏览器已经在了"; continue }
  if (-not (Test-Path $zip)) {
    New-Item -ItemType Directory -Force -Path (Split-Path $zip) | Out-Null
    $urls = @("https://cdn.npmmirror.com/binaries/chrome-for-testing/$ver/win64/chrome-headless-shell-win64.zip", "https://storage.googleapis.com/chrome-for-testing-public/$ver/win64/chrome-headless-shell-win64.zip")
    if (-not $China) { [array]::Reverse($urls) }
    $got = $false
    foreach ($u in $urls) { if (Download $u $zip) { $got = $true; break } }
    if (-not $got) { Fail '浏览器下载失败（约 120 MB）。换个网络再运行；国内记得加 -China。' }
  }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  & tar.exe -xf $zip -C $dest
  if (-not (Test-Path $exe)) { Fail "浏览器解压后没找到 $exe" }
  [IO.File]::WriteAllText((Join-Path $dest 'VERSION'), $ver)
  Ok "$a 的浏览器装好了（$ver）"
}
if (Test-Path $zip) { Remove-Item $zip }

Step '5/8 识别模型（Whisper small，约 190 MB）'
$model = Join-Path $root 'rough-cut\tools\models\ggml-small-q5_1.bin'
$sha = 'AE85E4A935D7A567BD102FE55AFC16BB595BDB618E11B2FC7591BC08120411BB'
if ((Test-Path $model) -and ((Get-FileHash $model -Algorithm SHA256).Hash -eq $sha)) { Ok '识别模型已经在了' }
else {
  New-Item -ItemType Directory -Force -Path (Split-Path $model) | Out-Null
  $tmp = "$model.part"
  $urls = @('https://hf-mirror.com/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin', 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin')
  if (-not $China) { [array]::Reverse($urls) }
  $got = $false
  foreach ($u in $urls) { if ((Download $u $tmp) -and ((Get-FileHash $tmp -Algorithm SHA256).Hash -eq $sha)) { $got = $true; break } }
  if (-not $got) { if (Test-Path $tmp) { Remove-Item $tmp }; Fail "识别模型没下载下来（或校验不对）。手动下载 ggml-small-q5_1.bin 放到 $(Split-Path $model) 再运行。" }
  Move-Item -Force $tmp $model
  Ok '识别模型装好了'
}

Step '6/8 自检（koubo doctor）'
& node koubo\skills\build.mjs | Out-Null  # 先生成答卡技能包（写本机路径），第 8 步再装进 AI
& node koubo\koubo.mjs doctor
if ($LASTEXITCODE -ne 0) { Fail '自检没通过，看上面打 ✗ 的几行。' }

if (-not $SkipCheck) {
  Step '7/8 试渲：示例片 demo 的第 10 秒'
  $app = Join-Path $root 'portrait'
  Push-Location $app
  & npm run film -- still demo 10 --full
  $code = $LASTEXITCODE
  if ($code -ne 0) { Warn '第一次试渲没成功（第一次打包偶尔会碰上网络错），再试一次'; & npm run film -- still demo 10 --full; $code = $LASTEXITCODE }
  Pop-Location
  $still = Join-Path $app 'projects\demo\edit\stills\Film-10.00s.jpg'
  if ($code -ne 0 -or -not (Test-Path $still)) { Fail '试渲没成功：多半是浏览器或依赖，看上面的报错。' }
  New-Item -ItemType Directory -Force -Path (Join-Path $root 'out') | Out-Null
  Copy-Item -Force $still (Join-Path $root 'out\setup-check.jpg')
  Ok '渲出了 out\setup-check.jpg'
}

if ($WithNarration) {
  Step '配音片工程（人不出镜）：建依赖联接、拷字体和音效'
  & node narration\scripts\film.mjs setup
  if ($LASTEXITCODE -ne 0) { Fail '配音片工程 setup 没成功，看上面的报错。' }
  Ok '配音片工程好了：在 narration 里 npm run film -- build auto-oss，再 npm run film -- render auto-oss 竖'
}

Step '8/8 把技能装进你的 AI'
& node setup\install-skills.mjs --agent $Agent
if ($LASTEXITCODE -ne 0) { Warn '技能没装上：之后运行 node setup\install-skills.mjs --agent claude（换成你用的 AI）' }

Write-Host "`n全部完成。" -ForegroundColor Green
Write-Host '剪第一条：把口播原片拖到 koubo\start-cut.bat 上；或者跟你的 AI 说“用 koubo-cut 帮我剪这条口播：<原片路径>”。'
Write-Host '先看看效果：在 portrait 里运行 npm run film -- render demo，成片在 portrait\projects\demo\delivery\。'
