// ブラウザの canvas 2D と同じ書き方で図形を描くための、小さな描画クラス。
// 図形は三角形(頂点色つき)に分解して Tris に溜める。文字は Texts に溜める。
// Unity に依存しない。Unity 側(FieldGraphic)が、これをメッシュと文字に変換して表示する。
using System;
using System.Collections.Generic;
using System.Globalization;

namespace CastleSiege.Render
{
    public struct Col
    {
        public float r, g, b, a;
        public Col(float r, float g, float b, float a) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static Col Lerp(Col x, Col y, float t) { return new Col(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t, x.a + (y.a - x.a) * t); }

        static readonly Dictionary<string, Col> cache = new Dictionary<string, Col>();
        public static Col Parse(string s)
        {
            if (cache.TryGetValue(s, out var c)) return c;
            c = new Col(1, 1, 1, 1);
            if (s.StartsWith("#"))
            {
                var h = s.Substring(1);
                if (h.Length == 3) h = "" + h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
                int v = int.Parse(h.Substring(0, 6), NumberStyles.HexNumber);
                c = new Col(((v >> 16) & 255) / 255f, ((v >> 8) & 255) / 255f, (v & 255) / 255f, 1);
            }
            else if (s.StartsWith("rgb"))
            {
                var inside = s.Substring(s.IndexOf('(') + 1).TrimEnd(')');
                var p = inside.Split(',');
                float f(int i) => float.Parse(p[i].Trim(), CultureInfo.InvariantCulture);
                c = new Col(f(0) / 255f, f(1) / 255f, f(2) / 255f, p.Length > 3 ? f(3) : 1);
            }
            cache[s] = c; return c;
        }
    }

    public class Gradient
    {
        public bool radial; public double x0, y0, r0, x1, y1, r1;
        public List<(double t, Col c)> stops = new List<(double, Col)>();
        public Gradient AddStop(double t, string c) { stops.Add((t, Col.Parse(c))); return this; }
        public Col At(double x, double y)
        {
            double t;
            if (radial) { var d = Math.Sqrt((x - x1) * (x - x1) + (y - y1) * (y - y1)); t = (d - r0) / Math.Max(1e-6, r1 - r0); }
            else { double dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy; t = L <= 0 ? 0 : ((x - x0) * dx + (y - y0) * dy) / L; }
            if (stops.Count == 0) return new Col(0, 0, 0, 0);
            if (t <= stops[0].t) return stops[0].c;
            for (int i = 1; i < stops.Count; i++)
                if (t <= stops[i].t) { var a = stops[i - 1]; var b = stops[i]; return Col.Lerp(a.c, b.c, (float)((t - a.t) / Math.Max(1e-9, b.t - a.t))); }
            return stops[stops.Count - 1].c;
        }
    }

    public struct Vtx { public float x, y; public Col c; public Vtx(double x, double y, Col c) { this.x = (float)x; this.y = (float)y; this.c = c; } }

    public class TextItem
    {
        public string text; public float x, y, size; public bool bold; public Col color; public string align, baseline;
        public bool outline; public Col outlineColor; public float outlineWidth;
    }

    public class Canvas2D
    {
        public readonly List<Vtx> Tris = new List<Vtx>(); // 3つずつで1つの三角形
        public readonly List<TextItem> Texts = new List<TextItem>();

        struct M { public double a, b, c, d, e, f; } // 変換行列 (x' = a x + c y + e, y' = b x + d y + f)
        class State { public M m; public object fill, stroke; public double lw, alpha; public string cap, join, font, align, baseline; public double[] dash; }

        M m = new M { a = 1, d = 1 };
        readonly Stack<State> stack = new Stack<State>();
        public object fillStyle = "#000000", strokeStyle = "#000000";
        public double lineWidth = 1, globalAlpha = 1;
        public string lineCap = "butt", lineJoin = "miter", font = "10px sans-serif", textAlign = "start", textBaseline = "alphabetic";
        double[] dash = null;

        readonly List<List<(double x, double y)>> subs = new List<List<(double, double)>>();
        readonly List<bool> closed = new List<bool>();
        TextItem lastStroke;

        public void Clear()
        {
            Tris.Clear(); Texts.Clear(); stack.Clear(); m = new M { a = 1, d = 1 };
            fillStyle = "#000000"; strokeStyle = "#000000"; lineWidth = 1; globalAlpha = 1; lineCap = "butt"; lineJoin = "miter";
            font = "10px sans-serif"; textAlign = "start"; textBaseline = "alphabetic"; dash = null; subs.Clear(); closed.Clear(); lastStroke = null;
        }

