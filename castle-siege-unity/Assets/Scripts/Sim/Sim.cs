// 陣形戦記 〜城攻めRTS〜 : 試合の進行(ブラウザ版の step / castU / cpu / form などを移植)
// Unity に依存しない純粋な C#。描画・UI・音は、イベント(OnSound / OnTip / OnEnd)で外へ知らせる。
using System;
using System.Collections.Generic;
using System.Linq;

namespace CastleSiege
{
    public class Fx // 陣形などによる補正
    {
        public double atk = 1, rng = 1, mv = 1, red = 1, bar = 1, ch = 1, rad = 1, sw = 1, heal = 1, bn = 1;
        public static readonly Fx One = new Fx();
        public Fx Clone() { return (Fx)MemberwiseClone(); }
    }

    public class Unit
    {
        public string side, type, fm;
        public double x, y, hp, cd, sg, gd, bf, db, fs, hb, sl, iv, cs, nj, vis, bn, kx, ky, st, hp0;
        public bool en, fa, fp, nb, hid, used, kite, fix;
        public Fx e = Fx.One;
        public UnitDef D => Cfg.U[type];
    }

    public class Effect { public Unit a; public double ax, ay, x, y, l, r; public string c; }
    public class Particle { public double x, y, vx, vy, l, m, r; public string c; }
    public class FloatText { public double x, y, l; public string t; }
    public class FireWarn { public double x, y, l; }
    public class Swamp { public double x, y, l, r; }
    public class Group { public List<Unit> l; public bool act; public string fm; }

    public class Sim
    {
        // 乱数・数学関数は差し替えできる(ブラウザ版との一致テスト用)
        public Func<double> Rand;
        public static Func<double, double> Exp = Math.Exp;
        static double Hypot(double a, double b) { return Math.Sqrt(a * a + b * b); }

        public event Action<string> OnSound;
        public event Action<string, string> OnTip;
        public event Action<bool, string> OnEnd;

        public int Dif;
        public double Iv, Ccm, T, Pc, Cc, CpuT, Hp, Fc, Fcd, Bt;
        public int Bl; public bool Bu, Over; public string Wx; public string EndText;
        public List<Unit> Units = new List<Unit>();
        public List<Effect> Fxs = new List<Effect>();
        public List<Particle> Pt = new List<Particle>();
        public List<FloatText> Ft = new List<FloatText>();
        public List<FireWarn> Fr = new List<FireWarn>();
        public List<Swamp> Sw = new List<Swamp>();
        public List<Group> Gr = new List<Group>();
        public double[] Tc = new double[3], Th = new double[3];
        public Dictionary<string, Dictionary<string, double>> G = new Dictionary<string, Dictionary<string, double>>();
        public List<string> Deck, CpuDeck;

        public Sim(Func<double> rand) { Rand = rand ?? new Random().NextDouble; }

        void Snd(string k) { OnSound?.Invoke(k); }
        void Tip(string k, string t) { OnTip?.Invoke(k, t); }
        static double Cl(double x) { return Math.Max(16, Math.Min(344, x)); }

        List<string> Shuf(IEnumerable<string> a)
        {
            var keyed = a.Select(v => (k: Rand(), v)).ToList();
            return keyed.OrderBy(p => p.k).Select(p => p.v).ToList(); // OrderBy は安定ソート(JS の sort と同じ)
        }

        public double Gauge(string side, string k) { return G[side].TryGetValue(k, out var v) ? v : 0; }

        public void Init(List<string> deck, int dif)
        {
            Dif = dif; var d = Cfg.Diff[dif];
            Iv = d.Interval; Ccm = d.CostMul; T = 0; Pc = Cfg.CostStart; Cc = Cfg.CostStart; CpuT = 0;
            Units.Clear(); Fxs.Clear(); Pt.Clear(); Ft.Clear(); Fr.Clear(); Sw.Clear(); Gr.Clear();
            Tc = new double[3]; Th = new[] { Cfg.TurretHP, Cfg.TurretHP, Cfg.TurretHP };
            Bu = false; Fc = 45; Fcd = d.FireInterval; Bl = 2; Bt = Cfg.SwampFirst;
            G = new Dictionary<string, Dictionary<string, double>> { { "p", new Dictionary<string, double>() }, { "c", new Dictionary<string, double>() } };
            Deck = deck.ToList();
            CpuDeck = Shuf(Cfg.Keys.Where(k => k != "giant")).Take(Cfg.Deck).ToList();
            Wx = Shuf(Cfg.WeatherKeys)[0];
            Hp = Cfg.CastleHP; Over = false; EndText = null;
            foreach (var (k, x, y) in new[] { ("general", 180.0, 532.0), ("heavy", 136.0, 515.0), ("heavy", 180.0, 498.0), ("heavy", 224.0, 515.0) })
            {
                var u = Spawn("p", k, x, y, null); u.x = x; u.y = y; u.fix = true;
            }
        }

