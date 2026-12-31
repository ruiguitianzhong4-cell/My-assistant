// node shoot.js 出力フォルダ [場面id…]  /  node shoot.js --audio 出力.wav
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const SC=require('./plan');let t0=0;for(const s of SC){s.t0=t0;s.n=Math.round(s.dur*30);t0+=s.n/30}const TOTAL=t0;
const GAME=process.env.GAME,FONT=process.env.FONT;
const css=fs.readFileSync(FONT+'/400.css','utf8').replace(/src:[^;]*?([\w-]+\.woff2)[^;]*;/g,(m,f)=>`src:url(data:font/woff2;base64,${fs.readFileSync(FONT+'/files/'+f).toString('base64')}) format('woff2');`).replace(/(['"])Dela Gothic One\1/g,"'Cap'");
const CSS=css+`body>*:not(#V){display:none!important}#V{position:fixed;inset:0;width:540px;height:960px;overflow:hidden;z-index:99999;font-family:Cap;color:#fff}
#V.u{background:#14459c}#V.g{background:#c22a16}#V.v,#V.e{background:linear-gradient(100deg,#14459c 49.8%,#c22a16 50%)}
#V canvas{position:absolute!important;left:0;top:220px;width:540px!important;height:480px!important;display:block!important;border-top:5px solid #140c08;border-bottom:5px solid #140c08}
#V .tag{position:absolute;left:22px;top:42px;font-size:19px;background:#140c08;padding:5px 14px 7px}#V .who{position:absolute;right:22px;top:38px;font-size:25px;background:#fff;padding:4px 15px 8px}
.u .who{color:#14459c}.g .who{color:#c22a16}
#V .cap{position:absolute;left:0;right:0;top:92px;text-align:center;font-size:45px;line-height:1.26;white-space:nowrap;paint-order:stroke fill;-webkit-text-stroke:11px #140c08}#V .cap b{font-weight:400;color:#ffd83c}
#V .nm{position:absolute;transform:translateX(-50%);font-size:17px;padding:3px 10px 5px;white-space:nowrap;border:3px solid #140c08}#V .nm:after{content:'';position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top:10px solid #140c08}
.nu{background:#2f74ea}.ng{background:#f0492e}
#V .bt{position:absolute;top:722px;width:66px;height:66px;border-radius:50%;border:5px solid #140c08;background:#0006;display:flex;align-items:center;justify-content:center;font-size:21px}#V .bt.on{background:#ffd83c;color:#140c08}
#V .lb{position:absolute;top:796px;font-size:16px;text-align:center}
#V .bar{position:absolute;top:240px;height:17px;border:4px solid #140c08;background:#333}#V .bar i{position:absolute;top:0;bottom:0;background:#ffd83c}
#V .ko{position:absolute;left:0;right:0;top:300px;text-align:center;font-size:104px;color:#ff4a2e;-webkit-text-stroke:20px #fff;paint-order:stroke fill}
#V .hit{position:absolute;left:20px;top:245px;font-size:38px;color:#ffd83c;-webkit-text-stroke:9px #140c08;paint-order:stroke fill}
#V .cta{position:absolute;left:0;right:0;text-align:center}`;
const init=()=>{localStorage.clear();window.requestAnimationFrame=f=>1;window.setInterval=()=>1;let a=1;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.seed=s=>{a=s*7919};window.Tm=0;
 const R=window.OfflineAudioContext;window.mkOff=sec=>{window.OFF_=new R(2,Math.ceil(sec*48000),48000);window.AudioContext=window.webkitAudioContext=function(){return new Proxy(OFF_,{get(t,k){if(k==='currentTime')return Tm;if(k==='state')return'running';if(k==='createGain')return()=>{const g=t.createGain();g.gain.value=0;return g};const v=t[k];return typeof v==='function'?v.bind(t):v},set(t,k,v){t[k]=v;return true}})}}};
const setup=()=>{ // ここから下は、ゲームの部品をそのまま使って台本どおりに動かす係
 document.body.insertAdjacentHTML('beforeend','<div id="V"></div>');const V=document.getElementById('V');V.appendChild(cv);const lay=document.createElement('div');V.appendChild(lay);
 cv.width=1080;cv.height=960;resize=()=>{};readPlayer=()=>{};drawHUD=()=>{};musTimer=()=>1;openPost=()=>{};uiMode=()=>{};OPT.lbl=false;MUS.sel='nekketsu';PAL[0]=PAL[1];XPAL[1]=XPAL[0];
 let S,tk,press;const lit=[{},{}];let rs=1;const rnd=()=>{rs=(rs*48271)%2147483647;return rs/2147483647};
 const act=(side,k,d=1)=>{const c=G.p[side].ctrl;if('LHST'.includes(k)&&d>0){pressK(c,k);lit[side][k]=6;if(SND.ac&&S.side!='e')tone(1900+Math.random()*500,900,.025,'square',.05)}};
 aiStep=(ai,me,op)=>{const i=me.idx,h=me.ctrl.h,P=i?S.B:S.A,t=tk[i]++;for(const k in h)h[k]=false;if(!P||G.phase!='fight')return;
  if(P.ev)for(const[a,k,d]of P.ev)if(t>=a&&t<a+d){if(k=='L')h.Lb=true;else if(k=='H')h.Hb=true;else if(k=='S'||k=='T');else{h[k]=true;if(k=='guard')lit[i].G=3}if(t==a)act(i,k,d)}
  if(P.mash&&t>=P.mash[0]&&t<P.mash[1]){const f=op.x>me.x?'right':'left',b=f=='right'?'left':'right';
   if(P.duel){ // 直接対決：前半はガードの上から乱打、途中で跳んだりしゃがんだり、最後に空振りへ強が刺さる
    const d=Math.abs(op.x-me.x);if(d>88&&!(t>150&&t<200))h[f]=true;if(t>150&&t<200&&t%26<4)h.up=true;if(t>205&&t<240)h.down=t%14<7;if(t%5==0&&t<250)act(i,t%15==0?'H':'L');if(t>=262&&t%6==0)act(i,t%12?'L':'H');for(const k of'GS')if(rnd()<.2)lit[i][k]=3;return}
   const r=rnd;if(P.right)h.right=true;if(P.jump&&t%46<3){h.up=true}if(P.jump)h[t%60<30?'right':'left']=true;if(t%5==0)act(i,r()<.6?'L':'H');for(const k of'GS')if(r()<.16)lit[i][k]=3}};
 window.begin=(s)=>{S=s;tk=[0,0];lit[0]={};lit[1]={};seed(s.t0*10+3);rs=s.rs||Math.round(s.t0*100)+77;window.LOG_=window.LOG_||[];const g=s.side=='g';G.stageSel=s.side=='u'?'castle':s.side=='g'?'dojo':'arena';G.chars=[g?'fighter':'samurai',s.opp||'boxer'];G.autoP0=true;G.ai0={};G.cpuLevel=0;
  startMatch('vs');G.phase='fight';const[a,b]=G.p;a.x=s.xa;b.x=s.opp?s.xb:-900;a.gauge=b.gauge=0;const BL='#2f74ea',RD=window.RD||(window.RD=b.color);a.color=g?RD:BL;b.color=s.side=='v'||s.side=='e'?RD:'#8b93a3';if(s.hpa)a.hp=a.shownHp=s.hpa;if(s.hpb)b.hp=b.shownHp=s.hpb;a.max=st(a).hp;b.max=st(b).hp;G.fx=[];G.texts=[];
  if(s.win||s.winb){const w=s.win?a:b;w.state='win';w.winT=frame-2;if(SND.ac&&s.win)sfxC(w,'kiai');if(s.win)G.phase='result'}
  if(s.id=='duel'&&SND.ac){sfx('round')}cx=null;ko=0;best=0};let cx,ko,best;
 window.half=()=>{if(S.id=='duel'&&tk[0]==20&&SND.ac&&!S.f){S.f=1;sfx('fight')}if(S.win&&G.phaseT>100)G.phaseT=1;
  if(S.win||S.winb){frame++;for(const f of G.p)if(S.win)stepFighter;return}
  const[a,b]=G.p;const h0=a.hp+b.hp,s0=a.move&&a.move.id;update();if(a.hp+b.hp!=h0||(a.move&&a.move.id)!=s0)LOG_.push(S.id+tk[0]+(a.move?a.move.id:'')+a.hp+','+b.hp);if(S.side=='g'&&S.id=='g2'&&FREE.includes(a.state)){a.face=1}for(const l of lit)for(const k in l)if(l[k]>0)l[k]--;
  if(G.phase=='ko'&&!ko)ko=1;if(ko)ko++;if(S.opp==null)b.x=-900};
 window.paint=t=>{const[a,b]=G.p,duo=!!S.opp,s=S.s;let c=duo?(a.x+b.x)/2:a.x;if(S.id=='g2')c=835;const hw=540/s;c=Math.max(hw,Math.min(1000-hw,c));cx=cx==null?c:cx+(c-cx)*.12;view={s,ox:540-cx*s,oy:-3000,wy:800-410*s,dpr:1};
  if(!duo)b._hide=true;const df=drawFighter;if(!duo)drawFighter=f=>{if(f!==b)df(f)};draw();drawFighter=df;
  V.className=S.side=='v'?'v':S.side;const cap=S.cap.filter(q=>q[0]<=t+1e-6).pop();const e=Math.min(1,(t-cap[0])/.13),z0=S.id=='hook'?.04:.16,z=1+z0*(1-e)**3;
  const X=f=>(f.x*s+540-cx*s)/2,Y=f=>220+(800-(f.y+158)*s)/2;let h='';const me=S.side=='g'?'g':'u';const nm=(f,k)=>`<div class="nm n${k}" style="left:${Math.max(62,Math.min(478,X(f)))}px;top:${Math.max(232,Y(f)-12)}px">${k=='u'?'うまいやつ':'ガチャ押し'}</div>`;
  if(S.tag&&S.side!='v')h+=`<div class="tag">${S.tag}</div><div class="who">${me=='u'?'うまいやつ':'ガチャ押し'}</div>`;else if(S.tag)h+=`<div class="tag" style="left:50%;transform:translateX(-50%)">${S.tag}</div>`;
  if(S.id=='hook')h+=`<div class="cap" style="top:62px;font-size:36px;transform:scale(${z})">${cap[1]}<br><span style="font-size:27px">vs</span><br><b>${cap[2]}</b></div>`;
  else h+=`<div class="cap" style="transform:scale(${z});${S.side=='e'?'top:62px;font-size:60px':S.id=='duel'?'font-size:41px':''}">${cap[1]}<br><b>${cap[2]}</b></div>`;
  if(!ko)h+=nm(a,me);if(S.side=='v'||S.side=='e')if(!ko)h+=nm(b,'g');
  if(S.hp)h+=`<div class="bar" style="left:14px;width:240px"><i style="left:0;width:${a.hp/a.max*100}%"></i></div><div class="bar" style="right:14px;width:240px"><i style="right:0;width:${b.hp/b.max*100}%"></i></div>`;
  const n=b.comboShow>0?b.comboHits:0;best=Math.max(best,n);if(S.side=='u'&&best>=2)h+=`<div class="hit">${best} HIT</div>`;
  if(ko>14)h+=`<div class="ko" style="transform:scale(${1+Math.max(0,(24-ko)/10)*.8})">K.O.</div>`;
  if(S.side=='e')h+=`<div class="cta" style="top:716px;font-size:33px;-webkit-text-stroke:9px #140c08;paint-order:stroke fill">サクットファイターズ</div><div class="cta" style="top:770px;font-size:21px"><span style="background:#140c08;color:#ffd83c;padding:5px 16px 8px">無料！ プロフィールから対戦だ！</span></div>`;
  else if(S.win);else{const row=(L,x0,dx,lab)=>['L','H','S','G'].map((k,i)=>{const on=L[k]>0;return`<div class="bt ${on?'on':''}" style="left:${x0+i*dx}px;${dx<70?'width:46px;height:46px;font-size:15px;top:730px':''};transform:scale(${on?.88:1})">${{L:'弱',H:'強',S:'技',G:'守'}[k]}</div>`}).join('');
   if(S.side=='v')h+=row(lit[0],17,61)+row(lit[1],286,61);else h+=row(lit[0],99,92)}
  lay.innerHTML=h};
 window.audioAll=async(SC,total)=>{const L0=[];for(const s of SC)for(let i=0;i<s.n*2;i++)L0.push([s.t0+i/60,s,i]);
  const run=([t,s,i])=>{Tm=t;if(!i)begin(s);if(t<total-1.2){musWatch();musPump()}else if(MUS.cur){musWant=()=>null;musWatch()}half()};run(L0[0]);
  for(const e of L0.slice(1))OFF_.suspend(e[0]).then(()=>{try{run(e)}catch(x){window.E_=String(x)}OFF_.resume()});
  const b=await OFF_.startRendering(),L=b.getChannelData(0),R=b.getChannelData(1);const o=new Int16Array(L.length*2);for(let i=0;i<L.length;i++){o[i*2]=Math.max(-1,Math.min(1,L[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,R[i]))*32767}let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}};
(async()=>{const b=await chromium.launch();const open=async()=>{const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));await p.addInitScript(init);await p.goto('file://'+GAME);await p.addStyleTag({content:CSS});await p.evaluate(c=>window.__ev(c),'('+setup.toString()+')()');await p.evaluate(()=>document.fonts.load('40px Cap','あ格弱強守技'));return p};
 const A=process.argv.slice(2);
 if(A[0]=='--audio'){const p=await open();await p.evaluate(t=>{mkOff(t);sndInit();const S=window.__ev('SND');S.bgm.gain.value=.42;S.out.gain.value=.95},TOTAL);const d=Buffer.from(await p.evaluate(([s,t])=>audioAll(s,t),[SC,TOTAL]),'base64');const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);fs.writeFileSync(A[1],Buffer.concat([h,d]));console.log('音',TOTAL,await p.evaluate(()=>window.E_||'ok'));fs.writeFileSync('log_a.txt',(await p.evaluate(()=>LOG_)).join('\n'))}
 else{const p=await open(),out=A[0],step=+process.env.STEP||1;for(const s of SC)if(A.length<2||A.includes(s.id)){await p.evaluate(s=>begin(s),s);for(let i=0;i<s.n;i++){await p.evaluate(()=>{half();half()});if(i%step)continue;await p.evaluate(t=>paint(t),i/30);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${out}/${String(Math.round(s.t0*30)+i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93})}const r=await p.evaluate(()=>window.__ev('G').p.map(f=>[f.hp,f.state,Math.round(f.x)].join(' ')).join(' / '));fs.writeFileSync('log_'+s.id+'.txt',(await p.evaluate(()=>{const l=LOG_;LOG_=[];return l})).join('\n'))}}
 await b.close()})()
