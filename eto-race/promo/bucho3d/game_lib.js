// 撮影の土台。ゲームの時計を止めて1コマずつ進める。ゲーム本体は変えない。操作は下の bot が指の代わりをする
const {chromium}=require('playwright');
const GAME=process.env.GAME||require('path').resolve(__dirname,'../index.html');
exports.launch=()=>chromium.launch();
// 乱入の順番（後ろから出る）。ゲームが自分で混ぜる山札の、ありうる並びの1つ
const DECK='聖猫熊霊機蛸宇亀婆部石忍恐';
exports.open=async(b,scale=2)=>{const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:scale});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(deck=>{
  localStorage.clear();localStorage.setItem('etorace-deck',JSON.stringify([...deck]));localStorage.setItem('etorace-learned','{"jump":9,"guard":9}');
  let a=1;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  window.seed=s=>{a=s*7919};window.keep=f=>{const k=a;f();a=k};
  let cb=null;window.requestAnimationFrame=f=>{cb=f;return 1};let fake=0;window.paint=()=>keep(()=>{const f=cb;cb=null;f(fake+=33)});window.ready=()=>!!cb;
  window.T=0;window.EV=[]; // 音は鳴らさず、いつ・どんな音かだけ記録する
  class Par{constructor(){this.s=[]}set value(v){this.s=[[0,v]]}setValueAtTime(v,t){this.s.push([t,v])}exponentialRampToValueAtTime(v,t){this.s.push([t,v])}}
  const node=()=>({connect(n){this.to=n;return n}});
  window.AudioContext=class{get currentTime(){return T}resume(){}suspend(){}createGain(){return{...node(),gain:new Par()}}createOscillator(){const o={...node(),frequency:new Par(),start(t){o.t0=t},stop(){const f=o.frequency.s,g=o.to.gain.s;EV.push({t:o.t0,d:f[1][0]-f[0][0],type:o.type,f0:f[0][1],f1:f[1][1],v:g[0][1]})}};return o}};
 },DECK);
 await p.goto('file://'+GAME);await p.waitForFunction(()=>ready());
 await p.evaluate(exports.setup);return p};
exports.setup=()=>{G.manual=true;
  window.begin=(s,deck)=>{T=0;EV=[];seed(s);G.t=0;document.getElementById('go').click();}; 
  window.bot=(skill)=>{const P=G.P,{RV,O}=G.dbg();if(G.st!='race')return;const d=o=>o.pos-P.pos;
   if(P.rat==1){P.tx=195+Math.sin(T*9)*120*skill;}
   if(O.some(o=>o.kind=='rope'&&d(o)>0&&d(o)<75)&&Math.random()<.5*skill)G.jump();
   const m=O.filter(o=>G.thrown(o)&&d(o)>0&&d(o)<95&&Math.abs(o.x-P.x)<50);if(m.length&&Math.random()<.4*skill)G.guard();
   if(P.rat==1||Math.random()>.35+skill*.5)return;
   let best=1e9,bx=P.tx;for(let x=62;x<=328;x+=19){let c=Math.abs(x-P.x)*.12+Math.abs(x-195)*.05;
    for(const o of O){const e=d(o);if(o.kind=='rope'||e<-10||e>420)continue;const q=Math.abs(o.x+(o.vx||0)*Math.min(.6,e/500)-x);if(o.good){if(q<60)c-=60}else if(q<o.r+30)c+=(o.r+34-q)*(420-e)/60}
    for(const r of RV){const e=r.pos-P.pos;if(r.hurt>0||e<-60||e>330)continue;const q=Math.abs(r.x-x);if(q<r.z*52+30)c+=(r.z*52+34-q)*(330-e)/50}
    if(c<best){best=c;bx=x}}P.tx=bx};
  window.tick=skill=>{T+=1/60;bot(skill);G.step(1/60)};
 };
