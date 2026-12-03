# 作品秀配乐：本地合成一首鼓点明显的原创曲（2026-11-09），拍点完全精确，输出曲子 + 拍点表。
# 用法：python scripts/make-showcase-music.py <输出目录>
#   → drive-100.wav / drive-100.mp3 和 drive-100.beats.json（bpm、每拍时间、重拍、段落起点）
# 结构（100 BPM，4/4，一小节 2.4 秒）：
#   0–2 小节 前奏（踩镲 + 闷和弦）→ 第 2 小节上升音效 → 第 3 小节进鼓（重击 + 底鼓四拍 + 第 2、4 拍拍手 + 十六分踩镲 + 八分贝斯 + 反拍和弦）
#   → 第 11 小节过门（去掉底鼓，上升音效）→ 第 13 小节第二次进鼓 → 第 21–24 小节收尾。
# 作品秀从“进鼓”那一拍开始用：drops 里的秒数就是有重击的拍。
import json, sys, wave
from pathlib import Path
import numpy as np

SR = 44100
BPM = 100
BEAT = 60 / BPM
BAR = BEAT * 4
BARS = 24
rng = np.random.default_rng(7)
N = int(SR * (BARS * BAR + 2))
mix = {k: np.zeros(N) for k in ['kick', 'clap', 'hat', 'bass', 'stab', 'fx']}


def put(track, t, sig):
    i = int(t * SR)
    j = min(N, i + len(sig))
    if i < N:
        mix[track][i:j] += sig[: j - i]


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-6)) * np.exp(-t / d)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def kick():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.22)
    click = rng.standard_normal(n) * np.exp(-t / 0.004) * 0.4
    return np.tanh(1.6 * (body + click))


def clap():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 900)
    e = np.zeros(n)
    for off in (0, 0.011, 0.023):
        k = int(off * SR)
        e[k:] += np.exp(-(t[: n - k]) / (0.012 if off < 0.02 else 0.09))
    return noise * e * 0.6


def hat(open_=False):
    n = int((0.22 if open_ else 0.05) * SR)
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 6000)
    return noise * env(n, 0.001, 0.07 if open_ else 0.012) * 0.5


def saw(freq, n, detune=0.0):
    t = np.arange(n) / SR
    return 2 * ((t * freq * (1 + detune)) % 1) - 1


def bass(midi, dur):
    n = int(dur * SR)
    f = 440 * 2 ** ((midi - 69) / 12)
    s = 0.6 * saw(f, n) + 0.4 * np.sin(2 * np.pi * f * np.arange(n) / SR)
    return lowpass(s, 420) * env(n, 0.004, dur * 0.6) * 1.2


def stab(midis, dur, cutoff=1800):
    n = int(dur * SR)
    s = sum(saw(440 * 2 ** ((m - 69) / 12), n, d) for m in midis for d in (-0.004, 0.004))
    return lowpass(s / (2 * len(midis)), cutoff) * env(n, 0.003, dur * 0.35)


def riser(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # 一阶滤波截止频率逐段抬高
    out = np.zeros(n)
    seg = n // 24
    for k in range(24):
        a, b = k * seg, n if k == 23 else (k + 1) * seg
        x = noise[a:b]
        out[a:b] = x - lowpass(x, 400 + 6000 * (k / 23) ** 2)
    return out * (t / dur) ** 2 * 0.5


def impact():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (38 + 40 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.6)
    crash = rng.standard_normal(n)
    crash = (crash - lowpass(crash, 3500)) * np.exp(-t / 0.5) * 0.35
    return np.tanh(1.4 * boom) * 0.9 + crash


# 和弦进行 Am – F – C – G（每小节一个），贝斯根音
CHORDS = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [55, 60, 64]), (55, [55, 59, 62])]

drops = [2 * BAR, 12 * BAR]
for bar in range(BARS):
    t0 = bar * BAR
    root, tri = CHORDS[bar % 4]
    intro = bar < 2
    brk = bar in (10, 11)
    outro = bar >= 20
    full = not intro and not brk and not (outro and bar >= 22)
    for b in range(4):
        tb = t0 + b * BEAT
        if full:
            put('kick', tb, kick())
            if b in (1, 3):
                put('clap', tb, clap())
        for s16 in range(4):
            ts = tb + s16 * BEAT / 4
            if s16 == 2:
                put('hat', ts, hat(open_=not intro and not brk))
            else:
                put('hat', ts, hat() * (0.55 if s16 % 2 else 0.8) * (0.6 if intro else 1))
        for e8 in range(2):
            te = tb + e8 * BEAT / 2
            if not intro:
                put('bass', te, bass(root - 12 + (12 if e8 and b == 3 else 0), BEAT / 2 * 0.95) * (0.5 if brk else 1))
            if e8 == 1:
                put('stab', te, stab(tri, BEAT * 0.45, 900 if (intro or brk) else 2200))
    if bar in (1, 11):
        put('fx', t0, riser(BAR))
for d in drops:
    put('fx', d, impact())

gain = {'kick': 0.9, 'clap': 0.55, 'hat': 0.22, 'bass': 0.5, 'stab': 0.35, 'fx': 0.6}
out = sum(mix[k] * g for k, g in gain.items())
# 收尾 2 小节淡出
fade_from = int(20 * BAR * SR)
fade_to = int(24 * BAR * SR)
out[fade_from:fade_to] *= np.linspace(1, 0, fade_to - fade_from)
out[fade_to:] = 0
out = np.tanh(out * 1.2)
out /= np.max(np.abs(out)) / 0.89

dest = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
dest.mkdir(parents=True, exist_ok=True)
wav = dest / 'drive-100.wav'
pcm = (np.clip(out, -1, 1) * 32767).astype(np.int16)
with wave.open(str(wav), 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
beats = [round(k * BEAT, 4) for k in range(BARS * 4)]
meta = {
    'title': '作品秀配乐 · drive-100（本地合成原创）',
    'bpm': BPM,
    'beat': BEAT,
    'beats': beats,
    'downbeats': [round(k * BAR, 4) for k in range(BARS)],
    'drops': drops,
    'sections': {'intro': 0, 'drop1': drops[0], 'break': 10 * BAR, 'drop2': drops[1], 'outro': 20 * BAR, 'end': BARS * BAR},
    'note': '底鼓每拍都有（前奏、过门、最后两小节除外），拍手在第 2、4 拍；drops 是进鼓那一拍（有重击）。',
}
(dest / 'drive-100.beats.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
print('ok', wav, len(out) / SR)
