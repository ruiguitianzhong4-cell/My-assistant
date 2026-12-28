// 撮影の土台。ゲームの時計を止めて1コマずつ進め、ゲームの絵（ドットそのまま）と音の記録を残す。ゲーム本体は変えない
const {chromium}=require('playwright'),fs=require('fs'),D=process.env.DIR||'/home/user/my-assistant/dead-rush';
exports.open=async(vw,vh,seed=1)=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:900,height:600}});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(s=>{let a=s;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.requestAnimationFrame=()=>0},seed);
 await p.goto('file://'+D+'/index.html');await p.waitForTimeout(300);
 await p.evaluate(([w,h])=>{window.setV=(w,h)=>{VW=w;VH=h;cv.width=w;cv.height=h;dark.width=Math.ceil(w/2);dark.height=Math.ceil(h/2);dctx.setTransform(.5,0,0,.5,0,0);ctx.imageSmoothingEnabled=false;if(G&&G.pl){G.cam.x=clamp(G.pl.x-VW/2,0,W-VW);G.cam.y=clamp(G.pl.y-VH/2,0,H-VH)}};layout=()=>0;setV(w,h);SV.runs=99;SV.used=1;
  window.REC={ev:[],t:0};for(const k of Object.keys(SND)){if(typeof SND[k]!=='function'||['init','ac','bus'].includes(k))continue;SND[k]=(...a)=>{REC.ev.push([REC.t,k,a])}}
  window.adv=(n=2)=>{for(let i=0;i<n;i++){REC.t+=1/60;let dt=1/60;if(G.freeze>0){G.freeze-=dt;dt=0}if(G.slow>0){G.slow-=dt;dt*=.35}acc+=dt;while(acc>=DT-1e-9){acc-=DT;if(!G.over)step(DT);else fx(DT)}}};
  window.grab=()=>{draw();return cv.toDataURL('image/png')};
  window.mob=(n,x,y,r,types=['normal'])=>{for(let i=0;i<n;i++){const a=random()*TAU,q=r*(.35+random()*.65);spawn(types[i%types.length],clamp(x+cos(a)*q,12,W-12),clamp(y+sin(a)*q,40,H-8))}};
 },[vw,vh]);return{b,p}};
exports.shot=async(p,dir,n)=>{const u=await p.evaluate(()=>grab());fs.writeFileSync(`${dir}/${String(n).padStart(5,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))};
