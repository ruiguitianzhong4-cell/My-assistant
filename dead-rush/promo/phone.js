// 本物の画面（ボタンつき・横）を撮る。サイレンと起爆は本物のボタンを押す
const L=require('./lib'),fs=require('fs');(async()=>{const {chromium}=require('playwright');const {b,p:p0}=await L.open(422,195,11);await p0.close();const c=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:2}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{let a=11;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.requestAnimationFrame=()=>0});
await p.goto('file:///home/user/my-assistant/dead-rush/index.html');await p.waitForTimeout(300);
await p.evaluate(()=>{layout();SV.runs=99;window.REC={ev:[],t:0};for(const k of Object.keys(SND)){if(typeof SND[k]!=='function'||['init','ac','bus'].includes(k))continue;SND[k]=(...a)=>{REC.ev.push([REC.t,k,a])}}
window.adv=(n=2)=>{for(let i=0;i<n;i++){REC.t+=1/60;let dt=1/60;if(G.freeze>0){G.freeze-=dt;dt=0}if(G.slow>0){G.slow-=dt;dt*=.35}acc+=dt;while(acc>=DT-1e-9){acc-=DT;if(!G.over)step(DT);else fx(DT)}}draw();hud()};
sel.stage=0;sel.weapon='shotgun';sel.traps=['mine','snare'];sel.char='soldier';start();G.paused=false;show('play');G.need=1e9;G.rushes=[];G.ev.next=1e9;G.ev.twistT=1e9;G.pl.x=614;G.pl.y=262;G.pl.inv=1e9;G.cam.x=G.pl.x-VW/2;G.cam.y=G.pl.y-VH/2;G.hint=9;
for(let i=0;i<75;i++){const a=random()*TAU,q=60+random()*150;spawn(['normal','normal','fast'][i%3],614+cos(a)*q,clamp(262+sin(a)*q*.8,60,500))}});
fs.rmSync('f/phone',{recursive:true,force:true});fs.mkdirSync('f/phone',{recursive:true});const n=140;
const press=s=>p.evaluate(s=>document.querySelector(s).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true})),s);
for(let i=0;i<n;i++){const t=i/30;if(i===24)await press('[data-k=siren]');if(i===131)await press('#det');await p.evaluate(t=>{inp.x=t>.9&&t<1.3?.3:0;inp.y=t>.9&&t<2?1:0;adv()},t);await p.screenshot({path:`f/phone/${String(i).padStart(5,'0')}.png`})}
fs.writeFileSync('f/phone/m.json',JSON.stringify({n,ev:await p.evaluate(()=>REC.ev),kills:[]}));await b.close();
require('child_process').execSync('ffmpeg -y -loglevel error -framerate 30 -i f/phone/%05d.png -vf "fps=1.35,scale=844:-1,tile=2x3" -frames:v 1 f/phone/s.png')})()
