// 見切り：一度開けば、ネットがなくても（大学や駅の Wi-Fi がつながらなくても）遊べるようにする
// ・ゲームの本体は「まずネットから新しいものを取りに行き、3秒で返事がなければ、しまっておいたものを使う」
// ・Wi-Fi のログイン画面などに飛ばされたときも、しまっておいたものを使う
const CACHE = 'mikiri-v1';
const FILES = ['./', './index.html', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function fromNet(req, key, ms) {
  return new Promise((ok, ng) => {
    const t = setTimeout(() => ng(new Error('timeout')), ms);
    fetch(req, { cache: 'no-store' }).then(r => {
      clearTimeout(t);
      // ほかの場所に飛ばされた（Wi-Fi のログイン画面など）・エラーのときは使わない
      if (!r.ok || r.redirected || r.type === 'opaqueredirect') return ng(new Error('bad'));
      const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy));
      ok(r);
    }, err => { clearTimeout(t); ng(err); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;            // Firebase などはそのまま
  const base = new URL('./', self.registration.scope).pathname;
  if (!url.pathname.startsWith(base)) return;
  const isPage = req.mode === 'navigate' || url.pathname === base || url.pathname.endsWith('/index.html');
  if (isPage && /[?&]v=/.test(url.search)) {
    // 新しい版の確認（?v=…）はネットだけを見る
    return;
  }
  const key = isPage ? new URL('./index.html', self.registration.scope).href : url.origin + url.pathname;
  e.respondWith(fromNet(req, key, isPage ? 3000 : 5000).catch(() =>
    caches.match(key).then(r => r || fetch(req))));
});