        public bool AtLimit(string s, string k)
        {
            return Cfg.Limit.TryGetValue(k, out var n) && Units.Count(u => u.side == s && u.type == k) >= n;
        }

        Fx CalcFx(Unit u)
        {
            var r = new Fx();
            if (u.fm == "circle") r.atk *= 1.1;
            if (u.fm == "line" && u.nb) r.atk *= 1.2;
            if (!u.fa) return r;
            var k = u.type + ":" + u.fm;
            switch (k)
            {
                case "shield:circle": case "heavy:circle": case "spear:circle": case "hshield:circle": r.red = 0.8; break;
                case "archer:crane": case "gun:crane": case "cannon:crane": case "slinger:crane": case "longbow:crane": r.rng = 1.1; r.atk = 1.15; break;
                case "archer:norm": case "gun:norm": case "cannon:norm": case "slinger:norm": case "longbow:norm": case "bomb:arrow": r.mv = 1.2; break;
                case "cav:arrow": r.mv = 1.2; r.ch = 1.3; break;
                case "lancer:arrow": r.mv = 1.2; r.atk = 1.15; break;
                case "medic:circle": r.heal = 1.3; break;
                case "flame:line": r.bn = 1.5; break;
                case "hammer:arrow": r.atk = 1.25; break;
                case "sword:arrow": r.atk = 1.2; break;
                case "sword:line": r.red = 0.9; break;
                case "spear:line": r.red = 0.9; break;
                case "bomb:line": r.rad = 1.25; break;
            }
            return r;
        }

        static double Chg(Unit u) { if (u.type == "cav" && !u.used) { u.used = true; return Cfg.CavCharge * u.e.ch; } return 1; }

        static double Mult(string t, string o)
        {
            if ((t == "archer" || t == "longbow") && o == "shield") return Cfg.ShieldVsArcher;
            if (t == "gun" && o == "shield") return 1.35;
            if (t == "hammer" && o == "shield") return Cfg.HammerVsShield;
            if ((t == "cav" || t == "lancer") && (o == "archer" || o == "gun")) return Cfg.CavVsRanged;
            if (t == "spear" && (o == "cav" || o == "lancer")) return Cfg.SpearVsCav;
            if (t == "spear" && o == "sword") return Cfg.SpearVsSword;
            return 1;
        }

        public double Rg(Unit u) { var D = u.D; var r = D.Range * u.e.rng; if (Cfg.IsRanged(D) && Wx == "fog") r *= 0.85; return r; }

        static double Rt(Unit tg, Unit src)
        {
            var t = tg.type;
            if (t == "lancer" && src != null && Cfg.IsRanged(src.D)) return 0;
            if (t == "hshield") return src != null && (src.type == "gun" || src.type == "cannon") ? 1.5 : 0.5;
            return tg.nj > 0 ? 0.9 : 1;
        }

        double DmgOf(Unit u, Unit tg)
        {
            return u.D.Atk * Mult(u.type, tg.type) * Chg(u) * u.e.atk * (u.bf > 0 ? 1.3 : 1) * (u.hb > 0 ? 1.5 : 1) * (u.db > 0 ? 0.7 : 1) * (u.bn > 0 ? 0.85 : 1) * (u.nj > 0 ? 1.1 : 1)
                * (Wx == "rain" && (u.type == "archer" || u.type == "gun" || u.type == "longbow") ? 0.85 : 1) * (Wx == "storm" ? 0.9 : 1);
        }

        double SDmg(Unit u)
        {
            double d;
            if (u.type == "bomb") { d = Cfg.BombDmg; u.hp = 0; }
            else { d = u.D.Atk * u.e.atk * (u.bf > 0 ? 1.3 : 1) * (u.hb > 0 ? 1.5 : 1) * (u.db > 0 ? 0.7 : 1) * Chg(u); if (Wx == "storm") d *= 0.9; }
            u.sg += d; return d;
        }

        void AddFx(Unit a, double x, double y, double l, double r = 0, string c = null) { Fxs.Add(new Effect { a = a, x = x, y = y, l = l, r = r, c = c }); }
        void AddFxP(double ax, double ay, double x, double y, double l, double r = 0) { Fxs.Add(new Effect { ax = ax, ay = ay, x = x, y = y, l = l, r = r }); }

        void Blast()
        {
            Bu = true; Snd("boom"); Tip("blast", "⚡ 城の反撃です。全員が吹き飛ばされ、重装盾兵が5体出てきました");
            AddFxP(180, Cfg.CY, 180, Cfg.CY + 40, 0.6, 220);
            foreach (var u in Units.ToList())
                if (u.side == "p" && !u.fix)
                {
                    double dx = u.x - 180, dy = Math.Max(20, u.y - Cfg.CY), d = Hypot(dx, dy); if (d == 0) d = 1;
                    u.kx = dx / d * 800; u.ky = dy / d * 800; u.st = 1.2; Puff(u.x, u.y, 5, "#ffffff", 80);
                }
            foreach (var x in new double[] { 92, 136, 180, 224, 268 }) Spawn("c", "hshield", x, 150, "line");
        }

