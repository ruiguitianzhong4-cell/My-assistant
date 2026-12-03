// 陣形戦記 〜城攻めRTS〜 : 設定データ(ブラウザ版 castle-siege-fixed.html の CFG / FM / UD などを移植)
// Unity に依存しない純粋な C#。
using System.Collections.Generic;

namespace CastleSiege
{
    public class UnitDef
    {
        public string Key, Name, Emoji;
        public int Cost;
        public double Hp, Atk, As, Range, Mv, Sp, Aoe;
        public bool Fixed;
    }

    public class FormDef
    {
        public string Id, Name, Desc;
        public int Min;
        public FormDef(string id, string name, int min, string desc) { Id = id; Name = name; Min = min; Desc = desc; }
    }

    public class Difficulty
    {
        public string Name; public double Interval, CostMul, FireInterval;
        public Difficulty(string n, double iv, double cm, double fire) { Name = n; Interval = iv; CostMul = cm; FireInterval = fire; }
    }

    public class Recommend
    {
        public string Name, Desc; public string[] Units;
        public Recommend(string n, string[] u, string d) { Name = n; Units = u; Desc = d; }
    }

    public static class Cfg
    {
        public const double CastleHP = 3000, Time = 240, CostStart = 5, CostMax = 10, CostRate = 0.8;
        public const double Px = 18, Tempo = 0.85;
        public const int Deck = 7;
        public const double TurretAtk = 15, TurretAS = 1.5, TurretRange = 160, TurretHP = 300, CavCharge = 3;
        public const double SwampGap = 12, SwampFirst = 8;
        public const double ShieldVsArcher = 0.5, CavVsRanged = 1.5, HammerVsShield = 1.8, SpearVsCav = 2, SpearVsSword = 1.3;
        public const double BombDmg = 160, BombR = 60;
        public const double W = 360, H = 560, CY = 44, TY = 80;
        public static readonly double[] TX = { 60, 180, 300 };

        public static readonly Difficulty[] Diff = {
            new Difficulty("かんたん", 3.4, 0.7, 50),
            new Difficulty("ふつう", 2.8, 0.85, 40),
            new Difficulty("むずかしい", 2.2, 1, 32),
        };

        public static readonly string[] Beginner = { "sword", "shield", "archer", "cav", "hammer", "medic", "cheer" };

        public static readonly Recommend[] Rec = {
            new Recommend("はじめての人向け", new[]{"sword","shield","archer","cav","hammer","medic","cheer"}, "前衛・遠距離・回復・強化がそろった、基本の編成です"),
            new Recommend("王道デッキ", new[]{"shield","archer","gun","cav","medic","hshield","lancer"}, "前線・遠距離・回復をバランスよくそろえた、安定した編成です"),
            new Recommend("数は正義デッキ", new[]{"sword","shield","archer","cav","bomb","medic","slinger"}, "低コストのユニットを大量に出して、数で押す編成です"),
            new Recommend("火力で押せ押せデッキ", new[]{"shield","gun","heavy","lancer","cannon","elephant","flame"}, "高い火力と強い前線で、一気に押し切る編成です"),
        };

        public static readonly Dictionary<string, UnitDef> U = new Dictionary<string, UnitDef>();
        public static readonly List<string> UnitOrder = new List<string>(); // 全ユニット(大将を含む)の定義順
        public static readonly List<string> Keys = new List<string>();      // デッキに入れられるユニット(大将を除く)

        static void Add(string k, string n, string e, int cost, double hp, double atk, double asp, double range, double mv, double sp, double aoe = 0, bool fix = false)
        {
            U[k] = new UnitDef { Key = k, Name = n, Emoji = e, Cost = cost, Hp = hp, Atk = atk, As = asp, Range = range, Mv = mv, Sp = sp, Aoe = aoe, Fixed = fix };
            UnitOrder.Add(k);
            if (!fix) Keys.Add(k);
        }

        public static readonly Dictionary<string, FormDef[]> FM = new Dictionary<string, FormDef[]>();
        static readonly FormDef[] NoForm = { new FormDef("none", "陣形なし", 1, "") };

        public static readonly Dictionary<string, string> FormColor = new Dictionary<string, string> {
            {"line","#7ec8ff"},{"circle","#7dffb0"},{"crane","#ffd34d"},{"norm","#ffffff"},{"arrow","#ff9f7d"} };
        public static readonly Dictionary<string, string> FormName = new Dictionary<string, string> {
            {"line","横陣"},{"circle","円陣"},{"crane","鶴翼陣"},{"norm","通常陣"},{"arrow","矢陣"} };
        public static readonly Dictionary<string, string> FormTag = new Dictionary<string, string> {
            {"line","横"},{"circle","円"},{"crane","鶴"},{"norm","通"},{"arrow","矢"} };

