#!/usr/bin/env python3
"""ゲームの音（BGM・効果音・鳴き声）を作って public/audio/ に mp3 で書き出す。

音はすべてこのスクリプトで一から合成する（素材・サンプルは使っていない）。曲もこのスクリプトで作曲したもの。
使い方:  python3 scripts/make-audio.py      （numpy と ffmpeg が必要）

- BGM は「ループの終わり0.5秒 + ループ本体 + ループの頭0.5秒」の形で書き出す。
  ゲーム側は 0.5秒〜0.5秒+ループの長さ をくり返す（mp3 の先頭の無音のずれがあっても切れ目が出ない）。
- 効果音・鳴き声は短いファイル1つずつ。名前はゲームの効果音の名前（src/data/provisional/sound.ts の SE）と同じ。
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'audio')
PAD = 0.5  # BGM の前後の余白（秒）
rng = np.random.default_rng(20261218)

# ---------------------------------------------------------------- 基本の道具

NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def hz(note):
    name, octv = note[:-1], int(note[-1])
    midi = (octv + 1) * 12 + NOTE[name]
    return 440.0 * 2 ** ((midi - 69) / 12)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def adsr(n, a=0.01, d=0.1, s=0.7, r=0.1):
    """長さ n の音量の形（立ち上がり・減衰・保持・余韻）"""
    e = np.full(n, s, dtype=float)
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na, endpoint=False)
    nd = min(nd, n - na); e[na:na + nd] = np.linspace(1, s, nd, endpoint=False)
    nr = min(nr, n);
    if nr: e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def osc(freq, dur, kind='sine', vib=0.0, vib_rate=5.5, phase_noise=0.0):
    """freq は数か配列（音程が動く音）"""
    n = int(dur * SR)
    f = np.full(n, freq, dtype=float) if np.isscalar(freq) else np.asarray(freq, dtype=float)[:n]
    if vib:
        t = np.arange(n) / SR
        f = f * (1 + vib * np.sin(2 * np.pi * vib_rate * t) * np.clip(t / 0.25, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR + phase_noise
    if kind == 'sine':
        return np.sin(ph)
    if kind == 'tri':
        return 2 / np.pi * np.arcsin(np.sin(ph))
    if kind == 'saw':  # 帯域を抑えたのこぎり波（倍音を足して作る）
        out = np.zeros(n)
        for k in range(1, 12):
            out += np.sin(k * ph) / k * (1 if np.max(f) * k < SR / 2.2 else 0)
        return out * 0.6
    if kind == 'square':
        out = np.zeros(n)
        for k in range(1, 16, 2):
            out += np.sin(k * ph) / k * (1 if np.max(f) * k < SR / 2.2 else 0)
        return out * 0.8
    raise ValueError(kind)


def fm(freq, dur, ratio=1.0, index=2.0, decay=3.0):
    """FM 合成（ベル・エレピの音）。index が時間とともに減って、明るい音から丸い音へ"""
    t = t_axis(dur)
    idx = index * np.exp(-t * decay)
    return np.sin(2 * np.pi * freq * t + idx * np.sin(2 * np.pi * freq * ratio * t))


def noise(dur):
    return rng.uniform(-1, 1, int(dur * SR))


def lowpass(x, cutoff, q=0.0):
    """FFT で低い音だけ残す（q>0 で区切りの所を少し持ち上げる）"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = 1 / np.sqrt(1 + (f / cutoff) ** 4)
    if q:
        h *= 1 + q * np.exp(-((f - cutoff) / (cutoff * 0.25)) ** 2)
    return np.fft.irfft(X * h, len(x))


def highpass(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = 1 - 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X * h, len(x))


def bandpass(x, center, width):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = np.exp(-((f - center) / width) ** 2)
    return np.fft.irfft(X * h, len(x))