        public void Puff(double x, double y, int n, string c, double v)
        {
            for (int i = 0; i < n; i++)
            {
                double a = Rand() * 6.283, s = Rand() * v;
                Pt.Add(new Particle { x = x, y = y, vx = Math.Cos(a) * s, vy = Math.Sin(a) * s, l = 0.3 + Rand() * 0.4, m = 0.7, c = c, r = 1.5 + Rand() * 2.5 });
            }
        }

        void Boom(Unit u)
        {
            Snd("boom"); Puff(u.x, u.y, 26, "#ff9a3d", 130); Puff(u.x, u.y, 12, "#555555", 60);
            double tot = 0;
            foreach (var e in Units)
                if (e.side != u.side && !e.hid && !(e.iv > 0) && Hypot(e.x - u.x, e.y - u.y) <= Cfg.BombR * u.e.rad)
                { var d = Cfg.BombDmg * (e.gd > 0 ? 0.6 : 1) * e.e.red * Rt(e, u); e.hp -= d; tot += d; }
            u.sg += tot; u.hp = 0; AddFx(u, u.x, u.y, 0.3, Cfg.BombR * u.e.rad);
        }

        public Unit Spawn(string side, string type, double x, double y, string fm)
        {
            var nx = Cl(x + (Rand() - 0.5) * 6);
            var ny = (y != 0 ? y : (side == "p" ? 520 : 120)) + (Rand() - 0.5) * 6;
            var u = new Unit { side = side, type = type, fm = string.IsNullOrEmpty(fm) ? null : fm, x = nx, y = ny, hp = Cfg.U[type].Hp };
            Units.Add(u); return u;
        }

        /// プレイヤーの召喚(タップ)。成功したら true
        public bool PlayerSummon(string k, int formIndex, double x, double y)
        {
            if (Over) return false;
            var D = Cfg.U[k];
            if (Pc < D.Cost || AtLimit("p", k)) return false;
            var f = Cfg.FormsOf(k)[formIndex].Id;
            Snd("sum"); Pc -= D.Cost;
            Spawn("p", k, x, Math.Max(420, Math.Min(540, y)), f == "none" ? null : f);
            return true;
        }

