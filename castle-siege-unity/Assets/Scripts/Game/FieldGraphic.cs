// Canvas2D に描いた三角形を、uGUI のメッシュとして表示する。
// 1つのメッシュの頂点数には上限があるので、多いときは子の Graphic に分けて表示する。
using System.Collections.Generic;
using CastleSiege.Render;
using UnityEngine;
using UnityEngine.UI;

namespace CastleSiege.Game
{
    public class FieldGraphic : MaskableGraphic
    {
        const int MaxVerts = 60000;
        public Canvas2D Source;
        public int Offset, Count; // Source.Tris の、このメッシュが受け持つ範囲
        readonly List<FieldGraphic> extra = new List<FieldGraphic>();
        readonly List<UIVertex> buf = new List<UIVertex>();

        public static FieldGraphic Create(Transform parent, string name)
        {
            // CanvasRenderer を先に付けておく(自動で付かない場合があり、無いと画面全体の描画が止まる)
            var go = new GameObject(name, typeof(RectTransform), typeof(CanvasRenderer));
            go.transform.SetParent(parent, false);
            var rt = (RectTransform)go.transform; rt.anchorMin = Vector2.zero; rt.anchorMax = Vector2.one; rt.offsetMin = rt.offsetMax = Vector2.zero;
            var g = go.AddComponent<FieldGraphic>(); g.raycastTarget = false; return g;
        }

        // 念のため: CanvasRenderer が無ければここで付ける(無いと画面全体の描画が止まる)
        protected override void OnEnable()
        {
            if (GetComponent<CanvasRenderer>() == null) gameObject.AddComponent<CanvasRenderer>();
            base.OnEnable();
        }

        /// Source の内容を表示し直す
        public void Refresh()
        {
            int total = Source != null ? Source.Tris.Count : 0;
            int chunks = Mathf.Max(1, (total + MaxVerts - 1) / MaxVerts);
            while (extra.Count < chunks - 1) { var g = Create(transform, "chunk"); extra.Add(g); }
            Offset = 0; Count = Mathf.Min(total, MaxVerts); SetVerticesDirty();
            for (int i = 0; i < extra.Count; i++)
            {
                var g = extra[i]; g.Source = Source; g.Offset = (i + 1) * MaxVerts; g.Count = Mathf.Clamp(total - g.Offset, 0, MaxVerts);
                g.gameObject.SetActive(g.Count > 0); g.SetVerticesDirty();
            }
        }

        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear(); if (Source == null || Count <= 0) return;
            var r = rectTransform.rect; float k = r.height / (float)Cfg.H;
            buf.Clear();
            var tris = Source.Tris; int end = Mathf.Min(tris.Count, Offset + Count);
            end -= (end - Offset) % 3;
            for (int i = Offset; i < end; i++)
            {
                var v = tris[i];
                var uv = UIVertex.simpleVert;
                uv.position = new Vector3(r.xMin + v.x * k, r.yMax - v.y * k, 0);
                uv.color = new Color(v.c.r, v.c.g, v.c.b, v.c.a);
                buf.Add(uv);
            }
            vh.AddUIVertexTriangleStream(buf);
        }
    }

    /// 戦場の文字(陣形名・数字など)を uGUI の Text で表示する。毎フレーム使い回す
    public class FieldTexts : MonoBehaviour
    {
        public Font Regular, Bold;
        readonly List<Text> pool = new List<Text>();

        public void Show(List<TextItem> items, RectTransform field)
        {
            var r = ((RectTransform)transform).rect; float k = r.height / (float)Cfg.H; int n = 0;
            foreach (var it in items)
            {
                if (string.IsNullOrEmpty(it.text) || (it.color.a <= 0.01f && !it.outline)) continue;
                if (it.color.a <= 0.01f) continue; // 縁取りだけの文字は、後の fillText と合わせて描く
                Text t;
                if (n < pool.Count) t = pool[n]; else { t = NewText(); pool.Add(t); }
                n++;
                t.gameObject.SetActive(true);
                t.text = it.text; t.font = it.bold && Bold != null ? Bold : Regular;
                t.fontSize = Mathf.Max(1, Mathf.RoundToInt(it.size * k));
                t.color = new Color(it.color.r, it.color.g, it.color.b, it.color.a);
                var o = t.GetComponent<Outline>(); o.enabled = it.outline;
                if (it.outline) { o.effectColor = new Color(it.outlineColor.r, it.outlineColor.g, it.outlineColor.b, it.outlineColor.a * it.color.a); var d = Mathf.Max(0.5f, it.outlineWidth * k * 0.5f); o.effectDistance = new Vector2(d, -d); }
                var rt = t.rectTransform; rt.anchoredPosition = new Vector2(r.xMin + it.x * k, r.yMax - it.y * k);
            }
            for (int i = n; i < pool.Count; i++) if (pool[i].gameObject.activeSelf) pool[i].gameObject.SetActive(false);
        }

        Text NewText()
        {
            var go = new GameObject("t", typeof(RectTransform), typeof(CanvasRenderer));
            go.transform.SetParent(transform, false);
            var rt = (RectTransform)go.transform; rt.anchorMin = rt.anchorMax = new Vector2(0.5f, 0.5f); rt.pivot = new Vector2(0.5f, 0.5f); rt.sizeDelta = new Vector2(300, 40);
            var t = go.AddComponent<Text>(); t.alignment = TextAnchor.MiddleCenter; t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow; t.raycastTarget = false;
            go.AddComponent<Outline>();
            return t;
        }
    }
}
