// uGUI の部品をコードで作るための小道具。角丸の画像もコードで作る(画像ファイルは使わない)
using System;
using UnityEngine;
using UnityEngine.Events;
using UnityEngine.UI;

namespace CastleSiege.Game
{
    public static class Pal
    {
        public static readonly Color Bg = Hex("#f4f1ea"), Fg = Hex("#2a2a2a"), Card = Hex("#ffffff"), Line = Hex("#d8d2c4"), Acc = Hex("#2f6fdb"), Mut = Hex("#6b6b6b");
        public static readonly Color Gold = Hex("#ffd34d"), Dim = new Color(0, 0, 0, .78f), Dark = new Color(0, 0, 0, .9f), Tut = new Color(20 / 255f, 20 / 255f, 30 / 255f, .94f), TipBg = new Color(20 / 255f, 20 / 255f, 30 / 255f, .85f);
        public static Color Hex(string s) { ColorUtility.TryParseHtmlString(s, out var c); return c; }
    }

    public class Btn
    {
        public Button button; public Image bg, border, fill; public Text label; public RectTransform rt;
        public void SetSelected(bool on) { border.color = on ? Pal.Acc : Pal.Line; border.sprite = on ? UiKit.Border2 : UiKit.Border1; }
        public void SetDim(bool on) { var cg = rt.GetComponent<CanvasGroup>(); cg.alpha = on ? .45f : 1; }
        public void SetFill(float v) { if (fill == null) return; fill.rectTransform.anchorMax = new Vector2(1, Mathf.Clamp01(v)); }
    }

    public static class UiKit
    {
        public static Font Regular, Bold;
        public static Sprite Round, Border1, Border2;

        public static void Init()
        {
            Regular = Resources.Load<Font>("Fonts/BIZUDPGothic-Regular");
            Bold = Resources.Load<Font>("Fonts/BIZUDPGothic-Bold");
            if (Bold == null) Bold = Regular;
            if (Regular == null) Regular = Bold;
            Round = MakeSprite(0); Border1 = MakeSprite(1.5f); Border2 = MakeSprite(3);
        }

        // 角丸の四角(border=0 なら塗りつぶし、それ以外は枠だけ)。9 分割で伸ばして使う
        static Sprite MakeSprite(float border)
        {
            const int S = 32; const float R = 10;
            var tex = new Texture2D(S, S, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            var px = new Color32[S * S];
            for (int y = 0; y < S; y++) for (int x = 0; x < S; x++)
                {
                    // 角丸四角の縁までの距離(負なら内側)
                    float qx = Mathf.Abs(x + .5f - S / 2f) - (S / 2f - R), qy = Mathf.Abs(y + .5f - S / 2f) - (S / 2f - R);
                    float ox = Mathf.Max(qx, 0), oy = Mathf.Max(qy, 0);
                    float d = Mathf.Sqrt(ox * ox + oy * oy) + Mathf.Min(Mathf.Max(qx, qy), 0) - R;
                    float a = Mathf.Clamp01(.5f - d);
                    if (border > 0) a *= Mathf.Clamp01(d + border + .5f);
                    px[y * S + x] = new Color32(255, 255, 255, (byte)(a * 255));
                }
            tex.SetPixels32(px); tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, S, S), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, new Vector4(12, 12, 12, 12));
        }