        public bool CastU(string s, string k)
        {
            var D = Cfg.U[k]; var Gs = G[s];
            if (Gauge(s, k) < D.Sp) return false;
            var al = Units.Where(u => u.side == s && u.type == k).ToList(); if (al.Count == 0) return false;
            var fo = Units.Where(u => u.side != s && !u.hid && !(u.iv > 0)).ToList();
            double ds(Unit a, Unit b) => Hypot(a.x - b.x, a.y - b.y);
            List<Unit> near(Unit u, double r) => fo.Where(e => ds(e, u) <= r).OrderBy(e => ds(e, u)).ToList();
            bool ok = true;
            switch (k)
            {
                case "sword": ok = false; foreach (var u in al) { var t = near(u, 55); if (t.Count > 0) { ok = true; foreach (var e in t) e.hp -= 100; AddFx(u, u.x, u.y, 0.3, 55); } } break;
                case "shield": foreach (var u in al) foreach (var a in Units) if (a.side == s && ds(a, u) <= 80) a.gd = 8; break;
                case "archer": foreach (var u in al) u.fs = 8; break;
                case "hammer": foreach (var u in al) u.hb = 8; break;
                case "spear": foreach (var u in al) u.bf = 8; break;
                case "gun": ok = false; foreach (var u in al) { var t = near(u, D.Range + 30).FirstOrDefault(); if (t != null) { ok = true; t.hp -= 170; AddFx(u, t.x, t.y, 0.3, 10); } } break;
                case "cav": ok = false; foreach (var u in al) { var t = near(u, 70); if (t.Count > 0) { ok = true; foreach (var e in t) e.db = 8; AddFx(u, u.x, u.y, 0.3, 70); } } break;
                case "heavy": ok = false; foreach (var u in al) { var t = near(u, 80); if (t.Count > 0) { ok = true; foreach (var e in t) e.db = 8; AddFx(u, u.x, u.y, 0.3, 80); } } break;
                case "cannon": ok = false; foreach (var u in al) { var t = near(u, D.Range + 30).FirstOrDefault(); if (t != null) { ok = true; foreach (var e in fo.Where(e => ds(e, t) <= 50).ToList()) e.hp -= 70; AddFx(u, t.x, t.y, 0.3, 50); } } break;
                case "giant": ok = false; foreach (var u in al) { if (u.y - Cfg.CY <= Math.Min(Cfg.U["giant"].Range, 170) + 30) { ok = true; Hp -= 150; AddFx(u, 180, Cfg.CY + 30, 0.3, 40); } } break;
                case "longbow":
                    ok = false;
                    foreach (var u in al)
                    {
                        var t = near(u, D.Range + 30).FirstOrDefault();
                        if (t != null) { ok = true; t.hp -= 40; double bt = Wx == "rain" || Wx == "storm" ? 3 : 6; foreach (var e in fo.Where(e => ds(e, t) <= 30).ToList()) e.bn = Math.Max(e.bn, bt); AddFx(u, t.x, t.y, 0.3, 30, "#ff8a3d"); }
                    }
                    break;
                case "slinger":
                    ok = false;
                    foreach (var u in al)
                    {
                        var t = near(u, D.Range + 30).FirstOrDefault(e => e.type == "shield" || e.type == "hshield" || e.type == "heavy" || e.type == "lancer");
                        if (t != null) { ok = true; t.hp -= 90; AddFx(u, t.x, t.y, 0.3, 14); Puff(t.x, t.y, 6, "#b5a48a", 70); }
                    }
                    break;
                case "ninja": foreach (var u in al) u.nj = 8; break;
                case "elephant":
                    ok = false;
                    foreach (var u in al)
                    {
                        var t = near(u, 90);
                        if (t.Count > 0) { ok = true; foreach (var e in t) { double dx = e.x - u.x, dy = e.y - u.y, d = Hypot(dx, dy); if (d == 0) d = 1; e.kx = dx / d * 500; e.ky = dy / d * 500; e.st = 0.8; e.hp -= 20; } AddFx(u, u.x, u.y, 0.3, 90); }
                    }
                    break;
                case "medic":
                    ok = false;
                    foreach (var u in al)
                        foreach (var a in Units.ToList())
                            if (a.side == s && a != u && Hypot(a.x - u.x, a.y - u.y) <= 100 && a.hp < a.D.Hp && !Cfg.IsRanged(a.D))
                            {
                                ok = true; var h0 = a.hp; a.hp = Math.Min(a.D.Hp, a.hp + 100);
                                Ft.Add(new FloatText { x = a.x, y = a.y - 14, t = "+" + JsRound(a.hp - h0), l = 0.9 }); Puff(a.x, a.y, 4, "#7dff9a", 50);
                            }
                    break;
                case "flame": ok = false; foreach (var u in al) { var t = near(u, 80); if (t.Count > 0) { ok = true; foreach (var e in t) { e.bn = 8; e.db = 4; } AddFx(u, u.x, u.y, 0.3, 80); } } break;
                case "lancer":
                    ok = false;
                    foreach (var u in al)
                    {
                        var t = near(u, 60);
                        if (t.Count > 0) { ok = true; foreach (var e in t) { double dx = e.x - u.x, dy = e.y - u.y, d = Hypot(dx, dy); if (d == 0) d = 1; e.kx = dx / d * 250; e.ky = dy / d * 250; e.st = 0.5; e.hp -= 25; } AddFx(u, u.x, u.y, 0.3, 60); }
                    }
                    break;
                case "hshield": foreach (var u in al) u.iv = 3; break;
                case "cheer": if (al.Any(u => u.cs > 0)) return false; foreach (var u in al) u.cs = 10; break;
                case "bomb": ok = false; foreach (var u in al) { if (near(u, Cfg.BombR).Count > 0) { ok = true; Boom(u); } } break;
            }
            if (ok) { Gs[k] = 0; Snd("skill"); }
            return ok;
        }

        static long JsRound(double v) { return (long)Math.Floor(v + 0.5); }

        void CpuSkill() { foreach (var k in CpuDeck) if (Units.Any(u => u.side == "c" && u.type == k && u.en)) CastU("c", k); }

        static Unit MinY(IEnumerable<Unit> a) { Unit b = null; foreach (var u in a) if (b == null || u.y < b.y) b = u; return b; }

