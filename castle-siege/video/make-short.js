// 紹介ショート動画を作る: ブラウザ版を本物と同じ条件で1試合遊び、1コマずつ撮って音と合わせる
// 使い方: node make-short.js <出力フォルダ> [乱数の種]
// 何も手を加えない: コストは自然回復、城HPもそのまま、CPUも通常どおり。操作は画面のボタンとタップだけ
// 例: DIF=0 node make-short.js 出力先 2 → node make-sound.js 出力先/_sound.json 秒数 sound.wav → ffmpeg で _video.mp4 と合わせる
const {chromium}=require('playwright');
const fs=require('fs'),{spawn}=require('child_process');
const OUT=process.argv[2]||__dirname, SEED=+(process.argv[3]||1), MAXF=+(process.env.MAXF||99999), DIF=+(process.env.DIF??1);
const FPS=30;
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});
 await p.addInitScript(([seed,DIF])=>{
  let a=seed>>>0; Math.random=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  localStorage.setItem('csg_deck',JSON.stringify(['sword','shield','archer','cav','hammer','gun','cheer']));
  localStorage.setItem('csg_dif',String(DIF)); localStorage.setItem('csg_tut','1'); localStorage.setItem('csg_mute','false');
 },[SEED,DIF]);
 await p.goto('file:///home/user/My-assistant/castle-siege/castle-siege-fixed.html'); await p.waitForTimeout(400);
 await p.addStyleTag({content:`
  #cap{position:fixed;left:50%;transform:translateX(-50%);top:128px;z-index:50;pointer-events:none;white-space:nowrap;
   font:900 21px "Noto Sans CJK JP",sans-serif;color:#fff;background:rgba(15,15,35,.78);padding:9px 16px;border-radius:12px;text-align:center;line-height:1.35;display:none}
  #cap b{color:#ffd34d}
  .tap{position:fixed;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.35);z-index:49;pointer-events:none;box-shadow:0 0 6px #000}
  #card{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;
   background:radial-gradient(circle at 50% 40%,rgba(40,40,80,.86),rgba(10,12,30,.96));font-family:"Noto Sans CJK JP",sans-serif;color:#fff;text-align:center}
  #card h1{margin:0;font-size:54px;font-weight:900;background:linear-gradient(#fff3b0,#ffc21a);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #1a1430)}
  #card .s{font-size:18px;font-weight:700}
  #card .u{margin-top:26px;font-size:21px;font-weight:900;background:#ffc21a;color:#1a1430;padding:10px 22px;border-radius:30px}
  #card .m{font-size:15px;opacity:.9}
  #card h1.k{font-size:34px}
  #note{position:fixed;left:0;right:0;bottom:3px;z-index:55;text-align:center;font:700 10px "Noto Sans CJK JP",sans-serif;color:#fff;background:rgba(15,15,35,.7);padding:3px 0;pointer-events:none}`});
 // 仮想時間: 1コマ=1/30秒。音とタイマーもこの時間で動かす
 await p.evaluate(()=>{
  window.VT=0; window.LOG=[]; window.TQ=[]; let id=1;
  window.setTimeout=(fn,ms)=>{const k=id++;TQ.push({k,t:VT+(ms||0)/1000,fn});return k};
  window.clearTimeout=(k)=>{TQ=TQ.filter(q=>q.k!==k)};
  AC={get currentTime(){return VT}}; mute=false;
  tone=(f,d,ty,v,f2)=>LOG.push([VT,f,d,ty,v,f2||0]);
  const c=document.createElement('div');c.id='cap';document.body.appendChild(c);
  const d=document.createElement('div');d.id='card';d.innerHTML='<h1>陣形攻城戦</h1><div class="s">〜リアルタイム戦略〜</div><div class="u">unityroomで無料で遊べる</div><div class="m">スマホ・PC対応</div>';document.body.appendChild(d);
  const nt=document.createElement('div');nt.id='note';nt.textContent='※ブラウザ版で撮影。unityroom版とは見た目が少しちがいます';document.body.appendChild(nt);
  window.capT=0; window.CQ=[]; window.cap=(t,dur)=>{CQ.push([t,Math.max(dur,3.8)])};
  window.tick=()=>{ if(S&&!S.over){paused=true;const n=Math.max(1,Math.ceil(spd/30/.03));for(let i=0;i<n&&!S.over;i++)step(spd/30/n)}
   VT+=1/30; const due=TQ.filter(q=>q.t<=VT);TQ=TQ.filter(q=>q.t>VT);due.forEach(q=>{try{q.fn()}catch(e){}});
   if(capT&&VT>=capT){c.style.display='none';capT=0}
   if(!capT&&CQ.length){const [t,d]=CQ.shift();c.innerHTML=t;c.style.display='block';capT=VT+d}
   (window.__t||[]).forEach(a=>{a[1]--;a[0].style.opacity=Math.max(0,a[1]/8);if(a[1]<=0)a[0].remove()});window.__t=(window.__t||[]).filter(a=>a[1]>0);
   if(S){draw();ui()} };
 });
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p',OUT+'/_video.mp4']);
 let F=0;
 const shot=async()=>{const buf=await p.screenshot({type:'jpeg',quality:88});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));F++};
 const fr=async(k=1)=>{for(let i=0;i<k;i++){await p.evaluate(()=>tick());await shot()}};
 const tapAt=async(x,y)=>p.evaluate(([x,y])=>{const t=document.createElement('div');t.className='tap';t.style.left=x+'px';t.style.top=y+'px';document.body.appendChild(t);window.__t=(window.__t||[]).concat([[t,8]])},[x,y]);
 const press=async(sel)=>{const bb=await p.locator(sel).boundingBox();await tapAt(bb.x+bb.width/2,bb.y+bb.height/2);await p.click(sel)};
 const cap=(t,d)=>p.evaluate(([t,d])=>cap(t,d),[t,d]);

 // --- デッキ選択画面 → 開始 ---
 await cap('デッキを選んで<b>スタート</b>',3.8); await fr(116);
 await press('#go'); await fr(6);
 const wx=await p.evaluate(()=>S.wx); console.error('weather',wx);
 await cap('コストがたまったら<br>兵を<b>1体ずつ召喚</b>',3.5);

 // --- 自動プレイ(人間の手順どおり: 手札→陣形→タップ) ---
 const PLAN=[['shield',0,3,180],['archer',0,3,180],['sword',0,3,95],['cav',0,3,270],['cheer',0,1,180],['hammer',1,3,110],['gun',0,3,245],['sword',0,3,250],['shield',0,3,110],['archer',0,3,250],['cav',0,3,90]];
 let pi=0,placed=0,wait=0,said={},lastSkill={},sped=0;
 const DECK=['sword','shield','archer','cav','hammer','gun','cheer'];
 while(F<MAXF){
  const st=await p.evaluate(()=>({over:S.over,pc:S.pc,sel,fi,vt:VT,hp:S.hp,
    g:Object.fromEntries(Object.keys(CFG.U).map(k=>[k,(S.g.p[k]||0)>=CFG.U[k].sp])),
    on:Object.fromEntries(Object.keys(CFG.U).map(k=>[k,S.u.some(u=>u.side==='p'&&u.type===k&&!u.fix)])),
    act:[...new Set(S.gr.filter(q=>q.act&&q.l[0].side==='p'&&q.fm!=='norm'&&q.fm!=='none'&&q.l.length>=2).map(q=>q.l[0].type))],
    lead:(()=>{const L=S.u.filter(u=>u.__g===window.__g&&u.hp>0);return L.length?{x:L[L.length-1].x,y:L[L.length-1].y}:null})()}));
  if(st.over) break;
  // 字幕のきっかけ
  if(st.act.length>=1&&!said.f1){said.f1=1;await cap('3体そろうと<b>陣形が成立！</b>',3)}
  else if(st.act.length>=2&&!said.f2&&st.vt>said.t2){said.f2=1;await cap('兵種ごとに<b>陣形と効果</b>がちがう',3.2)}
  else if(st.hp<3000&&!said.hp&&st.vt>12){said.hp=1;await cap('城のHPを<b>0にすれば勝ち</b>',3)}
  if(wait>0){wait--;await fr(1);continue}
  // スキル: ゲージがたまって味方が場にいれば使う
  const sk=DECK.find(k=>st.g[k]&&st.on[k]&&!(lastSkill[k]>st.vt));
  if(sk){lastSkill[sk]=st.vt+3;await press('#sk button >> nth='+DECK.indexOf(sk));
    if(!said.sk){said.sk=1;await cap('ゲージがたまると<b>スキル発動</b>',3)}
    wait=8;await fr(1);continue}
  // 早送り(本物の×ボタンを2回で×2)
  if(!sped&&st.vt>=16&&said.f1&&placed===0){sped=1;await press('#sp');await fr(6);await press('#sp');await cap('<b>×2</b>で早送りもできる',2.6);wait=6;await fr(1);continue}
  const [k,fmi,n,x0]=PLAN[pi%PLAN.length], cost=await p.evaluate((k)=>CFG.U[k].cost,k);
  if(placed===0){
    const ok=await p.evaluate((k)=>!atLim('p',k),k);
    if(!ok){pi++;continue}
    if(st.pc<Math.min(10,n*cost)){await fr(1);continue}
    if(st.sel!==k){await press('#us button >> nth='+DECK.indexOf(k));await fr(7)}
    const nf=await p.evaluate(()=>document.querySelectorAll('#fm button').length);
    if(nf>1&&(await p.evaluate(()=>fi))!==fmi){await press('#fm button >> nth='+fmi);await fr(7)}
    await p.evaluate((i)=>{window.__g=i},pi);
  }
  if(st.pc<cost){await fr(1);continue}
  let gx,gy;
  if(placed===0||!st.lead){gx=x0;gy=470}else{gx=st.lead.x+(placed===1?40:-80);gy=Math.max(425,Math.min(530,st.lead.y))}
  gx=Math.max(20,Math.min(340,gx));
  const [sx,sy]=await p.evaluate(([a,b])=>{const r=$('c').getBoundingClientRect();return [r.left+a/W*r.width,r.top+b/H*r.height]},[gx,gy]);
  await tapAt(sx,sy); await p.mouse.click(sx,sy);
  await p.evaluate((i)=>{const u=S.u[S.u.length-1];if(u&&u.side==='p')u.__g=i},pi);
  placed++; if(placed>=n){placed=0;pi++;said.t2=said.t2||0} wait=9; await fr(1);
 }
 // --- 結果画面をそのまま見せる ---
 await fr(Math.round(FPS*3.8));
 // --- エンドカード ---
 await p.evaluate(()=>{CQ=[];document.getElementById('cap').style.display='none';document.getElementById('card').style.display='flex'});
 await fr(Math.round(FPS*4));
 await p.evaluate(()=>{document.getElementById('card').innerHTML='<div class="m">作者がつくっている別のゲーム</div><h1 class="k">サクットファイターズ</h1><div class="s">ただいま開発中！</div><div class="u" style="font-size:16px;white-space:nowrap">紹介動画・ライブ配信はチャンネルで</div><div class="m">チャンネル登録よろしくお願いします</div>'});
 await fr(Math.round(FPS*4.5));
 const res=await p.evaluate(()=>({over:S.over,t:Math.round(S.t),hp:Math.round(S.hp),txt:$('ot').innerText,log:LOG}));
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close();
 fs.writeFileSync(OUT+'/_sound.json',JSON.stringify(res.log));
 console.error(JSON.stringify({frames:F,sec:F/FPS,t:res.t,hp:res.hp,txt:res.txt,sounds:res.log.length}));
})();
