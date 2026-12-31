#!/usr/bin/env python3
"""琥珀狩りの曲を作る道具。曲はすべてこのゲームのためのオリジナル。
使い方: apt install fluidsynth fluid-soundfont-gm ffmpeg / pip install mido numpy scipy / python3 make.py [camp horn bird fin win lose]
楽器ごとに FluidR3 GM（MIT、FluidR3-LICENSE.txt）で鳴らし、位置・大きさ・響きを付けて重ね、mp3 にする。
くり返す曲は、終わりの余韻を頭に重ねて輪にしてから切り出すので、継ぎ目なく回る（game 側は LOOP_AT 秒から曲の長さぶんを回す）。
楽譜: "D4:3 A4:1 r:2 F4+A4:2"（音名:長さ。長さは8分音符の数）。"""
import sys, os, subprocess, tempfile, random, re
from concurrent.futures import ThreadPoolExecutor
import numpy as np, mido
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt
SR, SF, LEAD, PRE = 44100, '/usr/share/sounds/sf2/FluidR3_GM.sf2', .4, .2  # LEAD=ファイルの頭に足す予備、PRE=演奏の前の余白（秒）
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def note(s):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', s); return N[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)
CH = {'': (0, 4, 7), 'm': (0, 3, 7), 'dim': (0, 3, 6)}
def chord(c, lo):  # 和音の音を lo から上へ順に
    m = re.fullmatch(r'([A-G][#b]?)(m|dim|)', c); r = note(m[1] + '0') % 12; pcs = {(r + i) % 12 for i in CH[m[2]]}; return [p for p in range(lo, lo + 40) if p % 12 in pcs], r

class Part:  # 1つの楽器。events: (始まり[8分], 長さ[8分], 音, 強さ)
    def __init__(s, prog, gain=1, pan=0, wet=.3, drum=False, loose=.006, attack=0, hp=0): s.prog, s.gain, s.pan, s.wet, s.drum, s.loose, s.attack, s.hp, s.ev = prog, gain, pan, wet, drum, loose, attack, hp, []
    def add(s, t, d, p, v): s.ev.append((t, d, p, int(max(1, min(127, v)))))
    def mel(s, bar0, text, bl, v=90, tr=0, leg=.97, shape=True):
        t = bar0 * bl
        for tok in text.split():
            if tok == '|': continue
            n, d = tok.split(':'); d = float(d)
            if n != 'r':
                acc = 8 if t % bl == 0 else 3 if t % (bl / 2) == 0 else -3
                for x in n.split('+'): s.add(t, d * leg, note(x) + tr, v + (acc if shape else 0))
            t += d
        assert abs((t - bar0 * bl) % bl) < 1e-6, (text, t - bar0 * bl)
        return s

def render(part, spb):  # spb=8分音符の秒数
    rnd = random.Random(part.prog * 7 + int(part.pan * 50)); mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); ch = 9 if part.drum else 0
    tr.append(mido.Message('program_change', channel=ch, program=part.prog)); ms = []
    for t, d, p, v in part.ev:
        a = max(0, t * spb + rnd.gauss(0, part.loose) - part.attack + PRE); vv = max(1, min(127, v + rnd.randint(-5, 5))); ms += [(a, 1, p, vv), (a + max(.05, d * spb), 0, p, 0)]
    ms.sort(key=lambda m: (m[0], m[1])); last = 0
    for a, on, p, v in ms:
        tk = round(a * 960); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=max(0, tk - last))); last = max(last, tk)
    with tempfile.TemporaryDirectory() as d:
        mid.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.5', '-R', '0', '-C', '0', '-r', str(SR), '-F', d + '/a.wav', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = wavfile.read(d + '/a.wav')[1].astype(np.float32) / 32768
    x = x.mean(1)
    if part.hp: x = sosfilt(butter(2, part.hp, 'highpass', fs=SR, output='sos'), x).astype(np.float32)
    return x
def hall(sec=2.3):  # ホールの響き
    r = np.random.default_rng(3); n = int(sec * SR); t = np.arange(n) / SR; o = []
    for c in range(2):
        x = r.standard_normal(n) * np.exp(-t * 2.9); x[:int(.018 * SR)] = 0
        lo = sosfilt(butter(2, 2600, 'lowpass', fs=SR, output='sos'), x); y = .75 * lo + .25 * x * np.exp(-t * 5); y = sosfilt(butter(2, 160, 'highpass', fs=SR, output='sos'), y); o.append(y / np.sqrt((y ** 2).sum()))
    return np.stack(o, 1).astype(np.float32)
HALL = hall()
def mix(parts, spb, length):  # 頭に PRE 秒の余白が付く
    n = int((PRE + length) * SR); dry = np.zeros((n, 2), np.float32); send = np.zeros((n, 2), np.float32)
    with ThreadPoolExecutor(4) as ex: xs = list(ex.map(lambda p: render(p, spb), parts))
    for p, x in zip(parts, xs):
        x = x[:n]; a = (p.pan + 1) * np.pi / 4; st = np.stack([x * np.cos(a), x * np.sin(a)], 1) * p.gain; dry[:len(x)] += st; send[:len(x)] += st * p.wet
    return dry + np.stack([fftconvolve(send[:, c], HALL[:, c])[:n] for c in (0, 1)], 1)
