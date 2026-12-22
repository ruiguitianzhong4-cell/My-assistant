# 和風のリズミカルなBGM（太鼓・締太鼓・拍子木・三味線風）＋効果音。打つタイミングと強さを少しずつ揺らして機械っぽさを減らす
import json, numpy as np, wave
SR = 44100
rng = np.random.default_rng(7)
m = json.load(open('meta2.json')); N = m['n']; dur = N / 30
segs = dict((a, b / 30) for a, b in m['segs'])
END = segs['end']
L = int(SR * (dur + 0.3))
mus = np.zeros((2, L)); sfx = np.zeros((2, L))
def put(buf, sig, t, g=1.0, pan=0.0):
    i = int(max(0, t) * SR); j = min(L, i + len(sig))
    if j <= i: return
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[0, i:j] += sig[:j - i] * g * l; buf[1, i:j] += sig[:j - i] * g * r
def lp(x, a):  # かんたんな1次ローパス
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
T = lambda n: np.arange(n) / SR
# ---- 打楽器 ----
def odaiko(v=1.0):
    n = int(SR * 1.2); t = T(n); f = 62 * (1 + 0.9 * np.exp(-t * 18)) * rng.uniform(.97, 1.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .32)
    skin = lp(rng.standard_normal(n), .08) * np.exp(-t / .05) * 2.5
    return (body + skin * .5) * v
def shime(v=1.0):
    n = int(SR * .25); t = T(n); f = 380 * rng.uniform(.98, 1.02) * (1 + .3 * np.exp(-t * 60))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .045) + rng.standard_normal(n) * np.exp(-t / .008) * .5) * v
def hyoshigi(v=1.0):
    n = int(SR * .12); t = T(n)
    return (np.sin(2 * np.pi * 1850 * t) + .5 * np.sin(2 * np.pi * 2730 * t)) * np.exp(-t / .018) * v
def fuchi(v=1.0):   # 太鼓のふち（カッ）
    n = int(SR * .08); t = T(n)
    return (rng.standard_normal(n) * .6 + np.sin(2 * np.pi * 900 * t)) * np.exp(-t / .012) * v
# ---- 三味線風（はじいた弦：カープラス・ストロング法＋さわり） ----
def shamisen(freq, v=1.0, length=.9):
    n = int(SR * length); p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p) ; out = np.empty(n)
    for i in range(n):
        x = buf[i % p]; out[i] = x
        buf[i % p] = .996 * .5 * (x + buf[(i + 1) % p])
    out = np.tanh(out * 2.2) * .6                      # さわり（少し割れた音）
    t = T(n); out += np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t / .03) * .3   # はじいた瞬間のバチの音
    return out * np.minimum(1, t / .002) * v
# 都節音階（D: D Eb G A Bb）
NOTE = {'D3': 146.8, 'Eb3': 155.6, 'G3': 196.0, 'A3': 220.0, 'Bb3': 233.1, 'D4': 293.7, 'Eb4': 311.1, 'G4': 392.0, 'A4': 440.0, 'Bb4': 466.2, 'D5': 587.3, 'A2': 110.0, 'D2': 73.4}
RIFF_A = ['D4', None, 'D4', 'Eb4', 'G4', None, 'A4', 'G4',  'Eb4', None, 'D4', None, 'A3', 'Bb3', 'D4', None,
          'D4', None, 'D4', 'Eb4', 'G4', 'A4', 'Bb4', 'A4',  'G4', None, 'Eb4', 'D4', 'Eb4', None, 'D4', None]
RIFF_B = ['D3', 'D3', None, 'D3', 'Eb3', None, 'D3', None,  'A2', None, 'D3', 'D3', 'G3', 'A3', 'G3', 'Eb3']
RIFF_C = ['A4', None, 'G4', None, 'Eb4', None, 'D4', None,  'Eb4', None, 'G4', 'A4', 'D5', None, None, None]
BPM = 120; B = 60 / BPM; E = B / 2; S = B / 4
def hum(t): return t + rng.normal(0, .006)
def vel(v): return v * rng.uniform(.82, 1.08)
MISS = [e[1] for e in m['ev'] if e[0] == 'miss'][0]
BACK = [e[1] for e in m['ev'] if e[0] == 'hit' and e[1] > MISS][0]
snap = lambda t: 2.0 + round((t - 2.0) / 2.0) * 2.0      # 小節の頭にそろえる
TS, TE = snap(MISS - 2.0), snap(BACK - 1.0)
BOSS, STG, SHOP = snap(segs['boss']), snap(segs['stages']), snap(segs['shop'])
def section(t):
    if t < 2.0: return 'intro'
    if t < TS: return 'A'
    if t < TE: return 'tense'
    if t < BOSS: return 'A'
    if t < STG: return 'boss'
    if t < SHOP: return 'A2'
    if t < END - .01: return 'light'
    return 'end'
# イントロ：大太鼓ひとつ＋締太鼓のロール
put(mus, odaiko(1.3), 0.02, .9)
for k in range(16):
    tt = 1.0 + k * (1.0 / 16); put(mus, shime(.25 + .75 * k / 15), hum(tt), .45, -.3)
