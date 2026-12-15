// ゲームを台本どおりに操作し、1コマずつ撮影して frames/ に保存する
const {chromium}=require('playwright');
const fs=require('fs');
const OUT=process.argv[2]||__dirname+'/frames'; fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT);
let N=0;
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});
 await p.goto('file:///home/user/My-assistant/castle-siege/castle-siege-fixed.html'); await p.waitForTimeout(300);
 await p.addStyleTag({content:`#tt,#tp{display:none!important}
  #cap{position:fixed;left:0;right:0;text-align:center;z-index:50;pointer-events:none;font:900 30px "Noto Sans CJK JP",sans-serif;color:#fff;
   -webkit-text-stroke:7px #1a1430;paint-order:stroke fill;line-height:1.25;letter-spacing:1px}
  #cap b{color:#ffd34d}
  .tap{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.35);z-index:49;pointer-events:none;box-shadow:0 0 6px #000}
  #card{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;
   background:radial-gradient(circle at 50% 40%,rgba(40,40,80,.82),rgba(10,12,30,.95));font-family:"Noto Sans CJK JP",sans-serif;color:#fff;text-align:center}
  #card h1{margin:0;font-size:54px;font-weight:900;background:linear-gradient(#fff3b0,#ffc21a);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #1a1430)}
  #card .s{font-size:18px;font-weight:700}
  #card .u{margin-top:26px;font-size:21px;font-weight:900;background:#ffc21a;color:#1a1430;padding:10px 22px;border-radius:30px}
  #card .m{font-size:15px;opacity:.9}`});
 await p.evaluate(()=>{
  const c=document.createElement('div');c.id='cap';document.body.appendChild(c);
  const d=document.createElement('div');d.id='card';d.innerHTML='<h1>陣形攻城戦</h1><div class="s">〜リアルタイム戦略〜</div><div class="u">unityroomで無料で遊べる</div><div class="m">スマホ・PC対応</div>';document.body.appendChild(d);
  window.cap=(t,y)=>{c.innerHTML=t;c.style.top=(y||150)+'px'};
  window.prep=()=>{dif=0;guided=false;init(['sword','shield','archer','cav','hammer','gun','cheer']);
    try{tutFin()}catch(e){} paused=true;S.wx='sun';$('wx').textContent='☀️晴れ';$('wh').textContent='かんたん / 天気: ☀️晴れ';draw();ui()};
  window.adv=(dt)=>{const n=Math.max(1,Math.ceil(dt/.03));for(let i=0;i<n&&!S.over;i++)step(dt/n);draw();ui()};
  window.gp=(gx,gy)=>{const r=$('c').getBoundingClientRect();return [r.left+gx/W*r.width,r.top+gy/H*r.height]};
 });
 const shot=async()=>{await p.screenshot({path:OUT+'/'+String(N++).padStart(5,'0')+'.jpg',type:'jpeg',quality:90})};
 const taps=[];
 const tapAt=async(x,y)=>{await p.evaluate(([x,y])=>{const t=document.createElement('div');t.className='tap';t.style.left=x+'px';t.style.top=y+'px';document.body.appendChild(t);setTimeout(()=>t.remove(),99999);window.__t=(window.__t||[]).concat([[t,8]])},[x,y]);};
 const fr=async(k=1,spd=1)=>{for(let i=0;i<k;i++){await p.evaluate((s)=>{adv(s/30);(window.__t||[]).forEach(a=>{a[1]--;a[0].style.opacity=Math.max(0,a[1]/8);if(a[1]<=0)a[0].remove()});window.__t=(window.__t||[]).filter(a=>a[1]>0)},spd);await shot()}};
 const pick=async(sel)=>{const bb=await p.locator(sel).boundingBox();await tapAt(bb.x+bb.width/2,bb.y+bb.height/2);await p.click(sel)};
 const put=async(gx,gy)=>{const [x,y]=await p.evaluate(([a,b])=>{S.pc=10;return gp(a,b)},[gx,gy]);await tapAt(x,y);await p.mouse.click(x,y)};

 // --- 1. つかみ: 城の前で陣形が戦っている場面 ---
 await p.evaluate(()=>{prep();
  const P=[['sword',180,175,'arrow'],['sword',160,191,'arrow'],['sword',200,191,'arrow'],['sword',140,207,'arrow'],['sword',220,207,'arrow'],
   ['cav',70,190,'arrow'],['cav',95,206,'arrow'],['cav',45,206,'arrow'],['hammer',280,195,'arrow'],['hammer',305,211,'arrow'],['hammer',255,211,'arrow'],
   ['archer',130,280,'crane'],['archer',180,292,'crane'],['archer',230,280,'crane']];
  for(const [k,x,y,f] of P) spawn('p',k,x,y,f);
  for(let i=0;i<40;i++) step(.03); draw(); ui(); cap('陣形で、<br><b>城を落とせ！</b>',330)});
 await fr(95);
 // --- 2. 召喚 ---
 await p.evaluate(()=>{prep();cap('手札から兵を<br><b>1体ずつ召喚</b>',150)});
 await fr(12);
 await pick('#us button >> nth=1'); await fr(8);
 await pick('#fm button >> nth=0'); await fr(10);
 await put(140,440); await fr(12);
 await put(180,440); await fr(12);
 await put(220,440); await p.evaluate(()=>cap('3体そろうと<br><b>陣形が成立！</b>',150)); await fr(45);
 // --- 3. 陣形いろいろ ---
 await p.evaluate(()=>cap('並べ方で<br><b>効果が変わる</b>',150));
 await pick('#us button >> nth=2'); await fr(8);
 await pick('#fm button >> nth=0'); await fr(8);
 await put(50,462); await fr(8); await put(95,476); await fr(8); await put(140,462); await fr(25);
 await p.evaluate(()=>cap('騎兵は<b>矢陣</b>で突撃',150));
 await pick('#us button >> nth=3'); await fr(8);
 await put(290,450); await fr(6); await put(265,466); await fr(6); await put(315,466); await fr(40);
 await fr(45,2.5);
 // --- 4. スキル ---
 await p.evaluate(()=>{cap('兵種ごとの<br><b>スキル</b>で押し込め',150);['shield','archer','cav'].forEach(k=>S.g.p[k]=9999)});
 await fr(10,1.5);
 await pick('#sk button >> nth=2'); await fr(14,1.5);
 await pick('#sk button >> nth=1'); await fr(14,1.5);
 await pick('#sk button >> nth=3'); await fr(30,1.5);
 // --- 5. 勝利 ---
 await p.evaluate(()=>{cap('城を落とせば<br><b>勝利！</b>',150);
  const P=[['sword',150,360,'arrow'],['sword',180,345,'arrow'],['sword',210,360,'arrow'],['hammer',260,370,'arrow'],['hammer',290,385,'arrow'],['hammer',230,385,'arrow']];
  for(const [k,x,y,f] of P) spawn('p',k,x,y,f)});
 for(let i=0;i<120&&!(await p.evaluate(()=>S.over));i++){await p.evaluate(()=>{if(S.t>0)S.hp-=Math.max(18,S.hp*.025)});await fr(1,2.5)}
 await p.evaluate(()=>cap('',150)); await fr(50,0);
 // --- 6. エンドカード ---
 await p.evaluate(()=>{cap('',0);document.getElementById('card').style.display='flex'});
 for(let i=0;i<105;i++) await shot();
 console.log('frames',N); await b.close();
})();
