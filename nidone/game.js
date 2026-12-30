// 進行：押すと鳴る、離すと黙る。気づかれきる前に離す。
(()=>{
const $=i=>document.getElementById(i),{cam,me,bust,clock,hands,madHeads,bed,key}=W3,Q=new URLSearchParams(location.search),rand=(a,b)=>a+Math.random()*(b-a);
// need:起こすのに必要な量 react:気づかれるまでの秒 noise:手が出るまでの音の量
const M=[
 {t:'7:00',need:17,react:.95,noise:1.7,quiet:[1.7,2.6],use:[0],max:1,feint:0},
 {t:'7:10',need:25,react:.72,noise:1.2,quiet:[1.5,2.6],use:[0,1,2],max:2,feint:.3},
 {t:'7:10',need:32,react:.68,noise:.9,quiet:[1.3,2.4],use:[3,0,4,1,2],max:3,feint:.4}];
const store={get:()=>{try{return+localStorage.getItem('nidone.dead')||0}catch(e){return 0}},set:v=>{try{localStorage.setItem('nidone.dead',v)}catch(e){}}};
let S='title',m=0,t=0,st=0,down=false,ring=false,G=0,noise=0,al=0,silent=0,creep=0,shake=0,dead=store.get(),near=0,next=0,tickT=0,heartT=0,learned=0,cam0=V(0,2.0,4.6),look=V(0,1.6,-2),killer=null,nHand=0,run,seen={},roll=1.15,wait=0,hitT=0,auto=Q.has('auto'),autoT=0,autoOn=false;
const fresh=()=>({ring:0,close:0,hands:0});run=fresh();
const H=hands.map((o,i)=>({o,i,s:'hid',t:0,q:0,home:o.S.clone(),pat:0,px:0,pz:0,patT:1,from:V(),fd:V(),n:0}));
const txt=(e,s,on=1)=>{if(s!=null)$(e).textContent=s;$(e).style.opacity=on?1:0};
let capT=0;const cap=(s,d=2.2)=>{txt('cap',s);capT=d};
const black=(a,h='')=>{$('black').style.opacity=a;$('black').innerHTML=h};
const show=(i,v)=>$(i).style.display=v?'flex':'none';
const once=(k,f)=>{if(!seen[k]){seen[k]=1;f()}};
function setS(s){S=s;st=0}
function reset(){G=noise=al=silent=creep=near=shake=0;next=0;nHand=0;killer=null;ring=down=false;seen={};autoOn=false;SND.ring(false);H.forEach(h=>{h.s='hid';h.o.show(false)});me.wide=0;me.open=0;bust.visible=false;clock.b.scale.set(1,1,1);clock.g.position.set(0,0,0);clock.g.visible=true}
function morning(i){m=i;reset();W3.mood(i);W3.setOld(dead);show('title',0);show('res',0);txt('hud',null,0);txt('hint','',0);txt('cap','',0);txt('mult','',0);black(1,`<div>${M[i].t}</div>`);$('clk').textContent=M[i].t;SND.breath(0);SND.drone(0);SND.play('tick',1);setS('intro')}
function title(){m=0;reset();W3.mood(0);W3.setOld(dead);show('res',0);show('title',1);txt('hud',null,0);txt('hint','',0);black(0);me.wide=1;SND.drone(0);setS('title')}

/* ---- 手 ---- */
const above=V(),dA=V(),dB=V();
function hoverPt(h,o){const k=h.i;const base=[[.25,1.95,.1],[-.65,2.1,-.2],[.75,1.75,.4],[-.75,1.7,.3],[.35,2.4,.2]][k];o.set(base[0]+Math.sin(t*.9+k*2)*.42,base[1]+Math.sin(t*1.3+k)*.16,base[2]+Math.cos(t*.7+k)*.3);return o}
const hdir=(h,o)=>o.set(...[[-.25,-.62,.74],[.1,-.7,.7],[-.6,-.75,-.1],[.75,-.6,.35],[-.05,-.9,.42]][h.i]).normalize();
function send(){const c=M[m],use=c.use,busy=H.filter(h=>h.s!=='hid').length;if(busy>=c.max)return;let h=null;for(let i=0;i<use.length;i++){const q=H[use[(next+i)%use.length]];if(q.s==='hid'){h=q;next=(next+i+1)%use.length;break}}if(!h)return;
  h.s='out';h.t=0;h.n=++nHand;run.hands++;h.o.show(true);h.from.copy(h.home);h.q=rand(...c.quiet);h.patT=rand(.3,.7);SND.play('cloth',.9,rand(.8,1.1));noise=0;
  if(m===0)once('h1',()=>{learned=1});
  if(m===1&&h.i===2)once('h3',()=>{cap('ひとり暮らしです。',3);SND.play('sting',.35,.5)});
  if(m===2)once('h5',()=>cap('みんな、あと5分。',3))}
function upHand(h,dt){
  const o=h.o,c=M[m];h.t+=dt;if(h.s==='hid')return;
  hoverPt(h,above);hdir(h,dA);let curl=.42,spr=.09;
  if(h.s==='out'){const u=ez(clamp(h.t/(m?.8:1.05)));o.tip.lerpVectors(h.from,above,u);o.tip.y+=Math.sin(u*3.14)*1.1;dB.copy(o.out);o.dir.lerpVectors(dB,dA,ez(clamp(u*1.5-.35)));curl=lerp(1.2,.35,u);if(u>=1){h.s='seek';h.t=0}}
  else if(h.s==='seek'){
    if(!ring){h.q-=dt;h.patT-=dt;if(h.patT<0&&h.pat<=0){h.pat=1;const sd=Math.random()<.5?-1:1;h.px=sd*rand(.95,1.35);h.pz=rand(-.7,.35);h.hit=0}}else h.q=Math.max(h.q,.9);
    if(h.pat>0&&al<.05){h.pat-=dt*1.7;const u=1-h.pat,d=u<.45?ez(u/.45):u<.6?1:1-ez((u-.6)/.4);above.lerp(dB.set(h.px,.12,h.pz),clamp(d));dA.lerp(dB.set(dA.x*.4,-.42,.9).normalize(),d*.8);curl=lerp(.42,.12,d);if(u>.45&&!h.hit){h.hit=1;SND.play('pat',.8,rand(.85,1.15));shake=Math.max(shake,.05);hitT=.16}if(h.pat<=0)h.patT=rand(.35,1)}
    if(al>0){const a=ez(al);above.lerp(dB.set(h.i===1?-.2:h.i===2?.25:0,1.85+a*.35,.05),a);above.x+=Math.sin(t*61+h.i)*.03*a;above.y+=Math.sin(t*53)*.03*a;curl=lerp(curl,-.02,a);spr=lerp(spr,.24,a)}
    o.tip.lerp(above,Math.min(1,dt*(h.pat>0?22:9)));o.dir.lerp(dA,Math.min(1,dt*10));
    if(h.q<=0&&h.pat<=0){h.s='back';h.t=0;h.from.copy(o.tip);h.f=Math.random()<c.feint;h.fd.copy(o.dir)}}
  else if(h.s==='back'){const u=clamp(h.t/1);if(h.f&&u>.45){h.f=0;h.s='out';h.t=0;h.from.copy(o.tip);h.home0=1;h.q=rand(1,1.7);SND.play('cloth',.7,1.3)}else{const e=ez(u);o.tip.lerpVectors(h.from,h.home,e);o.tip.y+=Math.sin(e*3.14)*.7;o.dir.lerpVectors(h.fd,dB.copy(o.out).negate().setY(o.out.y*(h.i===4?-1:1)),e);curl=lerp(.4,1.2,e);if(u>=1){h.s='hid';o.show(false);return}}}
  else if(h.s==='slam'){const u=h.t/.34;if(u<1){const e=ez(u);above.set(0,3.1,-.3);o.tip.lerp(above,Math.min(1,dt*16));curl=-.08;spr=.28;o.dir.lerp(dB.set(0,.1,1).normalize(),Math.min(1,dt*14))}else{const e=clamp((h.t-.34)/.085);o.tip.lerpVectors(above.set(0,3.1,-.3),dA.set(0,.82,1.1),e*e);o.dir.set(0,lerp(.1,-.12,e),1).normalize();curl=lerp(-.08,.12,e);spr=.2}}
  o.curl+=(curl-o.curl)*Math.min(1,dt*14);o.spread+=(spr-o.spread)*Math.min(1,dt*12);o.pose(t);o.place()}

function die(){killer=H.filter(h=>h.s==='seek'||h.s==='slam').sort((a,b)=>b.t-a.t)[0]||H[0];killer.s='slam';killer.t=0;ring=down=false;SND.ring(false);SND.breath(0);SND.drone(0);SND.play('sting',.9);me.wide=1;me.open=1;me.blink=9;txt('hint','',0);txt('mult','',0);txt('hud',null,0);setS('slam')}

/* ---- 1コマ ---- */
function step(dt){
  W3.cal.visible=S!=='title';
  t+=dt;st+=dt;if(capT>0&&(capT-=dt)<=0)txt('cap',null,0);
  if(S==='title'){me.open=.0+1*(Math.sin(t*.5)>-.2);clock.g.rotation.y=Math.PI+.28+Math.sin(t*.6)*.08}
  else if(S!=='rise')clock.g.rotation.y+=(.32-clock.g.rotation.y)*Math.min(1,dt*5);
  if(S==='intro'){if(st>1.1){black(0);txt('hud',null,1);SND.breath(m===0?.55:m===1?.4:.0);SND.drone([0,.5,.9][m],[1,1,1.25][m]);if(m===0)txt('hint','押している間、鳴る');setS('play')}}
  if(S==='play')play(dt);
  if(S==='slam'){if(st>.41&&!seen.hit){seen.hit=1;shake=.5;clock.b.scale.set(1.2,.5,1.2);SND.play('slam',1.2)}if(st>.52&&!seen.bk){seen.bk=1;black(1)}
    if(st>1.6&&!seen.tx){seen.tx=1;black(1,'<div>あと5分。</div>')}
    if(st>3.5){const kn=killer.n;dead++;store.set(dead);reset();W3.setOld(dead);clock.g.visible=false;black(0);me.open=0;$('rh').textContent='止められた。';$('rp').innerHTML=(kn>1?`叩いたのは、${kn}本目の手でした。`:'寝ぼけた手に、叩かれました。')+`<br>目覚め ${Math.floor(lastG*100)}%<br>止まった時計が、${dead}個になりました。`;show('res',1);$('again').textContent='もう一度、鳴る';setS('res')}}
  if(S==='clear'){H.forEach(h=>{if(h.s==='seek'||h.s==='out'){h.s='back';h.t=0;h.f=0;h.from.copy(h.o.tip);h.fd.copy(h.o.dir)}});if(st>.9){me.open=1;me.wide=m?1:0}if(st>2.3&&!seen.c){seen.c=1;cap('あと5分。',2)}if(st>3.9)me.open=0;if(st>4.5){if(m<2)morning(m+1);else{rise()}}}
  if(S==='rise'){const u=ez(clamp((st-1.4)/2.2)),d=ez(clamp((st-8)/.55));me.open=d>.3?0:1;me.wide=d>.3?0:1;
    me.g.position.set(.1,lerp(1.2,3.05,u*(1-d)),lerp(-2.6,-3.5,u));me.g.rotation.set(0,0,lerp(1.15,0,u*(1-d)));bust.visible=u>.2&&d<.6;
    if(st>4.6)once('r1',()=>cap('……今日、',1.5));if(st>6.1)once('r2',()=>cap('日曜。',2.2));if(st>8.3)once('r3',()=>{SND.play('pat',1,.7);shake=.08;SND.breath(.6)});
    if(st>10.5)once('r4',()=>{$('rh').textContent='おやすみなさい。';$('rp').innerHTML=`鳴った時間 ${run.ring.toFixed(1)}秒<br>出てきた手 ${run.hands}本<br>寸止め ${run.close}回`;$('again').textContent='もう一度、起こす';show('res',1)})}
  H.forEach(h=>upHand(h,dt));body(dt);camera(dt)}
let lastG=0;
function rise(){reset();show('title',0);setS('rise');W3.mood(3);W3.setOld(dead);txt('hud',null,0);SND.drone(0);black(0)}
function play(dt){
  const c=M[m],seek=H.filter(h=>h.s==='seek');
  if(auto){autoT-=dt;if(seek.length?al>.72:0){autoOn=false;autoT=rand(.5,1)}else if(autoT<0)autoOn=true;if(Q.get('auto')==='die')autoOn=true;down=autoOn}
  if(down!==ring){ring=down;SND.ring(ring);if(ring){silent=0;SND.breath(0);if(m===0)once('first',()=>txt('hint','離すと、黙る'))}else{if(al>.68&&seek.length){run.close++;G+=.035;cap('寸止め',.9)}creep=Math.min(1,creep+.13);madHeads.forEach(h=>h.roll=h.r+rand(-.6,.6));SND.breath(m===2||m===1&&G>.4?0:m?.4:.55)}}
  near=seek.length;
  if(ring){run.ring+=dt;noise+=dt;const mul=near?2.5:1;G+=dt*mul/c.need;if(near){al+=dt/(c.react/(1+.1*(near-1)));txt('mult','耳元 ×2.5')}else txt('mult',null,0);if(noise>c.noise*(near?2:1))send()}
  else{silent+=dt;if(silent>.18)al=Math.max(0,al-dt*1.7);if(silent>2)G=Math.max(0,G-dt*.022);txt('mult',null,0)}
  if(m===0){if(near&&ring&&al>.25){$('hint').className='hot';txt('hint','離して')}else if(near&&!ring){$('hint').className='';txt('hint',run.close?'':'近いときほど、よく起きる',!run.close)}else if(!near&&learned&&ring){$('hint').className='';txt('hint','',0)}}
  if(near){heartT-=dt;if(heartT<0){SND.play('heart',.5+al);heartT=lerp(.95,.42,al)}}
  tickT-=dt;if(tickT<0&&!ring){SND.play('tick',m?.8:.55);tickT=m?1.4:1}
  $('gauge').style.transform=`scaleX(${clamp(G)})`;lastG=clamp(G);
  if(al>=1)return die();
  if(G>=1){ring=down=false;SND.ring(false);SND.breath(0);SND.drone(0);al=0;txt('mult',null,0);txt('hint','',0);txt('hud',null,0);setS('clear')}}
const eyeT=V(0,.9,.1),hq=V();
function body(dt){
  // 時計の震え
  hitT=Math.max(0,hitT-dt);const b=clock.b;b.position.set(ring?Math.sin(t*97)*.03:0,ring?Math.abs(Math.sin(t*71))*.035:hitT?hitT*.5:0,0);b.rotation.z=ring?Math.sin(t*83)*.05:Math.sin(t*40)*.012*al+Math.sin(t*50)*hitT*.3;clock.hm.rotation.z=ring?Math.sin(t*115)*.55:0;if(S==='play'){const q=ring?1:lerp(1,.93,clamp(silent*8));b.scale.set(2-q,q,2-q)}
  // 寝ている人
  if(S!=='rise'){const far=[-2.75,-2.6,-2.6][m],z=S==='title'?-2.6:lerp(far,far+[.15,.85,1.0][m],creep)+(S==='slam'?.3:0),j=S==='play'&&ring&&m?.012+.02*G:0;hq.set(.12+Math.sin(t*77)*j,1.32+Math.sin(t*1.55)*.02+Math.sin(t*91)*j,z);me.g.position.lerp(hq,S==='intro'||S==='res'?1:Math.min(1,dt*(ring?2.5:7)));roll+=((m===2?1.15-creep*.75:1.15)-roll)*Math.min(1,dt*5);me.g.rotation.set(.02,-.06,roll)}
  if(S==='play'){if(m===0){me.open=G>.55&&ring&&G<.95?.28:0;me.wide=0}else if(m===1){const any=H.some(h=>h.s==='seek'||h.s==='out');me.open=G<.12?0:(ring||any||G>.6)?1:0;me.wide=G>.55?1:0;if(me.open)once('eye',()=>{cap('寝ています。',2);SND.play('sting',.25,.6)})}else{me.open=1;me.wide=1}}
  eyeT.set(S==='rise'?0:clock.g.position.x,S==='rise'?2:.8,S==='rise'?4.6:S==='title'?3:.1);me.tgt=eyeT;me.set(dt);
  bed.futon.scale.y=1+.03*Math.sin(t*1.55)*(m===0||S==='rise'?1:.0);
  if(m===2&&S!=='rise')madHeads.forEach((h,i)=>{h.g.lookAt(eyeT.x,eyeT.y,2);h.cur=h.cur==null?h.roll:h.cur+(h.roll-h.cur)*Math.min(1,dt*18);h.g.rotateZ(h.cur+(ring?Math.sin(t*88+i)*.02:0));h.open=1;h.wide=1;h.tgt=eyeT;h.set(dt)});
  key.intensity=key.userData.i*(m&&S==='play'?1-.12*(Math.sin(t*31)>.93):1);
  if(m===2&&S!=='rise')W3.fill.intensity=2.2+al*8;}
const cp=V(),cl=V(),cs=V(.2,1.75,3.9),ls=V(0,1.9,-2);
function camera(dt){
  cp.set(Math.sin(t*.5)*.06,2.5+Math.sin(t*.8)*.03,4.35);cl.set(.08,1.6,-2);
  if(S==='title'){cp.set(.2+Math.sin(t*.3)*.12,1.75,3.9);cl.set(.08,1.5,-2)}
  if(S==='play'){const n=near?1:0;cp.z-=n*.15+al*.3;cp.y-=n*.05+al*.1;cl.y-=n*.05+al*.1}
  if(S==='slam'){cp.set(0,1.5,3.6);cl.set(0,1.75,-2)}
  if(S==='clear'){cp.set(.05,1.5,lerp(4.4,2.3,ez(clamp(st/3))));cl.set(.1,1.4,-2.4)}
  if(S==='rise'){const u=ez(clamp((st-1.4)/2.6));cp.set(0,lerp(2,2.5,u),4.6);cl.set(0,lerp(1.6,2.5,u),-3)}
  const k=S==='intro'||st<.02&&S==='rise'?1:Math.min(1,dt*(S==='slam'?14:3.5));cs.lerp(cp,k);ls.lerp(cl,k);shake*=Math.exp(-dt*7);const q=shake+(ring?.008:0)+al*.012;
  cam.position.copy(cs);cam.position.x+=(Math.random()-.5)*q;cam.position.y+=(Math.random()-.5)*q;cam.lookAt(ls)}

/* ---- 入力 ---- */
const press=e=>{if(e.target.tagName==='BUTTON')return;if(e.cancelable)e.preventDefault();SND.init();if(S==='play')down=true},rel=()=>{down=false};
addEventListener('pointerdown',press,{passive:false});addEventListener('pointerup',rel);addEventListener('pointercancel',rel);addEventListener('blur',rel);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();SND.init();if(!e.repeat&&S==='play')down=true}});addEventListener('keyup',e=>{if(e.code==='Space')rel()});
document.addEventListener('visibilitychange',()=>{rel();SND.mute(document.hidden)});
$('start').onclick=()=>{SND.init();run=fresh();morning(clamp(+Q.get('m')||0,0,2)|0)};
$('again').onclick=()=>{SND.init();if(S==='rise'){run=fresh();morning(0)}else morning(m)};
$('top').onclick=()=>{SND.init();title()};
/* ---- 回す ---- */
let last=0,slow=0,cnt=0;function loop(n){requestAnimationFrame(loop);const d=(n-last)/1000;last=n;step(clamp(d,0,.05));W3.draw();cnt++;slow+=d;if(cnt===60){if(slow/60>.024)W3.slower();cnt=slow=0}}
title();
if(Q.has('test'))window.G5={run(s,dt=1/60){for(let i=0;i<s/dt;i++)step(dt)},until(f,max=120){let n=0;while(!f(this.st())&&n<max){step(1/60);n+=1/60}return n},draw(){W3.draw()},st:()=>({S,m,G,al,near,st,ring,run,dead,hands:H.map(h=>h.s)}),press(v){down=v},morning,rise,setG(v){G=v}};
else requestAnimationFrame(loop);
})();
