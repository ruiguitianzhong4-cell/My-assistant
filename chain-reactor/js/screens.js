// CHAIN REACTOR — メニューまわりの画面（コレクション・実績・設定）
// ゲーム本体とは CR.Save / CR.Skin / CR.Audio 経由でだけやり取りする
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const $ = id => document.getElementById(id);
  const AU = CR.Audio;
  let showFn = null;     // main.js の画面切り替え
  let tab = 'palette';
  let pending = null;    // 購入の確認待ち（2 回目のタップで購入）

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function refreshCurrency() {
    const c = CR.Save.get().currency.toLocaleString();
    $('curMenu').textContent = c;
    $('curCol').textContent = c;
  }

  // ---- 見本の小さな絵 ----
  function preview(cat, it) {
    const cv = el('canvas', 'sw');
    const d = 2;
    cv.width = cv.height = 44 * d;
    const g = cv.getContext('2d');
    g.scale(d, d);
    g.fillStyle = '#050914';
    g.fillRect(0, 0, 44, 44);
    const pal = cat === 'palette' ? it : CR.Skin.get('palette');
    const col = pal.attr[0], glow = pal.glow;
    g.globalCompositeOperation = 'lighter';
    if (cat === 'palette') {
      pal.attr.forEach((c, i) => {
        const x = 12 + (i % 2) * 20, y = 12 + ((i / 2) | 0) * 20;
        const gr = g.createRadialGradient(x, y, 0, x, y, 10);
        gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, c); gr.addColorStop(1, c + '00');
        g.fillStyle = gr; g.fillRect(x - 10, y - 10, 20, 20);
      });
    } else if (cat === 'shape') {
      const gr = g.createRadialGradient(22, 22, 0, 22, 22, 20);
      gr.addColorStop(0, col + '88'); gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.fillRect(0, 0, 44, 44);
      g.fillStyle = g.strokeStyle = '#fff';
      g.lineWidth = 2.5;
      g.beginPath();
      if (it.id === 'ring') { g.arc(22, 22, 8, 0, 6.2832); g.stroke(); }
      else if (it.id === 'crystal') { g.moveTo(22, 11); g.lineTo(29, 22); g.lineTo(22, 33); g.lineTo(15, 22); g.fill(); }
      else if (it.id === 'core') { g.arc(22, 22, 10, 0, 6.2832); g.stroke(); g.beginPath(); g.arc(22, 22, 4, 0, 6.2832); g.fill(); }
      else { g.arc(22, 22, 8, 0, 6.2832); g.fill(); }
    } else if (cat === 'explosion') {
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.5;
      const n = it.id === 'shards' ? 16 : it.id === 'bloom' ? 6 : 10;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832, r1 = it.id === 'bloom' ? 8 : 6, r2 = it.id === 'shards' ? 20 : 15;
        if (it.id === 'pixel') g.fillRect(22 + Math.cos(a) * 13 - 2, 22 + Math.sin(a) * 13 - 2, 4, 4);
        else { g.beginPath(); g.moveTo(22 + Math.cos(a) * r1, 22 + Math.sin(a) * r1); g.lineTo(22 + Math.cos(a) * r2, 22 + Math.sin(a) * r2); g.stroke(); }
      }
      g.beginPath(); g.arc(22, 22, it.id === 'bloom' ? 10 : 5, 0, 6.2832); g.fillStyle = '#ffffffaa'; g.fill();
    } else if (cat === 'lightning') {
      const pts = it.id === 'laser' ? [[6, 38], [38, 6]] : [[6, 38], [16, 24], [22, 28], [30, 14], [38, 6]];
      [[it.id === 'thick' ? 9 : 5, it.id === 'prism' ? '#ff5cf0' : col], [it.id === 'thick' ? 3 : 1.5, '#fff']].forEach(([w, c]) => {
        g.lineWidth = w; g.strokeStyle = c; g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
      });
      if (it.id === 'prism') { g.lineWidth = 3; g.strokeStyle = '#3fe6ff88'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + 2, p[1] + 2) : g.moveTo(p[0] + 2, p[1] + 2))); g.stroke(); }
    } else if (cat === 'wave') {
      g.strokeStyle = glow; g.lineWidth = 2.5; g.beginPath();
      if (it.id === 'hex') { for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.2832 + 0.5236; g.lineTo(22 + Math.cos(a) * 16, 22 + Math.sin(a) * 16); } }
      else g.arc(22, 22, 16, 0, 6.2832);
      g.stroke();
      if (it.id === 'double') { g.lineWidth = 1.5; g.beginPath(); g.arc(22, 22, 10, 0, 6.2832); g.stroke(); }
      if (it.id === 'burst') { g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; g.moveTo(22 + Math.cos(a) * 14, 22 + Math.sin(a) * 14); g.lineTo(22 + Math.cos(a) * 20, 22 + Math.sin(a) * 20); } g.stroke(); }
    } else if (cat === 'bg') {
      g.globalCompositeOperation = 'source-over';
      if (it.id === 'synth') {
        const l = g.createLinearGradient(0, 0, 0, 44); l.addColorStop(0, '#12021f'); l.addColorStop(1, '#3a0848');
        g.fillStyle = l; g.fillRect(0, 0, 44, 44);
        g.strokeStyle = '#ff50dc66'; g.lineWidth = 1; g.beginPath();
        for (let x = 0; x <= 44; x += 11) { g.moveTo(x, 0); g.lineTo(x, 44); }
        for (let y = 0; y <= 44; y += 11) { g.moveTo(0, y); g.lineTo(44, y); }
        g.stroke();
      } else if (it.id === 'space') {
        g.fillStyle = '#0d0a26'; g.fillRect(0, 0, 44, 44);
        g.fillStyle = '#fff';
        [[6, 8], [30, 5], [18, 20], [38, 30], [9, 36], [26, 38], [34, 17]].forEach(([x, y]) => g.fillRect(x, y, 1.5, 1.5));
      } else if (it.id === 'void') {
        g.fillStyle = '#020306'; g.fillRect(0, 0, 44, 44);
      } else {
        g.fillStyle = '#0b1530'; g.fillRect(0, 0, 44, 44);
        g.strokeStyle = '#5090ff55'; g.lineWidth = 1; g.beginPath();
        for (let x = 0; x <= 44; x += 11) { g.moveTo(x, 0); g.lineTo(x, 44); }
        for (let y = 0; y <= 44; y += 11) { g.moveTo(0, y); g.lineTo(44, y); }
        g.stroke();
      }
    }
    return cv;
  }

  // ---- コレクション ----
  function renderCollection() {
    refreshCurrency();
    const tabs = $('colTabs');
    tabs.textContent = '';
    CR.Skin.catalog.forEach(c => {
      const b = el('button', c.id === tab ? 'on' : '', c.name);
      b.addEventListener('click', () => { tab = c.id; pending = null; AU.se.click(); renderCollection(); });
      tabs.appendChild(b);
    });
    const list = $('colList');
    list.textContent = '';
    const cat = CR.Skin.catalog.find(c => c.id === tab);
    const eq = CR.Skin.get(tab).id;
    const money = CR.Save.get().currency;
    cat.items.forEach(it => {
      const owned = CR.Save.isUnlocked(tab, it.id, it.price === 0);
      const row = el('div', 'item' + (eq === it.id ? ' eq' : ''));
      row.appendChild(preview(tab, it));
      const tx = el('div', 'tx');
      tx.appendChild(el('div', 'nm', it.name));
      tx.appendChild(el('div', 'ds', it.desc));
      row.appendChild(tx);
      let b;
      if (eq === it.id) {
        b = el('button', 'on', '装備中');
      } else if (owned) {
        b = el('button', '', '装備する');
        b.addEventListener('click', () => {
          CR.Save.equip(tab, it.id);
          CR.Skin.changed();
          AU.se.upgradeSelect(false);
          renderCollection();
        });
      } else if (pending === it.id) {
        b = el('button', 'confirm', '◆' + it.price + ' 購入');
        b.addEventListener('click', () => {
          pending = null;
          if (CR.Save.buy(tab, it.id, it.price)) {
            CR.Save.equip(tab, it.id);
            CR.Skin.changed();
            AU.se.upgradeSelect(true);
          } else AU.se.tapFail();
          renderCollection();
        });
      } else {
        const poor = money < it.price;
        b = el('button', 'buy' + (poor ? ' poor' : ''), '◆ ' + it.price.toLocaleString());
        b.addEventListener('click', () => {
          if (poor) { AU.se.tapFail(); return; }
          pending = it.id;          // もう一度押すと購入
          AU.se.click();
          renderCollection();
        });
      }
      row.appendChild(b);
      list.appendChild(row);
    });
  }

  // ---- 実績 ----
  function renderAchievements() {
    const s = CR.Save.get();
    const L = CR.Achievements.list;
    const got = L.filter(a => s.achievements[a.id]).length;
    $('achCount').textContent = got + ' / ' + L.length;
    $('achTitle').textContent = s.title || 'なし';
    const list = $('achList');
    list.textContent = '';
    L.forEach(a => {
      const done = !!s.achievements[a.id];
      const row = el('div', 'item ach' + (done ? '' : ' lock') + (done && s.title === a.title ? ' sel' : ''));
      row.appendChild(el('div', 'ic', done ? '★' : '☆'));
      const tx = el('div', 'tx');
      tx.appendChild(el('div', 'nm', a.name));
      tx.appendChild(el('div', 'ds', a.desc + (done ? '　称号「' + a.title + '」' : '')));
      row.appendChild(tx);
      row.appendChild(el('div', 'rw', '◆' + a.reward));
      // 達成済みの実績をタップすると、その称号を付ける
      if (done) row.addEventListener('click', () => {
        CR.Save.setTitle(s.title === a.title ? null : a.title);
        AU.se.click();
        renderAchievements();
      });
      list.appendChild(row);
    });
  }

  // ---- 設定 ----
  let resetArm = 0;
  function renderSettings() {
    const st = CR.Save.get().settings;
    $('setBgm').value = Math.round(st.bgm * 100);
    $('setSe').value = Math.round(st.se * 100);
    $('setShake').textContent = st.shake ? 'ON' : 'OFF';
    $('setFlash').textContent = st.flash === 'low' ? '弱' : '標準';
    const r = $('setReset');
    r.textContent = 'リセット';
    r.classList.remove('confirm');
    resetArm = 0;
  }

  function bindSettings() {
    [['bgm', 'setBgm', 'volBgm'], ['se', 'setSe', 'volSe']].forEach(([k, id, other]) => {
      const e = $(id);
      e.addEventListener('input', () => {
        AU.setVolume(k, e.value / 100);
        CR.Save.setSetting(k, e.value / 100);
        $(other).value = e.value;
      });
      e.addEventListener('change', () => { AU.init(); AU.resume(); if (k === 'se') AU.se.combo(); });
    });
    $('setShake').addEventListener('click', () => {
      CR.Save.setSetting('shake', !CR.Save.get().settings.shake);
      AU.se.click();
      renderSettings();
    });
    $('setFlash').addEventListener('click', () => {
      CR.Save.setSetting('flash', CR.Save.get().settings.flash === 'low' ? 'normal' : 'low');
      AU.se.click();
      renderSettings();
    });
    $('setReset').addEventListener('click', () => {
      const r = $('setReset');
      // 誤操作防止：3 秒以内にもう一度押したときだけ消す
      if (!resetArm || performance.now() - resetArm > 3000) {
        resetArm = performance.now();
        r.textContent = 'もう一度押す';
        r.classList.add('confirm');
        AU.se.tapFail();
        return;
      }
      CR.Save.resetAll();
      CR.Skin.changed();
      const st = CR.Save.get().settings;
      AU.setVolume('bgm', st.bgm);
      AU.setVolume('se', st.se);
      $('volBgm').value = Math.round(st.bgm * 100);
      $('volSe').value = Math.round(st.se * 100);
      renderSettings();
      r.textContent = '消去しました';
    });
  }

  function open(id) {
    AU.init();
    AU.se.click();
    pending = null;
    if (id === 'collection') renderCollection();
    if (id === 'achieve') renderAchievements();
    if (id === 'settings') renderSettings();
    showFn(id);
  }

  CR.Screens = {
    init(show, onBack) {
      showFn = show;
      $('colBtn').addEventListener('click', () => open('collection'));
      $('achBtn').addEventListener('click', () => open('achieve'));
      $('setBtn').addEventListener('click', () => open('settings'));
      document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { AU.se.click(); onBack(); }));
      bindSettings();
      refreshCurrency();
    },
    refreshCurrency,
  };
})();
