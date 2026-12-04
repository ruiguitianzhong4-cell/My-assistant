// 陣形戦記 〜城攻めRTS〜 Unity版の本体。
// シーンに何も置かなくても、起動時にこのスクリプトが画面をすべてコードで組み立てる。
// ブラウザ版(castle-siege-fixed.html)の画面・操作・案内を移植している。
using System;
using System.Collections.Generic;
using System.Linq;
using CastleSiege.Render;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace CastleSiege.Game
{
    public class GameApp : MonoBehaviour
    {
        static bool booted;
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (booted) return; booted = true;
            var go = new GameObject("GameApp"); DontDestroyOnLoad(go); go.AddComponent<GameApp>();
        }

        // ---- 状態 ----
        Sim S; Synth synth;
        string sel = "sword"; int fi; float spd = 1; bool paused, tpz, guided, tipOn;
        int dif; readonly Dictionary<string, int> lastFi = new Dictionary<string, int>();
        List<string> preset; readonly HashSet<string> tips = new HashSet<string>();
        int tutI = -1; float tipUntil;

        // ---- 画面 ----
        Canvas canvas; CanvasScaler scaler; RectTransform column, top, field, fieldBox, handRow, fmRow, skRow;
        Text timeText, wxText, costText, hintText, tipText, resultText; Image costFill;
        Btn muteBtn, speedBtn; FieldGraphic bgG, fgG; FieldTexts texts; Canvas2D bgC = new Canvas2D(), fgC = new Canvas2D();
        RectTransform deckPanel, rulesPanel, resultPanel, tutBox, tipBox, rulesContent; ScrollRect rulesScroll;
        Image highlight; RectTransform hlTarget; readonly Vector3[] corners = new Vector3[4]; readonly List<Btn> hand = new List<Btn>(), skills = new List<Btn>();

        static readonly (string t, string hl, string next, bool sum)[] TS = {
            ("目的: 画面上のお城のHPを0にすれば勝ちです。制限時間内に壊しましょう。自陣の後ろの大将が倒されると負けです。", null, "btn", false),
            ("コスト: 上のバーと数字です。時間で回復し、ユニットを出すたびに減ります。", "top", "btn", false),
            ("1) 手札から、出したいユニットをタップして選びます。まずはコストの安いユニットがおすすめです。", "hand", "sel", false),
            ("2) 陣形を選びます。同じ種類で同じ陣形の味方を近くに出すと、陣形が成立して強くなります。今はそのままで大丈夫です。", "fm", "btn", false),
            ("3) 青いエリア(点線より下)をタップして、召喚しましょう。", "field", "sum", true),
            ("召喚したユニットは自動で進んで戦います。コストが溜まったら続けて出しましょう。困ったら、右上の「ルール」で説明を見られます。", null, "btn", false),
        };

        void Awake()
        {
            Application.targetFrameRate = 60;
            UiKit.Init();
            synth = gameObject.AddComponent<Synth>();
            dif = Mathf.Clamp(PlayerPrefs.GetInt("csg_dif", 1), 0, 2);
            synth.Mute = PlayerPrefs.GetInt("csg_mute", 0) == 1;
            SetupCamera(); SetupEventSystem(); Build();
            Painter.Background(bgC); bgG.Source = bgC; bgG.Refresh();
            ShowDeck();
        }

        void SetupCamera()
        {
            var cam = Camera.main;
            if (cam == null) { cam = new GameObject("Main Camera").AddComponent<Camera>(); cam.tag = "MainCamera"; cam.orthographic = true; }
            cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = Pal.Bg;
        }

        void SetupEventSystem()
        {
            if (EventSystem.current != null) return;
            var es = new GameObject("EventSystem"); es.AddComponent<EventSystem>(); DontDestroyOnLoad(es);
            var t = Type.GetType("UnityEngine.InputSystem.UI.InputSystemUIInputModule, Unity.InputSystem");
            if (t != null)
            {
                var m = es.AddComponent(t); // 新しい Input System を使うプロジェクト用。標準の操作を割り当てる
                var a = t.GetMethod("AssignDefaultActions"); if (a != null) a.Invoke(m, null);
            }
            else es.AddComponent<StandaloneInputModule>();
        }

        // ================= 画面の組み立て =================
        void Build()
        {
            var cgo = new GameObject("Canvas", typeof(RectTransform)); DontDestroyOnLoad(cgo);
            canvas = cgo.AddComponent<Canvas>(); canvas.renderMode = RenderMode.ScreenSpaceOverlay; canvas.pixelPerfect = true; // 文字をくっきり表示する
            scaler = cgo.AddComponent<CanvasScaler>(); scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize; scaler.referenceResolution = new Vector2(420, 800); // unityroom の 450×800 でちょうど等倍になり、文字がにじまない
            cgo.AddComponent<GraphicRaycaster>();
            var bg = UiKit.Panel(cgo.transform, "bg", Pal.Bg, false); UiKit.Stretch(bg.rectTransform); bg.raycastTarget = false;

            column = UiKit.Rect("column", cgo.transform);
            column.anchorMin = new Vector2(.5f, 0); column.anchorMax = new Vector2(.5f, 1); column.sizeDelta = new Vector2(420, 0); column.anchoredPosition = Vector2.zero;
            var v = UiKit.VCol(column, 4, 6);

            // 上の帯: 残り時間・天気・コスト・ボタン
            top = UiKit.Rect("top", column); UiKit.Layout(top, 34, 34, 0);
            var h = UiKit.HRow(top, 6); h.childForceExpandWidth = false; h.childForceExpandHeight = false;
            timeText = UiKit.Label(top, "残り 240秒", 14, Pal.Fg); UiKit.Layout(timeText, -1, -1, -1, 84, 84);
            wxText = UiKit.Label(top, "", 13, Pal.Fg); UiKit.Layout(wxText, -1, -1, -1, 40, 40);
            var bar = UiKit.Panel(top, "bar", Pal.Line); UiKit.Layout(bar, 14, 14, -1, 40, 60, 1);
            costFill = UiKit.Panel(bar.transform, "fill", Pal.Acc); var cf = costFill.rectTransform; cf.anchorMin = Vector2.zero; cf.anchorMax = new Vector2(.5f, 1); cf.offsetMin = cf.offsetMax = Vector2.zero;
            costText = UiKit.Label(top, "5", 14, Pal.Fg, TextAnchor.MiddleCenter, true); costText.horizontalOverflow = HorizontalWrapMode.Overflow; UiKit.Layout(costText, -1, -1, -1, 24, 24); // 「10」が縦に折り返さないように
            var rb = UiKit.Button(top, "ルール", 11, ShowRules); UiKit.Layout(rb.rt, 30, 30, -1, 44, 44);
            var rm = UiKit.Button(top, "編成", 11, ShowRec); UiKit.Layout(rm.rt, 30, 30, -1, 38, 38);
            muteBtn = UiKit.Button(top, synth.Mute ? "消音" : "音", 11, () => { synth.Mute = !synth.Mute; PlayerPrefs.SetInt("csg_mute", synth.Mute ? 1 : 0); PlayerPrefs.Save(); muteBtn.label.text = synth.Mute ? "消音" : "音"; });
            UiKit.Layout(muteBtn.rt, 30, 30, -1, 38, 38);
            speedBtn = UiKit.Button(top, "×1", 12, () => { spd = spd == 1 ? 1.5f : spd == 1.5f ? 2 : 1; speedBtn.label.text = "×" + spd; });
            UiKit.Layout(speedBtn.rt, 30, 30, -1, 36, 36);

            // 戦場
            fieldBox = UiKit.Rect("fieldBox", column); UiKit.Layout(fieldBox, 200, -1, 1);
            field = UiKit.Rect("field", fieldBox);
            field.anchorMin = field.anchorMax = field.pivot = new Vector2(.5f, .5f);
            var fit = field.gameObject.AddComponent<FieldFit>();
            var hit = field.gameObject.AddComponent<Image>(); hit.color = new Color(0, 0, 0, 0.001f);
            field.gameObject.AddComponent<RectMask2D>();
            field.gameObject.AddComponent<FieldInput>().App = this;
            bgG = FieldGraphic.Create(field, "background"); fgG = FieldGraphic.Create(field, "foreground");
            var tgo = UiKit.Rect("texts", field); UiKit.Stretch(tgo); texts = tgo.gameObject.AddComponent<FieldTexts>(); texts.Regular = UiKit.Regular; texts.Bold = UiKit.Bold;
            tgo.pivot = new Vector2(.5f, .5f);

            // 手札・陣形・スキル
            handRow = UiKit.Rect("hand", column); UiKit.Layout(handRow, 46, 46, 0); UiKit.HRow(handRow, 4);
            fmRow = UiKit.Rect("forms", column); UiKit.Layout(fmRow, 42, 42, 0); UiKit.HRow(fmRow, 4);
            skRow = UiKit.Rect("skills", column); UiKit.Layout(skRow, 42, 42, 0); UiKit.HRow(skRow, 4);
            hintText = UiKit.Label(column, "", 11, Pal.Mut); UiKit.Layout(hintText, 16, 16, 0);

            // 戦場の上に重ねるもの: 案内・ひとこと・結果
            tipBox = UiKit.Panel(fieldBox, "tip", Pal.TipBg).rectTransform; Anchor(tipBox, 8, 8, 8, 40); tipBox.GetComponent<Image>().raycastTarget = false;
            tipText = UiKit.Label(tipBox, "", 12, Color.white); UiKit.Stretch(tipText.rectTransform, 10, 4, 10, 4); tipBox.gameObject.SetActive(false);

            tutBox = UiKit.Panel(fieldBox, "tutorial", Pal.Tut).rectTransform; Anchor(tutBox, 6, 6, 6, 120); tutBox.gameObject.SetActive(false);
            var tutBorder = UiKit.Panel(tutBox, "border", Pal.Gold); tutBorder.sprite = UiKit.Border2; UiKit.Stretch(tutBorder.rectTransform); tutBorder.raycastTarget = false;

            resultPanel = UiKit.Panel(fieldBox, "result", Pal.Dim).rectTransform; UiKit.Stretch(resultPanel); resultPanel.gameObject.SetActive(false);
            var rv = UiKit.VCol(resultPanel, 12, 20); rv.childAlignment = TextAnchor.MiddleCenter; rv.childForceExpandWidth = false;
            resultText = UiKit.Label(resultPanel, "", 20, Color.white, TextAnchor.MiddleCenter); UiKit.Layout(resultText, 70, 70, -1, 280, 280);
            var again = UiKit.Button(resultPanel, "同じデッキでもう一度", 15, () => { resultPanel.gameObject.SetActive(false); Init(S.Deck.ToList()); }); UiKit.Layout(again.rt, 44, 44, -1, 240, 240);
            var back = UiKit.Button(resultPanel, "デッキ選択へ", 15, () => { resultPanel.gameObject.SetActive(false); ShowDeck(); }); UiKit.Layout(back.rt, 44, 44, -1, 240, 240);

            // 画面全体に重ねるもの: デッキ選択・ルール
            deckPanel = UiKit.Panel(column, "deck", Pal.Dark, false).rectTransform; UiKit.Layout(deckPanel).ignoreLayout = true; UiKit.Stretch(deckPanel, 0, 46, 0, 0);
            rulesPanel = UiKit.Panel(column, "rules", Pal.Dark, false).rectTransform; UiKit.Layout(rulesPanel).ignoreLayout = true; UiKit.Stretch(rulesPanel, 0, 46, 0, 0);
            var close = UiKit.Button(rulesPanel, "閉じる", 14, CloseRules); var crt = close.rt; crt.anchorMin = new Vector2(0, 1); crt.anchorMax = new Vector2(0, 1); crt.pivot = new Vector2(0, 1); crt.sizeDelta = new Vector2(90, 36); crt.anchoredPosition = new Vector2(8, -6);
            var sv = UiKit.Rect("sv", rulesPanel); UiKit.Stretch(sv, 0, 48, 0, 0); rulesContent = UiKit.Scroll(sv, out rulesScroll); UiKit.Stretch((RectTransform)rulesScroll.transform);
            rulesPanel.gameObject.SetActive(false);

            highlight = UiKit.Panel(cgo.transform, "highlight", Pal.Gold); highlight.sprite = UiKit.Border2; highlight.rectTransform.anchorMin = highlight.rectTransform.anchorMax = new Vector2(.5f, .5f); highlight.raycastTarget = false; highlight.gameObject.SetActive(false);
        }

        static void Anchor(RectTransform rt, float l, float t, float r, float h)
        {
            rt.anchorMin = new Vector2(0, 1); rt.anchorMax = new Vector2(1, 1); rt.pivot = new Vector2(.5f, 1); rt.offsetMin = new Vector2(l, -t - h); rt.offsetMax = new Vector2(-r, -t);
        }

        // ================= 試合 =================
        void Init(List<string> deck)
        {
            if (!guided) { PlayerPrefs.SetString("csg_deck", string.Join(",", deck)); PlayerPrefs.Save(); }
            S = new Sim(null);
            S.OnSound += k => synth.Play(k);
            S.OnTip += Tip;
            S.OnEnd += (win, text) => { resultText.text = text + "\n<size=14>" + Mathf.FloorToInt((float)S.T) + "秒 / 城HP " + Math.Max(0, Math.Ceiling(S.Hp)) + "</size>"; resultPanel.gameObject.SetActive(true); resultPanel.SetAsLastSibling(); };
            S.Init(deck, dif);
            sel = deck[0]; fi = lastFi.TryGetValue(sel, out var f0) ? f0 : 0;
            resultPanel.gameObject.SetActive(false); deckPanel.gameObject.SetActive(false);
            var wx = Cfg.WX[S.Wx]; wxText.text = wx[1];
            hintText.text = Cfg.Diff[dif].Name + " / 天気: " + wx[1] + "(" + wx[2] + ")";
            BuildHand(); BuildFm(); BuildSk(); TutStart();
        }

        void Update()
        {
            scaler.matchWidthOrHeight = (float)Screen.width / Mathf.Max(1, Screen.height) < 420f / 800f ? 0 : 1;
            float dt = Mathf.Min(.1f, Time.unscaledDeltaTime);
            if (S != null)
            {
                if (!S.Over && !paused && !tpz)
                {
                    int n = Mathf.Max(1, Mathf.CeilToInt(dt * spd / .03f));
                    for (int i = 0; i < n && !S.Over; i++) S.Step(dt * spd / n);
                }
                fgC.Clear(); Painter.Draw(fgC, S); fgG.Source = fgC; fgG.Refresh(); texts.Show(fgC.Texts, field);
                UpdateUi();
            }
            if (tipBox.gameObject.activeSelf && Time.unscaledTime > tipUntil) tipBox.gameObject.SetActive(false);
            if (highlight.gameObject.activeSelf && hlTarget != null)
            {
                // 案内で示す場所に、光る枠を重ねる(画面の座標で合わせる)
                var c = Pal.Gold; c.a = .2f + .8f * Mathf.PingPong(Time.unscaledTime, 1); highlight.color = c;
                hlTarget.GetWorldCorners(corners); var hr = highlight.rectTransform; float sf = Mathf.Max(.01f, canvas.scaleFactor);
                hr.position = (corners[0] + corners[2]) * .5f; hr.sizeDelta = new Vector2((corners[2].x - corners[0].x) / sf + 6, (corners[2].y - corners[0].y) / sf + 6);
            }
        }

        void UpdateUi()
        {
            timeText.text = "残り <b>" + Math.Max(0, Math.Ceiling(Cfg.Time - S.T)) + "</b>秒";
            costFill.rectTransform.anchorMax = new Vector2((float)(S.Pc / Cfg.CostMax), 1);
            costText.text = Math.Floor(S.Pc).ToString();
            for (int i = 0; i < hand.Count; i++)
            {
                var k = S.Deck[i]; hand[i].SetSelected(k == sel); hand[i].SetDim(S.Pc < Cfg.U[k].Cost || S.AtLimit("p", k));
            }
            for (int i = 0; i < skills.Count; i++)
            {
                var k = S.Deck[i]; float v = Mathf.Min(1, (float)(S.Gauge("p", k) / Cfg.U[k].Sp));
                bool on = v >= 1 && S.Units.Any(u => u.side == "p" && u.type == k);
                if (on) Tip("skill", "スキルの枠が光りました。ボタンを押すと、場にいるその種類全員に発動します");
                skills[i].SetFill(v); skills[i].SetSelected(on);
            }
        }

        public void FieldTap(float x, float y)
        {
            if (S == null || S.Over) return;
            if (S.PlayerSummon(sel, fi, x, y)) TutEv("sum");
        }

        void BuildHand()
        {
            UiKit.Clear(handRow); hand.Clear();
            foreach (var k in S.Deck)
            {
                var D = Cfg.U[k]; var key = k;
                var b = UiKit.Button(handRow, D.Name + "\n<size=10>コスト" + D.Cost + "</size>", 12, () => { sel = key; fi = lastFi.TryGetValue(key, out var f) ? f : 0; BuildFm(); TutEv("sel"); });
                hand.Add(b);
            }
        }

        void BuildFm()
        {
            UiKit.Clear(fmRow); var forms = Cfg.FormsOf(sel);
            for (int i = 0; i < forms.Length; i++)
            {
                var f = forms[i]; int idx = i;
                var extra = f.Id == "line" ? " 隣接で攻+20%" : f.Id == "circle" ? " 攻+10%" : "";
                var b = UiKit.Button(fmRow, f.Name + "\n<size=11>" + (f.Min > 1 ? f.Min + "体〜 " : "") + f.Desc + extra + "</size>", 13, () => { fi = idx; lastFi[sel] = idx; BuildFm(); });
                b.SetSelected(i == fi);
            }
        }

        void BuildSk()
        {
            UiKit.Clear(skRow); skills.Clear();
            foreach (var k in S.Deck)
            {
                var key = k;
                var b = UiKit.Button(skRow, Cfg.U[k].Name + "\n<size=12>" + Cfg.SkillName[k] + "</size>", 10, () => { if (S != null && !S.Over) S.CastU("p", key); }, true);
                skills.Add(b);
            }
        }

        // ================= 案内 =================
        void Tip(string k, string t)
        {
            if (!tipOn || tips.Contains(k)) return; tips.Add(k);
            tipText.text = UiKit.NoEmoji(t); tipBox.gameObject.SetActive(true); tipBox.SetAsLastSibling(); tipUntil = Time.unscaledTime + 6;
        }

        void TutStart()
        {
            tipOn = guided; guided = false; tips.Clear(); tipBox.gameObject.SetActive(false); tutI = -1; tpz = false; tutBox.gameObject.SetActive(false); highlight.gameObject.SetActive(false);
            if (!tipOn) return; tutI = 0; tpz = true; TutShow();
        }

        void TutShow()
        {
            var st = TS[tutI];
            RectTransform target = st.hl == "top" ? top : st.hl == "hand" ? handRow : st.hl == "fm" ? fmRow : st.hl == "field" ? field : null;
            if (target != null)
            {
                hlTarget = target; highlight.gameObject.SetActive(true); highlight.rectTransform.SetAsLastSibling();
            }
            else { hlTarget = null; highlight.gameObject.SetActive(false); }
            if (st.sum) S.Pc = Math.Max(S.Pc, Cfg.CostMax);
            for (int i = tutBox.childCount - 1; i >= 1; i--) Destroy(tutBox.GetChild(i).gameObject); // 枠(0番)以外を作り直す
            var t = UiKit.Label(tutBox, (tutI + 1) + "/" + TS.Length + "  " + st.t, 13, Color.white, TextAnchor.UpperLeft);
            UiKit.Stretch(t.rectTransform, 10, 8, 10, 40);
            var row = UiKit.Rect("row", tutBox); row.anchorMin = new Vector2(0, 0); row.anchorMax = new Vector2(1, 0); row.pivot = new Vector2(.5f, 0); row.offsetMin = new Vector2(10, 8); row.offsetMax = new Vector2(-10, 38);
            var h = UiKit.HRow(row, 8); h.childForceExpandWidth = false; h.childAlignment = TextAnchor.MiddleLeft;
            if (st.next == "btn") { var n = UiKit.Button(row, tutI == TS.Length - 1 ? "OK、はじめる" : "次へ", 12, TutNext); UiKit.Layout(n.rt, -1, -1, -1, 110, 110); }
            else { var note = UiKit.Label(row, "(操作すると、次へ進みます)", 11, new Color(1, 1, 1, .8f)); UiKit.Layout(note, -1, -1, -1, 170, 170); }
            var sk = UiKit.Button(row, "スキップ", 12, TutFin); UiKit.Layout(sk.rt, -1, -1, -1, 80, 80);
            tutBox.gameObject.SetActive(true); tutBox.SetAsLastSibling();
        }
        void TutNext() { tutI++; if (tutI >= TS.Length) { TutFin(); return; } TutShow(); }
        void TutEv(string n) { if (tutI >= 0 && tutI < TS.Length && TS[tutI].next == n) TutNext(); }
        void TutFin() { tutI = -1; tpz = false; tutBox.gameObject.SetActive(false); highlight.gameObject.SetActive(false); }

        // ================= デッキ選択 =================
        void ShowDeck()
        {
            var saved = (preset ?? (PlayerPrefs.GetString("csg_deck", "").Split(',').ToList())).Where(k => Cfg.U.ContainsKey(k) && !Cfg.U[k].Fixed).Distinct().Take(Cfg.Deck);
            var pick = new List<string>(saved); preset = null;
            deckPanel.gameObject.SetActive(true); deckPanel.SetAsLastSibling();
            void Render()
            {
                UiKit.Clear(deckPanel);
                var sv = UiKit.Rect("sv", deckPanel); UiKit.Stretch(sv); var content = UiKit.Scroll(sv, out var sr); UiKit.Stretch((RectTransform)sr.transform);
                var title = UiKit.Label(content, "デッキを" + Cfg.Deck + "体選ぶ (" + pick.Count + "/" + Cfg.Deck + ")", 18, Color.white, TextAnchor.MiddleCenter, true); UiKit.Layout(title, 30, 30);
                var bg = UiKit.Button(content, "はじめての人用(おすすめ編成+案内つきで始める)", 13, () => { guided = true; Init(Cfg.Beginner.ToList()); }); UiKit.Layout(bg.rt, 40, 40);
                var links = UiKit.Rect("links", content); UiKit.Layout(links, 34, 34); UiKit.HRow(links, 6);
                UiKit.Button(links, "ルール", 12, ShowRules); UiKit.Button(links, "おすすめ編成", 12, ShowRec);
                var grid = UiKit.Rect("grid", content); var gl = grid.gameObject.AddComponent<GridLayoutGroup>(); gl.cellSize = new Vector2(124, 42); gl.spacing = new Vector2(6, 6); gl.childAlignment = TextAnchor.UpperCenter; gl.constraint = GridLayoutGroup.Constraint.FixedColumnCount; gl.constraintCount = 3;
                UiKit.Layout(grid, 7 * 48, 7 * 48);
                foreach (var k in Cfg.Keys)
                {
                    var D = Cfg.U[k]; var key = k;
                    var b = UiKit.Button(grid, D.Name + "\n<size=10>コスト" + D.Cost + "</size>", 13, () => { if (pick.Contains(key)) pick.Remove(key); else if (pick.Count < Cfg.Deck) pick.Add(key); Render(); });
                    b.SetSelected(pick.Contains(k));
                }
                var dl = UiKit.Label(content, "難易度(CPUのコスト回復の速さ)", 14, Color.white, TextAnchor.MiddleCenter); UiKit.Layout(dl, 24, 24);
                var drow = UiKit.Rect("dif", content); UiKit.Layout(drow, 44, 44); UiKit.HRow(drow, 6);
                for (int i = 0; i < Cfg.Diff.Length; i++)
                {
                    int idx = i; var d = Cfg.Diff[i];
                    var b = UiKit.Button(drow, d.Name + "\n<size=9>CPUのコスト回復×" + d.CostMul + "</size>", 12, () => { dif = idx; PlayerPrefs.SetInt("csg_dif", dif); PlayerPrefs.Save(); Render(); });
                    b.SetSelected(i == dif);
                }
                var go = UiKit.Button(content, "開始", 16, () => { if (pick.Count == Cfg.Deck) Init(pick.ToList()); }); UiKit.Layout(go.rt, 46, 46);
                go.button.interactable = pick.Count == Cfg.Deck; go.SetDim(pick.Count != Cfg.Deck);
                var lic = UiKit.Label(content, "フォント: BIZ UDPGothic (SIL Open Font License 1.1)", 9, new Color(1, 1, 1, .5f), TextAnchor.MiddleCenter); UiKit.Layout(lic, 16, 16);
            }
            Render();
        }

        // ================= ルール・おすすめ編成 =================
        static string Sec(string t, IEnumerable<string> a)
        {
            return "\n<size=15><b><color=#ffd34d>" + t + "</color></b></size>\n" + string.Join("\n", a.Select(x => "・" + x));
        }

        void OpenRules() { paused = true; rulesPanel.gameObject.SetActive(true); rulesPanel.SetAsLastSibling(); UiKit.Clear(rulesContent); rulesScroll.verticalNormalizedPosition = 1; }
        void CloseRules() { rulesPanel.gameObject.SetActive(false); paused = false; }

        void ShowRules()
        {
            OpenRules();
            var h = Sec("基本ルール", new[] {
                "あなたは攻撃側です。制限時間(" + Cfg.Time + "秒)以内に城のHP(" + Cfg.CastleHP + ")を0にすれば勝ち、時間切れは負けです",
                "自陣の後ろに、動かない大将(HP" + Cfg.U["general"].Hp + ")と、大将を守る動かない重装歩兵3体がいます。守り側は、あなたのユニットを全滅させると、重装歩兵、次に大将を狙います。大将が倒されると負けです",
                "コスト: 画面上のバーと数字。毎秒" + Cfg.CostRate + "ずつ回復し、上限は" + Cfg.CostMax + "です",
                "召喚: 手札からユニットを選び、陣形を選び、青いエリア(点線より下)をタップします。召喚したユニットは自動で進み、戦います",
                "デッキ: 試合前に全ユニットから" + Cfg.Deck + "体を選びます。選んだ体は試合中いつでも使えます",
                "難易度: CPUのコスト回復の速さと、召喚の間隔が変わります(かんたん0.7倍・3.4秒、ふつう0.85倍・2.8秒、むずかしい1.0倍・2.2秒)",
                "ボタン: 「ルール」(開いている間は一時停止)、「編成」おすすめ編成、「音」、×1/×1.5/×2で速さを切り替えます" });
            h += Sec("陣形", new[] {
                "同じ種類・同じ陣形の味方を近く(約64以内)に必要な体数そろえると成立し、線・陣形名・色つきの輪郭が出ます",
                "形: 矢陣=矢印、横陣=長方形、鶴翼陣=V字、円陣=円、通常陣=円(1体で成立)",
                "円陣は常に攻撃力+10%、横陣はすぐ近く(約45以内)に同じユニットがいると攻撃力+20%(「▲」が出ます)",
                "人数が足りなくなると、陣形の効果は消えます。陣形ごとの効果は、下のユニット一覧を見てください" });
            h += Sec("スキル", new[] {
                "ユニットの種類ごとに1つ。その種類のユニットが、敵や城や砲台に与えたダメージで、ボタンの下から青く溜まります(衛生兵は回復した量、応援団は強化した味方の人数で溜まります)",
                "満タンになると枠が光ります。場にその種類がいるときにボタンを押すと、いる全員に発動します" });
            h += Sec("天気(試合ごとにランダム)", Cfg.WeatherKeys.Select(k => Cfg.WX[k][1] + ": " + Cfg.WX[k][2]));
            h += Sec("守り側(CPU)の手段", new[] {
                "砲台3つ: 近づくユニットを撃ちます。HP" + Cfg.TurretHP + "で壊せます",
                "毒沼: 進路に置かれます(最大2回、20秒)。中にいると移動0.6倍、毎秒5ダメージ",
                "火矢の雨: 赤い円の予告の1.2秒後、半径55に60ダメージと炎上。間隔は難易度で変わります",
                "城の反撃: 城のHPが半分以下で、城の近くに3体以上来ると、1回だけ全員を吹き飛ばし、重装盾兵を5体召喚します" });
            h += Sec("主な相性", new[] { "弓兵・長弓兵の攻撃は盾兵に0.5倍", "銃兵→盾兵(1.35倍)。重装盾兵は銃兵・大砲に弱い", "騎兵→弓兵・銃兵(1.5倍)、初撃は3倍", "ハンマー→盾兵(1.8倍)", "槍兵→騎兵・重装槍騎兵(2倍)、剣士(1.3倍)", "重装槍騎兵は、敵の遠距離ユニットの攻撃を受けない" });
            h += Sec("ユニット一覧", new[] { "表示: コスト・HP・攻撃力・攻撃間隔・射程・移動速度" });
            AddRulesText(h);
            foreach (var k in Cfg.Keys)
            {
                var D = Cfg.U[k];
                var f = string.Join(" / ", Cfg.FormsOf(k).Select(a => a.Name + (a.Min > 1 ? "(" + a.Min + "体〜)" : "") + (a.Desc != "" ? " " + a.Desc : "") + (a.Id == "line" ? " 隣接で攻+20%" : a.Id == "circle" ? " 攻+10%" : "")));
                var how = k == "medic" ? "回復した量" : k == "cheer" ? "強化した味方の人数×25" : k == "flame" ? "与えたダメージ+炎上させた回数×10" : "与えたダメージ";
                AddCard("<b>" + D.Name + "</b> コスト" + D.Cost + " / HP" + D.Hp + " / 攻" + D.Atk + " / 間隔" + D.As + "秒 / 射程" + D.Range + " / 速" + D.Mv + "\n" + Cfg.UD[k][0] + "\n陣形: " + f + "\nスキル: " + Cfg.UD[k][1] + "(" + how + "が" + D.Sp + "で使える)");
            }
        }

        void ShowRec()
        {
            bool inDeck = deckPanel.gameObject.activeSelf; OpenRules();
            AddRulesText("<size=15><b><color=#ffd34d>おすすめのユニット編成</color></b></size>");
            foreach (var r in Cfg.Rec)
            {
                var card = AddCard("<b>" + r.Name + "</b>\n" + string.Join(" ", r.Units.Select(k => Cfg.U[k].Name)) + "\n" + r.Desc);
                if (inDeck)
                {
                    var units = r.Units;
                    var b = UiKit.Button(card, "この編成でデッキを選ぶ", 12, () => { preset = units.ToList(); CloseRules(); ShowDeck(); }); UiKit.Layout(b.rt, 34, 34);
                }
            }
        }

        void AddRulesText(string s) { var t = UiKit.Label(rulesContent, s, 12, Color.white, TextAnchor.UpperLeft); UiKit.Layout(t); }
        RectTransform AddCard(string s)
        {
            var card = UiKit.Panel(rulesContent, "card", new Color(1, 1, 1, .08f)).rectTransform; UiKit.VCol(card, 6, 8);
            var b = UiKit.Panel(card, "border", new Color(1, 1, 1, .45f)); b.sprite = UiKit.Border1; UiKit.Layout(b).ignoreLayout = true; UiKit.Stretch(b.rectTransform); b.raycastTarget = false;
            var t = UiKit.Label(card, s, 12, Color.white, TextAnchor.UpperLeft); UiKit.Layout(t);
            return card;
        }
    }

    /// 戦場をタップしたときの処理(画面の座標を、戦場の論理座標 360×560 に直す)
    public class FieldInput : MonoBehaviour, IPointerDownHandler
    {
        public GameApp App;
        public void OnPointerDown(PointerEventData e)
        {
            var rt = (RectTransform)transform;
            if (!RectTransformUtility.ScreenPointToLocalPointInRectangle(rt, e.position, e.pressEventCamera, out var lp)) return;
            var r = rt.rect; float k = r.height / (float)Cfg.H;
            App.FieldTap((lp.x - r.xMin) / k, (r.yMax - lp.y) / k);
        }
    }

    /// 戦場を、親の枠に収まる 360:560 の大きさにする
    public class FieldFit : MonoBehaviour
    {
        void LateUpdate()
        {
            var rt = (RectTransform)transform; var p = ((RectTransform)rt.parent).rect;
            float w = Mathf.Min(p.width, p.height * (float)(Cfg.W / Cfg.H)), h = w * (float)(Cfg.H / Cfg.W);
            if (Mathf.Abs(rt.sizeDelta.x - w) > .5f || Mathf.Abs(rt.sizeDelta.y - h) > .5f) { rt.sizeDelta = new Vector2(w, h); rt.anchoredPosition = Vector2.zero; }
        }
    }
}