        public void save() { stack.Push(new State { m = m, fill = fillStyle, stroke = strokeStyle, lw = lineWidth, alpha = globalAlpha, cap = lineCap, join = lineJoin, font = font, align = textAlign, baseline = textBaseline, dash = dash }); }
        public void restore()
        {
            if (stack.Count == 0) return; var s = stack.Pop();
            m = s.m; fillStyle = s.fill; strokeStyle = s.stroke; lineWidth = s.lw; globalAlpha = s.alpha; lineCap = s.cap; lineJoin = s.join; font = s.font; textAlign = s.align; textBaseline = s.baseline; dash = s.dash;
        }
        public void translate(double x, double y) { m.e += m.a * x + m.c * y; m.f += m.b * x + m.d * y; }
        public void scale(double sx, double sy) { m.a *= sx; m.b *= sx; m.c *= sy; m.d *= sy; }
        public void rotate(double t) { double cs = Math.Cos(t), sn = Math.Sin(t); var n = m; n.a = m.a * cs + m.c * sn; n.b = m.b * cs + m.d * sn; n.c = m.a * -sn + m.c * cs; n.d = m.b * -sn + m.d * cs; m = n; }
        public void setLineDash(double[] d) { dash = d == null || d.Length == 0 ? null : d; }

        (double, double) P(double x, double y) { return (m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f); }
        double Scl() { return Math.Sqrt(Math.Abs(m.a * m.d - m.b * m.c)); }

        // ---- パス ----
        public void beginPath() { subs.Clear(); closed.Clear(); }
        List<(double x, double y)> Cur() { if (subs.Count == 0) { subs.Add(new List<(double, double)>()); closed.Add(false); } return subs[subs.Count - 1]; }
        public void moveTo(double x, double y) { subs.Add(new List<(double, double)> { P(x, y) }); closed.Add(false); }
        public void lineTo(double x, double y) { var c = Cur(); c.Add(P(x, y)); }
        public void closePath()
        {
            if (subs.Count == 0) return; closed[closed.Count - 1] = true;
            var first = subs[subs.Count - 1].Count > 0 ? subs[subs.Count - 1][0] : (0, 0);
            subs.Add(new List<(double, double)> { first }); closed.Add(false); // 閉じたあとの描画は始点から続く
        }
        (double x, double y) LastLocal()
        {
            // 変換前の座標に戻す(曲線の制御点の計算用)
            var c = Cur(); if (c.Count == 0) return (0, 0);
            var p = c[c.Count - 1]; double det = m.a * m.d - m.b * m.c; if (Math.Abs(det) < 1e-12) return (0, 0);
            double x = p.Item1 - m.e, y = p.Item2 - m.f;
            return ((m.d * x - m.c * y) / det, (-m.b * x + m.a * y) / det);
        }
        public void quadraticCurveTo(double cx, double cy, double x, double y)
        {
            var (x0, y0) = LastLocal(); int n = 12;
            for (int i = 1; i <= n; i++) { double t = (double)i / n, u = 1 - t; lineTo(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); }
        }
        public void bezierCurveTo(double c1x, double c1y, double c2x, double c2y, double x, double y)
        {
            var (x0, y0) = LastLocal(); int n = 20;
            for (int i = 1; i <= n; i++)
            {
                double t = (double)i / n, u = 1 - t;
                lineTo(u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y);
            }
        }
        public void arc(double x, double y, double r, double a0, double a1, bool ccw = false) { ellipse(x, y, r, r, 0, a0, a1, ccw); }
        public void ellipse(double x, double y, double rx, double ry, double rot, double a0, double a1, bool ccw = false)
        {
            const double TAU = Math.PI * 2; double sweep;
            if (!ccw) { sweep = a1 - a0; if (sweep >= TAU) sweep = TAU; else { while (sweep < 0) sweep += TAU; } }
            else { sweep = a1 - a0; if (sweep <= -TAU) sweep = -TAU; else { while (sweep > 0) sweep -= TAU; } }
            double rr = Math.Max(rx, ry) * Scl();
            int n = Math.Max(8, Math.Min(64, (int)(Math.Abs(sweep) / TAU * Math.Max(12, rr * 1.2))));
            double cr = Math.Cos(rot), sr = Math.Sin(rot);
            var cur = Cur();
            for (int i = 0; i <= n; i++)
            {
                double t = a0 + sweep * i / n, px = Math.Cos(t) * rx, py = Math.Sin(t) * ry;
                double X = x + px * cr - py * sr, Y = y + px * sr + py * cr;
                if (i == 0 && cur.Count == 0) cur.Add(P(X, Y)); else lineTo(X, Y);
            }
        }
        public void rect(double x, double y, double w, double h) { moveTo(x, y); lineTo(x + w, y); lineTo(x + w, y + h); lineTo(x, y + h); closePath(); }

