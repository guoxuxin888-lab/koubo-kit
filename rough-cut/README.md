# koubo-rough-cut · 口播粗剪工具箱

把一条手机 / 相机录的口播原片剪成“干净的一遍话”，交给 Remotion 精剪（竖版、横版通用）：

- **去气口和停顿**：句子之间、句子里面 ≥ 0.28 秒的停顿都缩到约 0.12 秒
- **重说的留后面那遍**：同一句说了两遍、说岔了重来，删前面的，留后面完整的
- **不通顺的删掉**：半句话、结巴、口头垫词
- **去噪**：低切 + FFT 降噪，电流啸叫可以加窄陷波
- **人声定响度**：统一做到 −13.5 LUFS、峰值不过 −1.5 dB（不是“加多少 dB”，见下面）
- **默认 1.1 倍变速**（2026-11-21 定）：画面和人声一起变，人声不变调（`rough-cut.json` 默认 `speed: 1.1`，不需要变速改 `1`）
- **出字幕草稿**：字取剪辑单里对着原话改过的那份，按标点断句、按字数分时间（没写字就逐块识别）；人核一遍再定稿

它只做“量”和“执行”。**留哪句、删哪句由人或 AI 助手看着识别稿决定**，写进一张剪辑单（JSON），剪法可以审、可以改、可以重跑。

## 为什么这样设计

1. **只靠两样开源软件**：Node.js（≥ 20）和 FFmpeg（8.0 以后带 `whisper` 滤镜的 full build）。不装 npm 包、不要 Python、不要显卡、不联网，原片不出这台机器。
2. **剪法是一份纯文本**：`edit/rough-cut.json` 里每一块写着原片第几秒到第几秒、说的什么、为什么删。能 diff，能回滚，换一台机器重跑结果一样。
3. **工具版本钉死**：`setup --vendor` 把正在用的 ffmpeg / ffprobe / 识别模型复制到 `tools/`，记下版本和 sha256。以后系统里的 ffmpeg 升级了，这里还是原来那份。二进制不进 git（`.gitignore` 已排除），清单 `tools/tools.json` 进。
4. **下刀点按波形量，不按识别稿猜**：整段识别的时间只准到 2 秒左右。这里先按停顿把人声切成块（准到 0.01 秒），每块单独识别，识别稿只用来“看这一块说了什么”。
5. **粗剪完自己先验**：重新识别一遍读通不通、数剩余停顿、量响度，再交人看。
6. **不绑死某个工程**：`--dir <目录>` 独立用；`--project portrait|landscape --slug <片子>` 直接写进口播工程的目录。

## 安装

```bash
node src/cli.mjs setup
```

