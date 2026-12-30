// 15秒の縦動画の撮影。ゲームの時計を止めて1コマずつ進める。本体のファイルは変えない。
// 使い方: OUT=一時フォルダ node rec.js 区間名 [コマの間引き]
const{chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const R=path.resolve(__dirname,'../..'),OUT=process.env.OUT,only=process.argv[2],skip=+(process.argv[3]||1);
const mt={html:'text/html',js:'text/javascript',woff2:'font/woff2'};
// [名前, コマ数, 字幕, 準備, 毎コマ(i)]  30コマ＝1秒
const shop=`G5.no(true);G5.start();G5.run(1.4);G5.shop();G5.quiet();G5.run(1.2);`;
const SEG=[
['A',48,'あなたは、\n焼く前のピザ。','G5.kind(0);G5.title();G5.run(1.5);G5.start();G5.run(.14)',''],
['B',54,'焼かれたくない。\n逃げます。','G5.kind(0);G5.no(true);G5.start();G5.run(1.5);G5.quiet();G5.run(.6);G5.add("peel",{x:0});G5.run(.42)','if(i===12)G5.flick(1);if(i>=12)G5.to(Math.min(.72,(i-12)*.09),.2);if(i===30){G5.add("peel",{x:.72,T:.62,lock:.2});}if(i===41)G5.flick(1);if(i>=41)G5.to(Math.max(-.5,.72-(i-41)*.14),.2)'],
['C',39,'火も、吐きます。','G5.kind(0);G5.no(true);G5.start();G5.run(1.5);G5.quiet();G5.pt(12);G5.run(.6);G5.add("fire",{x:0,T:.9});G5.run(.4)','if(i===6)G5.flick(1);if(i>=6)G5.to(Math.min(.78,(i-6)*.1),.35)'],
['D',42,'目からも、出ます。','G5.kind(1);'+shop+'G5.to(.35,.5);G5.run(.5);G5.add("beam",{dir:1,T:1});G5.run(.72)','if(i===22)G5.guard()'],
['E',42,'吸います。','G5.kind(2);'+shop+'G5.run(.6);G5.atk("suck");G5.quiet();G5.run(.75)','G5.to(.12*Math.sin(i*.5),Math.min(.75,G5.st().z+.19))'],
['F',48,'でも、\n返品できます。','G5.kind(0);'+shop+'G5.run(1);G5.add("crate",{x:0});G5.run(.72)','if(i===13)G5.guard()'],
['G',129,'','G5.kind(0);'+shop+'G5.zone("dining");for(let k=0;k<24;k++)G5.run(.25);G5.quiet();G5.finish("eat");G5.run(.95)','if(i===50)G5.run(1.0);if(i===80)G5.run(.25)'],
['H',48,'','G5.kind(0);G5.title();G5.run(1)','']];
let at=0;const START={};for(const s of SEG){START[s[0]]=at;at+=s[1]}
http.createServer((q,a)=>fs.readFile(R+q.url.split('?')[0].replace('/pizza',''),(e,b)=>{a.writeHead(e?404:200,{'content-type':mt[q.url.split('?')[0].split('.').pop()]||'x/y'});a.end(b||'')})).listen(0,async function(){
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:432,height:768},deviceScaleFactor:2.5});p.on('pageerror',e=>console.log(only,'ERR',e.message));
 const seg=SEG.find(s=>s[0]===only);
 await p.addInitScript(n=>{let s=n;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}},7919+only.charCodeAt(0));
 await p.goto(`http://localhost:${this.address().port}/pizza/index.html?test=1`);
 const font=fs.readFileSync(__dirname+'/v.woff2').toString('base64');
 await p.addStyleTag({content:`@font-face{font-family:V;src:url(data:font/woff2;base64,${font})}#slip,#mus,#pb,#hint,#say,#title,#res{display:none!important}#cap{top:32%;font-size:36px!important;letter-spacing:.02em!important;-webkit-text-stroke:7px #120a07;paint-order:stroke fill}
 #v{position:fixed;left:0;right:0;top:8%;text-align:center;font:500 43px/1.25 V;letter-spacing:.02em;white-space:pre-line;color:#fff6e2;-webkit-text-stroke:8px #120a07;paint-order:stroke fill}#vt{position:fixed;inset:0;display:none;background:#120a0799;text-align:center;color:#fff6e2;font-family:V}#vt b{display:block;font-weight:500;font-size:64px;margin-top:225px;text-shadow:0 3px 22px #000}#vt span{font-size:28px;text-shadow:0 0 8px #000}`});
 await p.evaluate(async([txt,setup,name])=>{const v=document.createElement('div');v.id='v';v.textContent=txt;document.body.append(v);const h=document.createElement('div');h.id='vt';h.innerHTML='<b>焼かないで。</b><span>ピザ vs 職人</span>';document.body.append(h);if(name==='F')v.style.top='70%';if(name==='G')document.getElementById('cap').style.cssText='top:12%!important;font-size:42px!important';if(name==='H')h.style.display='block';if(!'AG'.includes(name))document.getElementById('cap').style.display='none';if(name==='A')document.getElementById('cap').style.cssText='top:56%!important';await document.fonts.load('27px V','焼');await document.fonts.ready;AC.R.setPixelRatio(2.5);AC.R.setSize(innerWidth,innerHeight,false);
  window.EV=[];window.F=-1;window.SND={init(){},play(n,v=1,r=1){if(F>=0)EV.push({f:F,n,v,r})},music(){},rate(){},toggle(){},mute(){}};(0,eval)(setup)},[seg[2],seg[3],only]);
 const T0=Date.now();
 for(let i=0;i<seg[1];i++){await p.evaluate(([i,src])=>{F=i;new Function('i',src)(i);G5.run(1/30,1/60)},[i,seg[4]]);
  if(i%skip===0){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{G5.draw();requestAnimationFrame(r)})));await p.screenshot({path:`${OUT}/f_${String(START[only]+i).padStart(4,'0')}.jpg`,type:'jpeg',quality:94})}}
 fs.writeFileSync(`${OUT}/ev_${only}.json`,JSON.stringify((await p.evaluate(()=>EV)).map(e=>({...e,t:(START[only]+e.f)/30}))));
 console.log(only,'完了',((Date.now()-T0)/1000).toFixed(0)+'秒');process.exit()});