        void Cpu()
        {
            CpuSkill();
            var P = Units.Where(u => u.side == "p" && !u.fix).ToList();
            string type = "archer"; double px = 30 + Rand() * 300;
            var em = MinY(P.Where(u => (u.type == "sword" || u.type == "cav" || u.type == "lancer") && u.y < 200));
            if (em != null) { px = em.x; type = em.type == "cav" ? "shield" : em.type == "lancer" ? "spear" : "archer"; }
            else if (P.Count > 0)
            {
                var c = new Dictionary<string, int>(); foreach (var k in Cfg.Keys) c[k] = 0;
                foreach (var u in P) if (c.ContainsKey(u.type)) c[u.type]++;
                string top = "sword"; foreach (var k in Cfg.Keys) if (c[k] > c[top]) top = k;
                type = Cfg.Counter[top]; px = MinY(P.Where(u => u.type == top)).x;
            }
            if (!CpuDeck.Contains(type))
            {
                if (Cc < 7) return;
                var o = CpuDeck.Where(k => Cfg.U[k].Cost <= Cc).ToList(); if (o.Count == 0) return;
                type = o[(int)Math.Floor(Rand() * o.Count)];
            }
            if (AtLimit("c", type)) return;
            var cost = Cfg.U[type].Cost;
            if (Cc >= cost)
            {
                Cc -= cost;
                var f = Cfg.FormsOf(type); var fm = (f.FirstOrDefault(a => a.Min > 1) ?? f[0]).Id;
                var mate = Units.FirstOrDefault(u => u.side == "c" && u.type == type && u.y < 230);
                double x = (mate != null && fm != "none" && fm != "norm") ? mate.x + (Rand() < 0.5 ? -38 : 38) : px + Rand() * 30 - 15;
                Spawn("c", type, x, 0, fm == "none" ? null : fm); CpuT = 0;
            }
        }

        void End(bool win, string why = null)
        {
            Over = true; Snd(win ? "win" : "lose");
            EndText = win ? "城を破壊！勝利" : (why ?? "時間切れ…敗北");
            OnEnd?.Invoke(win, EndText);
        }

        void Form()
        {
            Gr.Clear(); var seen = new HashSet<Unit>();
            foreach (var u in Units) { u.fp = u.fa; u.fa = false; }
            foreach (var u in Units)
            {
                if (u.fm == null || seen.Contains(u)) continue;
                var fd = Cfg.FormsOf(u.type).FirstOrDefault(f => f.Id == u.fm); int min = fd != null ? fd.Min : 1;
                var comp = new List<Unit> { u }; var q = new List<Unit> { u }; seen.Add(u);
                while (q.Count > 0)
                {
                    var a = q[q.Count - 1]; q.RemoveAt(q.Count - 1);
                    foreach (var b in Units)
                    {
                        if (seen.Contains(b) || b.side != u.side || b.type != u.type || b.fm != u.fm) continue;
                        if (Hypot(a.x - b.x, a.y - b.y) <= 64) { seen.Add(b); comp.Add(b); q.Add(b); }
                    }
                }
                bool act = comp.Count >= min; foreach (var c in comp) c.fa = act;
                Gr.Add(new Group { l = comp, act = act, fm = u.fm });
            }
            foreach (var u in Units) u.nb = u.fm == "line" && Units.Any(b => b != u && b.side == u.side && b.type == u.type && Hypot(b.x - u.x, b.y - u.y) <= 45);
            foreach (var u in Units) u.e = CalcFx(u);
            if (Units.Any(u => u.side == "p" && u.fa && !u.fp && u.fm != "norm")) { Snd("form"); Tip("form", "✨ 陣形が成立しました。線と名前が出て、効果が働いています"); }
            foreach (var u in Units)
                if (u.fa && (u.type == "shield" || u.type == "heavy" || u.type == "hshield") && u.fm == "line")
                    foreach (var e in Units) if (e.side != u.side && Hypot(e.x - u.x, e.y - u.y) <= 45) e.sl = 0.3;
        }