        // ---- 塗り ----
        Col Solid(object st) { var c = st is string s ? Col.Parse(s) : new Col(0, 0, 0, 1); c.a *= (float)globalAlpha; return c; }
        Col ColAt(object st, double lx, double ly)
        {
            if (st is Gradient g) { var c = g.At(lx, ly); c.a *= (float)globalAlpha; return c; }
            return Solid(st);
        }

        public void fill()
        {
            for (int i = 0; i < subs.Count; i++)
            {
                var poly = Clean(subs[i]); if (poly.Count < 3) continue;
                if (fillStyle is Gradient) FillGradient(poly); else Triangulate(poly, Solid(fillStyle));
            }
        }
        public void fillRect(double x, double y, double w, double h)
        {
            if (fillStyle is Gradient g)
            {
                int nx = 16, ny = 16; // 色が変わるので細かく分ける
                for (int i = 0; i < nx; i++) for (int j = 0; j < ny; j++)
                    {
                        double x0 = x + w * i / nx, x1 = x + w * (i + 1) / nx, y0 = y + h * j / ny, y1 = y + h * (j + 1) / ny;
                        Quad(x0, y0, x1, y0, x1, y1, x0, y1, ColAt(g, x0, y0), ColAt(g, x1, y0), ColAt(g, x1, y1), ColAt(g, x0, y1));
                    }
                return;
            }
            var c = Solid(fillStyle);
            Quad(x, y, x + w, y, x + w, y + h, x, y + h, c, c, c, c);
        }
        void Quad(double ax, double ay, double bx, double by, double cx, double cy, double dx, double dy, Col ca, Col cb, Col cc, Col cd)
        {
            var A = P(ax, ay); var B = P(bx, by); var C = P(cx, cy); var D = P(dx, dy);
            Tris.Add(new Vtx(A.Item1, A.Item2, ca)); Tris.Add(new Vtx(B.Item1, B.Item2, cb)); Tris.Add(new Vtx(C.Item1, C.Item2, cc));
            Tris.Add(new Vtx(A.Item1, A.Item2, ca)); Tris.Add(new Vtx(C.Item1, C.Item2, cc)); Tris.Add(new Vtx(D.Item1, D.Item2, cd));
        }

        // グラデーションの塗り: 重心から放射状に分けて、頂点ごとに色を計算(楕円・矩形向け)
        void FillGradient(List<(double x, double y)> poly)
        {
            var g = (Gradient)fillStyle; double cx = 0, cy = 0; foreach (var p in poly) { cx += p.x; cy += p.y; }
            cx /= poly.Count; cy /= poly.Count; int rings = 8;
            Col at(double X, double Y) { var l = Inv(X, Y); return ColAt(g, l.x, l.y); }
            for (int i = 0; i < poly.Count; i++)
            {
                var p0 = poly[i]; var p1 = poly[(i + 1) % poly.Count];
                for (int k = 0; k < rings; k++)
                {
                    double t0 = (double)k / rings, t1 = (double)(k + 1) / rings;
                    double ax = cx + (p0.x - cx) * t0, ay = cy + (p0.y - cy) * t0, bx = cx + (p1.x - cx) * t0, by = cy + (p1.y - cy) * t0;
                    double ex = cx + (p0.x - cx) * t1, ey = cy + (p0.y - cy) * t1, fx = cx + (p1.x - cx) * t1, fy = cy + (p1.y - cy) * t1;
                    if (k == 0) { Tris.Add(new Vtx(cx, cy, at(cx, cy))); Tris.Add(new Vtx(ex, ey, at(ex, ey))); Tris.Add(new Vtx(fx, fy, at(fx, fy))); }
                    else
                    {
                        Tris.Add(new Vtx(ax, ay, at(ax, ay))); Tris.Add(new Vtx(ex, ey, at(ex, ey))); Tris.Add(new Vtx(fx, fy, at(fx, fy)));
                        Tris.Add(new Vtx(ax, ay, at(ax, ay))); Tris.Add(new Vtx(fx, fy, at(fx, fy))); Tris.Add(new Vtx(bx, by, at(bx, by)));
                    }
                }
            }
        }
        (double x, double y) Inv(double X, double Y)
        {
            double det = m.a * m.d - m.b * m.c; if (Math.Abs(det) < 1e-12) return (X, Y);
            double x = X - m.e, y = Y - m.f; return ((m.d * x - m.c * y) / det, (-m.b * x + m.a * y) / det);
        }

