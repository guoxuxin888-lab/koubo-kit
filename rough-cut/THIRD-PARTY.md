# 用到的第三方软件

本仓库的脚本是 MIT 许可。它们调用下面这些软件；这些软件不在仓库里，各自按自己的许可使用。

| 软件 | 用来做什么 | 许可 | 来源 |
|---|---|---|---|
| FFmpeg / FFprobe | 剪切、拼接、去噪、压缩限幅、量响度、找停顿、变速、编码；`whisper` 滤镜做本地识别 | LGPL-2.1+；带 x264 等组件的构建是 GPL-3.0+ | https://ffmpeg.org · Windows 构建 https://www.gyan.dev/ffmpeg/builds/ |
| whisper.cpp（FFmpeg 的 `whisper` 滤镜内置） | 语音识别引擎 | MIT | https://github.com/ggml-org/whisper.cpp |
| Whisper `small` 模型（ggml，q5_1 量化） | 中文识别 | MIT（OpenAI Whisper 权重） | https://huggingface.co/ggerganov/whisper.cpp |
| Node.js | 运行脚本 | MIT | https://nodejs.org |

## 关于 `tools/`

`node src/cli.mjs setup --vendor` 会把本机正在用的 `ffmpeg`、`ffprobe` 和识别模型复制到 `tools/bin`、`tools/models`，并在 `tools/tools.json` 里记下版本、大小、sha256 和来源。

- 这是给自己留的固定版本，**不进 git**（`.gitignore` 已排除）。
- 常见的 Windows full build 是 GPL 构建。自己用没有问题；要把二进制连同本工具一起发给别人，需要按 GPL 提供对应源码的获取方式——所以公开仓库里只放清单，不放二进制，让使用者自己装。
- 模型文件是 MIT，可以分发，但有 190 MB，同样不放进仓库。