# 16分音符のグリッドで組み立てる
k = 0
while True:
    t = 2.0 + k * S
    if t >= END: break
    sec = section(t); pos = k % 16; bar = k // 16
    if sec in ('A', 'A2', 'boss'):
        # 大太鼓：ドン・・ドン（裏拍に入れてはねる）
        od = {0: 1, 6: .7, 8: .9, 11: .6} if sec != 'boss' else {0: 1.1, 3: .6, 6: .8, 8: 1.0, 10: .6, 14: .7}
        if pos in od: put(mus, odaiko(vel(od[pos])), hum(t), .8)
        # 締太鼓：テンツク（強弱つき）
        sh = [1, 0, .5, .7, 1, 0, .5, 0, 1, .4, .5, .7, 1, 0, .6, .5] if sec != 'A2' else [1, .5, .6, .7] * 4
        if sh[pos]: put(mus, shime(vel(sh[pos])), hum(t), .32, -.35)
        if pos in (4, 12): put(mus, hyoshigi(vel(1)), hum(t), .28, .4)
        if pos == 15 and bar % 4 == 3: put(mus, fuchi(vel(.9)), hum(t), .35, .2)
        # 三味線
        if sec == 'boss':
            n = RIFF_B[pos]
            if n: put(mus, shamisen(NOTE[n], vel(1), .7), hum(t), .42, .25)
        else:
            riff = RIFF_A if sec == 'A' else RIFF_C + RIFF_A[16:]
            n = riff[(bar % 2) * 16 + pos] if pos % 2 == 0 or sec == 'A2' else None
            if n: put(mus, shamisen(NOTE[n], vel(1), .9), hum(t), .36, .25)
    elif sec == 'tense':
        if pos in (0, 3): put(mus, odaiko(vel(.75 if pos == 0 else .5)), hum(t), .8)          # 心臓の音
        if pos in (8,): put(mus, shime(vel(.5)), hum(t), .3, -.35)
        if pos == 0 and bar % 2 == 0: put(mus, shamisen(NOTE['D3'], .8, 1.6), hum(t), .35, .25)
        if t >= TE - 1.0: put(mus, shime(.3 + .7 * (t - (TE - 1.0))), hum(t), .35, -.35)                 # 戻る前のロール
    elif sec == 'light':
        if pos in (0, 8): put(mus, odaiko(vel(.5)), hum(t), .6)
        if pos in (4, 12): put(mus, hyoshigi(vel(.9)), hum(t), .25, .4)
        n = RIFF_C[pos] if pos % 2 == 0 else None
        if n: put(mus, shamisen(NOTE[n], vel(.9), 1.0), hum(t), .34, .25)
        if t >= END - 1.0: put(mus, shime(.4 + .6 * (t - (END - 1.0))), hum(t), .35, -.35)
    k += 1
# 締め：大太鼓と三味線のじゃらん
put(mus, odaiko(1.4), END, 1.0)
for i, n in enumerate(['D3', 'A3', 'D4', 'G4']): put(mus, shamisen(NOTE[n], .9, 2.5), END + i * .018, .32, .25)
put(mus, fuchi(1), END + .5, .3); put(mus, odaiko(.9), END + .5, .7)
for i, n in enumerate(['A3', 'D4']): put(mus, shamisen(NOTE[n], .7, 3.0), END + 2.2 + i * .03, .26, .25)
put(mus, odaiko(.6), END + 2.2, .5)
# ---- 効果音（「キン」は控えめ・高すぎない音に） ----
def clang(perfect):
    n = int(SR * .5); t = T(n); s = np.zeros(n)
    for f, a, d in [(980, 1, .16), (1450, .6, .11), (2210, .35, .07)]:
        s += a * np.sin(2 * np.pi * f * (1.05 if perfect else 1) * t) * np.exp(-t / d)
    s += lp(rng.standard_normal(n), .35) * np.exp(-t / .012) * .8
    return s / 2.2
def swish():
    n = int(SR * .3); t = T(n); x = lp(rng.standard_normal(n), .25)
    return x * np.sin(np.pi * t / .3) ** 2 * 1.4
def thud():
    n = int(SR * .5); t = T(n); f = 120 * np.exp(-t * 7) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .12) + lp(rng.standard_normal(n), .2) * np.exp(-t / .03)
bank = {k: np.array(v) for k, v in json.load(open('sfxbank.json')).items()}
BOOST = {'glint': 3.0, 'fake': 3.0, 'feint': 3.0, 'swish': 2.5, 'down': 1.2, 'hit': 1.3, 'clang': 1.0}
for e in m['ev']:
    if e[0] != 'sfx' or e[2] == 'ui' or e[1] >= END: continue
    put(sfx, bank[json.dumps([e[2], e[3]], separators=(',', ':'))], e[1], .82 * BOOST.get(e[2], 1))
# ---- 響き（短い残響）と仕上げ ----
irn = int(SR * .9); ir = rng.standard_normal(irn) * np.exp(-T(irn) / .25); ir[0] = 0
def reverb(x): return np.convolve(x, ir)[:len(x)] * .012
for c in range(2):
    wet = reverb(lp(mus[c], .5) if c == 0 else mus[c]); mus[c] += wet
fade = np.ones(L); fe = int(SR * (dur - .6)); fade[fe:] = np.linspace(1, 0, L - fe)
mus *= .72 / np.abs(mus).max()          # BGM は前より少し小さく
mix = (mus + sfx) * fade
mix = np.tanh(mix * 1.3) / np.tanh(1.3) * .95
w = wave.open('mix3.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix.T * 32767).astype('<i2').tobytes()); w.close()
print('ok', dur)
