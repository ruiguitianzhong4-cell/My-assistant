// CHAIN REACTOR — コレクション（見た目専用。ゲーム性能には一切影響しない）
// 価格や種類はここで調整する。price: 0 は最初から使える
window.CR = window.CR || {};
(function () {
  const catalog = [
    {
      id: 'palette', name: 'カラー', items: [
        // 属性の色は 青・赤・紫・緑 が見分けられる範囲で変える（属性はゲームに関わるため）
        { id: 'cyber',  name: 'CYBER',  desc: '標準ネオン', price: 0,   attr: ['#3aa8ff', '#ff3d5a', '#b65cff', '#3dff8a'], glow: '#9ff3ff', accent: '#3fe6ff' },
        { id: 'plasma', name: 'PLASMA', desc: '紫系の発光', price: 0,   attr: ['#6f7dff', '#ff4fae', '#c26bff', '#4dffd2'], glow: '#e0a8ff', accent: '#c26bff' },
        { id: 'nova',   name: 'NOVA',   desc: '金色の発光', price: 0,   attr: ['#4fc8ff', '#ff6a3d', '#d68bff', '#b4ff4f'], glow: '#ffe08a', accent: '#ffc83d' },
        { id: 'sakura', name: 'SAKURA', desc: 'やわらかな桜色', price: 600, attr: ['#7fc8ff', '#ff7aa8', '#c9a0ff', '#8affc0'], glow: '#ffd0e4', accent: '#ff9ec4' },
        { id: 'toxic',  name: 'TOXIC',  desc: '毒々しい原色', price: 900, attr: ['#00e5ff', '#ff9100', '#e040fb', '#c6ff00'], glow: '#d4ff7a', accent: '#c6ff00' },
      ],
    },
    {
      id: 'shape', name: '粒子', items: [
        { id: 'orb',     name: 'ORB',     desc: '丸い光の粒', price: 0 },
        { id: 'ring',    name: 'RING',    desc: '中が抜けた光の輪', price: 500 },
        { id: 'crystal', name: 'CRYSTAL', desc: 'ひし形の結晶', price: 800 },
        { id: 'core',    name: 'CORE',    desc: '芯と外殻の二重構造', price: 1200 },
      ],
    },
    {
      id: 'explosion', name: '爆発', items: [
        { id: 'standard', name: 'STANDARD', desc: '光の輪と火花', price: 0 },
        { id: 'shards',   name: 'SHARDS',   desc: '火花が多く遠くまで飛ぶ', price: 700 },
        { id: 'bloom',    name: 'BLOOM',    desc: '大きく柔らかな閃光と二重の輪', price: 900 },
        { id: 'pixel',    name: 'PIXEL',    desc: '四角いドットが飛び散る', price: 1100 },
      ],
    },
    {
      id: 'lightning', name: '電撃', items: [
        { id: 'standard', name: 'STANDARD', desc: 'ギザギザの稲妻', price: 0 },
        { id: 'thick',    name: 'THICK',    desc: '太く力強い稲妻', price: 600 },
        { id: 'laser',    name: 'LASER',    desc: 'まっすぐなレーザー', price: 900 },
        { id: 'prism',    name: 'PRISM',    desc: '虹色に移ろう稲妻', price: 1300 },
      ],
    },
    {
      id: 'wave', name: '衝撃波', items: [
        { id: 'standard', name: 'STANDARD', desc: '光の輪', price: 0 },
        { id: 'double',   name: 'DOUBLE',   desc: '二重の輪', price: 500 },
        { id: 'hex',      name: 'HEX',      desc: '六角形の波', price: 800 },
        { id: 'burst',    name: 'BURST',    desc: '放射状の光線つき', price: 1000 },
      ],
    },
    {
      id: 'bg', name: '背景', items: [
        { id: 'grid',  name: 'GRID',       desc: '濃紺のグリッド', price: 0 },
        { id: 'void',  name: 'VOID',       desc: '黒一色の静かな空間', price: 500 },
        { id: 'space', name: 'DEEP SPACE', desc: '星が流れる宇宙', price: 700 },
        { id: 'synth', name: 'SYNTH',      desc: '紫の地平線グリッド', price: 1000 },
      ],
    },
  ];

  const byCat = {};
  catalog.forEach(c => { byCat[c.id] = c; });

  // 装備中のアイテムを返す（未購入・不明なら無料の先頭）
  function get(cat) {
    const c = byCat[cat];
    const id = CR.Save.get().equipped[cat];
    const it = c.items.find(i => i.id === id);
    if (it && CR.Save.isUnlocked(cat, it.id, it.price === 0)) return it;
    return c.items[0];
  }

  CR.Skin = {
    catalog,
    get,
    attrColors() { return get('palette').attr; },
    glow() { return get('palette').glow; },
    accent() { return get('palette').accent; },
    // 装備が変わったときに描画側が作り直せるよう通知する
    listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    changed() { this.listeners.forEach(f => f()); },
  };
})();
