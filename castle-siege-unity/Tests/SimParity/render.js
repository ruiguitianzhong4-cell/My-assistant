// C#版の描画結果(三角形と文字)をブラウザの canvas で画像にする。あわせて、同じ場面のブラウザ版の画面も撮る
const {chromium}=require('playwright');const fs=require('fs');
const [,,json,outCs,seed,dif,deck,steps,outJs]=process.argv;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:760,height:600}});
const data=JSON.parse(fs.readFileSync(json,'utf8'));
await p.setContent('<canvas id=c width=720 height=1120 style="width:360px;height:560px"></canvas>');
await p.evaluate(d=>{const c=document.getElementById('c'),g=c.getContext('2d');g.scale(2,2);const T=d.tris;
 for(let i=0;i<T.length;i+=18){const v=k=>T.slice(i+k*6,i+k*6+6);const a=v(0),b=v(1),e=v(2);
  const r=(a[2]+b[2]+e[2])/3,gg=(a[3]+b[3]+e[3])/3,bb=(a[4]+b[4]+e[4])/3,al=(a[5]+b[5]+e[5])/3;
  g.fillStyle=`rgba(${r*255},${gg*255},${bb*255},${al})`;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(e[0],e[1]);g.closePath();g.fill()}
 g.textAlign='center';g.textBaseline='middle';
 for(const t of d.texts){g.font=(t.b?'bold ':'')+t.s+'px sans-serif';const col=c=>`rgba(${c[0]*255},${c[1]*255},${c[2]*255},${c[3]})`;
  if(t.o){g.lineWidth=t.ow;g.strokeStyle=col(t.oc);g.strokeText(t.t,t.x,t.y)}g.fillStyle=col(t.c);g.fillText(t.t,t.x,t.y)}},data);
await (await p.$('#c')).screenshot({path:outCs});
const q=await b.newPage({viewport:{width:390,height:900}});
await q.goto('file:///home/user/My-assistant/castle-siege/castle-siege-fixed.html');
await q.evaluate(([seed,dv,deck,steps])=>{let s=+seed;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};
 Math.hypot=(a,b)=>Math.sqrt(a*a+b*b);Math.exp=x=>{let r=1,t=1;for(let i=1;i<=20;i++){t=t*x/i;r+=t}return r};
 dif=+dv;guided=false;const D0=deck.split(',');init(D0);tipOn=false;tut.on=false;tpz=false;let n=0;
 for(let i=0;i<+steps&&!S.over;i++){for(const k of D0){const D=CFG.U[k];if(S.pc>=D.cost&&!atLim('p',k)){const f=fmOf(k)[0][0];S.pc-=D.cost;spawn('p',k,60+(n*47)%240,470,f==='none'?null:f);n++;break}}for(const k of D0)castU('p',k);step(.03)}
 paused=true},[seed,dif,deck,steps]);
await q.waitForTimeout(300);await (await q.$('#c')).screenshot({path:outJs});await b.close()})();
