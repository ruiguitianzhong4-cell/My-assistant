# 「自作ゲームにキレる」1本目：元の動画に効果音を足し、最後に宣伝画像をつなぐ（効果音は全部ここで作る）
# 使い方: python3 kire_sfx.py in.mp4 endcard.png out.mp4
import os, sys, subprocess, numpy as np
DIR = os.path.dirname(os.path.abspath(__file__)); SR = 48000; rng = np.random.default_rng(7)
src, card, out = sys.argv[1:4]; END = 3.2
T = lambda s: np.arange(int(SR * s)) / SR
def env(t, a, d): return np.minimum(1, t / a) * np.exp(-t / d)
def sweep(t, f0, f1, k): return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / k)) / SR)
def band(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n); return y / np.abs(y).max()
def norm(y, p=1): return y / np.abs(y).max() * p
def fade(y, s=.02): n = int(SR * s); y = y.copy(); y[-n:] *= np.linspace(1, 0, n); return y
def don(d=.35, f=62): t = T(d * 3); return norm(sweep(t, f * 3, f, .03) * env(t, .002, d) + .35 * band(len(t), 60, 1800) * env(t, .001, .03))   # 太鼓
def dodon(): a = don(.25); y = np.zeros(int(SR * 1.5)); y[:len(a)] += a * .7; b = don(.4); i = int(SR * .16); y[i:i + len(b)] += b[:len(y) - i]; return norm(y)
def ki(f=1500): t = T(.25); return norm(np.sin(2 * np.pi * f * t) * env(t, .001, .03) + .5 * np.sin(2 * np.pi * f * 2.7 * t) * env(t, .001, .015))   # 拍子木
def whoosh(d=.4): n = len(T(d)); w = np.hanning(n); return norm(band(n, 500, 3500) * w ** 2)
def pop_(f=520): t = T(.12); return norm(np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 2.2, len(t))) / SR) * env(t, .002, .035))
def seq(notes, gap, d, w=(1, .3, .12), r=(1, 2, 3)):
    t = T(d); y = np.zeros(int(SR * (gap * len(notes) + d)) + 1)
    for i, f in enumerate(notes):
        s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * k / d * 3) for a, k in zip(w, r)) * np.minimum(1, t / .002)
        j = int(SR * gap * i); y[j:j + len(s)] += s
    return fade(norm(y))
def kira(): return seq([2093, 2637, 3136, 4186], .045, .45)                       # キラーン
def rin(f=1046, d=2.6): return seq([f], 0, d, (1, .5, .25, .12), (1, 2.76, 5.4, 8.9))   # お鈴「チーン」
def moku(f=400): t = T(.3); return norm(sweep(t, f * 1.25, f, .01) * env(t, .001, .05) + .3 * np.sin(2 * np.pi * f * 2.4 * t) * env(t, .001, .02))   # 木魚
def hate(): t = T(.42); f = np.where(t < .16, 392, 392 * 2 ** (np.clip((t - .16) / .2, 0, 1) * 7 / 12)); return norm(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.where((t > .12) & (t < .16), 0, 1) * np.minimum(1, t / .005) * np.minimum(1, (.42 - t) / .05))   # 「あれ？」
def ayashi(): t = T(.9); f = 300 + 60 * np.sin(2 * np.pi * 7 * t) - 90 * t; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .05) * np.exp(-t / .35))   # 忍び：ドロロン
def gaan():   # ガーン（低い不協和音）
    t = T(1.4); return fade(norm(sum(np.tanh(2 * np.sin(2 * np.pi * f * t)) for f in (98, 103.8, 147, 155.6, 220)) * env(t, .004, .45) + 1.5 * np.pad(don(.3), (0, max(0, len(t) - len(don(.3)))))[:len(t)]))
def ira(): t = T(.28); return norm(sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (185, 196)) * env(t, .002, .12) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 28 * t))))   # イラッ
def chu(): a = pop_(900); b = seq([1319, 1760, 2217], .07, .3); y = np.zeros(int(SR * .1) + len(b)); y[:len(a)] += a; y[int(SR * .1):] += .8 * b; return norm(y)   # 投げキッス
def doku(): a = don(.09, 48); y = np.zeros(int(SR * .7)); y[:len(a)] += a; j = int(SR * .2); y[j:j + len(a)] += .6 * a[:len(y) - j]; return norm(y)   # 心臓
def rise(d): t = T(d); x = t / d; n = band(len(t), 200, 2500); return norm((np.sin(2 * np.pi * np.cumsum(70 + 170 * x ** 2) / SR) + .5 * n) * x ** 2 * np.minimum(1, (d - t) / .03))   # こみ上げる怒り
def boom(): t = T(1.1); d = don(.5, 45); y = np.zeros(max(len(t), len(d))); y[:len(d)] += d; return norm(np.tanh(2.2 * y))
def harp(): return seq([523, 659, 784, 988, 1175, 1568], .075, 1.6, (1, .25, .08))   # 穏やかな「ポロロン」
# ---- 編集：残す区間（元の動画の秒）。言葉の途中では切らない ----
KEEP = [(0, 3.35), (10.95, 12.6), (14.0, 16.2), (17.5, 18.7), (19.75, 21.3), (21.8, 24.65), (30.45, 34.5), (35.4, 49.2), (50.6, 52.9)]
def at(t):   # 元の動画の秒 → 完成版の秒
    p = 0
    for a, b in KEEP:
        if a <= t <= b: return p + t - a
        p += b - a
    raise ValueError(t)