def formant(x, formants):
    """声の母音らしさ：決まった高さの帯を強める"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = np.zeros_like(f) + 0.05
    for (fc, bw, g) in formants:
        h += g * np.exp(-((f - fc) / bw) ** 2)
    return np.fft.irfft(X * h, len(x))


VOWELS = {
    'a': [(800, 120, 1.0), (1200, 150, 0.6), (2500, 250, 0.2)],
    'o': [(500, 100, 1.0), (850, 120, 0.5), (2500, 250, 0.1)],
    'u': [(330, 80, 1.0), (800, 120, 0.3), (2300, 250, 0.08)],
    'i': [(300, 80, 0.8), (2300, 200, 0.6), (3000, 250, 0.3)],
    'e': [(450, 100, 0.9), (1900, 180, 0.5), (2600, 250, 0.2)],
}


def reverb_ir(seconds=1.6, damp=4000):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.normal(0, 1, n) * np.exp(-t * 4.2 / seconds)
    ir = lowpass(ir, damp)
    ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2))


def convolve(x, ir):
    n = len(x) + len(ir) - 1
    N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]


def place(buf, sig, start):
    i = int(start * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[:j - i]


def place_wrap(buf, sig, start):
    """ループ曲用：はみ出した分は頭に回す（つなぎ目で音が切れない）"""
    i = int(start * SR) % len(buf)
    k = 0
    while k < len(sig):
        j = min(len(buf), i + len(sig) - k)
        buf[i:j] += sig[k:k + j - i]
        k += j - i
        i = 0


def softclip(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)


def normalize(x, peak=0.89):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


# ---------------------------------------------------------------- 楽器

def inst_bell(f, dur, vel=1.0):
    n = int(dur * SR)
    s = fm(f, dur, ratio=3.5, index=2.2, decay=6) * 0.6 + fm(f, dur, ratio=1.0, index=1.0, decay=3) * 0.4
    return s * np.exp(-np.arange(n) / SR * 3.0) * adsr(n, 0.002, 0.05, 1, 0.05) * vel


def inst_epiano(f, dur, vel=1.0):
    n = int((dur + 0.4) * SR)
    s = fm(f, dur + 0.4, ratio=1.0, index=1.6, decay=5) + 0.25 * fm(f * 2, dur + 0.4, ratio=7, index=0.8, decay=12)
    return s * adsr(n, 0.003, 0.4, 0.45, 0.35) * vel * 0.5


def inst_pluck(f, dur, vel=1.0):
    n = int((dur + 0.3) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for k in range(1, 9):
        if f * k > SR / 2.5:
            break
        s += np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + k * 2.2)) / k
    s += lowpass(noise(dur + 0.3), f * 4) * np.exp(-t * 60) * 0.3
    return s * vel * 0.55


def inst_flute(f, dur, vel=1.0):
    n = int((dur + 0.15) * SR)
    s = osc(f, dur + 0.15, 'sine', vib=0.006) * 0.8 + osc(f * 2, dur + 0.15, 'sine', vib=0.006) * 0.12
    breath = bandpass(noise(dur + 0.15), f * 2, f) * 0.05
    return (s + breath) * adsr(n, 0.05, 0.1, 0.85, 0.15) * vel * 0.55


def inst_lead(f, dur, vel=1.0, kind='saw', cutoff=3200):
    n = int((dur + 0.08) * SR)
    s = osc(f, dur + 0.08, kind, vib=0.008) * 0.6 + osc(f * 1.004, dur + 0.08, kind) * 0.4
    s = lowpass(s, cutoff, q=0.6)
    return s * adsr(n, 0.01, 0.12, 0.7, 0.08) * vel * 0.4


def inst_bass(f, dur, vel=1.0, bright=900):
    n = int((dur + 0.05) * SR)
    s = osc(f, dur + 0.05, 'saw') * 0.6 + osc(f / 2, dur + 0.05, 'sine') * 0.5
    s = lowpass(s, bright, q=0.8)
    return softclip(s * 1.4, 1.5) * adsr(n, 0.005, 0.15, 0.75, 0.05) * vel * 0.5


def inst_pad(freqs, dur, vel=1.0, cutoff=1800):
    n = int((dur + 0.6) * SR)
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.006, 0, 0.007):
            s += osc(f * (1 + det), dur + 0.6, 'saw', phase_noise=rng.uniform(0, 6))
    s = lowpass(s, cutoff)
    return s * adsr(n, 0.35, 0.3, 0.8, 0.6) * vel * 0.06


def inst_choir(freqs, dur, vel=1.0, vowel='a'):
    n = int((dur + 0.6) * SR)
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0.003):
            s += osc(f * (1 + det), dur + 0.6, 'saw', vib=0.01, vib_rate=5 + rng.uniform(-0.5, 0.5))
    s = formant(s, VOWELS[vowel])
    return s * adsr(n, 0.3, 0.3, 0.85, 0.6) * vel * 0.08


def inst_strings_stab(freqs, dur, vel=1.0):
    n = int((dur + 0.2) * SR)
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.005, 0.005):
            s += osc(f * (1 + det), dur + 0.2, 'saw')
    s = lowpass(s, 2600)
    return s * adsr(n, 0.008, 0.18, 0.35, 0.15) * vel * 0.12


def inst_brass(f, dur, vel=1.0):
    n = int((dur + 0.1) * SR)
    t = np.arange(n) / SR
    s = osc(f, dur + 0.1, 'saw', vib=0.005) + osc(f * 1.003, dur + 0.1, 'saw') * 0.6
    # 吹き始めに明るくなる
    bright = lowpass(s, 4000)
    dark = lowpass(s, 900)
    w = np.clip(np.exp(-t * 6), 0, 1)
    return (bright * w + dark * (1 - w)) * adsr(n, 0.03, 0.15, 0.75, 0.1) * vel * 0.28


def drum_kick(vel=1.0):
    t = t_axis(0.35)
    f = 50 + 110 * np.exp(-t * 28)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    s += lowpass(noise(0.35), 3000) * np.exp(-t * 120) * 0.25
    return softclip(s * 1.6, 1.4) * vel * 0.9


def drum_snare(vel=1.0):
    t = t_axis(0.25)
    s = bandpass(noise(0.25), 3500, 2500) * np.exp(-t * 18) * 0.8
    s += np.sin(2 * np.pi * 185 * t) * np.exp(-t * 25) * 0.5
    return s * vel * 0.55


def drum_hat(vel=1.0, open_=False):
    d = 0.25 if open_ else 0.06
    t = t_axis(d)
    return highpass(noise(d), 7000) * np.exp(-t * (12 if open_ else 70)) * vel * 0.35


def drum_tom(f=110, vel=1.0):
    t = t_axis(0.4)
    fr = f * (1 + 0.6 * np.exp(-t * 20))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 7) * vel * 0.7


def drum_crash(vel=1.0):
    t = t_axis(1.6)
    return highpass(noise(1.6), 4000) * np.exp(-t * 2.6) * vel * 0.3


def shaker(vel=1.0):
    t = t_axis(0.08)
    return bandpass(noise(0.08), 8000, 3000) * np.sin(np.pi * np.clip(t / 0.08, 0, 1)) * vel * 0.2


# ---------------------------------------------------------------- 曲

def parse_line(line):
    """「C5 - E5 . |」形式（1記号＝8分音符）。[(拍の位置, 長さ, 音名)]"""
    toks = [t for t in line.split() if t != '|']
    out = []
    for i, t in enumerate(toks):
        if t == '-':
            if out and out[-1][0] + out[-1][1] == i:
                out[-1] = (out[-1][0], out[-1][1] + 1, out[-1][2])
        elif t != '.':
            out.append((i, 1, t))
    return out, len(toks)


def chord_notes(name, octave=4):
    """'Am' 'C' 'Bb' 'E7' などから音名のリスト"""
    root = name[0] + ('#' if len(name) > 1 and name[1] == '#' else '')
    flat = len(name) > 1 and name[1] == 'b'
    r = NOTE[root] - (1 if flat else 0)
    minor = 'm' in name[1:]
    third = 3 if minor else 4
    ivs = [0, third, 7] + ([10] if name.endswith('7') else [])
    base = 440.0 * 2 ** (((octave + 1) * 12 + r - 69) / 12)
    return [base * 2 ** (i / 12) for i in ivs]


def render_song(song):
    bpm = song['bpm']
    beat = 60 / bpm
    step = beat / 2  # 8分音符
    bars = len(song['chords'])
    loop = bars * 4 * beat
    buf = {k: np.zeros(int(loop * SR)) for k in ('pad', 'bass', 'lead', 'arp', 'drum', 'extra')}

    # 和音（パッド・合唱・弦の刻み）
    for b, ch in enumerate(song['chords']):
        fr = chord_notes(ch, song.get('pad_oct', 3))
        t0 = b * 4 * beat
        if song.get('pad') == 'choir':
            place_wrap(buf['pad'], inst_choir(fr, 4 * beat, 1.0, song.get('vowel', 'a')), t0)
        else:
            place_wrap(buf['pad'], inst_pad(fr, 4 * beat, 1.0, song.get('pad_cut', 1800)), t0)
        if song.get('stabs'):
            for s_ in song['stabs']:
                place_wrap(buf['extra'], inst_strings_stab(chord_notes(ch, 4), step * 0.9, 0.9), t0 + s_ * step)
        # ベース
        root = chord_notes(ch, song.get('bass_oct', 2))[0]
        for i, mul in enumerate(song['bass_pattern']):
            if mul:
                place_wrap(buf['bass'], inst_bass(root * mul, step * 0.9, 1.0, song.get('bass_bright', 900)), t0 + i * step)
        # 分散和音
        if song.get('arp'):
            arp_notes = chord_notes(ch, song.get('arp_oct', 4))
            arp_notes = arp_notes + [arp_notes[0] * 2]
            sub = song['arp_div']
            for i in range(int(8 * sub / 2)):
                f = arp_notes[song['arp'][i % len(song['arp'])] % len(arp_notes)]
                inst = inst_pluck if song.get('arp_inst') == 'pluck' else inst_bell if song.get('arp_inst') == 'bell' else inst_epiano
                place_wrap(buf['arp'], inst(f, step / sub * 2 * 0.95, 0.7 if i % 2 else 0.9), t0 + i * step * 2 / sub)

    # メロディ
    for line, inst, vel, octshift in song['melodies']:
        notes, n_steps = parse_line(line)
        for (i, ln, nm) in notes:
            f = hz(nm) * (2 ** octshift)
            if inst == 'flute':
                s = inst_flute(f, ln * step, vel)
            elif inst == 'bell':
                s = inst_bell(f, ln * step + 0.3, vel)
            elif inst == 'square':
                s = inst_lead(f, ln * step, vel, 'square', 2600)
            elif inst == 'brass':
                s = inst_brass(f, ln * step, vel)
            else:
                s = inst_lead(f, ln * step, vel, 'saw', 3400)
            place_wrap(buf['lead'], s, i * step)

    # 打楽器（1小節ぶんの型をくり返す。16分音符単位）
    if song.get('drums'):
        pat = song['drums']
        sixteenth = beat / 4
        for b in range(bars):
            for inst, line in pat.items():
                for i, c in enumerate(line.replace(' ', '')):
                    if c == '.':
                        continue
                    v = 1.0 if c.isupper() else 0.6
                    t = b * 4 * beat + i * sixteenth
                    s = {'k': drum_kick, 's': drum_snare, 'h': drum_hat, 'o': lambda v: drum_hat(v, True),
                         't': drum_tom, 'z': shaker}[c.lower()](v)
                    place_wrap(buf['drum'], s, t)
            if b % 8 == 0 and song.get('crash'):
                place_wrap(buf['drum'], drum_crash(0.8), b * 4 * beat)

    mix = (buf['pad'] * song.get('mix_pad', 1.0) + buf['bass'] * song.get('mix_bass', 1.0)
           + buf['lead'] * song.get('mix_lead', 1.0) + buf['arp'] * song.get('mix_arp', 0.6)
           + buf['drum'] * song.get('mix_drum', 1.0) + buf['extra'])
    # 残響（ループなので、はみ出した残響は頭に回す）
    wet = convolve(buf['pad'] + buf['lead'] + buf['arp'] * 0.8 + buf['extra'], reverb_ir(song.get('verb', 1.8)))
    tail = wet[len(mix):]
    wet = wet[:len(mix)]
    for k in range(0, len(tail), len(mix)):
        part = tail[k:k + len(mix)]
        wet[:len(part)] += part
    mix = mix + wet * song.get('wet', 0.28)
    mix = softclip(normalize(mix, 0.95), 1.2)
    return normalize(mix, 0.85), loop


SONGS = {
    'menu': {
        'bpm': 92, 'pad_oct': 3, 'pad_cut': 1500, 'bass_oct': 2, 'bass_bright': 500, 'verb': 2.2, 'wet': 0.32,
        'chords': ['C', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G', 'C', 'G', 'Am', 'Em', 'F', 'G', 'C', 'C'],
        'bass_pattern': [1, 0, 0, 0, 1.5, 0, 0, 0],
        'arp': [0, 1, 2, 3, 2, 1, 2, 1], 'arp_div': 2, 'arp_oct': 4, 'arp_inst': 'epiano', 'mix_arp': 0.55,
        'drums': {'z': '..z. ..z. ..z. ..Z.', 'k': 'k... .... .... ....'}, 'mix_drum': 0.5,
        'melodies': [
            ('E5 - G5 - A5 - G5 E5 | D5 - - - B4 - D5 - | C5 - E5 - A5 - G5 E5 | G5 - - - . . . . '
             '| A5 - C6 - B5 - A5 - | G5 - E5 - C5 - E5 - | D5 - E5 - F5 - A5 - | G5 - - - - - . . '
             '| E5 - G5 - C6 - B5 A5 | B5 - G5 - D5 - G5 - | A5 - C6 - E6 - D6 C6 | B5 - - - G5 - - - '
             '| A5 - G5 - F5 - A5 - | G5 - F5 - D5 - B4 - | C5 - - - - - - - | . . . . . . . .', 'flute', 0.9, 0),
        ],
    },
    'battle': {
        'bpm': 140, 'pad_oct': 3, 'pad_cut': 2200, 'bass_oct': 2, 'bass_bright': 1100, 'verb': 1.3, 'wet': 0.2, 'crash': True,
        'chords': ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E', 'Am', 'F', 'C', 'G', 'Dm', 'F', 'E', 'E'],
        'bass_pattern': [1, 1, 2, 1, 1, 1, 2, 1],
        'arp': [0, 2, 1, 3, 0, 2, 1, 2], 'arp_div': 4, 'arp_oct': 4, 'arp_inst': 'pluck', 'mix_arp': 0.45,
        'stabs': [0, 3, 6],
        'drums': {'k': 'K... ..k. K... .k..', 's': '.... S... .... S..s', 'h': 'h.h. h.h. h.h. h.hh'},
        'melodies': [
            ('A4 - C5 - E5 - A5 G5 | F5 - E5 - C5 - A4 - | G4 - C5 - E5 - G5 - | D5 - - - B4 - D5 - '
             '| A4 - C5 - E5 - A5 B5 | C6 - B5 - A5 - F5 - | G5 - F5 - E5 - D5 - | E5 - - - G#4 - B4 - '
             '| A5 - - - E5 - C5 - | F5 - E5 - D5 - C5 - | E5 - - - G5 - C6 - | B5 - A5 - G5 - D5 - '
             '| F5 - - - A5 - D5 - | C5 - D5 - E5 - F5 - | G#5 - - - E5 - - - | B4 - - - E5 - G#5 -', 'saw', 0.85, 0),
        ],
    },
    'boss': {
        'bpm': 156, 'pad': 'choir', 'vowel': 'a', 'pad_oct': 3, 'bass_oct': 1, 'bass_bright': 1300, 'verb': 1.6, 'wet': 0.24, 'crash': True,
        'chords': ['Dm', 'Dm', 'A#', 'C', 'Dm', 'Dm', 'Gm', 'A', 'Dm', 'F', 'A#', 'C', 'Gm', 'A#', 'A', 'A'],
        'bass_pattern': [1, 1, 1, 2, 1, 1, 2, 1],
        'stabs': [0, 3, 6, 7],
        'drums': {'k': 'K..k K... K..k K.k.', 's': '.... S... .... S...', 'h': 'h.hh h.hh h.hh h.hh', 't': '.... .... .... ..tt'},
        'melodies': [
            ('D5 - - F5 E5 - D5 - | A5 - - - G5 F5 E5 - | F5 - - - D5 - A#4 - | C5 - D5 - E5 - G5 - '
             '| D5 - - F5 E5 - D5 - | A5 - - - C6 - A#5 A5 | G5 - - - A#5 - D6 - | C#6 - - - A5 - - - '
             '| D6 - - - A5 - F5 - | C6 - - - A5 - F5 - | A#5 - A5 - G5 - F5 - | E5 - F5 - G5 - C6 - '
             '| A#5 - - - G5 - D5 - | F5 - - - A#5 - D6 - | C#6 - - - E6 - - - | A5 - - - - - . .', 'square', 0.8, 0),
            ('. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . '
             '| . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . '
             '| D4 - - - - - - - | F4 - - - - - - - | A#3 - - - - - - - | C4 - - - - - - - '
             '| G3 - - - - - - - | A#3 - - - - - - - | A3 - - - - - - - | A3 - - - - - - -', 'brass', 0.7, 0),
        ],
    },
}

# ---------------------------------------------------------------- 効果音


def mixa(*arrs):
    """長さの違う音を重ねる"""
    out = np.zeros(max(len(a) for a in arrs))
    for a in arrs:
        out[:len(a)] += a
    return out


def env_exp(n, k):
    return np.exp(-np.arange(n) / SR * k)


def sfx(dur):
    return np.zeros(int(dur * SR))


def arp_sfx(inst, notes, step, tail=0.6, vel=1.0):
    out = sfx(step * len(notes) + tail)
    for i, nm in enumerate(notes):
        f = hz(nm) if isinstance(nm, str) else nm
        place(out, inst(f, step + (tail if i == len(notes) - 1 else 0.05), vel), i * step)
    return out


def whoosh(dur, f0, f1, vel=1.0):
    n = int(dur * SR)
    x = noise(dur)
    # 帯域をずらしながら少しずつ切り出す（音程が動くザーッという音）
    out = np.zeros(n)
    seg = 1024
    for i in range(0, n, seg // 2):
        c = f0 * (f1 / f0) ** (i / n)
        part = x[i:i + seg]
        if len(part) < 32:
            break
        part = bandpass(part * np.hanning(len(part)), c, c * 0.5)
        out[i:i + len(part)] += part
    return out * np.sin(np.pi * np.linspace(0, 1, n)) * vel


def thump(f0=110, f1=45, dur=0.25, vel=1.0):
    t = t_axis(dur)
    f = f1 + (f0 - f1) * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12) * vel


def make_sfx():
    S = {}
    S['tap'] = mixa(inst_bell(1320, 0.12, 0.35) * env_exp(int(0.12 * SR), 30), lowpass(noise(0.01), 6000) * 0.2)
    S['back'] = inst_bell(880, 0.12, 0.35) * env_exp(int(0.12 * SR), 30)
    S['chainStep'] = mixa(inst_bell(hz('C5'), 0.35, 0.7), inst_pluck(hz('C6'), 0.2, 0.25))
    sp = sfx(0.6)
    for i, nm in enumerate(['E6', 'G6', 'C7']):
        place(sp, inst_bell(hz(nm), 0.4, 0.45), i * 0.04)
    place(sp, highpass(whoosh(0.25, 3000, 9000, 0.4), 2000), 0)
    S['clear'] = sp
    S['combo'] = mixa(inst_pluck(hz('A5'), 0.3, 0.9), inst_bell(hz('A6'), 0.3, 0.2))
    S['comboBig'] = arp_sfx(inst_bell, ['E6', 'G#6', 'B6', 'E7'], 0.055, 0.5, 0.6)
    t = arp_sfx(inst_brass, ['C5', 'E5', 'G5', 'C6'], 0.08, 0.45, 0.9)
    place(t, arp_sfx(inst_bell, ['C6', 'E6', 'G6', 'C7'], 0.08, 0.5, 0.4), 0.02)
    S['title'] = t
    h = mixa(thump(160, 50, 0.22, 0.9), lowpass(noise(0.22), 2500) * env_exp(int(0.22 * SR), 30) * 0.7)
    S['hit'] = h
    hs = mixa(thump(200, 40, 0.4, 1.0), lowpass(noise(0.4), 4000) * env_exp(int(0.4 * SR), 14) * 0.9)
    hs += bandpass(noise(0.4), 2500, 1500) * env_exp(int(0.4 * SR), 25) * 0.4
    S['hitStrong'] = softclip(hs, 1.8)
    S['hitWeak'] = mixa(lowpass(noise(0.12), 1800) * env_exp(int(0.12 * SR), 40) * 0.6, thump(130, 70, 0.12, 0.3))
    ea = whoosh(0.3, 300, 1200, 0.7)
    ea = np.concatenate([ea, np.zeros(int(0.35 * SR))])
    place(ea, softclip(mixa(thump(120, 40, 0.35, 1.0), lowpass(noise(0.35), 1500) * env_exp(int(0.35 * SR), 12)), 1.5), 0.22)
    S['enemyAttack'] = ea
    ex = lowpass(noise(1.0), 1200) * env_exp(int(1.0 * SR), 4)
    place(ex, thump(90, 30, 0.6, 0.9), 0)
    place(ex, arp_sfx(inst_bell, ['G6', 'D7'], 0.06, 0.3, 0.25), 0.15)
    S['enemyDefeated'] = softclip(ex, 1.4)
    sk = whoosh(0.45, 400, 4000, 0.6)
    sk = np.concatenate([sk, np.zeros(int(0.6 * SR))])
    place(sk, inst_choir(chord_notes('C', 4), 0.4, 1.4, 'a'), 0.3)
    place(sk, arp_sfx(inst_bell, ['C6', 'G6', 'E7'], 0.05, 0.5, 0.35), 0.35)
    S['skill'] = sk
    S['skillReady'] = arp_sfx(inst_bell, ['A6', 'E7'], 0.07, 0.35, 0.4)
    ev = arp_sfx(inst_bell, ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], 0.07, 0.4, 0.55)
    ev = np.concatenate([ev, np.zeros(int(0.9 * SR))])
    place(ev, inst_choir(chord_notes('C', 4) + [hz('C6')], 0.9, 2.2, 'a'), 0.35)
    place(ev, highpass(whoosh(0.8, 2000, 10000, 0.3), 1500), 0.3)
    S['evolve'] = ev
    w = sfx(0.75)
    for i, f in enumerate([880, 660, 880, 660]):
        place(w, inst_lead(f, 0.15, 0.8, 'square', 3000), i * 0.17)
    S['warning'] = w
    bl = fm(hz('E6'), 0.6, ratio=2.76, index=3, decay=5) * env_exp(len(t_axis(0.6)), 6) * 0.5
    bl = np.concatenate([bl, np.zeros(int(0.3 * SR))])
    place(bl, arp_sfx(inst_bell, ['E6', 'B6', 'E7'], 0.07, 0.4, 0.4), 0.12)
    S['blocked'] = bl
    jm = sfx(0.45)
    for i in range(5):
        place(jm, bandpass(noise(0.05), 5000 + i * 700, 1500) * env_exp(int(0.05 * SR), 60) * 0.7, i * 0.06 + rng.uniform(0, 0.02))
    place(jm, thump(80, 50, 0.2, 0.5), 0)
    S['jam'] = jm
    hl = arp_sfx(inst_bell, ['G5', 'C6', 'E6', 'G6'], 0.06, 0.6, 0.4)
    place(hl, inst_pad(chord_notes('C', 5), 0.4, 3.0, 3000)[:len(hl)], 0)
    S['heal'] = hl
    dr_t = t_axis(0.5)
    S['drain'] = osc(700 * np.exp(-dr_t * 3), 0.5, 'tri', vib=0.04, vib_rate=14) * adsr(len(dr_t), 0.01, 0.1, 0.7, 0.2) * 0.5
    S['battleStart'] = arp_sfx(inst_brass, ['G4', 'C5', 'E5', 'G5'], 0.09, 0.5, 1.0)
    wn = arp_sfx(inst_brass, ['C5', 'E5', 'G5', 'C6'], 0.11, 0.1, 1.0)
    wn = np.concatenate([wn, np.zeros(int(1.6 * SR))])
    for f in chord_notes('C', 4) + [hz('C6')]:
        place(wn, inst_brass(f, 1.0, 0.8), 0.44)
    place(wn, inst_bell(hz('C7'), 1.2, 0.3), 0.44)
    place(wn, drum_crash(0.6), 0.44)
    for i in range(8):
        place(wn, drum_tom(90, 0.4 + i * 0.05), i * 0.05)
    S['win'] = wn
    ls = arp_sfx(inst_flute, ['G4', 'F4', 'E4', 'D4', 'C4'], 0.26, 0.8, 0.9)
    place(ls, inst_pad(chord_notes('Cm', 3), 1.6, 1.0, 900), 0.3)
    S['lose'] = ls
    gc = sfx(1.0)
    for i in range(14):
        place(gc, drum_snare(0.25 + i * 0.04), i * 0.045)
    place(gc, whoosh(0.8, 300, 5000, 0.5), 0.1)
    S['gacha'] = gc
    S['gachaRare'] = arp_sfx(inst_bell, ['C6', 'E6', 'G6', 'C7'], 0.07, 0.7, 0.6)
    gl = arp_sfx(inst_bell, ['G5', 'B5', 'D6', 'G6', 'B6', 'D7', 'G7'], 0.06, 1.0, 0.55)
    gl = np.concatenate([gl, np.zeros(int(0.6 * SR))])
    place(gl, inst_choir(chord_notes('G', 4) + [hz('G5')], 1.0, 2.2, 'a'), 0.3)
    place(gl, drum_crash(0.5), 0.36)
    S['gachaLegend'] = gl
    S['levelUp'] = arp_sfx(inst_bell, ['C6', 'D6', 'E6', 'G6', 'C7'], 0.06, 0.5, 0.5)
    un = arp_sfx(inst_brass, ['E5', 'A5', 'C#6'], 0.1, 0.6, 0.9)
    place(un, inst_bell(hz('E7'), 0.8, 0.3), 0.2)
    S['unlock'] = un
    # 残響を少し足して仕上げる
    ir = reverb_ir(0.9)
    for k, v in S.items():
        wet = convolve(v, ir)[:len(v) + int(0.3 * SR)]
        dry = np.pad(v, (0, len(wet) - len(v)))
        out = dry + wet * 0.18
        fade = min(len(out), int(0.05 * SR))
        out[-fade:] *= np.linspace(1, 0, fade)
        S[k] = normalize(out, 0.8 if k not in ('tap', 'back', 'chainStep', 'hitWeak') else 0.5)
    return S


# ---------------------------------------------------------------- 鳴き声

CRIES = {
    # 種類, 高さ（Hz）, 母音, 音程の動き
    'volg': ('roar', 220, 'a', [1.0, 1.35, 0.9]),
    'gladio': ('grunt', 140, 'o', [1.0, 1.1, 0.8]),
    'fenira': ('chirp', 1400, 'i', [1.0, 1.5, 1.2, 1.7]),
    'nereis': ('hiss', 300, 'u', [1.0, 1.2, 0.85]),
    'abygal': ('moan', 110, 'o', [1.0, 0.8, 1.1, 0.7]),
    'lumiera': ('voice', 520, 'a', [1.0, 1.25, 1.12]),
    'balgros': ('grunt', 120, 'o', [1.0, 0.9, 1.05]),
    'florea': ('voice', 700, 'i', [1.0, 1.4, 1.2]),
    'fenrio': ('howl', 330, 'u', [0.9, 1.35, 1.2, 0.8]),
    'arseon': ('roar', 180, 'o', [1.0, 1.25, 0.95]),
    'seraphis': ('chirp', 1700, 'i', [1.0, 1.3, 1.6]),
    'ordia': ('hum', 160, 'o', [1.0, 1.0, 1.12]),
    'zelgard': ('roar', 160, 'a', [1.0, 1.4, 0.7]),
    'garzenos': ('growl', 120, 'a', [1.0, 1.2, 0.9]),
    'noxia': ('gurgle', 260, 'u', [1.0, 0.7, 1.3, 0.8]),
}
STAGE_PITCH = {'baby': 1.55, 'adult': 1.0, 'final': 0.72}
STAGE_LEN = {'baby': 0.38, 'adult': 0.6, 'final': 0.9}


def contour(points, n):
    x = np.linspace(0, len(points) - 1, n)
    return np.interp(x, np.arange(len(points)), points)


def make_cry(mid, stage):
    kind, base, vowel, pts = CRIES[mid]
    dur = STAGE_LEN[stage]
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = base * STAGE_PITCH[stage] * contour(pts, n)
    if kind == 'chirp':
        out = np.zeros(n)
        k = 3 if stage == 'baby' else 4
        for i in range(k):
            s0 = int(i * n / k)
            seg = n // k
            tt = np.arange(seg) / SR
            ff = f[s0:s0 + seg] * (1 + 0.6 * np.sin(np.pi * tt / (seg / SR)))
            s = np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.sin(np.pi * np.linspace(0, 1, seg)) ** 2
            out[s0:s0 + seg] += s
        out += 0.2 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * adsr(n, 0.01, 0.1, 0.5, 0.1)
        return normalize(out * adsr(n, 0.005, 0.05, 1, 0.05), 0.8)
    buzz = osc(f, dur, 'saw', vib=0.02 if kind in ('voice', 'howl', 'hum') else 0.0, vib_rate=6)
    if kind in ('roar', 'growl', 'grunt'):
        # ざらざらした声：音量を速く揺らし、息の音を足す
        am = 1 + 0.6 * np.sin(2 * np.pi * (28 if kind == 'growl' else 40) * t + rng.uniform(0, 6))
        buzz = buzz * am + lowpass(noise(dur), 1500) * (0.9 if kind == 'roar' else 0.6)
        buzz = softclip(buzz * 1.5, 2)
    if kind == 'hiss':
        buzz = buzz * 0.5 + highpass(noise(dur), 3000) * 0.8
    if kind == 'moan':
        buzz = buzz * 0.6 + osc(f * 0.5, dur, 'sine') * 0.8
    if kind == 'gurgle':
        bub = np.sin(2 * np.pi * 18 * t) > 0.2
        buzz = buzz * (0.4 + 0.6 * bub) + osc(f * 3, dur, 'sine') * 0.3 * (1 - bub)
    if kind == 'hum':
        buzz = buzz * 0.7 + fm(f * 2, dur, ratio=2.76, index=1.5, decay=3) * 0.3
    v = formant(buzz, VOWELS[vowel])
    if kind == 'voice':
        v = v + 0.15 * highpass(noise(dur), 4000) * adsr(n, 0.05, 0.1, 0.4, 0.2)
    env = adsr(n, 0.03 if kind != 'grunt' else 0.01, 0.15, 0.85, dur * 0.35)
    out = v * env
    out = out + convolve(out, reverb_ir(0.6))[:n] * 0.15
    return normalize(out, 0.8)


# ---------------------------------------------------------------- 書き出し

def write_mp3(path, x, kbps=96):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        with wave.open(tmp.name, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', path], check=True)
        os.unlink(tmp.name)


def main():
    only = sys.argv[1:]  # 一部だけ作り直す: bgm / se / cry
    manifest = {'pad': PAD, 'bgm': {}, 'se': [], 'cries': []}
    if not only or 'bgm' in only:
        for name, song in SONGS.items():
            print('BGM', name, flush=True)
            x, loop = render_song(song)
            p = int(PAD * SR)
            padded = np.concatenate([x[-p:], x, x[:p]])
            write_mp3(os.path.join(OUT, 'bgm', f'{name}.mp3'), padded, 96)
            manifest['bgm'][name] = round(loop, 6)
    if not only or 'se' in only:
        print('SE', flush=True)
        for name, x in make_sfx().items():
            write_mp3(os.path.join(OUT, 'se', f'{name}.mp3'), x, 80)
            manifest['se'].append(name)
    if not only or 'cry' in only:
        print('CRY', flush=True)
        for mid in CRIES:
            for st in STAGE_PITCH:
                write_mp3(os.path.join(OUT, 'cry', f'{mid}_{st}.mp3'), make_cry(mid, st), 64)
                manifest['cries'].append(f'{mid}_{st}')
    mpath = os.path.join(OUT, 'manifest.json')
    if only and os.path.exists(mpath):
        old = json.load(open(mpath))
        for k in ('bgm', 'se', 'cries'):
            if not manifest[k]:
                manifest[k] = old[k]
    json.dump(manifest, open(mpath, 'w'), ensure_ascii=False, indent=1)
    print('OK', mpath)


if __name__ == '__main__':
    main()