        public static readonly string[] WeatherKeys = { "sun", "rain", "fog", "wind", "storm" };
        public static readonly Dictionary<string, string[]> WX = new Dictionary<string, string[]> {
            {"sun", new[]{"晴","晴れ","効果なし"}},
            {"rain", new[]{"雨","雨","弓兵・長弓兵・銃兵の攻撃力-15%"}},
            {"fog", new[]{"霧","霧","遠距離の射程-15%"}},
            {"wind", new[]{"風","強風","遠距離は命中率低下・攻撃間隔が長くなる"}},
            {"storm", new[]{"雷","雷雨","全員の移動-10%・与えるダメージ-10%"}},
        };

        public static readonly Dictionary<string, string> SkillName = new Dictionary<string, string> {
            {"sword","旋風"},{"shield","鉄壁"},{"archer","速射"},{"gun","狙撃"},{"cav","撹乱"},{"hammer","鉄槌"},{"cannon","砲撃"},{"bomb","起爆"},{"spear","槍衾"},{"heavy","地響き"},{"lancer","突き飛ばし"},{"hshield","不動"},{"cheer","大声援"},{"medic","大回復"},{"flame","業火"},{"elephant","地鳴り"},{"ninja","疾風"},{"slinger","岩弾"},{"longbow","火矢"},{"giant","大地割り"} };

        public static readonly Dictionary<string, string> Counter = new Dictionary<string, string> {
            {"sword","archer"},{"archer","shield"},{"shield","hammer"},{"cav","shield"},{"gun","cav"},{"hammer","cav"},{"cannon","cav"},{"bomb","archer"},{"spear","archer"},{"heavy","gun"},{"lancer","spear"},{"hshield","gun"},{"cheer","cav"},{"medic","cav"},{"flame","archer"},{"elephant","gun"},{"ninja","sword"},{"slinger","cav"},{"longbow","ninja"},{"giant","gun"} };

        public static readonly Dictionary<string, int> Limit = new Dictionary<string, int> { { "elephant", 1 }, { "sword", 8 }, { "medic", 2 } };

        // ルール画面の説明 [特徴, スキル]
        public static readonly Dictionary<string, string[]> UD = new Dictionary<string, string[]> {
            {"sword", new[]{"低コストの前衛。フィールドに8体まで","旋風: 周囲55の敵に100ダメージ"}},
            {"shield", new[]{"前線を支える壁。弓兵・長弓兵の攻撃を半減","鉄壁: 周囲80の味方が8秒間、被ダメージ-40%"}},
            {"archer", new[]{"遠距離。盾兵には0.5倍。近づかれると距離を取る","速射: 8秒間、攻撃間隔が0.6倍"}},
            {"gun", new[]{"高威力の遠距離。盾兵に1.35倍","狙撃: 射程内の敵1体に170ダメージ"}},
            {"cav", new[]{"高速。初撃が3倍、弓兵と銃兵に1.5倍","撹乱: 周囲70の敵が8秒間、移動0.6倍・攻撃力0.7倍"}},
            {"hammer", new[]{"盾兵に1.8倍","鉄槌: 8秒間、攻撃力1.5倍"}},
            {"cannon", new[]{"範囲攻撃の遠距離。低HP・低速","砲撃: 射程内の敵の周囲50に70ダメージ"}},
            {"bomb", new[]{"敵に触れて爆発(周囲60に160)。低コスト","起爆: 近くに敵がいる自爆兵が即爆発"}},
            {"spear", new[]{"リーチが長い。騎兵・重装槍騎兵に2倍、剣士に1.3倍","槍衾: 8秒間、攻撃力と移動が1.3倍"}},
            {"heavy", new[]{"超高HPで足が遅い","地響き: 周囲80の敵が8秒間、移動0.6倍・攻撃力0.7倍"}},
            {"lancer", new[]{"遠距離ユニットの攻撃を受けない。やや高速","突き飛ばし: 周囲60の敵を弾き、25ダメージ"}},
            {"hshield", new[]{"受けるダメージ半減(銃兵・大砲からは1.5倍)","不動: 3秒間、無敵"}},
            {"cheer", new[]{"攻撃せず、5秒ごとに周囲75の味方を3秒強化(攻撃・移動1.3倍)","大声援: 10秒間、1秒ごとに強化(効果中は再使用できず、ゲージも溜まらない)"}},
            {"medic", new[]{"フィールドに2体まで。攻撃せず、一番近い近接ユニットのそばについていき、2秒ごとに周囲90の近接の味方全員を25回復(緑の輪と+数字が出る)","大回復: 周囲100の近接の味方を100回復"}},
            {"flame", new[]{"敵を炎上させる(毎秒4ダメージ、攻撃力0.85倍)。火力は低い","業火: 周囲80の敵を8秒間炎上、4秒間鈍足"}},
            {"elephant", new[]{"1体のみ。攻撃で敵を弾き飛ばす。低速","地鳴り: 周囲90の敵を弾き飛ばし、20ダメージ"}},
            {"ninja", new[]{"潜って敵の最後方の遠距離ユニットの背後に回る。潜行中は無敵","疾風: 8秒間、移動1.4倍・攻撃力1.1倍・被ダメージ0.9倍"}},
            {"slinger", new[]{"射程の短い遠距離","岩弾: 射程内の盾兵・重装系に90ダメージ"}},
            {"longbow", new[]{"弓兵と同じ性能で、コストが高い代わりに射程が長い","火矢: 射程内の敵1体に40ダメージ、周囲30の敵が6秒間炎上"}},
            {"giant", new[]{"まっすぐ城へ歩き、城だけを攻撃。吹き飛ばない。CPUは使わない","大地割り: 城の近くで城に150ダメージ"}},
        };