def save(name, x, k, br='112k'):
    x = np.tanh(x * k * .95) / .95; wav = f'/tmp/{name}.wav'; wavfile.write(wav, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', br, os.path.join(OUT, name + '.mp3')], check=True); print(name, round(len(x) / SR, 2), '秒', '最大', round(float(np.abs(x).max()), 2), '平均dB', round(20 * np.log10(np.sqrt((x ** 2).mean())), 1))
OUT = os.path.dirname(os.path.abspath(__file__))
FL, PIC, OB, CL, BN, HN, TP, TB, TU, STR, TREM, PZ, HP, TIM, CHO, VN, VC, CB, TAI, GLK = 73, 72, 68, 71, 70, 60, 56, 57, 58, 48, 44, 45, 46, 47, 52, 40, 42, 43, 116, 9

def orchestra():
    P = Part
    return dict(hn=P(HN, 1.25, -.3, .45, attack=.03), hn2=P(HN, .95, -.4, .45, attack=.03), tp=P(TP, 1.15, .25, .35, attack=.01), tb=P(TB, .62, .4, .35, attack=.02), tu=P(TU, .8, .3, .3, attack=.02),
        fl=P(FL, .8, -.1, .4, attack=.02), pic=P(PIC, .42, -.05, .4), ob=P(OB, .7, .08, .4, attack=.01), cl=P(CL, .8, .15, .4, attack=.01), bn=P(BN, .8, .2, .35, attack=.01),
        v1=P(STR, 1.35, -.45, .4, attack=.05), v2=P(STR, .6, -.2, .4, attack=.04), va=P(STR, .75, .2, .35, attack=.02), vs=P(VN, .6, -.4, .4, attack=.03), vc=P(VC, .8, .4, .3, attack=.02), cb=P(CB, .95, .5, .25, attack=.02), pz=P(PZ, .9, .3, .35), hp=P(HP, .9, -.5, .45),
        tr=P(TREM, .6, .1, .45, attack=.05), cho=P(CHO, .75, 0, .6, attack=.06), tim=P(TIM, 1.8, .1, .4), tai=P(TAI, .85, 0, .35), tai2=P(TAI, .65, -.3, .35), per=P(48, 1.7, 0, .35, drum=True), cym=P(48, 1.5, .1, .4, drum=True), glk=P(GLK, .35, -.3, .5))

def song_horn():  # コハクヅノ：ニ短調、4分の4。ホルンの主題が正面からぶつかる
    bl, bpm = 8, 126; spb = 60 / bpm / 2
    C = 'Dm Dm Bb C Dm Gm Bb A | Dm F Bb C Gm Dm Eb A | Bb F C Dm Bb F Gm A | Dm Eb Dm Eb Gm Bb A A'.replace('|', '').split()
    A1 = 'D4:3 F4:1 A4:4 | G4:2 F4:2 E4:1 F4:1 D4:2 | Bb4:3 A4:1 G4:2 F4:2 | E4:3 F4:1 G4:4 | A4:3 D5:1 D5:4 | C5:2 Bb4:2 A4:1 Bb4:1 G4:2 | F4:2 G4:2 Bb4:2 D5:2 | C#5:6 A4:2'
    A2 = 'D5:3 C5:1 A4:4 | C5:2 A4:2 F4:2 A4:2 | Bb4:3 C5:1 D5:4 | E5:3 D5:1 C5:4 | D5:2 Bb4:2 G4:2 Bb4:2 | A4:3 F4:1 D4:4 | Eb5:3 D5:1 Bb4:2 G4:2 | A4:2 C#5:2 E5:4'
    B = 'D5:6 F5:2 | C5:6 A4:2 | G4:2 C5:2 E5:4 | F5:4 D5:4 | F5:6 G5:2 | A5:6 F5:2 | G5:3 F5:1 D5:2 Bb4:2 | C#5:4 E5:4'
    Bc = 'Bb3:4 D4:4 | A3:4 C4:4 | E4:4 G4:4 | A4:4 F4:4 | D4:4 F4:4 | F4:4 C5:4 | Bb4:4 G4:4 | A4:4 G4:4'  # ホルンの対旋律
    a, b, c = orchestra(), orchestra(), orchestra()
    a['hn'].mel(0, A1, bl, 104); a['hn2'].mel(0, A1, bl, 92); a['tb'].mel(0, A1, bl, 74, -12)
    a['tp'].mel(8, A2, bl, 96); a['hn'].mel(8, A2, bl, 92, -12)
    a['v1'].mel(16, B, bl, 100); a['vs'].mel(16, B, bl, 92); a['fl'].mel(16, B, bl, 84, 12); a['hn'].mel(16, Bc, bl, 70); a['ob'].mel(16, B, bl, 70)
    for bar, ch in enumerate(C):
        t = bar * bl; sec = bar // 8; up, r = chord(ch, 50); lo = 36 + (r if r < 8 else r - 12); lo = lo if lo >= 33 else lo + 12
        # 弦のきざみ：3+3+2 のアクセント
        pat = [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 1, 0] if sec != 2 else [0, 1, 2, 1] * 4
        for i, x in enumerate(pat):
            ac = i in (0, 6, 12); a['va'].add(t + i / 2, .42, up[x], 96 if ac else 68); a['vc'].add(t + i / 2, .4, up[x] - 12, 98 if ac else 70)
        for h, d in ((0, 2.7), (3, 2.7), (6, 1.8)) if sec != 2 else ((0, 7.6),): a['cb'].add(t + h, d, lo, 96); a['bn'].add(t + h, d * .8, lo + 12, 74); a['tu'].add(t + h, d * .8, lo, 70 if sec != 2 else 56)
        if sec == 2:
            for i, x in enumerate([0, 2, 3, 4, 5, 4, 3, 2]): a['hp'].add(t + i, 1.6, chord(ch, 53)[0][x], 74)
            for p in chord(ch, 55)[0][:3]: a['v2'].add(t, 7.8, p, 66)
        if sec == 1:  # 木管のかけ上がり（小節の後ろ半分）
            sc = [p for p in range(69, 95) if p % 12 in {2, 4, 5, 7, 9, 10, 1 if ch == 'A' else 0}]; k = bar % 3
            for i in range(8): a['fl'].add(t + 4 + i / 2, .45, sc[k + i], 70 + i * 4); a['cl'].add(t + 4 + i / 2, .45, sc[k + i] - 12, 72 + i * 4)
        if sec == 3:  # 金管の打ち込みと木管の返し
            for h in (0, 3, 6):
                for p, q in zip(chord(ch, 57)[0][:3], ('hn', 'hn2', 'tp')): a[q].add(t + h, .8, p, 108)
                a['tb'].add(t + h, .8, lo + 12, 104); a['tb'].add(t + h, .8, up[1], 98)
            top = chord(ch, 74)[0]
            for i, x in enumerate([3, 2, 1, 2, 1, 0]): a['ob'].add(t + 1 + i * .5, .45, top[x], 82); a['fl'].add(t + 1 + i * .5, .45, top[x] + 12 if top[x] < 82 else top[x], 86); a['cl'].add(t + 4 + i / 3, .32, top[x] - 12, 80)
        root = lo + 12 if lo < 40 else lo
        for h, v in ((0, 108), (3, 84), (6, 92)): a['tim'].add(t + h, 1.5, root if root < 54 else root - 12, v - (18 if sec == 2 else 0))
        for i, v in enumerate([112, 0, 0, 78, 0, 0, 96, 0, 108, 0, 74, 0, 98, 0, 80, 88]):
            if v and (sec != 2 or i in (0, 8, 12)): a['tai'].add(t + i / 2, 1, 45 if v > 100 else 50, v)
        # 怒りの重ね：金管のロングトーン、合唱、速い太鼓、小太鼓
        for p in chord(ch, 62)[0][:3]: b['cho'].add(t, 7.9, p, 92); b['cho'].add(t, 7.9, p + 12, 70)
        for h, d in ((0, 2.4), (3, 2.4), (6, 1.7)): b['tb'].add(t + h, d, lo + 12, 110); b['tb'].add(t + h, d, lo + 19 if ch != 'Eb' else lo + 19, 102); b['tu'].add(t + h, d, lo, 104)
        for h in (0, 1.5, 3, 4.5, 6, 7): 
            for p in chord(ch, 62)[0][:2]: b['tp'].add(t + h, .45, p, 104 if h in (0, 3, 6) else 84)
        for i in range(16): b['tai2'].add(t + i / 2, .6, 57 if i % 4 else 52, 100 if i % 4 == 0 else 62 + (i % 2 == 0) * 14); b['per'].add(t + i / 2, .3, 38, 78 if i in (0, 6, 12) else 34 + (i % 2) * 8)
        if bar % 4 == 0: b['cym'].add(t, 7, 49, 104)
        if bar % 8 == 7:
            for i in range(16): b['per'].add(t + 4 + i / 4, .2, 38, 44 + i * 5); b['tim'].add(t + 4 + i / 4, .3, root if root < 54 else root - 12, 60 + i * 4)
        # 静かなとき：弦のふるえ、低い木管のつぶやき
        for p in chord(ch, 50)[0][:3]: c['tr'].add(t, 7.9, p, 56)
        c['cb'].add(t, 7.6, lo, 66)
        if bar % 2 == 0: c['tim'].add(t, 3, root if root < 54 else root - 12, 52); c['tim'].add(t + 6.5, 1, root if root < 54 else root - 12, 40)
        if bar % 4 == 3: c['hp'].add(t + 2, 3, up[1] + 12, 50); c['hp'].add(t + 4, 3, up[2] + 12, 46)
    b['pic'].mel(0, A1, bl, 88, 24); b['tp'].mel(16, B, bl, 98); b['hn'].mel(24, 'D4:4 F4:4 | Eb4:4 G4:4 | A4:4 F4:4 | G4:4 Bb4:4 | D5:4 Bb4:4 | D5:4 F5:4 | E5:8 | C#5:4 E5:4', bl, 110)
    c['cl'].mel(0, 'r:4 D4:2 F4:2 | A4:6 r:2 | r:8 | r:8 | r:4 D4:2 A4:2 | Bb4:4 G4:2 r:2 | r:8 | r:8', bl, 64); c['bn'].mel(8, 'r:4 A2:2 C3:2 | F3:6 r:2 | r:8 | r:8 | Bb2:3 A2:1 G2:4 | A2:6 r:2 | r:8 | r:8', bl, 70)
    c['ob'].mel(16, 'F4:3 G4:1 D4:4 | C4:6 r:2 | r:8 | r:8 | F4:3 G4:1 D5:4 | C5:6 r:2 | r:8 | r:8', bl, 58); c['hn'].mel(24, 'r:8 | r:8 | D4:3 F4:1 A4:4 | G4:6 r:2 | r:8 | r:8 | E4:6 r:2 | r:8', bl, 56)
    return spb, len(C) * bl, dict(calm=c, main=a, rage=b)

def song_bird():  # ルリハネ：ホ短調、8分の12。木管が飛び回り、金管が追う
    bl = 12; spb = 60 / 134 / 3
    C = 'Em Em C D Em Am C B | Em G D A C G Am B | C D Em Em C D G B | Am Em C D Am Em B B'.replace('|', '').split()
    A1 = 'E5:3 B5:3 A5:1 G5:1 F#5:1 G5:3 | F#5:2 E5:1 D5:3 E5:6 | G5:3 E5:3 C6:3 B5:3 | A5:2 G5:1 F#5:3 D5:6 | E5:3 B5:3 E6:3 D6:3 | C6:2 B5:1 A5:3 E5:3 A5:3 | G5:3 C6:3 E6:3 D6:1 C6:1 A5:1 | B5:6 D#5:3 F#5:3'
    A2 = 'B4:6 E5:6 | D5:6 B4:6 | A4:3 D5:3 F#5:6 | E5:6 C#5:3 E5:3 | G5:6 E5:3 C5:3 | D5:6 B4:6 | C5:3 D5:3 E5:6 | D#5:6 F#5:6'
    B = 'G5:9 E5:3 | F#5:9 A5:3 | B5:6 G5:3 E5:3 | E5:12 | E5:3 G5:3 C6:6 | D6:6 A5:3 F#5:3 | G5:6 B5:6 | D#5:6 F#5:6'
    Bc = 'E4:6 C4:6 | D4:6 F#4:6 | G4:6 B4:6 | B4:3 A4:3 G4:6 | G4:6 E4:6 | F#4:6 A4:6 | B4:6 D5:6 | B4:6 A4:6'
    D = 'E5:2 C5:1 A4:3 r:6 | G5:2 E5:1 B4:3 r:6 | G5:2 E5:1 C5:3 r:6 | A5:2 F#5:1 D5:3 r:6 | C6:2 A5:1 E5:3 r:6 | B5:2 G5:1 E5:3 r:6 | F#5:3 D#5:3 B4:3 D#5:3 | F#5:3 A5:3 B5:6'
    a, b, c = orchestra(), orchestra(), orchestra()
    a['fl'].mel(0, A1, bl, 98); a['fl'].gain = 1.05; a['ob'].mel(0, A1, bl, 82, -12); a['cl'].mel(0, A1, bl, 72, -12)
    a['hn'].mel(8, A2, bl, 104, -12); a['tp'].mel(8, A2, bl, 98)
    a['v1'].mel(16, B, bl, 102); a['vs'].mel(16, B, bl, 92); a['hn'].mel(16, Bc, bl, 70); a['fl'].mel(16, B, bl, 74, 12)
    a['ob'].mel(24, D, bl, 92); a['cl'].mel(24, D, bl, 84); a['fl'].mel(24, D, bl, 84, 12)
    for bar, ch in enumerate(C):
        t = bar * bl; sec = bar // 8; up, r = chord(ch, 52); lo = 36 + (r if r < 8 else r - 12); lo = lo if lo >= 33 else lo + 12
        arp = [0, 1, 2, 3, 2, 1, 0, 2, 3, 4, 3, 2] if sec != 3 else [0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5]
        for i, x in enumerate(arp): a['pz'].add(t + i, .8, up[x], 92 if i % 3 == 0 else 66); a['va'].add(t + i, .7, up[x % 3], 84 if i % 3 == 0 else 58)
        for h in (0, 3, 6, 9): a['vc'].add(t + h, 2.2, lo + 12, 88 if h in (0, 6) else 72)
        a['cb'].add(t, 5.4, lo, 94); a['cb'].add(t + 6, 5.4, lo if bar % 2 else lo + 7 if ch not in ('B',) else lo, 84); a['bn'].add(t, 5, lo + 12, 72); a['bn'].add(t + 6, 5, lo + 19, 66)
        if sec == 1:  # 木管の羽ばたき
            sc = [p for p in range(71, 98) if p % 12 in {4, 6, 7, 9, 11, 0 if ch != 'A' else 1, 2 if ch != 'B' else 3}]; run = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 4, 5] if bar % 2 else [6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7]
            for i, x in enumerate(run): a['fl'].add(t + 6 + i / 2, .45, sc[x], 74 + i * 2); a['cl'].add(t + 6 + i / 2, .45, sc[x] - 12, 72 + i * 2)
        if sec == 3 and bar < 30:  # 金管の応答（後ろ半分）
            for h, d in ((6, 2), (8, 1), (9, 2.6)):
                for p, q in zip(chord(ch, 59)[0][:3], ('tp', 'hn', 'hn2')): a[q].add(t + h, d * .8, p, 106)
                a['tb'].add(t + h, d * .8, lo + 12, 100)
        if sec in (0, 2):
            for p in chord(ch, 57)[0][:3]: a['v2'].add(t, 11.8, p, 58)
        root = lo + 12 if lo < 40 else lo; root = root if root < 54 else root - 12
        for h, v in ((0, 104), (6, 88), (11, 70)): a['tim'].add(t + h, 1.5, root, v)
        for h, v in ((0, 106), (3, 66), (5, 60), (6, 96), (9, 78), (11, 70)): a['tai'].add(t + h, 1, 47 if v > 90 else 54, v)
        for p in chord(ch, 64)[0][:3]: b['cho'].add(t, 11.8, p, 92)
        for h, d in ((0, 2.4), (3, 1.6), (6, 2.4), (9, 1.6)): b['tb'].add(t + h, d, lo + 12, 106 if h in (0, 6) else 90); b['tu'].add(t + h, d, lo, 98)
        for h in (0, 2, 3, 5, 6, 8, 9, 11):
            for p in chord(ch, 62)[0][:2]: b['tp'].add(t + h, .6, p, 104 if h % 3 == 0 else 80)
        for i in range(24): b['tai2'].add(t + i / 2, .5, 52 if i % 6 == 0 else 59, 100 if i % 6 == 0 else 58 + (i % 2 == 0) * 12)
        for i in range(12): b['per'].add(t + i, .3, 38, 78 if i % 6 == 0 else 36 + (i % 3 == 0) * 16)
        if bar % 4 == 0: b['cym'].add(t, 9, 49, 104)
        if bar % 8 == 7:
            for i in range(18): b['per'].add(t + 6 + i / 3, .2, 38, 42 + i * 4); b['tim'].add(t + 6 + i / 3, .3, root, 60 + i * 3)
        for p in chord(ch, 55)[0][:3]: c['tr'].add(t, 11.8, p, 54)
        c['cb'].add(t, 11, lo, 62)
        if bar % 2 == 0:
            for i, x in enumerate([2, 3, 4, 5]): c['hp'].add(t + 6 + i, 3, up[x], 56)
        if bar % 4 == 1: c['glk'].add(t + 3, 3, chord(ch, 80)[0][1], 50)
    b['pic'].mel(0, A1, bl, 90, 12); b['tp'].mel(16, B, bl, 100, -12); b['hn'].mel(0, 'E4:6 G4:6 | B4:12 | C5:6 G4:6 | A4:12 | B4:6 G4:6 | A4:6 C5:6 | E5:6 C5:6 | D#5:12', bl, 106); b['hn'].mel(24, 'C5:12 | B4:12 | E5:12 | D5:12 | E5:12 | G5:12 | F#5:12 | D#5:6 F#5:6', bl, 108, -12)
    c['fl'].mel(0, 'r:6 E5:3 B5:3 | A5:2 G5:1 F#5:9 | r:12 | r:12 | r:6 E5:3 G5:3 | A5:2 B5:1 E5:9 | r:12 | r:12', bl, 62); c['cl'].mel(8, 'B4:3 E5:3 D5:6 | B4:12 | r:12 | r:12 | G4:3 C5:3 E5:6 | D5:12 | r:12 | r:12', bl, 60); c['ob'].mel(16, 'r:12 | r:12 | B4:3 G4:3 E4:6 | E4:12 | r:12 | r:12 | D5:3 B4:3 G4:6 | F#4:12', bl, 56); c['fl'].mel(24, 'E5:3 C5:3 A4:6 | B4:12 | r:12 | r:12 | C6:3 A5:3 E5:6 | G5:12 | r:12 | r:12', bl, 58)
    return spb, len(C) * bl, dict(calm=c, main=a, rage=b)

