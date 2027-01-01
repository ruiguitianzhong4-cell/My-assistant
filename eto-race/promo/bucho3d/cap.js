// 本物のゲームを1コマずつ撮る。レースごとに新しいページで始めるので、同じ番号なら必ず同じ展開になる
const fs=require('fs'),L=require('./game_lib.js');
(async()=>{const b=await L.launch();const scan=s=>{begin(s);let pf=0,pb=0,ph=0,pp=0,mx=0;const r={s,st:[],bk:[],hs:[],cz:[],D:[]};for(let i=0;i<5400&&G.st!='result';i++){const a=G.P.air>0;tick(.9);const P=G.P;if(G.flung>pf&&a&&P.boost<=0)r.st.push(T);if(G.back>pb)r.bk.push(T);if(G.hits>ph)r.hs.push(T);if(G.cut||P.rat==1)r.cz.push(T);pf=G.flung;pb=G.back;ph=G.hits;
  if(G.st=='race'&&i%6==0){const{RV,O}=G.dbg();r.D.push([T,P.boost>0||P.air>0||P.guard>0?-4:O.filter(o=>!o.good&&Math.abs(o.pos-P.pos-150)<230).length+2*RV.filter(q=>q.hurt<=0&&Math.abs(q.pos-P.pos-180)<230).length+Math.min(2,Math.abs(P.x-P.tx)/40)])}}return r};
 const ev=(await Promise.all([1,2,3,4].map(async w=>{const o=[];for(let s=w;s<=24;s+=4){const p=await L.open(b,1);o.push(await p.evaluate(scan,s));await p.close()}return o}))).flat();
 const ok=(r,a)=>a>8&&a+1.8<r.D.at(-1)[0]&&!r.hs.some(h=>h>a-.9&&h<a+1.7)&&!r.cz.some(h=>h>a-.2&&h<a+1.7);const best=[0,0,0].map(()=>({v:-1}));
 for(const r of ev)for(let a=8;a<80;a+=.1){if(!ok(r,a))continue;const n=q=>q.filter(x=>x>a+.2&&x<a+1.3).length,D=r.D.filter(d=>d[0]>=a&&d[0]<a+1.6).reduce((x,d)=>x+d[1],0);[[0,D-9*(n(r.st)+n(r.bk))],[1,n(r.st)*3-n(r.bk)],[2,n(r.bk)*3-n(r.st)]].forEach(([i,v])=>{if(v>best[i].v)best[i]={s:r.s,t:+a.toFixed(2),v}})}
 console.log(JSON.stringify(best));
 await Promise.all(best.map(async(q,i)=>{const p=await L.open(b,4/3);fs.mkdirSync('game/'+i,{recursive:true});await p.evaluate(([s,t])=>{begin(s);for(let i=0;i<Math.round(t*60);i++)tick(.9)},[q.s,q.t]);for(let f=0;f<48;f++){const d=await p.evaluate(()=>{tick(.9);tick(.9);paint();return document.getElementById('cv').toDataURL('image/jpeg',.93)});fs.writeFileSync(`game/${i}/${String(f).padStart(3,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}}));
 await b.close()})()