        public static RectTransform Rect(string name, Transform parent)
        {
            var go = new GameObject(name, typeof(RectTransform)); go.transform.SetParent(parent, false); return (RectTransform)go.transform;
        }
        public static RectTransform Stretch(RectTransform rt, float l = 0, float t = 0, float r = 0, float b = 0)
        {
            rt.anchorMin = Vector2.zero; rt.anchorMax = Vector2.one; rt.offsetMin = new Vector2(l, b); rt.offsetMax = new Vector2(-r, -t); return rt;
        }
        public static Image Panel(Transform parent, string name, Color c, bool round = true)
        {
            var rt = Rect(name, parent); var im = rt.gameObject.AddComponent<Image>(); im.color = c;
            if (round) { im.sprite = Round; im.type = Image.Type.Sliced; }
            return im;
        }
        public static Text Label(Transform parent, string text, int size, Color c, TextAnchor anchor = TextAnchor.MiddleLeft, bool bold = false)
        {
            var rt = Rect("text", parent); var t = rt.gameObject.AddComponent<Text>();
            t.font = bold ? Bold : Regular; t.fontSize = size; t.color = c; t.alignment = anchor; t.text = text; t.supportRichText = true;
            t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; t.raycastTarget = false; t.lineSpacing = 1.1f;
            return t;
        }
        public static LayoutElement Layout(Component c, float minH = -1, float prefH = -1, float flexH = -1, float minW = -1, float prefW = -1, float flexW = -1)
        {
            var le = c.GetComponent<LayoutElement>(); if (le == null) le = c.gameObject.AddComponent<LayoutElement>(); // Unity の null は ?? が効かないので if で書く
            le.minHeight = minH; le.preferredHeight = prefH; le.flexibleHeight = flexH; le.minWidth = minW; le.preferredWidth = prefW; le.flexibleWidth = flexW; return le;
        }
        public static HorizontalLayoutGroup HRow(Transform t, float spacing = 4, int pad = 0)
        {
            var h = t.gameObject.AddComponent<HorizontalLayoutGroup>(); h.spacing = spacing; h.padding = new RectOffset(pad, pad, pad, pad);
            h.childControlWidth = true; h.childControlHeight = true; h.childForceExpandWidth = true; h.childForceExpandHeight = true; h.childAlignment = TextAnchor.MiddleCenter; return h;
        }
        public static VerticalLayoutGroup VCol(Transform t, float spacing = 4, int pad = 0)
        {
            var v = t.gameObject.AddComponent<VerticalLayoutGroup>(); v.spacing = spacing; v.padding = new RectOffset(pad, pad, pad, pad);
            v.childControlWidth = true; v.childControlHeight = true; v.childForceExpandWidth = true; v.childForceExpandHeight = false; v.childAlignment = TextAnchor.UpperCenter; return v;
        }

        public static Btn Button(Transform parent, string text, int size, UnityAction onClick, bool withFill = false)
        {
            var b = new Btn();
            b.bg = Panel(parent, "btn", Pal.Card); b.rt = b.bg.rectTransform; b.rt.gameObject.AddComponent<CanvasGroup>();
            if (withFill)
            {
                b.fill = Panel(b.rt, "fill", new Color(59 / 255f, 130 / 255f, 246 / 255f, .55f));
                var f = b.fill.rectTransform; f.anchorMin = Vector2.zero; f.anchorMax = new Vector2(1, 0); f.offsetMin = f.offsetMax = Vector2.zero; b.fill.raycastTarget = false;
            }
            b.border = Panel(b.rt, "border", Pal.Line); b.border.sprite = Border1; Stretch(b.border.rectTransform); b.border.raycastTarget = false;
            b.label = Label(b.rt, text, size, Pal.Fg, TextAnchor.MiddleCenter, true); Stretch(b.label.rectTransform, 2, 1, 2, 1); // ボタンの文字は太字で読みやすく
            b.label.horizontalOverflow = HorizontalWrapMode.Wrap;
            b.button = b.rt.gameObject.AddComponent<Button>(); b.button.targetGraphic = b.bg;
            var cb = b.button.colors; cb.pressedColor = new Color(.85f, .85f, .85f); b.button.colors = cb;
            if (onClick != null) b.button.onClick.AddListener(onClick);
            return b;
        }

        public static void Clear(Transform t) { for (int i = t.childCount - 1; i >= 0; i--) UnityEngine.Object.Destroy(t.GetChild(i).gameObject); }

        /// 縦にスクロールする領域を作り、中身を入れる Transform を返す
        public static RectTransform Scroll(Transform parent, out ScrollRect sr)
        {
            var view = Rect("scroll", parent);
            var vim = view.gameObject.AddComponent<Image>(); vim.color = new Color(0, 0, 0, 0.001f);
            view.gameObject.AddComponent<RectMask2D>();
            sr = view.gameObject.AddComponent<ScrollRect>(); sr.horizontal = false; sr.movementType = ScrollRect.MovementType.Clamped; sr.scrollSensitivity = 30;
            var content = Rect("content", view); content.anchorMin = new Vector2(0, 1); content.anchorMax = new Vector2(1, 1); content.pivot = new Vector2(.5f, 1); content.offsetMin = content.offsetMax = Vector2.zero;
            var v = VCol(content, 6, 8); v.childForceExpandHeight = false;
            content.gameObject.AddComponent<ContentSizeFitter>().verticalFit = ContentSizeFitter.FitMode.PreferredSize;
            sr.viewport = view; sr.content = content; return content;
        }

        /// 絵文字を取り除く(Unity の WebGL では表示できないため)
        public static string NoEmoji(string s)
        {
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < s.Length; i++)
            {
                char c = s[i];
                if (char.IsSurrogate(c) || c == '️' || (c >= '☀' && c <= '➿') || (c >= '⬀' && c <= '⯿')) continue;
                sb.Append(c);
            }
            return sb.ToString().Trim();
        }
    }
}