def song_fin():  # ヒスイビレ：ハ短調、4分の5。低い木管が忍び寄り、金管が泥から躍り出る
    bl = 10; spb = 60 / 150 / 2
    C = 'Cm Cm Ab G Cm Fm Db G | Cm Eb Fm G Ab Fm Db G | Ab Bb Cm Cm Fm Db G G | Cm Cm Db Cm Fm Ab G G'.replace('|', '').split()
    A1 = 'C3:3 Eb3:3 D3:2 C3:2 | G3:6 F#3:2 G3:2 | Ab3:3 G3:3 F3:2 Eb3:2 | D3:6 B2:4 | C3:3 Eb3:3 G3:2 C4:2 | C4:3 Ab3:3 F3:4 | F3:3 Ab3:3 Db4:4 | D4:3 B3:3 G3:4'
    A2 = 'G4:6 C5:4 | Bb4:6 G4:4 | Ab4:3 C5:3 F5:4 | D5:6 B4:4 | C5:3 Eb5:3 D5:2 C5:2 | C5:6 Ab4:4 | F5:3 Db5:3 Ab4:4 | G4:4 B4:3 D5:3'
    B = 'Eb5:6 C5:4 | D5:6 F5:4 | Eb5:3 G5:3 C6:4 | G5:10 | Ab5:6 F5:4 | Ab5:3 F5:3 Db5:4 | D5:6 G5:4 | B5:6 D5:4'
    Bc = 'Ab3:6 C4:4 | Bb3:6 D4:4 | C4:6 Eb4:4 | Eb4:6 C4:4 | C4:6 F4:4 | Db4:6 F4:4 | D4:6 B3:4 | G4:6 D4:4'
    E = 'C3:3 Eb3:3 D3:2 C3:2 | G3:6 Eb3:4 | F3:3 Ab3:3 Db4:4 | C4:3 G3:3 Eb3:4 | C4:3 Ab3:3 F3:4 | Eb4:3 C4:3 Ab3:4 | B3:3 D4:3 F4:4 | G3:4 B3:3 D4:3'
    a, b, c = orchestra(), orchestra(), orchestra()
    a['bn'].mel(0, A1, bl, 108); a['bn'].gain = 1.9; a['cl'].mel(0, A1, bl, 96, 12); a['cl'].gain = 1.2; a['vc'].mel(0, A1, bl, 92); a['hn2'].mel(4, 'C4:10 | C4:10 | Db4:10 | B3:10', bl, 78)
    a['tp'].mel(8, A2, bl, 98); a['hn'].mel(8, A2, bl, 100, -12)
    a['v1'].mel(16, B, bl, 102); a['vs'].mel(16, B, bl, 92); a['fl'].mel(16, B, bl, 78, 12); a['hn'].mel(16, Bc, bl, 74)
    a['tb'].mel(24, E, bl, 112); a['tb'].gain = 1.0; a['hn'].mel(24, E, bl, 100, 12)
    ACC = (0, 3, 6, 8)
    for bar, ch in enumerate(C):
        t = bar * bl; sec = bar // 8; up, r = chord(ch, 48); lo = 36 + (r if r < 8 else r - 12); lo = lo if lo >= 33 else lo + 12; root = lo + 12 if lo < 40 else lo; root = root if root < 54 else root - 12
        for i in range(10): x = [0, 1, 2, 0, 1, 2, 0, 3, 0, 2][i]; a['va'].add(t + i, .55, up[x] + (12 if up[x] < 50 else 0), 98 if i in ACC else 62); a['pz'].add(t + i, .7, up[x], 88 if i in ACC else 56)
        for h, d in ((0, 2.7), (3, 2.7), (6, 1.8), (8, 1.8)):
            a['cb'].add(t + h, d, lo, 98 if h == 0 else 84); a['tu'].add(t + h, d * .8, lo, 72)
            if sec: a['vc'].add(t + h, d, lo + 12, 86)
        if sec == 1 and bar % 2:  # 木管の泡立ち
            sc = [p for p in range(67, 93) if p % 12 in {0, 2 if ch != 'Db' else 1, 3 if ch != 'G' else 2, 5, 7, 8, 10 if ch != 'G' else 11}]
            for i, x in enumerate([0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5]): a['fl'].add(t + 4 + i / 2, .45, sc[x + 2], 74 + i * 2); a['ob'].add(t + 4 + i / 2, .45, sc[x], 66 + i * 2)
        if sec == 2:
            for i, x in enumerate([0, 1, 2, 3, 4, 5, 4, 3, 2, 1]): a['hp'].add(t + i, 1.8, chord(ch, 53)[0][x], 72)
            for p in chord(ch, 55)[0][:3]: a['v2'].add(t, 9.8, p, 64)
        if sec == 3:
            for h in ACC:
                for p in chord(ch, 62)[0][:3]: a['tp'].add(t + h, .7, p, 98)
            for i in range(6): a['fl'].add(t + 4 + i, .8, chord(ch, 79)[0][[2, 1, 0, 1, 2, 3][i]], 82); a['cl'].add(t + 4 + i, .8, chord(ch, 67)[0][[2, 1, 0, 1, 2, 3][i]], 80)
        for h, v in ((0, 106), (3, 78), (6, 92), (8, 82)): a['tim'].add(t + h, 1.6, root, v - (16 if sec == 2 else 0))
        for h, v in ((0, 110), (1.5, 58), (3, 84), (5, 62), (6, 100), (8, 92), (9, 70), (9.5, 62)):
            if sec != 2 or h in (0, 6, 8): a['tai'].add(t + h, 1, 43 if v > 90 else 52, v)
        for p in chord(ch, 60)[0][:3]: b['cho'].add(t, 9.9, p, 94)
        for h, d in ((0, 2.4), (3, 2.4), (6, 1.6), (8, 1.6)): b['tb'].add(t + h, d, lo + 12, 108); b['tb'].add(t + h, d, lo + 19, 98); b['tu'].add(t + h, d, lo, 104)
        for h in (0, 1.5, 3, 4.5, 6, 7, 8, 9):
            for p in chord(ch, 62)[0][:2]: b['tp'].add(t + h, .45, p, 104 if h in ACC else 80)
        for i in range(20): b['tai2'].add(t + i / 2, .5, 50 if i / 2 in ACC else 57, 100 if i / 2 in ACC else 58 + (i % 2 == 0) * 12); b['per'].add(t + i / 2, .3, 38, 80 if i / 2 in ACC else 36)
        if bar % 4 == 0: b['cym'].add(t, 9, 49, 104)
        if bar % 8 == 7:
            for i in range(16): b['per'].add(t + 6 + i / 4, .2, 38, 44 + i * 5); b['tim'].add(t + 6 + i / 4, .3, root, 60 + i * 4)
        for p in chord(ch, 50)[0][:3]: c['tr'].add(t, 9.9, p, 54)
        c['cb'].add(t, 9.5, lo, 66)
        if bar % 2 == 0: c['pz'].add(t + 6, 1, lo + 12, 62); c['pz'].add(t + 8, 1, lo + 19, 54); c['tim'].add(t, 3, root, 50)
    b['hn'].mel(0, 'C5:10 | G4:10 | Ab4:10 | G4:6 B4:4 | C5:10 | C5:6 Ab4:4 | Db5:10 | D5:6 B4:4', bl, 106); b['tp'].mel(16, B, bl, 98, -12); b['pic'].mel(24, 'G5:6 Eb5:4 | G5:10 | Ab5:6 F5:4 | G5:10 | Ab5:6 C6:4 | C6:10 | B5:6 D6:4 | G5:10', bl, 88, 12)
    c['bn'].mel(0, 'C3:3 Eb3:3 D3:2 C3:2 | G2:10 | r:10 | r:10 | r:10 | C3:3 Ab2:3 F2:4 | r:10 | r:10', bl, 72); c['cl'].mel(8, 'r:10 | r:10 | C4:3 F4:3 Ab4:4 | G4:10 | r:10 | r:10 | F4:6 Db4:4 | D4:10', bl, 60); c['bn'].mel(16, 'C3:6 Eb3:4 | D3:10 | r:10 | r:10 | F3:3 Ab3:3 C4:4 | Ab3:10 | r:10 | r:10', bl, 66); c['ob'].mel(24, 'r:10 | r:10 | F4:6 Ab4:4 | G4:10 | r:10 | r:10 | D4:6 B4:4 | G4:10', bl, 54)
    return spb, len(C) * bl, dict(calm=c, main=a, rage=b)

