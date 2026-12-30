// 25秒の縦動画の撮影。ゲームの時計を止めて1コマずつ進める。本体のファイルは変えない。
// 使い方: OUT=一時フォルダ node rec.js 区間名 [コマの間引き]
const{chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const R=path.resolve(__dirname,'../..'),OUT=process.env.OUT,only=process.argv[2],skip=+(process.argv[3]||1);
const mt={html:'text/html',js:'text/javascript',woff2:'font/woff2'};
// [名前, コマ数, 字幕, 準備, 毎コマ(i)]  30コマ＝1秒
const shop=`G5.no(true);G5.start();G5.run(1.4);G5.shop();G5.quiet();G5.run(1.5);`,ctr='G5.no(true);G5.start();G5.run(1.5);G5.quiet();G5.run(.6);',din=shop+'G5.zone("dining");for(let k=0;k<24;k++)G5.run(.25);G5.pt(14);G5.quiet();',lose=n=>`G5.spill(${n},.3,.5,.${n});G5.run(1.2);G5.quiet();`;
const SEG=[
['A',60,'あなたは、\n焼く前のピザ。','G5.title();G5.run(1.5);G5.start();G5.run(.05)',''],
['B',120,'焼かれたくない。\n逃げます。',ctr+'G5.add("peel",{x:0});G5.run(.35)',`
 if(i===14){G5.flick(1);G5.to(.7,.2)} if(i===30)G5.add("slap",{x:.7,T:.9,lock:.35}); if(i===47){G5.flick(1);G5.to(-.1,.35)}
 if(i===64){G5.add("peel",{x:-.73,lock:0,T:.95,free:1});G5.add("peel",{x:.73,lock:0,T:.95,free:1});G5.to(0,.3)} if(i===84)G5.flick(-1); if(i===96)G5.flick(-1)`],
['C',60,'火を吐かれても、\n逃げます。',ctr+'G5.pt(12);G5.add("fire",{x:0,T:.95,d:1.2});G5.run(.35)','if(i===12){G5.flick(1);G5.to(.78,.35)} if(i===36){G5.flick(1);G5.to(.5,.75)}'],
['D',80,'職人が、\n本気を出しました。',ctr+lose(2)+'G5.pt(22.5);for(let k=0;k<200&&G5.st().S!=="rage";k++)G5.run(.05);G5.run(.75)',''],
['E',120,'店の中も、\n逃げます。',shop+lose(4)+'G5.add("grab",{x:0,T:.95});G5.run(.45)',`
 if(i===6){G5.flick(1);G5.to(.6,.3)} if(i===16){G5.add("crate",{x:-.7});G5.add("crate",{x:.7})} if(i===36)G5.to(0,.2); if(i===50)G5.flick(-1); if(i===62)G5.flick(-1);
 if(i===66)G5.add("grab",{x:0,T:.95,lock:.4}); if(i===84){G5.flick(1);G5.to(-.7,.55)} if(i===100)G5.to(-.1,.3)`],
['F',96,'目から何か出ても、\n逃げます。',shop+lose(7)+'G5.to(.35,.45);G5.run(.4);G5.add("beam",{dir:1,T:1.1});G5.run(.7)','if(i===24)G5.guard(); if(i===46)G5.add("bite",{x:.35,z:.45,T:1.1,lock:.5}); if(i===68){G5.flick(1);G5.to(-.65,.6)}'],
['G',99,'お客様も、\n食べる気です。',din+lose(9)+'G5.add("guest",{dir:1,z:.2,T:.85});G5.run(.35)',`
 if(i===8)G5.to(0,.85); if(i===24){G5.to(0,.3);for(const k of[0,1,2])G5.add("slap",{T:.9+k*.42,lock:1-.42/(.9+k*.42)})} if(i===46){G5.flick(1);G5.to(-.65,.45)} if(i===58){G5.flick(1);G5.to(.15,.2)} if(i===70){G5.flick(1);G5.to(.75,.6)}`],
['H',100,'捕まると、',din+lose(11)+'G5.no(false);G5.add("grab",{x:0,T:1,lock:.6});G5.run(.5)','if(i===3)G5.to(.35,.35)'],
['I',48,'','G5.title();G5.run(1)','']];
let at=0;const START={};for(const s of SEG){START[s[0]]=at;at+=s[1]}
http.createServer((q,a)=>fs.readFile(R+q.url.split('?')[0].replace('/pizza',''),(e,b)=>{a.writeHead(e?404:200,{'content-type':mt[q.url.split('?')[0].split('.').pop()]||'x/y'});a.end(b||'')})).listen(0,async function(){
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:432,height:768},deviceScaleFactor:2.5});p.on('pageerror',e=>console.log(only,'ERR',e.message));
 const seg=SEG.find(s=>s[0]===only);
 await p.addInitScript(n=>{let s=n;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}},7919+only.charCodeAt(0));
 await p.goto(`http://localhost:${this.address().port}/pizza/index.html?test=1`);
 const font=fs.readFileSync(__dirname+'/v.woff2').toString('base64');
 await p.addStyleTag({content:`@font-face{font-family:V;src:url(data:font/woff2;base64,${font})}#fx.last{animation:none!important}#slip,#mus,#pb,#hint,#say,#title,#res,#str,#big{display:none!important}#cap{top:32%;font-size:36px!important;letter-spacing:.02em!important;-webkit-text-stroke:7px #120a07;paint-order:stroke fill}
 #v{position:fixed;left:0;right:0;top:8%;text-align:center;font:500 43px/1.25 V;letter-spacing:.02em;white-space:pre-line;color:#fff6e2;-webkit-text-stroke:8px #120a07;paint-order:stroke fill}#vt{position:fixed;inset:0;display:none;background:#000;text-align:center;color:#fff6e2;font-family:V}#vt b{display:block;font-weight:500;font-size:64px;margin-top:225px;text-shadow:0 3px 22px #000}#vt span{font-size:28px;text-shadow:0 0 8px #000}`});
 await p.evaluate(async([txt,setup,name])=>{const v=document.createElement('div');v.id='v';v.textContent=txt;document.body.append(v);const h=document.createElement('div');h.id='vt';h.innerHTML='<b>焼かないで。</b><span>ピザ vs 職人</span>';document.body.append(h);if(name==='I')h.style.display='block';if(!'A'.includes(name))document.getElementById('cap').style.display='none';if(name==='A')document.getElementById('cap').style.cssText='top:56%!important';await document.fonts.load('27px V','焼');await document.fonts.ready;for(const q of['v','vt','cap'])document.getElementById(q).style.cssText='display:none!important';if(name==='I'){h.style.cssText='display:block';h.textContent=''}AC.R.setPixelRatio(2.5);AC.R.setSize(innerWidth,innerHeight,false);
  window.EV=[];window.F=-1;window.SND={init(){},play(n,v=1,r=1){if(F>=0)EV.push({f:F,n,v,r})},music(){},rate(){},toggle(){},mute(){}};(0,eval)('G5.kind(0);'+setup)},[seg[2],seg[3],only]);
 const T0=Date.now();
 for(let i=0;i<seg[1];i++){await p.evaluate(([i,src])=>{F=i;new Function('i',src)(i);G5.run(1/30,1/60);const fx=document.getElementById('fx');if(fx.className==='last'){const u=.5-.5*Math.cos(i*.22);fx.style.background=`radial-gradient(ellipse at 50% 55%,#0000 ${45-12*u}%,rgba(${90+90*u|0},0,0,.6) 118%)`}else fx.style.background=''},[i,seg[4]]);
  if(i%skip===0){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{G5.draw();requestAnimationFrame(r)})));await p.screenshot({path:`${OUT}/f_${String(START[only]+i).padStart(4,'0')}.jpg`,type:'jpeg',quality:94})}}
 fs.writeFileSync(`${OUT}/ev_${only}.json`,JSON.stringify((await p.evaluate(()=>EV)).map(e=>({...e,t:(START[only]+e.f)/30}))));
 console.log(only,JSON.stringify(await p.evaluate(()=>{const q=G5.st();return[q.S,q.num,q.nHit,q.end]})),'完了',((Date.now()-T0)/1000).toFixed(0)+'秒');process.exit()});