        public void Step(double dt)
        {
            T += dt; Pc = Math.Min(Cfg.CostMax, Pc + Cfg.CostRate * dt); Cc = Math.Min(Cfg.CostMax, Cc + Cfg.CostRate * dt * Ccm);
            CpuT += dt; if (CpuT >= Iv) Cpu();
            Form();
            foreach (var u in Units) u.hp0 = u.hp;
            Bt -= dt;
            if (Bl > 0 && Bt <= 0)
            {
                var f = MinY(Units.Where(u => u.side == "p" && u.y > 280 && u.y < 400));
                if (f != null) { Sw.Add(new Swamp { x = f.x, y = 255, l = 20, r = 46 }); Tip("swamp", "☠ 紫の沼は毒の沼地です。中にいると遅くなり、ダメージを受けます"); Bl--; Bt = Cfg.SwampGap; }
            }
            if (!Bu && Hp <= Cfg.CastleHP * 0.5 && Units.Count(u => u.side == "p" && u.y - Cfg.CY < 150) >= 3) Blast();
            Fc -= dt;
            if (Fc <= 0)
            {
                var P = Units.Where(u => u.side == "p" && !u.hid && u.y < 420).ToList();
                if (P.Count > 0)
                {
                    Unit b = P[0]; int n = -1;
                    foreach (var p in P) { int c = P.Count(q => Hypot(q.x - p.x, q.y - p.y) <= 60); if (c > n || (c == n && p.y < b.y)) { n = c; b = p; } }
                    Fr.Add(new FireWarn { x = b.x, y = b.y, l = 1.2 }); Tip("fire", "🔥 赤い円は、守り側の「火矢の雨」の予告です。固まっていると、まとめて当たります"); Fc = Fcd;
                }
                else Fc = 3;
            }
            foreach (var w in Fr)
            {
                w.l -= dt;
                if (w.l <= 0)
                {
                    Snd("boom");
                    foreach (var e in Units)
                        if (e.side == "p" && Hypot(e.x - w.x, e.y - w.y) <= 55)
                        { e.hp -= 60 * (e.gd > 0 ? 0.6 : 1) * e.e.red * Rt(e, null); e.bn = Math.Max(e.bn, 4); Puff(e.x, e.y, 5, "#ff8a3d", 70); }
                    Puff(w.x, w.y, 18, "#ff6a2a", 110);
                }
            }
            Fr.RemoveAll(w => w.l <= 0);
            foreach (var f in Ft) { f.y -= 20 * dt; f.l -= dt; }
            Ft.RemoveAll(f => f.l <= 0);
            for (int i = 0; i < 3; i++)
            {
                Tc[i] -= dt; if (Tc[i] > 0 || Th[i] <= 0) continue;
                Unit tg = null; double bd = Cfg.TurretRange;
                foreach (var e in Units) { if (e.side != "p" || e.hid) continue; var d = Hypot(e.x - Cfg.TX[i], e.y - Cfg.TY); if (d < bd) { bd = d; tg = e; } }
                if (tg != null) { tg.hp -= Cfg.TurretAtk * (tg.gd > 0 ? 0.6 : 1) * tg.e.red * Rt(tg, null); Tc[i] = Cfg.TurretAS; AddFxP(Cfg.TX[i], Cfg.TY, tg.x, tg.y, 0.15); }
            }

            for (int ui = 0; ui < Units.Count; ui++) UpdateUnit(Units[ui], dt);

            foreach (var a in Units)
            {
                var Gs = G[a.side]; Gs[a.type] = Math.Min(a.D.Sp, Gauge(a.side, a.type) + a.sg); a.sg = 0;
                foreach (var b in Units)
                {
                    if (a == b || a.hid || b.hid || a.fix) continue;
                    double dx = a.x - b.x, dy = a.y - b.y, d = Hypot(dx, dy), m = a.side == b.side ? 28 : 24;
                    if (d > 0 && d < m) { var p = (m - d) * (a.side == b.side ? 0.25 : 0.15) * (a.en ? 0.4 : 1); a.x += dx / d * p; a.y += dy / d * p; }
                }
                a.x = Cl(a.x); a.y = Math.Max(90, Math.Min(548, a.y));
            }
            foreach (var u in Units) if ((u.iv > 0 || u.hid) && u.hp < u.hp0) u.hp = u.hp0;
            {
                int nb = Units.Count;
                foreach (var u in Units.Where(u => u.hp <= 0).ToList()) Puff(u.x, u.y, 7, "#cdb894", 45);
                Units.RemoveAll(u => u.hp <= 0);
                if (Units.Count < nb) Snd("die");
            }
            foreach (var f in Fxs) f.l -= dt; Fxs.RemoveAll(f => f.l <= 0);
            foreach (var p in Pt) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; p.l -= dt; }
            Pt.RemoveAll(p => p.l <= 0);
            foreach (var w in Sw) w.l -= dt; Sw.RemoveAll(w => w.l <= 0);
            if (Hp <= 0) End(true);
            else if (!Units.Any(u => u.side == "p" && u.type == "general")) End(false, "大将が倒された…敗北");
            else if (T >= Cfg.Time) End(false);
        }