        static List<(double x, double y)> Clean(List<(double x, double y)> s)
        {
            var r = new List<(double x, double y)>();
            foreach (var p in s) if (r.Count == 0 || Math.Abs(r[r.Count - 1].x - p.x) + Math.Abs(r[r.Count - 1].y - p.y) > 1e-6) r.Add(p);
            while (r.Count > 1 && Math.Abs(r[0].x - r[r.Count - 1].x) + Math.Abs(r[0].y - r[r.Count - 1].y) < 1e-6) r.RemoveAt(r.Count - 1);
            return r;
        }

        // 耳切り法で多角形を三角形に分ける(凹んだ形にも対応)
        void Triangulate(List<(double x, double y)> poly, Col c)
        {
            int n = poly.Count; var idx = new List<int>(); for (int i = 0; i < n; i++) idx.Add(i);
            double area = 0; for (int i = 0; i < n; i++) { var p = poly[i]; var q = poly[(i + 1) % n]; area += p.x * q.y - q.x * p.y; }
            double sgn = area >= 0 ? 1 : -1; int guard = 0;
            while (idx.Count > 3 && guard++ < 10000)
            {
                bool cut = false;
                for (int i = 0; i < idx.Count; i++)
                {
                    int i0 = idx[(i + idx.Count - 1) % idx.Count], i1 = idx[i], i2 = idx[(i + 1) % idx.Count];
                    var a = poly[i0]; var b = poly[i1]; var d = poly[i2];
                    double cr = ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)) * sgn;
                    if (cr <= 1e-9) continue;
                    bool inside = false;
                    foreach (var j in idx) { if (j == i0 || j == i1 || j == i2) continue; if (InTri(poly[j], a, b, d, sgn)) { inside = true; break; } }
                    if (inside) continue;
                    Tris.Add(new Vtx(a.x, a.y, c)); Tris.Add(new Vtx(b.x, b.y, c)); Tris.Add(new Vtx(d.x, d.y, c));
                    idx.RemoveAt(i); cut = true; break;
                }
                if (!cut) { // 自己交差などで切れないときは扇形で塗る
                    for (int i = 1; i + 1 < idx.Count; i++) { var a = poly[idx[0]]; var b = poly[idx[i]]; var d = poly[idx[i + 1]]; Tris.Add(new Vtx(a.x, a.y, c)); Tris.Add(new Vtx(b.x, b.y, c)); Tris.Add(new Vtx(d.x, d.y, c)); }
                    return;
                }
            }
            if (idx.Count == 3) { var a = poly[idx[0]]; var b = poly[idx[1]]; var d = poly[idx[2]]; Tris.Add(new Vtx(a.x, a.y, c)); Tris.Add(new Vtx(b.x, b.y, c)); Tris.Add(new Vtx(d.x, d.y, c)); }
        }
        static bool InTri((double x, double y) p, (double x, double y) a, (double x, double y) b, (double x, double y) c, double sgn)
        {
            double d1 = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) * sgn;
            double d2 = ((c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x)) * sgn;
            double d3 = ((a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x)) * sgn;
            return d1 >= 0 && d2 >= 0 && d3 >= 0;
        }

        // ---- 線 ----
        public void stroke()
        {
            var c = Solid(strokeStyle is Gradient ? "#ffffff" : strokeStyle);
            double w = Math.Max(0.6, lineWidth * Scl());
            for (int i = 0; i < subs.Count; i++)
            {
                var s = Clean(subs[i]); if (s.Count < 2) continue;
                if (closed[i]) s.Add(s[0]);
                if (dash != null) foreach (var seg in Dashes(s, dash, Scl())) Poly(seg, w, c, false);
                else Poly(s, w, c, closed[i]);
            }
        }
        static IEnumerable<List<(double x, double y)>> Dashes(List<(double x, double y)> s, double[] d, double sc)
        {
            double on = d[0] * sc, off = (d.Length > 1 ? d[1] : d[0]) * sc; bool draw = true; double left = on;
            var cur = new List<(double x, double y)> { s[0] };
            for (int i = 1; i < s.Count; i++)
            {
                var a = s[i - 1]; var b = s[i]; double L = Math.Sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)), pos = 0;
                while (L - pos > left)
                {
                    pos += left; double t = pos / L; var p = (a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
                    if (draw) { cur.Add(p); yield return cur; } cur = new List<(double x, double y)> { p };
                    draw = !draw; left = draw ? on : off;
                }
                left -= L - pos; cur.Add(b);
            }
            if (draw && cur.Count > 1) yield return cur;
        }
        void Poly(List<(double x, double y)> s, double w, Col c, bool isClosed)
        {
            double h = w / 2;
            for (int i = 1; i < s.Count; i++)
            {
                var a = s[i - 1]; var b = s[i]; double dx = b.x - a.x, dy = b.y - a.y, L = Math.Sqrt(dx * dx + dy * dy); if (L < 1e-9) continue;
                double nx = -dy / L * h, ny = dx / L * h;
                Tris.Add(new Vtx(a.x + nx, a.y + ny, c)); Tris.Add(new Vtx(b.x + nx, b.y + ny, c)); Tris.Add(new Vtx(b.x - nx, b.y - ny, c));
                Tris.Add(new Vtx(a.x + nx, a.y + ny, c)); Tris.Add(new Vtx(b.x - nx, b.y - ny, c)); Tris.Add(new Vtx(a.x - nx, a.y - ny, c));
            }
            if (w >= 1.5) // 継ぎ目と端を丸くする
            {
                bool round = lineCap == "round";
                for (int i = 0; i < s.Count; i++)
                {
                    bool end = !isClosed && (i == 0 || i == s.Count - 1);
                    if (end && !round) continue;
                    Dot(s[i].x, s[i].y, h, c);
                }
            }
        }
        void Dot(double x, double y, double r, Col c)
        {
            int n = r < 2 ? 6 : 10;
            for (int i = 0; i < n; i++)
            {
                double t0 = Math.PI * 2 * i / n, t1 = Math.PI * 2 * (i + 1) / n;
                Tris.Add(new Vtx(x, y, c)); Tris.Add(new Vtx(x + Math.Cos(t0) * r, y + Math.Sin(t0) * r, c)); Tris.Add(new Vtx(x + Math.Cos(t1) * r, y + Math.Sin(t1) * r, c));
            }
        }

        // ---- 文字 ----
        void ParseFont(out float size, out bool bold)
        {
            size = 10; bold = font.Contains("bold");
            foreach (var t in font.Split(' ')) if (t.EndsWith("px") && float.TryParse(t.Substring(0, t.Length - 2), NumberStyles.Float, CultureInfo.InvariantCulture, out var v)) size = v;
        }
        public void fillText(string t, double x, double y)
        {
            ParseFont(out var size, out var bold); var p = P(x, y);
            var it = new TextItem { text = t, x = (float)p.Item1, y = (float)p.Item2, size = (float)(size * Scl()), bold = bold, color = Solid(fillStyle), align = textAlign, baseline = textBaseline };
            if (lastStroke != null && lastStroke.text == t && Math.Abs(lastStroke.x - it.x) < 0.01 && Math.Abs(lastStroke.y - it.y) < 0.01)
            { it.outline = true; it.outlineColor = lastStroke.outlineColor; it.outlineWidth = lastStroke.outlineWidth; Texts.Remove(lastStroke); }
            lastStroke = null; Texts.Add(it);
        }
        public void strokeText(string t, double x, double y)
        {
            ParseFont(out var size, out var bold); var p = P(x, y);
            var it = new TextItem { text = t, x = (float)p.Item1, y = (float)p.Item2, size = (float)(size * Scl()), bold = bold, color = new Col(0, 0, 0, 0), align = textAlign, baseline = textBaseline, outline = true, outlineColor = Solid(strokeStyle), outlineWidth = (float)(lineWidth * Scl()) };
            lastStroke = it; Texts.Add(it);
        }

        public Gradient createRadialGradient(double x0, double y0, double r0, double x1, double y1, double r1) { return new Gradient { radial = true, x0 = x0, y0 = y0, r0 = r0, x1 = x1, y1 = y1, r1 = r1 }; }
        public Gradient createLinearGradient(double x0, double y0, double x1, double y1) { return new Gradient { x0 = x0, y0 = y0, x1 = x1, y1 = y1 }; }
    }
}
