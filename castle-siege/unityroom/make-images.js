// ゲーム自身の描画で戦場の絵を作り、題字を重ねてアイコン・サムネイル画像を作る
const {chromium}=require('playwright');
(async()=>{
 const out=process.argv[2];
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:420,height:860},deviceScaleFactor:3});
 await p.goto('file:///home/user/My-assistant/castle-siege/castle-siege-fixed.html'); await p.waitForTimeout(300);
 await p.evaluate(()=>{document.getElementById('bg').click();});
 await p.waitForTimeout(200);
 await p.evaluate(()=>{const k=document.getElementById('tk'); if(k) k.click();});
 const shots=await p.evaluate(()=>{
   paused=true; S.wx='sun';
   // 青い軍: 矢陣の剣士、横陣の盾兵、鶴翼陣の弓兵、騎兵
   const P=[['sword',180,196,'arrow'],['sword',162,212,'arrow'],['sword',198,212,'arrow'],['sword',144,228,'arrow'],['sword',216,228,'arrow'],
     ['shield',105,262,'line'],['shield',130,262,'line'],['shield',230,262,'line'],['shield',255,262,'line'],
     ['archer',120,300,'crane'],['archer',180,312,'crane'],['archer',240,300,'crane'],['cav',62,222,'arrow'],['cav',298,222,'arrow'],['cav',80,240,'arrow']];
   for(const [k,x,y,f] of P) spawn('p',k,x,y,f);
   const E=[['shield',150,150,'line'],['shield',210,150,'line'],['spear',180,150,'line']];
   for(const [k,x,y,f] of E) spawn('c',k,x,y,f);
   for(let i=0;i<40;i++){ S.u.forEach(u=>{u.cd=99}); step(.001); }
   S.u.forEach(u=>{ if(u.hp0) u.hp=u.hp0; });
   S.fx=[]; if(S.pt) S.pt=[]; if(S.ft) S.ft=[]; draw();
   const src=document.getElementById('c'); const k=src.width/360;
   const mk=(w,h,sx,sy,sw,sh,title,sub)=>{
     const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
     g.drawImage(src,sx*k,sy*k,sw*k,sh*k,0,0,w,h);
     const gr=g.createLinearGradient(0,h*.55,0,h); gr.addColorStop(0,'rgba(10,12,30,0)'); gr.addColorStop(1,'rgba(10,12,30,.88)'); g.fillStyle=gr; g.fillRect(0,0,w,h);
     g.textAlign='center'; g.textBaseline='alphabetic';
     const fs=Math.round(w*title); g.font='900 '+fs+'px "Noto Sans CJK JP","Noto Sans JP",sans-serif';
     g.lineJoin='round'; g.lineWidth=fs*.16; g.strokeStyle='#1a1430'; g.strokeText('陣形攻城戦',w/2,(sub?h*.82:h*.88));
     const tg=g.createLinearGradient(0,(sub?h*.82:h*.88)-fs,0,(sub?h*.82:h*.88)); tg.addColorStop(0,'#fff3b0'); tg.addColorStop(1,'#ffc21a'); g.fillStyle=tg; g.fillText('陣形攻城戦',w/2,(sub?h*.82:h*.88));
     if(sub){ const s=Math.round(w*sub); g.font='bold '+s+'px "Noto Sans CJK JP","Noto Sans JP",sans-serif'; g.lineWidth=s*.25; g.strokeText('〜リアルタイム戦略〜',w/2,(sub?h*.82:h*.88)+s*1.3); g.fillStyle='#ffffff'; g.fillText('〜リアルタイム戦略〜',w/2,(sub?h*.82:h*.88)+s*1.3); }
     return c.toDataURL('image/png');
   };
   return {
     icon512: mk(512,512,20,118,320,320,.185,0),
     icon1024: mk(1024,1024,20,118,320,320,.185,0),
     thumb: mk(1200,630,0,118,360,189,.13,.045),
   };
 });
 const fs=require('fs');
 for(const [n,d] of Object.entries(shots)) fs.writeFileSync(out+'/'+n+'.png',Buffer.from(d.split(',')[1],'base64'));
 await b.close();
})();