def song_camp():  # 野営地：ニ長調、ゆっくり。オーボエとフルートの歌
    bl, bpm = 8, 70; spb = 60 / bpm / 2; C = 'D Bm G A D F#m G A Bm G D A G A D D'.split(); a = orchestra()
    a['ob'].mel(0, 'F#5:3 E5:1 D5:4 | B4:2 D5:2 F#5:4 | G5:3 F#5:1 E5:2 D5:2 | E5:8 | F#5:3 A5:1 A5:4 | A5:2 F#5:2 C#5:4 | B4:2 D5:2 G5:4 | E5:7 r:1', bl, 82); a['fl'].mel(8, 'D6:4 B5:4 | G5:3 A5:1 B5:4 | A5:2 F#5:2 D5:4 | E5:8 | B5:3 A5:1 G5:4 | A5:3 G5:1 E5:4 | F#5:4 E5:2 D5:2 | D5:7 r:1', bl, 84)
    a['cl'].mel(8, 'F#4:4 D4:4 | D4:4 G4:4 | F#4:8 | C#5:8 | D5:4 B4:4 | C#5:4 A4:4 | A4:4 F#4:4 | D4:7 r:1', bl, 66); a['hn'].mel(4, 'D4:8 | C#4:8 | D4:8 | E4:8 | F#4:4 D4:4 | B3:4 D4:4 | A3:8 | A3:8 | B3:8 | C#4:8 | D4:8 | A3:8', bl, 58)
    for bar, ch in enumerate(C):
        t = bar * bl; up, r = chord(ch, 50); lo = 36 + (r if r < 8 else r - 12); lo = lo if lo >= 33 else lo + 12
        for i, x in enumerate([0, 2, 3, 4, 5, 4, 3, 2]): a['hp'].add(t + i, 3, up[x], 66 if i == 0 else 50)
        for p in up[1:4]: a['v2'].add(t, 7.9, p, 54)
        a['v1'].add(t, 7.9, up[4] if up[4] < 74 else up[3], 50); a['vc'].add(t, 7.8, lo + 12, 60); a['cb'].add(t, 7.6, lo, 60)
        if bar % 8 == 7: a['glk'].add(t + 4, 3, up[4] + 12, 44)
    return spb, len(C) * bl, dict(main=a)

