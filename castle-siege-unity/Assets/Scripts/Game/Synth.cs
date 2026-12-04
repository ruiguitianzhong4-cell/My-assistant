// 効果音をコードで合成する(音声ファイルは使わない)。ブラウザ版の tone / SND を移植
using System;
using System.Collections.Generic;
using UnityEngine;

namespace CastleSiege.Game
{
    public class Synth : MonoBehaviour
    {
        const int Rate = 22050;
        AudioSource src;
        readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>();
        readonly Dictionary<string, float> last = new Dictionary<string, float>();
        public bool Mute;

        struct Tone { public double f, d, v, f2, at; public string ty; }
        static Tone T(double f, double d, string ty, double v, double f2 = 0, double at = 0) { return new Tone { f = f, d = d, ty = ty, v = v, f2 = f2, at = at }; }

        void Awake()
        {
            src = gameObject.AddComponent<AudioSource>(); src.playOnAwake = false;
            Make("hit", T(200, .06, "square", .05, 120));
            Make("shot", T(700, .1, "triangle", .05, 300));
            Make("boom", T(120, .35, "sawtooth", .12, 40), T(60, .35, "square", .08, 30));
            Make("sum", T(420, .12, "sine", .1, 640));
            Make("skill", T(300, .4, "sawtooth", .07, 900));
            Make("form", T(660, .15, "sine", .08), T(880, .2, "sine", .08, 0, .09));
            Make("cheer", T(660, .15, "sine", .02), T(880, .2, "sine", .02, 0, .09)); // 応援団のスキル発動中(1秒ごと)は小さく
            Make("die", T(160, .15, "triangle", .06, 60));
            Make("win", T(523, .25, "sine", .1, 0, 0), T(659, .25, "sine", .1, 0, .14), T(784, .25, "sine", .1, 0, .28), T(1047, .25, "sine", .1, 0, .42));
            Make("lose", T(392, .3, "triangle", .1, 0, 0), T(330, .3, "triangle", .1, 0, .18), T(262, .3, "triangle", .1, 0, .36));
        }

        void Make(string key, params Tone[] tones)
        {
            double len = 0; foreach (var t in tones) len = Math.Max(len, t.at + t.d);
            int n = (int)(len * Rate) + 1; var data = new float[n];
            foreach (var t in tones)
            {
                int s0 = (int)(t.at * Rate), sn = (int)(t.d * Rate); double ph = 0;
                for (int i = 0; i < sn && s0 + i < n; i++)
                {
                    double x = (double)i / sn;
                    double f = t.f2 > 0 ? t.f * Math.Pow(t.f2 / t.f, x) : t.f;            // 周波数の指数変化
                    double gain = t.v * Math.Pow(0.001 / t.v, x);                        // 音量の指数減衰
                    ph += f / Rate; ph -= Math.Floor(ph);
                    double w;
                    switch (t.ty)
                    {
                        case "square": w = ph < .5 ? 1 : -1; break;
                        case "triangle": w = 1 - 4 * Math.Abs(ph - .5); break;
                        case "sawtooth": w = 2 * ph - 1; break;
                        default: w = Math.Sin(ph * Math.PI * 2); break;
                    }
                    data[s0 + i] += (float)(w * gain);
                }
            }
            var clip = AudioClip.Create(key, n, 1, Rate, false); clip.SetData(data, 0); clips[key] = clip;
        }

        public void Play(string k)
        {
            if (Mute || !clips.TryGetValue(k, out var c)) return;
            float now = Time.unscaledTime;
            if (last.TryGetValue(k, out var t) && now - t < .06f) return;
            last[k] = now; src.PlayOneShot(c);
        }
    }
}