CUT = sum(b - a for a, b in KEEP)
# 効果音は、言葉のない最後の沈黙だけ（言葉に重ねない）
EV = [(43.60, rin(), .26), (44.70, moku(), .32), (45.35, moku(), .32), (46.00, moku(), .32), (46.95, moku(300), .36),
      (50.70, doku(), .55), (51.50, doku(), .75), (52.41, boom(), .85)]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
parts = []; f = int(.01 * SR)
for a, b in KEEP:
    x = v[int(round(a * SR)):int(round(b * SR))].copy(); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]; parts.append(x)
voice = np.concatenate(parts); n = int((CUT + END) * SR); mix = np.zeros((n, 2)); mix[:len(voice)] = voice[:n]
for t, s, g in [(at(t), s, g) for t, s, g in EV] + [(CUT + .02, harp(), .38), (CUT + .9, rin(1568, 2.2), .16)]:
    i = int(t * SR); m = min(len(s), n - i); mix[i:i + m] += (s[:m] * g)[:, None]
i = int(CUT * SR); mix[i - f:i] *= np.linspace(1, .3, f)[:, None]
e = int(.25 * SR); mix[-e:] *= np.linspace(1, 0, e)[:, None]
a = np.abs(mix); mix = np.where(a > .8, np.sign(mix) * (.8 + .18 * np.tanh((a - .8) / .18)), mix)
mix.astype(np.float32).tofile('mix.f32'); print('長さ', round(CUT + END, 2), 'peak', np.abs(mix).max())
# ---- 映像：揺れ・寄り・ツッコミ文字（t0〜t2.png）----
btw = lambda a, b: f"between(t,{a:.3f},{b:.3f})"
shake = [(at(1.35), .25, 14), (at(32.33), .22, 16), (at(36.23), .22, 16), (at(42.23), .3, 24), (at(52.33), .45, 34)]
sx = '+'.join(f"{btw(a, a + d)}*{k}*sin(95*(t-{a:.3f}))*(1-(t-{a:.3f})/{d})" for a, d, k in shake)
sy = '+'.join(f"{btw(a, a + d)}*{k}*cos(71*(t-{a:.3f}))*(1-(t-{a:.3f})/{d})" for a, d, k in shake)
z0, z1 = at(43.7), at(52.3)
z = f"(1+.08*{btw(at(1.35), at(2.05))}+.14*clip((t-{z0:.3f})/{z1 - z0:.3f},0,1))"
sel = '+'.join(btw(a, b - .001) for a, b in KEEP)
g = f"[0:v]fps=30,select='{sel}',setpts=N/30/TB,setsar=1,format=yuv420p,scale=w='2*trunc(540*{z})':h='2*trunc(960*{z})':eval=frame[v];"
g += f"color=black:s=1080x1920:r=30:d={CUT:.3f}[k];[k][v]overlay=x='(W-w)/2+{sx}':y='(H-h)*.42+{sy}':eval=frame:shortest=1[p0];"
TXT = [(at(22.0), at(23.8)), (at(32.5), at(33.78)), (at(38.27), at(39.72))]
for i, (a, b) in enumerate(TXT): g += f"[p{i}][{i + 3}:v]overlay=0:1262:enable='{btw(a, b)}'[p{i + 1}];"
g += f"[p{len(TXT)}]format=yuv420p,setsar=1[m];[1:v]scale=1080:1920,setsar=1,fps=30,format=yuv420p[c];[m][c]concat=n=2:v=1:a=0[o]"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-loop', '1', '-framerate', '30', '-t', str(END), '-i', card, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', 'mix.f32',
    '-i', f'{DIR}/kire01_t0.png', '-i', f'{DIR}/kire01_t1.png', '-i', f'{DIR}/kire01_t2.png', '-filter_complex', g, '-map', '[o]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], check=True)
