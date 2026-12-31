'use strict';
// お店。セットの買い切り（App Store の非消耗型）。セットの名前・値段の目安は data.js の packs、中身は skins の pack。
// 買った記録は SV.buy。アプリを入れ直しても、Apple の購入の記録から自動で戻す。ブラウザ版では買えない（見本とお試しだけ）。
const IAP = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.NativePurchases || null;
const PACKS = Object.keys(DATA.packs).filter(k => !DATA.packs[k].all), packItems = k => Object.keys(DATA.skins).flatMap(c => Object.keys(DATA.skins[c]).filter(q => DATA.packs[k].all ? DATA.skins[c][q].pack : DATA.skins[c][q].pack === k).map(q => [c, q]));
const packHas = k => !!SV.buy[k] || !!SV.buy.zd_all || !!DATA.packs[k].all && PACKS.every(q => SV.buy[q]);
const packList = (m = new Date().getMonth() + 1) => { const f = k => (DATA.packs[k].first || []).includes(m) ? 0 : 1; return [...PACKS, 'zd_all'].map((k, i) => [f(k), i, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]); };
function packLook(k, c) { // 見本に出す1つ。2つ以上あるときは順番に見せる
  const s = G.peek && G.peek.s || 1, n = s / 4 | 0; if (DATA.packs[k].all) k = PACKS[n % PACKS.length]; const L = packItems(k).filter(q => q[0] === c); return L.length ? L[(c === 'wear' ? s : n) % L.length][1] : 'normal';
}
const packText = k => DATA.packs[k].all ? `5つのセットの中身ぜんぶ（${packItems(k).length}種）` : Object.keys(SKIN_CATS).map(c => [SKIN_CATS[c], packItems(k).filter(q => q[0] === c).map(q => DATA.skins[c][q[1]].name)]).filter(q => q[1].length).map(([n, L]) => `${n}：${L.join('・')}`).join('　');
let shopPrice = {}, shopBusy = false; const shopSay = t => { $('shopM').textContent = t || '見た目だけの買い切り。強さは変わらない'; };
function paintShop(L) {
  for (const k of packList()) { // 中身の名前と「1回試す」は、選んだセットだけに出る（.full）
    const d = DATA.packs[k], has = packHas(k), row = el('div', 'line skin' + (G.peek.k === k ? ' on' : '')), t = el('button', 'sk'), tx = el('span', 'tx'), [c, q] = packItems(k).find(p => p[0] === 'wear' || p[0] === 'zombie');
    tx.append(el('b', '', d.name), el('span', '', d.all ? packText(k) : `${packItems(k).length}種`)); if (!d.all) tx.append(el('span', 'full', packText(k))); if (d.all && !has && PACKS.some(packHas)) tx.append(el('span', 'gold', '持っているセットのぶんも含んだ値段です')); t.append(skinIcon(c, q), tx); t.setAttribute('aria-pressed', G.peek.k === k); t.onclick = () => { SND.init(); peek(k); SND.put(); mark(); row.scrollIntoView({ block: 'nearest' }); }; row.append(t); row.dataset.k = k;
    if (!has) { const b = el('button', 'buy', IAP ? shopPrice[k] || '準備中' : `¥${d.yen.toLocaleString()}`, () => buyPack(k)); b.disabled = shopBusy; const B = el('div', 'sb'); B.append(b, el('button', 'buy full', '1回試す', () => { trySkin = {}; for (const [c, q] of packItems(k)) trySkin[c] = trySkin[c] || q; prep(); $('desc').textContent = `お試し：次の1回だけ「${d.name}」の見た目になる`; })); row.append(B); }
    else if (d.all) row.append(el('span', 'max', '購入ずみ')); else {
      const on = {}; for (const [c, q] of packItems(k)) if (!on[c] || skinOn(c) === q) on[c] = q; const now = Object.keys(on).every(c => skinOn(c) === on[c]);
      row.append(now ? el('span', 'max', '使用中') : el('button', 'buy', 'つける', () => { Object.assign(SV.skins, on); save(); peek(k); SND.level(); shopSay(`「${d.name}」をつけた。1つずつは「着せかえ」で変えられる`); repaintShop(); }));
    } L.append(row);
  }
}
function repaintShop() { if ($('app').dataset.s !== 'skin') return; const L = $('skinL'), y = L.scrollTop; paintSkin(); L.scrollTop = y; }
function shopGrant(tx) { // 買った記録をつける。新しく増えたら true
  const k = tx && tx.productIdentifier; if (!k || tx.revocationDate || !Object.keys(DATA.packs).includes(k) || SV.buy[k]) return false; SV.buy[k] = 1; save(); return true;
}
async function shopFinish(tx) { if (saveOk && tx && tx.transactionId && Object.keys(DATA.packs).includes(tx.productIdentifier)) try { await IAP.finishTransaction({ transactionId: tx.transactionId }); } catch (e) { } } // 記録を保存できてから、取引を終える
function shopGot(k) { SND.level(); shopSay(`「${DATA.packs[k].name}」が使えるようになった！ ありがとう！`); repaintShop(); }
async function shopLoad() { if (!IAP) return; try { const { products } = await IAP.getProducts({ productIdentifiers: Object.keys(DATA.packs), productType: 'inapp' }); for (const p of products || []) shopPrice[p.identifier] = p.priceString; if (skinCat === 'shop') repaintShop(); } catch (e) { } }
async function shopSync() { // 今も有効な購入を読む。戻り値は、増えた数（読めなければ -1）
  try { const { purchases } = await IAP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true }); let n = 0; for (const tx of purchases || []) if (shopGrant(tx)) n++; if (n) repaintShop(); return n; } catch (e) { return -1; }
}
async function buyPack(k) {
  SND.init(); if (shopBusy) return; if (!IAP) { SND.no(); return shopSay('ここでは買えない。アプリ版（iPhone）で買える'); }
  if (!shopPrice[k]) { // App Store から商品の情報がまだ来ていない。もう一度聞いて、来ていたら値段を出す
    shopBusy = true; shopSay('App Store に確かめている…'); repaintShop(); await shopLoad(); shopBusy = false; shopSay(shopPrice[k] ? '準備ができた。もう一度押すと買える' : 'App Store で準備中。あとで試してほしい'); if (!shopPrice[k]) SND.no(); return repaintShop();
  }
  shopBusy = true; shopSay('App Store につないでいる…'); repaintShop(); let got = false, say = '';
  try { const tx = await IAP.purchaseProduct({ productIdentifier: k, productType: 'inapp', quantity: 1, autoAcknowledgePurchases: false }); shopGrant(tx); got = !!SV.buy[k]; await shopFinish(tx); if (!got) say = '購入を確かめられなかった。「購入を復元」を試してほしい'; }
  catch (e) { const t = String(e && (e.message || e.code) || e); say = /cancel/i.test(t) ? '' : /pending/i.test(t) ? '承認待ち。承認されると、ひとりでに使えるようになる' : '購入できなかった。通信を確かめて、もう一度試してほしい'; }
  shopBusy = false; if (got || SV.buy[k]) shopGot(k); else { shopSay(say); repaintShop(); }
}
$('shopR').onclick = async () => {
  SND.init(); if (shopBusy) return; if (!IAP) { SND.no(); return shopSay('購入の復元は、アプリ版で使える'); } shopBusy = true; shopSay('購入の記録を確かめている…'); repaintShop();
  try { await IAP.restorePurchases(); } catch (e) { } const n = await shopSync(); shopBusy = false; shopSay(n < 0 ? '記録を読めなかった。通信を確かめてほしい' : n ? '購入したセットを戻した！' : Object.keys(SV.buy).length ? '購入したセットは、もう全部使える' : '戻せる購入はなかった'); repaintShop();
};
$('toShop').onclick = () => { SND.init(); SND.put(); if (skinCat === 'shop') return openSkin('set'); openSkin('shop'); if (IAP && Object.keys(DATA.packs).some(k => !shopPrice[k])) shopLoad(); };
async function shopInit() {
  if (!IAP) return; try { await IAP.configure({ autoFinishTransactions: false }); } catch (e) { }
  const take = async tx => { const n = shopGrant(tx); await shopFinish(tx); if (n) shopGot(tx.productIdentifier); };
  try { IAP.addListener('transactionUpdated', take); } catch (e) { } try { const { transactions } = await IAP.getUnfinishedTransactions(); for (const tx of transactions || []) await take(tx); } catch (e) { } await shopLoad(); await shopSync();
}
setTimeout(shopInit, 0);
