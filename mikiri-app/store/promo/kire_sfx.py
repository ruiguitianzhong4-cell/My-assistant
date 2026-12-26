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
def fushigi():   # 冒頭の不思議な BGM（全音音階のチェレスタ＋ゆらゆらした音＋低いつまびき）。「大学生がこちら」の後の「ポロン」で終わる
    n = int(SR * 4.1); y = np.zeros(n)
    def put(t0, x, g): j = int(t0 * SR); m = min(len(x), n - j); y[j:j + m] += x[:m] * g
    note = lambda semi: 440 * 2 ** (semi / 12)
    def cel(f, d=.9): t = T(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .06) + .15 * np.sin(2 * np.pi * f * 2 * t)) * env(t, .002, .22)
    def pizz(f): t = T(.5); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t)) * env(t, .003, .11)
    for k, m in enumerate([7, 11, 15, 13, 9, 11, 17, 15, 11, 13, 19, 17, 13, 15, 9]): put(.05 + k * .213, cel(note(m)), .5)
    for k in range(8): put(.05 + k * .426, pizz(note([-24, -18][k % 2])), .8)
    t = T(3.4); f = note(3 + 4 * np.sin(2 * np.pi * t / 1.7)) * (1 + .012 * np.sin(2 * np.pi * 6 * t))
    put(0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .3) * np.minimum(1, (3.4 - t) / .1), .28)
    for k, m in enumerate([19, 13, 7]): put(3.45 + k * .07, cel(note(m), .5), .7)
    return norm(fade(y, .2))
# 効果音：言葉のないすき間だけに入れる（冒頭の BGM だけは言葉の下に小さく流す）。映像と長さは元のまま
EV = [
    (0, fushigi(), .15),
    (8.88, whoosh(.36), .16),                                    # 画面が戻る
    (13.20, dodon(), .5),                                        # ゲーム開始
    (29.50, ayashi(), .26),                                      # 忍が出てくる前
    (33.47, moku(), .26),                                        # 1回目の「あれ？」の後：木魚1回
    (34.45, chu(), .2),                                          # 投げキッスの後
    (38.35, moku(), .28), (38.90, moku(), .28),                  # 2回目の後：木魚2回
    (43.60, rin(), .28), (44.70, moku(), .32), (45.35, moku(), .32), (46.00, moku(), .32), (46.95, moku(300), .36),   # 負け：チーン＋木魚4回
    (47.60, rise(1.25), .22), (49.60, doku(), .45), (50.45, doku(), .55), (51.25, doku(), .7), (52.41, boom(), .8),
]
CUT = 53.2                                   # 最後のコマは切り替えの途中なので、ここで宣伝画像へ
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
n = int((CUT + END) * SR); mix = np.zeros((n, 2)); k = int(CUT * SR); mix[:k] = v[:k]
f = int(.03 * SR); mix[k - f:k] *= np.linspace(1, 0, f)[:, None]
for t, s, g in EV + [(CUT + .02, harp(), .38), (CUT + .9, rin(1568, 2.2), .16)]:
    i = int(t * SR); m = min(len(s), n - i); mix[i:i + m] += (s[:m] * g)[:, None]
e = int(.25 * SR); mix[-e:] *= np.linspace(1, 0, e)[:, None]
a = np.abs(mix); mix = np.where(a > .8, np.sign(mix) * (.8 + .18 * np.tanh((a - .8) / .18)), mix)
mix.astype(np.float32).tofile('mix.f32'); print('長さ', CUT + END, 'peak', np.abs(mix).max())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-loop', '1', '-framerate', '30', '-t', str(END), '-i', card, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', 'mix.f32',
    '-filter_complex', f"[0:v]trim=0:{CUT},setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p[a];[1:v]scale=1080:1920,setsar=1,fps=30,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0[o]",
    '-map', '[o]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], check=True)
