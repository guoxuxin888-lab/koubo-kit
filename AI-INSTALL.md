# 给 AI 的安装说明

> 这份文件是写给 Agent（Claude Code、Codex、Kimi Code、WorkBuddy 等能执行终端命令的 AI）读的。用户把这个链接发给你，就是要你**替他把 koubo-kit 装好，并把答卡技能装进你自己**，装完马上能剪口播。按下面的顺序做，每做完一步用一两句话告诉用户结果。

仓库：https://github.com/guoxuxin888-lab/koubo-kit

## 规则

- 只做下面列的事，不要改仓库里的源码。
- 需要管理员授权、密码、点“是”的时候，停下来让用户自己操作，不要替用户输入密码。
- 命令失败时，先读报错，按“常见问题”处理；同一个错误连续两次没解决，就把报错原文告诉用户，问他怎么办。
- 用户在中国大陆（或者你访问 `https://registry.npmjs.org` 很慢、超时），用国内镜像（下面带 `-China` 的写法）。**默认按国内处理。**
- 现在只有 Windows 有一键脚本。macOS / Linux 走最后的“手动分步”。

## 第 1 步：确定装在哪

问用户一句“装在哪个文件夹？”，没意见就用 `%USERPROFILE%\koubo-kit`。**路径只能是英文、数字，不能有中文和空格**（识别引擎打不开中文路径），比如 `D:\koubo-kit`。

文件夹里已经有 `koubo\koubo.mjs` 和 `setup\`，说明装过了，跳到第 3 步。

## 第 2 步：拿到工程

有 git：

```bash
git clone --depth 1 https://github.com/guoxuxin888-lab/koubo-kit.git <目标文件夹>
```

没有 git，或 clone 失败，就下载压缩包解压：`https://codeload.github.com/guoxuxin888-lab/koubo-kit/zip/refs/heads/main`，解压出来的 `koubo-kit-main` 文件夹就是工程，改名成目标文件夹。

## 第 3 步：运行一键安装脚本

在工程根目录运行，`-Agent` 填**你自己**：

| 你是 | 填 |
|---|---|
| Claude Code | `claude` |
| Codex | `codex` |
| Kimi Code | `kimi` |
| WorkBuddy | `workbuddy` |
| 不确定 | `auto`（本机有哪个装哪个） |

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File setup\install.ps1 -China -Agent claude
```

用户还要横版口播，加 `-WithLandscape`；要人不出镜的配音片，加 `-WithNarration`（会连横版一起装）。不确定就问用户一句“要不要横版和配音片？”。

脚本会依次做 8 步，已经装好的跳过：

1. Node 20+，缺了用 winget 装。
2. FFmpeg（要带 whisper 识别，8.0 以上的 full 版），缺了用 winget 装 `Gyan.FFmpeg`。
3. `portrait\` 里 `npm install`（国内走 npmmirror，只写在本工程的 `.npmrc`）。
4. 渲染用的浏览器 chrome-headless-shell（约 120 MB，国内从 npmmirror 下）。
5. 识别模型 `ggml-small-q5_1.bin`（约 190 MB，国内从 hf-mirror 下，校验 sha256）。
6. `node koubo\koubo.mjs doctor` 自检。
7. 试渲示例片 demo 的一帧到 `out\setup-check.jpg`。
8. 把技能装进你：`koubo-cut`（照卡答题出片）和 `koubo-production`（精剪，给 Claude Code / Codex）。

第一次要下载几百 MB，可能超过你单条命令的超时：能后台运行就后台运行，或者把超时设到 15 分钟。

**看到“全部完成”就成功了。** 把 `out\setup-check.jpg` 给用户看。

脚本中途失败、看不懂报错，就按下面“手动分步”从失败的那一步接着做。

## 第 4 步：确认你能用上技能

- 装完的技能在：Claude Code `~/.claude/skills/`、Codex `~/.codex/skills/`、Kimi Code `~/.kimi-code/skills/`。WorkBuddy 会得到 `out\skills-zip\koubo-cut.zip`，请用户在 WorkBuddy 的技能面板里导入；能接 MCP 的，把 `koubo\skills\dist\mcp.json` 里那一项加进 MCP 配置。
- 你的技能目录不在上面，就把 `koubo\skills\dist\codex\koubo-cut\` 整个文件夹复制到你的技能目录。
- 大多数 Agent 要新开对话或重启才读到新技能，告诉用户。

## 第 5 步：告诉用户怎么用

原样告诉用户（在新对话里说）：

> 用 koubo-cut 帮我剪这条口播：`<工程目录>\examples\demo\IMG_9674.mp4`

这是仓库自带的示例原片，做好的样子在 `portrait\src\films\demo`，剪完可以对照。之后换成自己的原片路径就行。

不用 Agent 的：把原片拖到 `koubo\start-cut.bat` 上，照片场页面的步骤复制卡片给 AI、把答案贴回去。

## 手动分步（脚本失败时用）

在工程根目录依次执行（Windows 写法；macOS / Linux 把 `\` 换成 `/`，用 brew / apt 装 Node 和 FFmpeg）：

1. `node -v` 要 ≥ 20。不够：`winget install -e --id OpenJS.NodeJS.LTS`，装完**新开终端**。
2. `ffmpeg -hide_banner -filters` 里要有 `whisper`。没有：`winget install -e --id Gyan.FFmpeg`（macOS：`brew install ffmpeg`）。
3. `cd portrait`，国内先 `npm config set registry https://registry.npmmirror.com --location=project`，再 `npm install`，`cd ..`。
4. 浏览器：读 `portrait\node_modules\@remotion\renderer\dist\browser\get-chrome-download-url.js` 里的 `TESTED_VERSION`（比如 `149.0.7790.0`），下载 `https://cdn.npmmirror.com/binaries/chrome-for-testing/<版本>/win64/chrome-headless-shell-win64.zip`，解压到 `portrait\node_modules\.remotion\chrome-headless-shell\win64\`（解压后是 `chrome-headless-shell-win64\chrome-headless-shell.exe`），同目录建一个 `VERSION` 文件写版本号。海外网络可以直接在 `portrait` 里跑 `npx remotion browser ensure`。
5. 识别模型：下载 `https://hf-mirror.com/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin`（海外用 huggingface.co），放到 `rough-cut\tools\models\`。
6. `node koubo\koubo.mjs doctor`，要看到“全部通过”。
7. `cd portrait`，`npm run film -- still demo 10 --full`，图在 `portrait\projects\demo\edit\stills\`。
8. `node setup\install-skills.mjs --agent <你>`。

## 常见问题

- **winget 找不到**：老版本 Windows 10 没有，请用户从 Microsoft Store 装“应用安装程序”。或者官网下载：Node 从 https://nodejs.org ，FFmpeg 从 https://www.gyan.dev/ffmpeg/builds/ 下 `ffmpeg-release-full.7z`，解压后把 `bin` 加进 PATH。
- **装完 node / ffmpeg 还是找不到**：PATH 没刷新。新开终端；或者先执行 `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`。
- **npm install 网络错**：确认第 3 步的国内镜像设上了。
- **doctor 说路径有中文**：把整个仓库挪到纯英文路径，重新跑安装脚本。
- **GitHub 打不开或很慢**：请用户换个网络下载 ZIP，或者从别人那里拷一份；安装本身走国内镜像，不用 GitHub。