def one_shot(name):
    a = orchestra(); bl = 8
    if name == 'win':
        spb = .17; a['tp'].mel(0, 'D5:1 D5:1 D5:1 F#5:3 E5:2 | F#5:2 A5:6 | B5:2 A5:2 G5:2 E5:2 | F#5:8 | r:8', bl, 112); a['hn'].mel(0, 'A4:1 A4:1 A4:1 D5:3 C#5:2 | D5:2 F#5:6 | G5:2 F#5:2 E5:2 C#5:2 | D5:8 | r:8', bl, 108); a['tb'].mel(0, 'D4+F#4:1 D4+F#4:1 D4+F#4:1 D4+A4:3 E4+A4:2 | D4+A4:8 | G3+D4:4 A3+E4:4 | D3+A3+D4:8 | r:8', bl, 104); a['tu'].mel(0, 'D2:3 D2:3 A2:2 | D2:8 | G2:4 A2:4 | D2:8 | r:8', bl, 104)
        a['fl'].mel(0, 'r:3 A5:1 B5:1 C#6:1 D6:1 E6:1 | F#6:8 | G6:4 E6:4 | F#6:8 | r:8', bl, 96); a['v1'].mel(0, 'r:3 F#5:3 E5:2 | A5:8 | B5:4 C#6:4 | D6:8 | r:8', bl, 104); a['cho'].mel(1, 'D5+F#5+A5:8 | D5+G5:4 C#5+E5:4 | D5+F#5+A5:8 | r:8', bl, 100)
        for h, v in ((0, 110), (1, 90), (2, 100), (3, 118), (8, 112), (16, 100), (20, 104), (22, 90), (23, 100), (24, 122)): a['tim'].add(h, 2, 45 if h == 20 else 50 if h != 16 else 43, v); a['tai'].add(h, 2, 45, v)
        a['cym'].add(3, 10, 49, 100); a['cym'].add(24, 12, 49, 118); n = 40
    else:
        spb = .27; a['bn'].mel(0, 'D4:3 C4:1 Bb3:4 | A3:8 | r:8', bl, 84); a['hn'].mel(0, 'F4:3 E4:1 D4:4 | C#4:4 D4:4 | r:8', bl, 78); a['vc'].mel(0, 'D3:4 G2:4 | A2:4 D3:4 | r:8', bl, 84); a['cb'].mel(0, 'D2:4 G1:4 | A1:4 D2:4 | r:8', bl, 80); a['v2'].mel(0, 'A4:4 Bb4:4 | G4:4 F4:4 | r:8', bl, 70); a['tim'].add(0, 2, 50, 70); a['tim'].add(12, 3, 38, 84); n = 24
    x = mix([p for p in a.values() if p.ev], spb, n * spb + .6)[int((PRE - .08) * SR):]; x[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR))[:, None]; save(name, x, .84 / np.abs(x).max(), '96k')

if __name__ == '__main__':
    for name in sys.argv[1:] or ['camp', 'horn', 'bird', 'fin', 'win', 'lose']:
        if name in ('win', 'lose'): one_shot(name); continue
        spb, total, layers = globals()['song_' + name](); L = total * spb; out = {}
        for k, o in layers.items():
            x = mix([p for p in o.values() if p.ev], spb, L + 5); n = int(round(L * SR)); lp = np.zeros((n, 2), np.float32); i0 = -int(PRE * SR)
            for i in range(0, len(x), n): idx = (np.arange(i, min(i + n, len(x))) + i0) % n; lp[idx] += x[i:i + n]
            out[k] = lp[np.arange(-int(LEAD * SR), n + int(.6 * SR)) % n]
        # 重なったときに割れない大きさへ。層どうしの釣り合いは保つ
        k = 1.0 / np.percentile(np.abs(sum(out.values()) if len(out) > 1 else out['main']), 99.9) * .8
        for n, x in out.items(): save(name if len(out) == 1 else f'{name}-{n}', x, k * (1.6 if n == 'calm' else 1))
        print(name, '長さ', round(L, 5))