        static Cfg()
        {
            Add("sword", "剣士", "⚔️", 1, 120, 24, 1, 26, 1.4, 240);
            Add("shield", "盾兵", "🛡️", 2, 580, 20, 1.2, 26, 0.7, 220);
            Add("archer", "弓兵", "🏹", 4, 160, 20, 0.8, 150, 0.9, 260);
            Add("gun", "銃兵", "🔫", 5, 160, 100, 3, 130, 0.8, 360);
            Add("cav", "騎兵", "🐎", 4, 280, 30, 0.8, 26, 2.4, 270);
            Add("hammer", "ハンマー", "🔨", 3, 260, 30, 1.3, 26, 0.9, 300);
            Add("cannon", "大砲", "💣", 6, 120, 50, 3.5, 140, 0.5, 400, 35);
            Add("bomb", "自爆兵", "💥", 2, 100, 0, 1, 26, 1.6, 250);
            Add("spear", "槍兵", "🔱", 3, 260, 35, 1, 45, 1, 300);
            Add("heavy", "重装歩兵", "🪖", 5, 900, 30, 1.5, 26, 0.5, 220);
            Add("lancer", "重装槍騎兵", "🏇", 6, 520, 40, 1.1, 40, 1.8, 300);
            Add("hshield", "重装盾兵", "🔰", 4, 800, 18, 1.4, 26, 0.55, 220);
            Add("cheer", "応援団", "📣", 4, 150, 0, 5, 26, 1, 200);
            Add("medic", "衛生兵", "💉", 4, 140, 0, 2, 26, 0.9, 200);
            Add("flame", "火炎兵", "🔥", 4, 200, 6, 0.5, 60, 0.9, 240);
            Add("elephant", "象兵", "🐘", 5, 600, 18, 1.6, 30, 0.45, 260);
            Add("ninja", "忍者", "🥷", 3, 170, 30, 0.9, 26, 1.6, 240);
            Add("slinger", "投石兵", "🪨", 3, 130, 14, 1, 100, 0.95, 240);
            Add("longbow", "長弓兵", "🎯", 5, 160, 20, 0.8, 230, 0.9, 260);
            Add("giant", "巨人兵", "👹", 8, 1650, 70, 1.6, 40, 0.5, 300);
            Add("general", "大将", "👑", 0, 1000, 0, 1, 26, 0, 1e9, 0, true);

            var shield = new[] { new FormDef("line", "横陣", 3, "足止め"), new FormDef("circle", "円陣", 4, "被ダメ-20%") };
            var archer = new[] { new FormDef("crane", "鶴翼陣", 3, "射程+10% 攻+15%"), new FormDef("norm", "通常陣", 1, "移動+20%") };
            FM["shield"] = shield; FM["archer"] = archer;
            FM["cav"] = new[] { new FormDef("arrow", "矢陣", 3, "移動+20% 初撃+30%") };
            FM["hammer"] = new[] { new FormDef("line", "横陣", 3, ""), new FormDef("arrow", "矢陣", 3, "攻+25%") };
            FM["gun"] = archer; FM["cannon"] = archer; FM["heavy"] = shield; FM["hshield"] = shield; FM["slinger"] = archer; FM["longbow"] = archer;
            FM["medic"] = new[] { new FormDef("circle", "円陣", 3, "回復量+30%") };
            FM["flame"] = new[] { new FormDef("line", "横陣", 3, "炎上時間+50%") };
            FM["lancer"] = new[] { new FormDef("arrow", "矢陣", 3, "移動+20% 攻+15%") };
            FM["sword"] = new[] { new FormDef("arrow", "矢陣", 3, "攻+20%"), new FormDef("line", "横陣", 3, "被ダメ-10%") };
            FM["spear"] = new[] { new FormDef("line", "横陣", 3, "被ダメ-10%"), new FormDef("circle", "円陣", 4, "被ダメ-20%") };
            FM["bomb"] = new[] { new FormDef("arrow", "矢陣", 3, "移動+20%"), new FormDef("line", "横陣", 3, "爆発範囲+25%") };
        }

        public static FormDef[] FormsOf(string k) { return FM.TryGetValue(k, out var f) ? f : NoForm; }
        public static bool IsRanged(UnitDef d) { return d.Range > 60; }
        public static bool IsRanged(string k) { return U[k].Range > 60; }
    }
}