缺什么它会说。FFmpeg：Windows `winget install Gyan.FFmpeg`，macOS `brew install ffmpeg`（要确认 `ffmpeg -filters` 里有 `whisper`）。识别模型 `ggml-small-q5_1.bin`（约 190 MB，[whisper.cpp 模型页](https://huggingface.co/ggerganov/whisper.cpp)）放到 `tools/models/`——**路径里不能有中文**，whisper.cpp 打不开。没有模型也能剪，只是不出识别稿。

想把这套工具固定下来：

```bash
node src/cli.mjs setup --vendor
```

## 六步

以竖版工程里的一条片 `my-film` 为例（独立使用把 `--project portrait --slug my-film` 换成 `--dir 某个目录`）：

```bash
node src/cli.mjs probe 原片.MOV
```

```bash
node src/cli.mjs chunks 原片.MOV --project portrait --slug my-film
```

读 `edit/chunks.txt`（粗档看整句，细档看结巴），改 `edit/rough-cut.json`：要删的块从 `keep` 挪到 `drop` 并写 `why`。取舍规则见 [docs/取舍规则.md](docs/取舍规则.md)。

想先让程序猜一版（2026-11-14）：

```bash
node src/cli.mjs judge --project portrait --slug my-film
```

照取舍规则里规则定得了的几条先排剪辑单：片头片尾空、重说的前一遍（前一块开头几个字和后面两三块里的一块一样、后面那块不比它短）、同一句里的结巴和重说、从半中间重说的半句；why 都写“（程序猜）”。规则定不了的（数量改口、很短的半句）写进 `edit/rough-doubts.json` 给人或模型判断。剪辑单还是“全留”才写，人改过的不动（`--force` 覆盖）。在 3630、3632 两条原片上对照 Claude 判过的剪辑单：删错话 0 处，重说漏删的留给人看（`koubo/tools/judge-eval.mjs <chunks.json> <标准 rough-cut.json>`）。

程序猜的剪辑单 keep 里的字写在 `asr`（识别稿，给人看），不写 `text`，并标 `"captionsFrom": "whisper"`：这样 `captions --draft` 不照它按字数分时间，而是对着剪好的人声整句重新识别（字准、时间准、繁体换简体、英文词不拆行）。人对着原话改过字的剪辑单照旧写 `text`。

口播出片入口 `koubo start <原片>` 会自动跑 chunks + judge，再让模型在“粗剪卡”上改程序猜错的块，然后自己 cut、出字幕——见 `../koubo/README.md`。

```bash
node src/cli.mjs cut --project portrait --slug my-film
```

```bash
node src/cli.mjs verify --project portrait --slug my-film
```

`verify` 还会列一张**可疑处清单**（重说、半句、卡住、垫话、列举重来；重新识别漏的字先照原片识别稿补回）。每一处要么回去删，要么在 `rough-cut.json` 的 `checked` 里写明为什么留——**清单没清完，`captions` 不出字幕**。清单清完也要把逐句稿从头读一遍：程序找不出换了说法的重复。规则见 [docs/取舍规则.md](docs/取舍规则.md)。

识别稿读着不通、还有长停顿，就回去改剪辑单再 `cut`。拿不准的字头字尾：

```bash
node src/cli.mjs try --project portrait --slug my-film --a 43.90,44.00,44.12 --b 47.98
```

通了以后出字幕：

```bash
node src/cli.mjs captions --draft --project portrait --slug my-film
```

对着原话把 `source/字幕-草稿.srt` 改好，另存为 `source/字幕.srt`：

```bash
node src/cli.mjs captions --project portrait --slug my-film
```

## 产出

| 文件 | 给谁用 |
|---|---|
| `source/rough-cut.mp4` | 1 倍速带声，审剪法 |
| `source/rough-cut-1.1x.mp4` | 变速后带声（设了 `speed` 才有） |
| `public/aroll.mp4` | 无声画面，Remotion 用 |
| `public/voice.wav` | 定好响度的人声，Remotion 用 |
| `public/voice-raw.wav` | 只去噪、没定响度的人声（留底） |
| `edit/rough-map.json` | 原片秒 ↔ 成片秒对照，找原片位置用 |
| `edit/chunks.txt` / `chunks.json` | 说话块 + 识别稿 |
| `edit/verify.asr.txt` | 粗剪后的识别稿 |
| `edit/verify.json` | 这一版粗剪的可疑处清单（`captions` 和 `koubo check` 查它：没清完不放行） |
| `captions.json` | 字幕（工程里有这条片的源码目录就放那里，否则放 `edit/`） |

## 剪辑单

```json
{
  "source": "D:/video/IMG_0001.MOV",
  "speed": 1.1,
  "fps": 30,
  "denoise": {"highpass": 80, "notch": [], "nr": 12, "nf": -50},
  "voice": {"lufs": -13.5, "peak": -1.5},
  "pauseSplit": {"silenceDb": -35, "minPause": 0.28},
  "keep": [{"src": [0.44, 5.78], "text": "现在还没有用上 Codex 的，就相当于以前的大砍刀对于机关枪"}],
  "drop": [{"src": [20.76, 26.29], "why": "断断续续说了一遍，后面完整重说——留后面那遍"}]
}
```

`src` 是原片秒。`keep` 里的块会再按停顿切开；`drop` 只是记录（为什么删），不参与计算。`notch` 填啸叫的频率（赫兹），用 `spec` 画频谱找那条横线。完整示例见 [examples/rough-cut.example.json](examples/rough-cut.example.json)。

## 人声响度：为什么不是“加 15 dB”

手机录的口播常见的样子：整体响度只有 −24 LUFS 上下，但拍手、爆破音的峰值已经顶到 −1 dBFS。

| 做法 | 结果 |
|---|---|
| 直接加 15 dB | 峰值超出 14 dB，整段削波，破音 |
| 只用重压缩顶上去 | 字响了 11 dB，字缝里的气口和房间声响了 22 dB，“呼呼”的 |
| **本工具：轻扩展 → 压缩 3:1 → 限幅，自动试增益** | 字响 10.6 dB，字缝底噪只 +6 dB，峰值 −1.5 dB，响度范围 10 → 4 LU |

目标 −13.5 LUFS：比平台常见的 −14 LUFS 略响，后面叠上比它低 10–12 dB 的音乐和音效，整片落在 −12.5 到 −13 LUFS。老片补救：

```bash
node src/cli.mjs voice 旧人声.wav 新人声.wav
```

精剪混音时人声、音乐、音效三路各留约 3 dB 余量（不然相加会顶过 0 dB 削波），渲染完做一次母带——只做增益和限幅，画面不重编码：

```bash
node src/cli.mjs master 成片.mp4 成片-母带.mp4
```

## 插件

`plugins/` 里是精剪要用、但不是每条片都要的东西，各自独立运行：

- `face-track-color.mjs`：按一块显眼的颜色（头巾、帽子）找脸，出 `face-track.json`，给推镜和人物框当焦点。

## 没随附、需要时自己装的开源软件

这些能让某一步更好，但都不是必需的，也都要另外下载，所以没放进来：

| 软件 | 许可 | 用在哪 |
|---|---|---|
| [auto-editor](https://github.com/WyattBlue/auto-editor) | Unlicense | 只想去静音、不管重说时，一条命令出结果 |
| [Silero VAD](https://github.com/snakers4/silero-vad) | MIT | 环境吵、`silencedetect` 分不清人声和噪声时找说话段 |
| RNNoise 模型（FFmpeg `arnndn` 滤镜） | BSD-3 | 稳态噪声（空调、风扇）比 `afftdn` 干净 |
| [DeepFilterNet](https://github.com/Rikorose/DeepFilterNet) | MIT / Apache-2.0 | 很吵的现场 |
| whisper `medium` / `large-v3` 模型 | MIT | 识别稿更准（慢 3–10 倍） |

## 目录

```
src/         cli.mjs 入口；lib 公共；chunks 切块识别；judge 程序先猜剪辑单；cut 出粗剪；voice 人声定响度；verify 自查 + 可疑处清单；suspects 可疑处检测和识别纠错；align 两份识别稿对字（补漏字）；refine / envelope 话中间的下刀点定准；captions 字幕；t2s 繁体换简体；inspect 试切和频谱；setup 环境
plugins/     独立小工具
docs/        取舍规则、粗剪五类.json（删哪五类的唯一出处，sync-rules.mjs 写进规则表）、识别纠错表.json（常错的词、不能切开的词）、设计说明
eval/        回归样片（chunks.json + 作者认可的剪辑单）：node ../koubo/tools/rough-sim.mjs
examples/    剪辑单示例
tools/       setup --vendor 存下来的 ffmpeg / ffprobe / 模型（不进 git）+ tools.json 清单
projects.example.json   口播工程登记（复制成 projects.json 改路径）
```

## 许可

脚本 MIT（见 [LICENSE](LICENSE)）。FFmpeg、whisper.cpp 和模型各有各的许可，见 [THIRD-PARTY.md](THIRD-PARTY.md)；`tools/bin` 里存的 FFmpeg 是 GPL 构建，**只留在本机用，不要随仓库分发**。