        void UpdateUnit(Unit u, double dt)
        {
            var D = u.D; double R = Rg(u), det = Math.Max(R, 110); bool rw = Cfg.IsRanged(D) && Wx == "wind";
            u.cd -= dt * Cfg.Tempo * (u.fs > 0 ? 1.67 : 1); u.en = false;
            if (u.bf > 0) u.bf -= dt; if (u.db > 0) u.db -= dt; if (u.fs > 0) u.fs -= dt; if (u.hb > 0) u.hb -= dt; if (u.gd > 0) u.gd -= dt; if (u.sl > 0) u.sl -= dt;
            if (u.iv > 0) u.iv -= dt; if (u.cs > 0) u.cs -= dt; if (u.nj > 0) u.nj -= dt; if (u.vis > 0) u.vis -= dt;
            if (u.bn > 0) { u.bn -= dt; u.hp -= 4 * dt; if (Rand() < dt * 8) Puff(u.x, u.y - 8, 1, "#ff8a3d", 25); }
            if (u.type == "giant" || u.fix) { u.kx = u.ky = 0; u.st = 0; }
            if (u.kx != 0 || u.ky != 0)
            {
                u.x += u.kx * dt; u.y += u.ky * dt; var q = Exp(-5 * dt); u.kx *= q; u.ky *= q;
                if (Math.Abs(u.kx) + Math.Abs(u.ky) < 4) u.kx = u.ky = 0;
            }
            if (u.st > 0) { u.st -= dt; return; }
            double swm = 1;
            if (u.side == "p") foreach (var w in Sw) if (Hypot(u.x - w.x, u.y - w.y) <= w.r) { swm = 1 - 0.4 * u.e.sw; u.hp -= 5 * dt * u.e.sw; break; }
            double sp = u.fix ? 0 : D.Mv * u.e.mv * Cfg.Px * dt * swm * (u.nj > 0 ? 1.4 : 1) * (u.bf > 0 ? 1.3 : 1) * (u.db > 0 ? 0.6 : 1) * (u.sl > 0 ? 0.6 : 1) * (Wx == "storm" ? 0.9 : 1);
            if (u.type == "general") return;

            if (u.type == "cheer")
            {
                Unit na = null; double nd = 1e9;
                foreach (var a in Units) { if (!(a.side == u.side && a.type != "cheer" && !a.fix)) continue; var d = Hypot(a.x - u.x, a.y - u.y); if (d < nd) { nd = d; na = a; } }
                if (na != null && nd > 48) { u.x += (na.x - u.x) / nd * sp; u.y += (na.y - u.y) / nd * sp; }
                if (u.cd <= 0)
                {
                    int n = 0;
                    foreach (var a in Units) if (a.side == u.side && a != u && Hypot(a.x - u.x, a.y - u.y) <= 75) { a.bf = Math.Max(a.bf, 3); n++; }
                    if (n > 0) { if (!(u.cs > 0)) u.sg += n * 25; u.cd = u.cs > 0 ? 1 : D.As; u.en = true; AddFx(u, u.x, u.y, 0.4, 75); Snd("form"); }
                }
                return;
            }
            if (u.type == "medic")
            {
                Unit na = null; double nd = 1e9;
                foreach (var a in Units)
                {
                    if (!(a.side == u.side && a != u && a.type != "cheer" && a.type != "medic" && !a.hid && !a.fix && !Cfg.IsRanged(a.D))) continue;
                    var d = Hypot(a.x - u.x, a.y - u.y); if (d < nd) { nd = d; na = a; }
                }
                if (na != null && nd > 38) { u.x += (na.x - u.x) / nd * sp; u.y += (na.y - u.y) / nd * sp; }
                if (u.cd <= 0)
                {
                    var hs = Units.Where(a => a.side == u.side && a != u && Hypot(a.x - u.x, a.y - u.y) <= 90 && a.hp < a.D.Hp && !Cfg.IsRanged(a.D)).ToList();
                    if (hs.Count > 0)
                    {
                        double tot = 0;
                        foreach (var a in hs)
                        {
                            var h = Math.Min(a.D.Hp - a.hp, 25 * u.e.heal); a.hp += h; tot += h; Puff(a.x, a.y, 4, "#7dff9a", 45);
                            Ft.Add(new FloatText { x = a.x, y = a.y - 14, t = "+" + JsRound(h), l = 0.9 }); AddFx(u, a.x, a.y, 0.2, 0, "#7dff9a");
                        }
                        AddFx(u, u.x, u.y, 0.5, 90, "#7dff9a"); u.sg += tot * 0.7; u.cd = D.As; u.en = true;
                    }
                }
                return;
            }
            if (u.type == "giant")
            {
                if (u.side == "p")
                {
                    if (u.y - Cfg.CY > Math.Min(R, 170) + 30) u.y -= sp;
                    else { u.en = true; if (u.cd <= 0) { Hp -= SDmg(u); u.cd = D.As; } }
                }
                else if (u.y < 480) u.y += sp;
                return;
            }
            if (u.type == "ninja")
            {
                Unit T0 = null;
                foreach (var e in Units)
                {
                    if (!(e.side != u.side && Cfg.IsRanged(e.D))) continue;
                    if (T0 == null) T0 = e; else T0 = u.side == "p" ? (e.y < T0.y ? e : T0) : (e.y > T0.y ? e : T0);
                }
                if (T0 != null)
                {
                    var dT = Hypot(T0.x - u.x, T0.y - u.y);
                    double bk = u.side == "p" ? -1 : 1, Wx0 = T0.x, Wy = Math.Max(90, Math.Min(548, T0.y + bk * 50)), dW = Hypot(Wx0 - u.x, Wy - u.y);
                    if (dW > 22 && !(u.vis > 0) && dT > 25) { u.hid = true; u.x += (Wx0 - u.x) / dW * sp; u.y += (Wy - u.y) / dW * sp; return; }
                    u.hid = false; if (dT <= 70) u.vis = 1.2;
                    if (dT <= R)
                    {
                        u.en = true;
                        if (u.cd <= 0) { var dm = DmgOf(u, T0); T0.hp -= dm * (T0.gd > 0 ? 0.6 : 1) * T0.e.red * Rt(T0, u); u.sg += dm; Puff(T0.x, T0.y, 3, "#ffd9a0", 60); u.cd = D.As; Snd("hit"); }
                    }
                    else { u.x += (T0.x - u.x) / dT * sp; u.y += (T0.y - u.y) / dT * sp; }
                    return;
                }
                u.hid = false;
            }

            // 狙う相手を決める。守り側は、攻め側の動けるユニットが全滅したら、重装歩兵→大将の順に狙う
            bool force = false; bool cpuSide = u.side == "c";
            bool onlyFixedLeft = cpuSide && !Units.Any(e => e.side != u.side && !e.fix);
            bool hasGuard = onlyFixedLeft && Units.Any(e => e.side != u.side && !e.hid && e.type != "general");
            Unit tg = null; double bd = 1e9;
            foreach (var e in Units)
            {
                if (e.side == u.side || e.hid) continue;
                if (cpuSide && !onlyFixedLeft && e.fix) continue;
                if (onlyFixedLeft && hasGuard && e.type == "general") continue;
                var d = Hypot(e.x - u.x, e.y - u.y); if (d < bd) { bd = d; tg = e; }
            }
            if (onlyFixedLeft) force = tg != null;

            if (tg != null && (bd <= det || force))
            {
                if (bd <= R)
                {
                    u.en = true;
                    if (Cfg.IsRanged(D) && bd > 0 && bd < R * 0.55) { u.x -= (tg.x - u.x) / bd * sp * 0.5; u.y -= (tg.y - u.y) / bd * sp * 0.5; u.kite = true; } else u.kite = false;
                    if (u.cd <= 0)
                    {
                        if (u.type == "bomb") Boom(u);
                        else
                        {
                            if (!(rw && Rand() < 0.2))
                            {
                                var dm = DmgOf(u, tg); tg.hp -= dm * (tg.gd > 0 ? 0.6 : 1) * tg.e.red * Rt(tg, u); u.sg += dm; Puff(tg.x, tg.y, 3, "#ffd9a0", 60);
                                if (u.type == "elephant") { double dx = tg.x - u.x, dy = tg.y - u.y, d = Hypot(dx, dy); if (d == 0) d = 1; tg.kx = dx / d * 320; tg.ky = dy / d * 320; tg.st = 0.4; u.sg += 15; }
                                if (u.type == "flame")
                                {
                                    double bt = (Wx == "rain" || Wx == "storm" ? 2 : 4) * u.e.bn;
                                    foreach (var e in Units) if (e.side != u.side && Hypot(e.x - tg.x, e.y - tg.y) <= 30) e.bn = Math.Max(e.bn, bt);
                                    u.sg += 10;
                                }
                                if (D.Aoe > 0)
                                    foreach (var e in Units)
                                        if (e != tg && e.side != u.side && Hypot(e.x - tg.x, e.y - tg.y) <= D.Aoe) { e.hp -= dm * 0.5 * e.e.red * Rt(e, u); u.sg += dm * 0.5; }
                            }
                            u.cd = D.As * (rw ? 1.15 : 1) * (u.kite ? 1.25 : 1);
                            Snd(Cfg.IsRanged(D) ? (D.Aoe > 0 ? "boom" : "shot") : "hit");
                            if (Cfg.IsRanged(D)) AddFx(u, tg.x, tg.y, 0.15, D.Aoe);
                        }
                    }
                }
                else { u.x += (tg.x - u.x) / bd * sp; u.y += (tg.y - u.y) / bd * sp; }
            }
            else if (u.side == "p")
            {
                int ti = -1; double td = 1e9;
                for (int i = 0; i < 3; i++) { if (Th[i] <= 0) continue; var d = Hypot(Cfg.TX[i] - u.x, Cfg.TY - u.y); if (d < td) { td = d; ti = i; } }
                if (ti >= 0 && td <= Math.Max(R + 10, 60))
                {
                    if (td <= R + 10) { u.en = true; if (u.cd <= 0) { Th[ti] -= SDmg(u); u.cd = D.As; if (Cfg.IsRanged(D)) AddFx(u, Cfg.TX[ti], Cfg.TY, 0.15); } }
                    else { u.x += (Cfg.TX[ti] - u.x) / td * sp; u.y += (Cfg.TY - u.y) / td * sp; }
                }
                else if (u.y - Cfg.CY <= Math.Min(R, 170) + 30) { u.en = true; if (u.cd <= 0) { Hp -= SDmg(u); u.cd = D.As; } }
                else u.y -= sp;
            }
            else if (u.y < 480) u.y += sp;
        }
    }
}
