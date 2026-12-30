'use strict';
// アプリ版（Capacitor）だけで動く。ブラウザでは何もしない。
// iPhone はブラウザ用の保存場所を消すことがあるので、セーブを本体の保存領域にも写しておき、消えていたら起動時に戻す。
(() => {
  const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return; document.documentElement.classList.add('native');
  const P = C.Plugins && C.Plugins.Preferences, NAME = 'deadrush_save_v1', KEY = 'zondokan.backup'; if (!P) return; let last = '';
  const copy = () => { try { const v = localStorage.getItem(NAME); if (v && v !== last) { last = v; P.set({ key: KEY, value: v }); } } catch (e) { } };
  const back = localStorage.getItem(NAME) ? Promise.resolve() : P.get({ key: KEY }).then(r => { if (!r || !r.value) return; JSON.parse(r.value); localStorage.setItem(NAME, r.value); location.reload(); return new Promise(() => { }); });
  back.catch(() => { }).then(() => { copy(); setInterval(copy, 5000); document.addEventListener('visibilitychange', copy); });
})();
