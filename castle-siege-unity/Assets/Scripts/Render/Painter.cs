// 戦場の描画(ブラウザ版の draw / fig / horse / eleph / body / wxBack / wxFront / BG を移植)
// Unity に依存しない。Canvas2D に描く。
// 絵文字は Unity の WebGL では表示できないため、図形か文字に置き換えている。
using System;
using System.Collections.Generic;
using System.Linq;

namespace CastleSiege.Render
{
    public static class Painter
    {
        const double W = Cfg.W, H = Cfg.H, CY = Cfg.CY, TY = Cfg.TY;
        const double PI = Math.PI;

        // ---- 背景(試合中は変わらないので、一度だけ描く) ----
        public static void Background(Canvas2D c)
        {
            double s = 7; double R() { s = (s * 16807) % 2147483647; return s / 2147483647; }
            var gr = c.createLinearGradient(0, 0, 0, H).AddStop(0, "#3f6034").AddStop(1, "#56803f"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
            for (int i = 0; i < 2600; i++)
            {
                c.fillStyle = R() < .5 ? "rgba(30,60,25," + F(.08 + R() * .12) + ")" : "rgba(130,170,85," + F(.08 + R() * .12) + ")";
                c.fillRect(R() * W, R() * H, 1 + R() * 2, 2 + R() * 4);
            }
            c.globalAlpha = .5; c.fillStyle = "#8a7048"; c.beginPath(); c.moveTo(150, H); c.bezierCurveTo(140, 420, 230, 300, 170, 80); c.lineTo(210, 80); c.bezierCurveTo(265, 300, 205, 420, 220, H); c.closePath(); c.fill(); c.globalAlpha = 1;
            for (int i = 0; i < 14; i++)
            {
                double x = i % 2 == 1 ? 8 + R() * 40 : W - 8 - R() * 40, y = 100 + R() * 420, r = 10 + R() * 8;
                c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(x + 3, y + r * .8, r, r * .5, 0, 0, 7); c.fill();
                c.fillStyle = "#2d5a2a"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
                c.fillStyle = "#3f7a38"; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .6, 0, 7); c.fill();
            }
            for (int i = 0; i < 12; i++)
            {
                double x = R() * W, y = 100 + R() * 430;
                c.fillStyle = "#8d8f91"; c.beginPath(); c.ellipse(x, y, 5 + R() * 4, 3 + R() * 2, 0, 0, 7); c.fill();
                c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x - 2, y - 2, 3, 1);
            }
            var wl = c.createLinearGradient(0, 10, 0, 76).AddStop(0, "#b0aaa0").AddStop(1, "#7d776e"); c.fillStyle = wl; c.fillRect(14, 24, 332, 52);
            c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 1;
            for (int y = 30; y < 76; y += 8)
            {
                c.beginPath(); c.moveTo(14, y); c.lineTo(346, y); c.stroke();
                for (int x = 14 + (((y - 30) / 8) % 2 == 1 ? 10 : 0); x < 346; x += 20) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 8); c.stroke(); }
            }
            c.fillStyle = "#9d978d"; for (int x = 14; x < 346; x += 16) c.fillRect(x, 16, 10, 10);
            c.fillStyle = "#8a847a"; c.fillRect(10, 6, 36, 70); c.fillRect(314, 6, 36, 70);
            c.fillStyle = "#a39d93"; for (int x = 10; x < 46; x += 12) c.fillRect(x, 0, 8, 8); for (int x = 314; x < 350; x += 12) c.fillRect(x, 0, 8, 8);
            c.fillStyle = "#2b1d12"; c.beginPath(); c.moveTo(165, 76); c.lineTo(165, 52); c.arc(180, 52, 15, PI, 0); c.lineTo(195, 76); c.closePath(); c.fill();
            c.strokeStyle = "#5a4228"; for (int x = 170; x < 195; x += 6) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 76); c.stroke(); }
            var sh = c.createLinearGradient(0, 76, 0, 92).AddStop(0, "rgba(0,0,0,.35)").AddStop(1, "rgba(0,0,0,0)"); c.fillStyle = sh; c.fillRect(0, 76, W, 16);
        }

        static string F(double v) { return v.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture); }

        static void WxBack(Canvas2D g, Sim S)
        {
            var w = S.Wx;
            if (w == "sun") { var r = g.createRadialGradient(320, 20, 5, 320, 20, 260).AddStop(0, "rgba(255,235,150,.35)").AddStop(1, "rgba(255,235,150,0)"); g.fillStyle = r; g.fillRect(0, 0, W, H); }
            else if (w == "rain") { g.fillStyle = "rgba(30,50,90,.2)"; g.fillRect(0, 0, W, H); }
            else if (w == "fog") { g.fillStyle = "rgba(215,222,228,.22)"; g.fillRect(0, 0, W, H); }
            else if (w == "wind") { g.fillStyle = "rgba(120,160,120,.12)"; g.fillRect(0, 0, W, H); }
            else if (w == "storm") { g.fillStyle = "rgba(15,20,50,.38)"; g.fillRect(0, 0, W, H); }
        }

        static void WxFront(Canvas2D g, Sim S)
        {
            var w = S.Wx; double t = S.T; g.save(); g.lineWidth = 1;
            if (w == "rain" || w == "storm")
            {
                bool st = w == "storm"; int n = st ? 110 : 70; g.strokeStyle = "rgba(190,210,255,.55)"; g.beginPath();
                for (int i = 0; i < n; i++) { double x = Mod(i * 53.7 + t * (st ? 70 : 40), W), y = Mod(i * 97.3 + t * (st ? 420 : 300), H); g.moveTo(x, y); g.lineTo(x - 5, y + 13); }
                g.stroke();
                if (st && Math.Sin(t * 2.3) * Math.Sin(t * 5.1) > .96) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(0, 0, W, H); }
            }
            else if (w == "fog")
            {
                for (int i = 0; i < 4; i++)
                {
                    double x = Mod(i * 140 + t * 12, W + 200) - 100, y = 120 + i * 110;
                    var r = g.createRadialGradient(x, y, 10, x, y, 110).AddStop(0, "rgba(235,240,245,.45)").AddStop(1, "rgba(235,240,245,0)");
                    g.fillStyle = r; g.beginPath(); g.arc(x, y, 110, 0, 7); g.fill();
                }
            }
            else if (w == "wind")
            {
                g.strokeStyle = "rgba(255,255,255,.4)"; g.beginPath();
                for (int i = 0; i < 22; i++) { double y = Mod(i * 47.3, H), x = Mod(i * 71 + t * (140 + i * 4), W + 120) - 60, l = 30 + (i % 4) * 14; g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); }
                g.stroke();
            }
            else if (w == "sun")
            { // 絵文字の☀️の代わりに、図形で太陽を描く
                g.fillStyle = "#ffd34d"; g.beginPath(); g.arc(335, 100, 7, 0, 7); g.fill();
                g.strokeStyle = "#ffd34d"; g.lineWidth = 2; g.lineCap = "round"; g.beginPath();
                for (int i = 0; i < 8; i++) { double a = i * PI / 4; g.moveTo(335 + Math.Cos(a) * 10, 100 + Math.Sin(a) * 10); g.lineTo(335 + Math.Cos(a) * 14, 100 + Math.Sin(a) * 14); }
                g.stroke();
            }
            g.restore();
        }
        static double Mod(double a, double b) { return a % b; } // JS の % と同じ(正の数のみ使う)

        public static void Body(Canvas2D g, Unit u)
        {
            double x = u.x, y = u.y, f = u.side == "p" ? -1 : 1; g.beginPath();
            if (u.fm == "line") g.rect(x - 15, y - 10, 30, 20);
            else if (u.fm == "crane") { g.moveTo(x, y + f * 15); g.lineTo(x + 16, y - f * 10); g.lineTo(x, y - f * 3); g.lineTo(x - 16, y - f * 10); g.closePath(); }
            else if (u.fm == "arrow")
            {
                var pts = new double[,] { { 0, 15 }, { 12, 2 }, { 5, 2 }, { 5, -13 }, { -5, -13 }, { -5, 2 }, { -12, 2 } };
                for (int i = 0; i < 7; i++) { if (i > 0) g.lineTo(x + pts[i, 0], y + f * pts[i, 1]); else g.moveTo(x + pts[i, 0], y + f * pts[i, 1]); }
                g.closePath();
            }
            else g.arc(x, y, 13, 0, 7);
        }

        static void Horse(Canvas2D g, Unit u, string t, string tc)
        {
            double d = u.side == "p" ? 1 : -1; bool L = t == "lancer"; g.scale(d, 1);
            string hc = L ? "#5a3b22" : "#7a5230";
            g.strokeStyle = "#3d2614"; g.lineWidth = 2; g.lineCap = "round";
            foreach (var p in new[] { new double[] { -9, 6, -10, 13 }, new double[] { -5, 6, -5, 13 }, new double[] { 7, 6, 8, 13 }, new double[] { 11, 5, 12, 13 } }) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); }
            g.strokeStyle = "#2a1a0e"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-19, 2, -18, 10); g.stroke();
            g.fillStyle = hc; g.beginPath(); g.ellipse(0, 2, 13, 7, 0, 0, 7); g.fill();
            g.beginPath(); g.moveTo(8, -1); g.lineTo(12, -10); g.lineTo(17, -9); g.lineTo(13, 4); g.closePath(); g.fill();
            g.beginPath(); g.ellipse(18, -8, 5.5, 3, .5, 0, 7); g.fill();
            g.fillStyle = "#2a1a0e"; g.beginPath(); g.moveTo(14, -11); g.lineTo(15, -15); g.lineTo(17, -11); g.fill(); g.beginPath(); g.arc(19, -9, .9, 0, 7); g.fill();
            g.strokeStyle = "#2a1a0e"; g.lineWidth = 2; g.beginPath(); g.moveTo(12, -10); g.quadraticCurveTo(8, -7, 8, -1); g.stroke();
            if (L) { g.fillStyle = "rgba(150,158,168,.85)"; g.beginPath(); g.ellipse(0, 2, 13, 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(18, -8, 5.5, 3, .5, 0, 7); g.fill(); g.fillStyle = tc; g.fillRect(-9, -1, 18, 3); }
            g.fillStyle = tc; g.fillRect(-3, -3, 8, 3);
            g.fillStyle = L ? "#8f97a1" : tc; g.fillRect(-3, -12, 6, 9);
            g.fillStyle = "#f0c8a0"; g.beginPath(); g.arc(0, -15, 3, 0, 7); g.fill();
            g.fillStyle = L ? "#9aa0a8" : "#8c9097"; g.beginPath(); g.arc(0, -15.5, 3.4, PI, 0); g.fill();
            if (L)
            {
                g.strokeStyle = "#6b4a2b"; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -6); g.lineTo(30, -14); g.stroke();
                g.fillStyle = "#d9dde2"; g.beginPath(); g.moveTo(34, -15); g.lineTo(28, -17); g.lineTo(28, -12); g.fill();
                g.fillStyle = tc; g.beginPath(); g.moveTo(22, -12); g.lineTo(22, -7); g.lineTo(16, -10); g.fill();
            }
            else { g.strokeStyle = "#d9dde2"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, -7); g.lineTo(3, -20); g.stroke(); }
        }

        static void Eleph(Canvas2D g, Unit u, string tc)
        {
            double d = u.side == "p" ? 1 : -1; g.scale(d, 1);
            g.fillStyle = "#6f747b"; foreach (var x in new double[] { -9, -3, 4, 10 }) g.fillRect(x - 2.5, 6, 5, 8);
            g.fillStyle = "#8a8f96"; g.beginPath(); g.ellipse(0, 2, 14, 9, 0, 0, 7); g.fill();
            g.beginPath(); g.ellipse(15, -3, 7, 6, 0, 0, 7); g.fill();
            g.fillStyle = "#777c83"; g.beginPath(); g.ellipse(11, -1, 4.5, 6, 0, 0, 7); g.fill();
            g.strokeStyle = "#8a8f96"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(25, 6, 22, 12); g.stroke();
            g.strokeStyle = "#f2efe6"; g.lineWidth = 2; g.beginPath(); g.moveTo(18, 3); g.quadraticCurveTo(24, 5, 26, 0); g.stroke();
            g.fillStyle = "#222222"; g.beginPath(); g.arc(17, -5, 1, 0, 7); g.fill();
            g.fillStyle = tc; g.fillRect(-7, -7, 12, 4); g.fillStyle = "#caa13a"; g.fillRect(-4, -12, 6, 5);
            g.strokeStyle = "#6f747b"; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-18, 4, -16, 9); g.stroke();
        }

        public static void Fig(Canvas2D g, Unit u)
        {
            double f = u.side == "p" ? -1 : 1; string tc = u.side == "p" ? "#2f6fdb" : "#d23a3a", t = u.type;
            g.save(); g.translate(u.x, u.y);
            if (t == "heavy") g.scale(1.3, 1.3); else if (t == "hshield") g.scale(1.15, 1.15); else if (t == "elephant") g.scale(1.5, 1.5); else if (t == "giant") g.scale(2, 2); else if (t == "general") g.scale(1.35, 1.35);
            g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(0, 9, (t == "cav" || t == "lancer" || t == "elephant") ? 16 : 10, 4, 0, 0, 7); g.fill();
            if (t == "elephant") { Eleph(g, u, tc); g.restore(); return; }
            if (t == "cav" || t == "lancer") { Horse(g, u, t, tc); g.restore(); return; }
            if (t == "cannon")
            {
                g.fillStyle = "#4a3520"; foreach (var x in new double[] { -8, 8 }) { g.beginPath(); g.arc(x, 4, 5, 0, 7); g.fill(); }
                g.save(); g.rotate(f < 0 ? -PI / 2 : PI / 2); g.fillStyle = "#5b5f66"; g.fillRect(-4, -4, 20, 8); g.fillStyle = "#2b2d30"; g.fillRect(14, -5, 4, 10); g.restore();
                g.fillStyle = tc; g.fillRect(-4, 3, 8, 4); g.restore(); return;
            }
            g.fillStyle = "#3a3a3a"; g.fillRect(-4, 4, 3, 5); g.fillRect(1, 4, 3, 5);
            double by = -6;
            g.fillStyle = (t == "heavy" || t == "hshield") ? "#7b8089" : tc; g.fillRect(-5, by, 10, 11);
            if (t == "heavy" || t == "hshield") { g.fillStyle = tc; g.fillRect(-5, by, 10, 3); }
            g.fillStyle = "#f0c8a0"; g.beginPath(); g.arc(0, by - 4, 3.8, 0, 7); g.fill();
            g.fillStyle = t == "archer" ? "#3c6b3a" : (t == "heavy" || t == "hshield") ? "#9aa0a8" : "#8c9097"; g.beginPath(); g.arc(0, by - 4.5, 4.2, PI, 0); g.fill();
            g.lineCap = "round";
            switch (t)
            {
                case "sword": g.strokeStyle = "#e3e7ec"; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 2); g.lineTo(8, -14); g.stroke(); g.strokeStyle = "#caa13a"; g.beginPath(); g.moveTo(5, 0); g.lineTo(11, 0); g.stroke(); break;
                case "shield": case "heavy": g.fillStyle = "#8b5a2b"; g.beginPath(); g.ellipse(-8, 0, 5.5, 9, 0, 0, 7); g.fill(); g.fillStyle = "#cfd3d8"; g.beginPath(); g.arc(-8, 0, 2, 0, 7); g.fill(); break;
                case "archer":
                    g.strokeStyle = "#7a5430"; g.lineWidth = 1.8; g.beginPath(); g.arc(8, -2, 9, -1.2, 1.2); g.stroke();
                    g.strokeStyle = "#dddddd"; g.lineWidth = .8; g.beginPath(); g.moveTo(8 + 9 * Math.Cos(-1.2), -2 + 9 * Math.Sin(-1.2)); g.lineTo(8 + 9 * Math.Cos(1.2), -2 + 9 * Math.Sin(1.2)); g.stroke(); break;
                case "gun": g.fillStyle = "#2e2e2e"; g.fillRect(2, -3, 14, 3); g.fillStyle = "#6b4a2b"; g.fillRect(0, -3, 5, 5); break;
                case "hammer": g.strokeStyle = "#6b4a2b"; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 7); g.lineTo(8, -11); g.stroke(); g.fillStyle = "#8c9097"; g.fillRect(3, -17, 10, 7); break;
                case "giant": g.strokeStyle = "#5a3a1c"; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 8); g.lineTo(11, -16); g.stroke(); g.fillStyle = "#7a5a34"; g.beginPath(); g.ellipse(11, -18, 4, 6, 0, 0, 7); g.fill(); break;
                case "longbow":
                    g.strokeStyle = "#5a3a1c"; g.lineWidth = 2; g.beginPath(); g.arc(9, -3, 12, -1.1, 1.1); g.stroke();
                    g.strokeStyle = "#dddddd"; g.lineWidth = .8; g.beginPath(); g.moveTo(9 + 12 * Math.Cos(-1.1), -3 + 12 * Math.Sin(-1.1)); g.lineTo(9 + 12 * Math.Cos(1.1), -3 + 12 * Math.Sin(1.1)); g.stroke(); break;
                case "slinger": g.strokeStyle = "#8b6b3a"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(8, -2); g.lineTo(13, -10); g.stroke(); g.fillStyle = "#9a9a9a"; g.beginPath(); g.arc(14, -12, 3, 0, 7); g.fill(); g.fillStyle = "#6b5a3a"; g.fillRect(-9, -1, 5, 5); break;
                case "ninja":
                    g.fillStyle = "#22252b"; g.fillRect(-5, by, 10, 11); g.beginPath(); g.arc(0, by - 4, 4.4, 0, 7); g.fill(); g.fillStyle = "#f0c8a0"; g.fillRect(-3, by - 5, 6, 2);
                    g.fillStyle = tc; g.fillRect(-4.5, by - 7.5, 9, 1.6); g.strokeStyle = "#cfd3d8"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(6, -2); g.lineTo(10, -13); g.stroke(); break;
                case "medic":
                    g.fillStyle = "#ffffff"; g.fillRect(-5, by, 10, 11); g.fillStyle = "#d23a3a"; g.fillRect(-1, by + 2, 2, 7); g.fillRect(-3, by + 4, 6, 2);
                    g.strokeStyle = "#caa13a"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(8, 9); g.lineTo(8, -8); g.stroke(); g.fillStyle = "#7dff9a"; g.beginPath(); g.arc(8, -10, 2.5, 0, 7); g.fill(); break;
                case "flame":
                    g.fillStyle = "#8a2f1f"; g.fillRect(-11, by - 1, 5, 12); g.fillStyle = "#3a3a3a"; g.fillRect(3, -3, 13, 3);
                    g.fillStyle = "#ff8a3d"; g.beginPath(); g.moveTo(16, -2); g.lineTo(21, -5); g.lineTo(19, -1); g.lineTo(22, 2); g.lineTo(16, 0); g.closePath(); g.fill(); break;
                case "hshield": g.fillStyle = "#59606b"; g.fillRect(-14, -11, 9, 22); g.fillStyle = "#aab1ba"; g.fillRect(-12, -9, 5, 18); g.fillStyle = tc; g.fillRect(-12, -2, 5, 4); break;
                case "cheer":
                    g.strokeStyle = "#6b4a2b"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, 9); g.lineTo(8, -22); g.stroke();
                    g.fillStyle = "#ffd34d"; g.beginPath(); g.moveTo(8, -22); g.lineTo(18, -18); g.lineTo(8, -13); g.closePath(); g.fill(); g.fillStyle = "#ff7ab6"; g.beginPath(); g.arc(-9, -3, 3, 0, 7); g.fill(); break;
                case "spear": g.strokeStyle = "#6b4a2b"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, 9); g.lineTo(8, -20); g.stroke(); g.fillStyle = "#d9dde2"; g.beginPath(); g.moveTo(8, -26); g.lineTo(5.5, -19); g.lineTo(10.5, -19); g.fill(); break;
                case "bomb":
                    g.fillStyle = "#222222"; g.beginPath(); g.arc(0, -1, 7, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(-2, -3, 2, 0, 7); g.fill();
                    g.strokeStyle = "#aa9988"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -7); g.lineTo(7, -12); g.stroke(); g.fillStyle = "#ff9a2a"; g.beginPath(); g.arc(7, -12.5, 1.8, 0, 7); g.fill(); break;
                case "general":
                    g.fillStyle = "#e0b43a"; g.beginPath(); g.moveTo(-5, by - 7); g.lineTo(-5, by - 13); g.lineTo(-2.5, by - 10); g.lineTo(0, by - 14); g.lineTo(2.5, by - 10); g.lineTo(5, by - 13); g.lineTo(5, by - 7); g.closePath(); g.fill();
                    g.strokeStyle = "#6b4a2b"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(9, 9); g.lineTo(9, -24); g.stroke(); g.fillStyle = tc; g.fillRect(9, -24, 10, 7); break;
            }
            g.restore();
        }

        static List<(double x, double y)> Hull(List<(double x, double y)> P)
        {
            P = P.OrderBy(p => p.x).ThenBy(p => p.y).ToList(); if (P.Count < 3) return P;
            double cr((double x, double y) o, (double x, double y) a, (double x, double y) b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
            var lo = new List<(double x, double y)>();
            foreach (var p in P) { while (lo.Count > 1 && cr(lo[lo.Count - 2], lo[lo.Count - 1], p) <= 0) lo.RemoveAt(lo.Count - 1); lo.Add(p); }
            var up = new List<(double x, double y)>();
            for (int i = P.Count - 1; i >= 0; i--) { var p = P[i]; while (up.Count > 1 && cr(up[up.Count - 2], up[up.Count - 1], p) <= 0) up.RemoveAt(up.Count - 1); up.Add(p); }
            lo.RemoveAt(lo.Count - 1); up.RemoveAt(up.Count - 1); lo.AddRange(up); return lo;
        }

        // ---- 毎フレームの描画(背景は別に描いておく) ----
        public static void Draw(Canvas2D g, Sim S)
        {
            WxBack(g, S);
            g.fillStyle = "rgba(59,130,246,.12)"; g.fillRect(0, 420, W, H - 420);
            g.strokeStyle = "rgba(255,255,255,.3)"; g.setLineDash(new double[] { 6, 8 }); g.beginPath(); g.moveTo(0, 420); g.lineTo(W, 420); g.stroke(); g.setLineDash(null);
            g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(30, 60, 300, 10); g.fillStyle = "#e0b43a"; g.fillRect(30, 60, 300 * Math.Max(0, S.Hp) / Cfg.CastleHP, 10);
            g.font = "9px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff";
            g.fillText(Math.Max(0, Math.Ceiling(S.Hp)) + " / " + Cfg.CastleHP, W / 2, 65);
            if (!S.Bu && S.Hp <= Cfg.CastleHP * .5) { g.globalAlpha = .6 + .4 * Math.Sin(S.T * 6); g.fillStyle = "#ff6b6b"; g.font = "bold 11px sans-serif"; g.fillText("反撃待機", W / 2, 94); g.globalAlpha = 1; }
            g.font = "10px sans-serif"; g.fillStyle = "#ffb27a"; g.fillText("火矢 " + Math.Ceiling(Math.Max(0, S.Fc)) + "s", 300, 104);
            for (int i = 0; i < 3; i++)
            {
                double x = Cfg.TX[i]; bool a = S.Th[i] > 0;
                g.fillStyle = a ? "#4b4f55" : "#2f3135"; g.beginPath(); g.arc(x, TY, 9, 0, 7); g.fill();
                g.fillStyle = a ? "#c0392b" : "#444444"; g.beginPath(); g.arc(x, TY, 5, 0, 7); g.fill();
                if (a) { g.fillStyle = "#222222"; g.fillRect(x - 12, TY + 11, 24, 3); g.fillStyle = "#ff8a65"; g.fillRect(x - 12, TY + 11, 24 * S.Th[i] / Cfg.TurretHP, 3); }
            }
            foreach (var w in S.Sw)
            {
                double a = Math.Min(1, w.l / 3) * (.75 + .1 * Math.Sin(S.T * 3));
                var gr = g.createRadialGradient(w.x, w.y, 4, w.x, w.y, w.r).AddStop(0, "rgba(90,40,120," + F(a) + ")").AddStop(.7, "rgba(70,120,40," + F(a * .9) + ")").AddStop(1, "rgba(60,100,30,0)");
                g.fillStyle = gr; g.beginPath(); g.ellipse(w.x, w.y, w.r, w.r * .75, 0, 0, 7); g.fill();
                for (int i = 0; i < 5; i++)
                {
                    double t = (S.T * .8 + i * .37) % 1, bx = w.x + Math.Sin(i * 5.1) * w.r * .5, by = w.y + Math.Cos(i * 3.7) * w.r * .3 - t * 10;
                    g.globalAlpha = (1 - t) * .7 * Math.Min(1, w.l / 3); g.fillStyle = "#b9e86a"; g.beginPath(); g.arc(bx, by, 2 + i % 2, 0, 7); g.fill();
                }
                g.globalAlpha = 1;
            }
            foreach (var q in S.Gr)
            {
                if (q.l.Count < 2) continue; string c = Cfg.FormColor.TryGetValue(q.fm, out var cc) ? cc : "#ffffff";
                if (q.act && q.fm != "norm")
                {
                    var h = Hull(q.l.Select(u => (u.x, u.y)).ToList());
                    g.save(); g.lineJoin = "round"; g.beginPath(); for (int i = 0; i < h.Count; i++) { if (i > 0) g.lineTo(h[i].x, h[i].y); else g.moveTo(h[i].x, h[i].y); }
                    g.closePath(); g.globalAlpha = .18; g.fillStyle = c; g.fill(); g.globalAlpha = .35; g.strokeStyle = c; g.lineWidth = 26; g.stroke(); g.restore();
                }
                g.strokeStyle = c; g.globalAlpha = q.act ? .9 : .35; g.lineWidth = q.act ? 3 : 1.5; if (!q.act) g.setLineDash(new double[] { 3, 4 });
                for (int i = 0; i < q.l.Count; i++) for (int j = i + 1; j < q.l.Count; j++)
                    {
                        var a = q.l[i]; var b = q.l[j];
                        if (Math.Sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) <= 64) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
                    }
                g.setLineDash(null); g.globalAlpha = 1;
                if (q.act)
                {
                    double cx = 0, cy = 0; foreach (var u in q.l) { cx += u.x; cy += u.y; } cx /= q.l.Count; cy /= q.l.Count;
                    g.font = "bold 12px sans-serif"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.6)"; g.strokeText(Cfg.FormName[q.fm], cx, cy - 32); g.fillStyle = c; g.fillText(Cfg.FormName[q.fm], cx, cy - 32); g.lineWidth = 1;
                }
            }
            g.lineWidth = 1;
            foreach (var f in S.Fxs)
            {
                double ax = f.a != null ? f.a.x : f.ax, ay = f.a != null ? f.a.y : f.ay;
                g.strokeStyle = f.c ?? "#ffe9a0"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(f.x, f.y); g.stroke();
                if (f.r > 0) { g.strokeStyle = f.c ?? "rgba(255,200,120,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.stroke(); }
            }
            g.lineWidth = 1;
            foreach (var u in S.Units) if (u.type == "medic" && !u.hid) { g.strokeStyle = "rgba(125,255,154,.3)"; g.lineWidth = 1.5; g.setLineDash(new double[] { 4, 5 }); g.beginPath(); g.arc(u.x, u.y, 90, 0, 7); g.stroke(); g.setLineDash(null); }
            foreach (var u in S.Units.OrderBy(u => u.y))
            {
                var D = u.D; string tc = u.side == "p" ? "#2f6fdb" : "#d23a3a";
                if (u.hid)
                {
                    g.fillStyle = u.side == "p" ? "rgba(20,40,110,.6)" : "rgba(0,0,0,.55)"; g.beginPath(); g.ellipse(u.x, u.y + 6, 12, 5, 0, 0, 7); g.fill();
                    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(u.x, u.y + 6, 17, 7, 0, 0, 7); g.fill(); continue;
                }
                Body(g, u); g.globalAlpha = .5; g.fillStyle = tc; g.fill(); g.globalAlpha = 1;
                if (u.iv > 0) { g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.stroke(); }
                if (u.bn > 0) { g.strokeStyle = "#ff8a3d"; g.lineWidth = 3; g.stroke(); }
                if (u.nj > 0) { g.strokeStyle = "#8affc1"; g.lineWidth = 3; g.stroke(); }
                if (u.gd > 0) { g.strokeStyle = "#8be9fd"; g.lineWidth = 3; g.stroke(); }
                if (u.fs > 0 || u.hb > 0 || u.bf > 0) { g.strokeStyle = "#ffd34d"; g.lineWidth = 3; g.stroke(); }
                if (u.db > 0) { g.strokeStyle = "#b388ff"; g.lineWidth = 3; g.stroke(); }
                if (u.fa && u.fm != "norm") { g.strokeStyle = Cfg.FormColor[u.fm]; g.lineWidth = 3; g.stroke(); }
                g.lineWidth = 1; Fig(g, u);
                if (u.fm != null)
                {
                    var tag = Cfg.FormTag[u.fm] + (u.nb ? "▲" : "");
                    g.font = "bold 10px sans-serif"; g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(tag, u.x - 15, u.y - 12);
                    g.fillStyle = u.fa ? Cfg.FormColor[u.fm] : "#dddddd"; g.fillText(tag, u.x - 15, u.y - 12); g.lineWidth = 1;
                }
                g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(u.x - 12, u.y - 26, 24, 4); g.fillStyle = "#7ddc7d"; g.fillRect(u.x - 12, u.y - 26, 24 * Math.Max(0, u.hp) / D.Hp, 4);
            }
            foreach (var p in S.Pt) { g.globalAlpha = Math.Max(0, p.l / p.m); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
            g.globalAlpha = 1;
            foreach (var f in S.Ft)
            {
                g.globalAlpha = Math.Min(1, f.l * 2); g.font = "bold 11px sans-serif"; g.fillStyle = "#7dff9a"; g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 2;
                g.strokeText(f.t, f.x, f.y); g.fillText(f.t, f.x, f.y);
            }
            g.globalAlpha = 1; g.lineWidth = 1;
            foreach (var w in S.Fr)
            {
                g.fillStyle = "rgba(255,80,60,.15)"; g.strokeStyle = "rgba(255,90,60,.9)"; g.lineWidth = 2; g.beginPath(); g.arc(w.x, w.y, 55, 0, 7); g.fill(); g.stroke();
                g.strokeStyle = "#ffb347"; g.lineWidth = 1.5; g.beginPath();
                for (int i = 0; i < 9; i++) { double x = w.x + Math.Cos(i * 2.4) * 45 * (.4 + (i % 3) * .3), y = w.y - (w.l / 1.2) * 160 + Math.Sin(i * 1.7) * 18; g.moveTo(x, y); g.lineTo(x - 2, y - 12); }
                g.stroke();
            }
            g.lineWidth = 1;
            WxFront(g, S);
        }
    }
}
