// 効果音・BGM・鳴き声・振動。音はブラウザの音源（Web Audio）でその場で作る（音声ファイルなし）。
// - ブラウザは最初の操作まで音を出せないので、最初のタップで unlock() する。それまでに頼まれた BGM は覚えておく
// - 音量・振動は設定画面の値をそのまま使う（変えたら applySettings()）
// - 音を出せない環境（テストなど）でも、何を鳴らそうとしたかは stats に残す

import type { Settings } from '../../save/schema';
import type { ElementId, EvolutionStage } from '../../data/types';
import { BGM, CRY, SE, type BgmDef, type BgmName, type SeName, type ToneDef } from '../../data/provisional/sound';

type AudioFactory = () => AudioContext | null;

const defaultFactory: AudioFactory = () => {
  const C = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  try { return C ? new C() : null; } catch { return null; }
};

const NOTE_INDEX: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

/** 「A4」→ 440 */
export function noteFreq(note: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  if (!m) throw new Error(`音符が読めません: ${note}`);
  const midi = (Number(m[2]) + 1) * 12 + NOTE_INDEX[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}

interface SeqNote { step: number; len: number; freq: number }

/** BGM の1声部を音符の並びに直す */
export function parseVoice(src: string): { notes: SeqNote[]; steps: number } {
  const tokens = src.split(/\s+/).filter(t => t && t !== '|');
  const notes: SeqNote[] = [];
  tokens.forEach((t, i) => {
    if (t === '-') { if (notes.length && notes[notes.length - 1].step + notes[notes.length - 1].len === i) notes[notes.length - 1].len++; return; }
    if (t === '.') return;
    notes.push({ step: i, len: 1, freq: noteFreq(t) });
  });
  return { notes, steps: tokens.length };
}

function hash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** 鳴き声の音程の動き（モンスターごとに1つ選ぶ） */
const CRY_CONTOURS = [[1, 1.3, 0.8], [0.8, 1.2, 1.0], [1.2, 0.9, 0.7], [1, 1.4, 1.1, 0.7]];

export interface SoundStats {
  se: Record<string, number>;
  cries: string[];
  bgm: BgmName | null;
  vibrations: number;
}

export class SoundSystem {
  readonly stats: SoundStats = { se: {}, cries: [], bgm: null, vibrations: 0 };
  private ac: AudioContext | null = null;
  private seGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private wanted: BgmName | null = null;
  private loop: { name: BgmName; timer: ReturnType<typeof setInterval>; next: number; step: number } | null = null;
  private lastPlayed = new Map<string, number>();

  constructor(private settings: () => Settings, private factory: AudioFactory = defaultFactory) {}

  get available(): boolean {
    return this.ac !== null;
  }

  /** 最初のタップで呼ぶ。音源を用意し、待っていた BGM を流す */
  unlock(): void {
    if (!this.ac) {
      this.ac = this.factory();
      if (!this.ac) return;
      this.seGain = this.ac.createGain();
      this.bgmGain = this.ac.createGain();
      this.seGain.connect(this.ac.destination);
      this.bgmGain.connect(this.ac.destination);
      this.applySettings();
    }
    if (this.ac.state === 'suspended') void this.ac.resume().catch(() => undefined);
    if (this.wanted && this.loop?.name !== this.wanted) this.startLoop(this.wanted);
  }

  applySettings(): void {
    const s = this.settings();
    if (this.seGain) this.seGain.gain.value = s.seVolume;
    if (this.bgmGain) this.bgmGain.gain.value = s.bgmVolume * 0.6;
  }

  /** 設定画面でスライダーを動かしている間だけ、保存せずに音量を変える */
  previewVolume(kind: 'bgm' | 'se', v: number): void {
    if (kind === 'se' && this.seGain) this.seGain.gain.value = v;
    if (kind === 'bgm' && this.bgmGain) this.bgmGain.gain.value = v * 0.6;
  }

  /** 効果音。pitch で音程を変える（1＝そのまま、2＝1オクターブ上） */
  play(name: SeName, pitch = 1): void {
    this.stats.se[name] = (this.stats.se[name] ?? 0) + 1;
    const ac = this.ac;
    if (!ac || !this.seGain || this.settings().seVolume <= 0) return;
    // 同じ音が同時にたくさん重なると割れるので、ごく短い間の重なりは1つにする
    const now = ac.currentTime;
    const key = `${name}:${pitch.toFixed(2)}`;
    if (now - (this.lastPlayed.get(key) ?? -1) < 0.03) return;
    this.lastPlayed.set(key, now);
    for (const t of SE[name] as ToneDef[]) this.tone(t, now, pitch, this.seGain);
  }

  /** モンスターの鳴き声。モンスターごとに音色と音程の動きが決まっていて、進化するほど低く長くなる */
  cry(monsterId: string, element: ElementId, stage: EvolutionStage): void {
    this.stats.cries.push(`${monsterId}:${stage}`);
    const ac = this.ac;
    if (!ac || !this.seGain || this.settings().seVolume <= 0) return;
    const hsh = hash(monsterId);
    const base = CRY.elementBase[element] * (1 + (hsh % 7) * 0.05) * CRY.stagePitch[stage];
    const len = CRY.stageLength[stage];
    const contour = CRY_CONTOURS[hsh % CRY_CONTOURS.length];
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    osc.type = (['sawtooth', 'triangle', 'square'] as const)[(hsh >> 3) % 3];
    osc.frequency.setValueAtTime(base * contour[0], t0);
    contour.forEach((c, i) => { if (i) osc.frequency.linearRampToValueAtTime(base * c, t0 + (len * i) / (contour.length - 1)); });
    // ふるえ（ビブラート）
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 14 + (hsh % 16);
    lfoGain.gain.value = base * (0.03 + ((hsh >> 5) % 5) * 0.01);
    lfo.connect(lfoGain).connect(osc.frequency);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = base * 6;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(CRY.volume, t0 + 0.03);
    g.gain.setValueAtTime(CRY.volume, t0 + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    osc.connect(filter).connect(g).connect(this.seGain);
    osc.start(t0); lfo.start(t0);
    osc.stop(t0 + len + 0.05); lfo.stop(t0 + len + 0.05);
  }

  /** BGM を切りかえる（null で止める）。同じ曲ならそのまま流し続ける */
  bgm(name: BgmName | null): void {
    this.wanted = name;
    this.stats.bgm = name;
    if (this.loop?.name === name) return;
    this.stopLoop();
    if (name && this.ac) this.startLoop(name);
  }

  vibrate(ms: number): void {
    if (!this.settings().vibration) return;
    this.stats.vibrations++;
    try { (globalThis.navigator as Navigator | undefined)?.vibrate?.(ms); } catch { /* 振動できない端末 */ }
  }

  dispose(): void {
    this.stopLoop();
    void this.ac?.close().catch(() => undefined);
    this.ac = null;
  }

  private tone(t: ToneDef, start: number, pitch: number, dest: AudioNode): void {
    const ac = this.ac!;
    const s = start + (t.at ?? 0);
    const g = ac.createGain();
    const v = t.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(v, s + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, s + t.dur);
    let src: AudioScheduledSourceNode;
    if (t.wave === 'noise') {
      const b = ac.createBufferSource();
      b.buffer = this.noise();
      src = b;
    } else {
      const o = ac.createOscillator();
      o.type = t.wave;
      o.frequency.setValueAtTime(t.freq * pitch, s);
      if (t.to) o.frequency.exponentialRampToValueAtTime(t.to * pitch, s + t.dur);
      src = o;
    }
    src.connect(g).connect(dest);
    src.start(s);
    src.stop(s + t.dur + 0.02);
  }

  private noise(): AudioBuffer {
    if (!this.noiseBuf) {
      const ac = this.ac!;
      this.noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  private startLoop(name: BgmName): void {
    const ac = this.ac!;
    const def: BgmDef = BGM[name];
    const lead = parseVoice(def.lead);
    const bass = parseVoice(def.bass);
    const drums = def.drums ? def.drums.split(/\s+/) : [];
    const steps = Math.max(lead.steps, bass.steps);
    const stepSec = 60 / def.bpm / 2;
    const byStep = (v: { notes: SeqNote[] }) => {
      const m = new Map<number, SeqNote>();
      for (const n of v.notes) m.set(n.step, n);
      return m;
    };
    const leadAt = byStep(lead), bassAt = byStep(bass);
    const loop = { name, next: ac.currentTime + 0.1, step: 0, timer: undefined as unknown as ReturnType<typeof setInterval> };
    const note = (n: SeqNote, when: number, wave: OscillatorType, vol: number) => {
      this.tone({ wave, freq: n.freq, dur: n.len * stepSec * 0.92, vol }, when, 1, this.bgmGain!);
    };
    const drum = (k: string, when: number) => {
      if (k === 'k') this.tone({ wave: 'sine', freq: 150, to: 45, dur: 0.12, vol: 0.5 }, when, 1, this.bgmGain!);
      else if (k === 's') this.tone({ wave: 'noise', freq: 0, dur: 0.1, vol: 0.18 }, when, 1, this.bgmGain!);
      else if (k === 'h') this.tone({ wave: 'noise', freq: 0, dur: 0.03, vol: 0.06 }, when, 1, this.bgmGain!);
    };
    // 少し先までの音をまとめて予約する（タイマーの遅れで音がずれないように）
    const pump = () => {
      while (loop.next < ac.currentTime + 0.25) {
        const i = loop.step % steps;
        const l = leadAt.get(i), b = bassAt.get(i);
        if (l) note(l, loop.next, def.leadWave, def.leadVol);
        if (b) note(b, loop.next, def.bassWave, def.bassVol);
        if (drums.length) drum(drums[i % drums.length], loop.next);
        loop.step++;
        loop.next += stepSec;
      }
    };
    pump();
    loop.timer = setInterval(pump, 60);
    this.loop = loop;
  }

  private stopLoop(): void {
    if (this.loop) clearInterval(this.loop.timer);
    this.loop = null;
  }
}
