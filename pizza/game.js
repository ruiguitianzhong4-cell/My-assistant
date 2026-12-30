// 進行：調理台でピールをよける → 職人が本気を出す → 店の中を逃げる → 出口
(()=>{
const $=i=>document.getElementById(i),{cam,Head}=AC,{S:Z}=PZ,{chef,man,hands,marks,guests}=ST,Q=new URLSearchParams(location.search),rand=(a,b)=>a+Math.random()*(b-a);
const BX=.92,Z0=-.95,Z1=.95,LEN1=22,LEN2=20,LEN3=20; // 広さ、調理台・厨房・客席の秒数
// 攻撃の出やすさ [種類,重み,出はじめ(0〜1)]
const POOL={counter:[['peel',2.6,0],['peelx',1.4,.06],['slap',1.5,.1],['twin',1.1,.18],['twinx',1,.25],['rain',1.4,.25],['cut',1.4,.32],['pin',.9,.4],['fork',1.4,.45],['fire',1.3,.5],['flour',.6,.4],['dome',1.7,.15],['oil',1.6,.3]],
 kitchen:[['grab',2.6,0],['crate',2,0],['cut',1.3,.08],['fire',1.3,.12],['beam',1.6,.15],['gate',1.2,.25],['sweep',1,.3],['hat',1.4,.3],['fork',1.1,.4],['flour',.4,.4],['suck',1.7,.05],['dome',1.3,.25]],
 dining:[['grab',2.2,0],['guest',1.8,0],['rush',1.6,.08],['bite',1.5,.1],['beam',1.4,.12],['crate',1.2,.05],['gate',1,.2],['fire',1.1,.2],['hat',1.1,.2],['rain',1.1,.25],['cut',1,.3],['fork',.8,.35],['suck',1.6,.15],['dome',1.5,.05]]};
const TELE={counter:1.02,kitchen:.95,dining:.88},GAP={counter:[1.4,.95],kitchen:[1.15,.88],dining:[1.0,.72]};
const hits={};let hintS='';let roughT=-9,S='title',st=0,t=0,pt=0,zone='counter',kind=0,A=[],atkT=0,seen={},shake=0,slow=0,inv=0,burnt=0,caught=0,C=null,last='',noHit=false,end=null,nHit=0,nDef=0,auto=Q.has('auto'),drop=0,goal=false,mouthT=0,combo=0,kb=false,hold=false,flopT=0,jump=0,g=0,gcd=0,eT=0,eH=0,tut=0,tutT=0,ouch=0,flour=0,flourAt=-99,lastDef=0;
const GUARD=1;
const P={x:0,z:.2,tx:0,tz:.2,vx:0,vz:0};
const H=hands.map((o,i)=>({o,i,a:null,s:'hid',t:0,from:V(),fd:V(),home:V()}));
const HOME={counter:[[1.2,1.75,-3.1],[-1.2,1.75,-3.1],[1.1,1.4,-3.2],[-1.1,1.4,-3.2],[0,1.9,-3.4]],shop:[[1.1,1.5,-4.4],[-1.1,1.5,-4.4],[1.2,1.9,-4.6],[-1.2,1.9,-4.6],[.2,2.3,-4.8]]};
const txt=(e,s,on=1)=>{if(s!=null)$(e).textContent=s;$(e).style.opacity=on?1:0};let capT=0,hintT=0;const cap=(s,d=2)=>{txt('cap',s);capT=d};
const show=(i,v)=>$(i).style.display=v?'flex':'none',black=(a,h='')=>{$('black').style.opacity=a;$('black').textContent=h},once=(k,f)=>{if(!seen[k]){seen[k]=1;f()}},setS=s=>{S=s;st=0};
// 伝票。具の行を押すと、その具を捨てる（1回で全部）。ソースも同じ。押した直後は少し守られる
const slip=()=>{$('sn').textContent=Z.kind.n;const l=PZ.left(),ks=Object.keys(Z.kind.top),box=$('sl');if(box.dataset.k!==Z.kind.n){box.dataset.k=Z.kind.n;box.textContent='';for(const k of[...ks,'sauce']){const b=document.createElement('button'),n=document.createElement('span'),v=document.createElement('span'),w=document.createElement('i');w.textContent=PN[POW[k]];n.textContent=k==='sauce'?'ソース':PZ.I[k].n;b.append(n,w,v);b.dataset.t=k;b.addEventListener('pointerdown',e=>{e.preventDefault();shed(k)});box.append(b)}}
  for(const b of box.children){const k=b.dataset.t;b.lastChild.textContent=k==='sauce'?Math.round(Z.sauce*100)+'%':l[k]||0}};
/* 具の技。slip=すべって転ぶ blind=顔に貼りつき狙いが外れる hit=ぶつけて攻撃を消す */
const POW={mozz:'slip',chicken:'slip',squid:'slip',basil:'blind',nori:'blind',tomato:'hit',corn:'hit',olive:'hit',shrimp:'hit',sauce:'fast'},PN={slip:'すべる',blind:'目つぶし',hit:'ぶつける',fast:'身軽'};
// 職人の見えない体力。普通に避けると3〜9発、狙うと20発以上はじける。調理台で減るのは半分まで
let HP=16,hp=HP,dizzy=0,blind=0,fast=0,TH=[];
const wipe=()=>{H.forEach(h=>{if(h.s==='atk')back(h)});clearA()};
function hurt(n){if(S!=='play')return;hp-=n;if(!ST.s2.visible)hp=Math.max(hp,HP/2);const u=hp/HP;ST.plasters[0].visible=u<=.67;ST.plasters[1].visible=u<=.34;if(u<=.67)once('p1',()=>cap('痛くないです。',1.8));if(u<=.34)once('p2',()=>cap('少し、痛いです。',1.8));if(hp<=0)finish('eat')}
function throwAt(k,l){const w=POW[k];l.forEach((o,i)=>TH.push({o,p:o.position.clone(),t:-i*.035,w,last:i===l.length-1,x:rand(-.55,.55),y:rand(-.25,.45)}))}
function thrown(dt){for(const q of TH){q.t+=dt;if(q.stuck){if((q.stuck-=dt)<=0){q.o.removeFromParent();q.dead=1}continue}
    const u=clamp(q.t/.4);if(q.w==='slip')v3.set(q.x*2,.06,-1.9+q.y);else v3.set(q.x,q.y,1.0).applyMatrix4(chef.g.matrixWorld);q.o.position.lerpVectors(q.p,v3,u);q.o.position.y+=Math.sin(u*3.14)*.8;q.o.rotation.x+=dt*14;
    if(u>=1){if(q.w==='blind'){const n=TH.indexOf(q);q.o.position.set((n%2?.43:-.43)+q.x*.35,.12+q.y*.5,1.2);q.o.rotation.set(1.4,0,q.x*5);q.o.scale.multiplyScalar(2);chef.g.add(q.o);q.stuck=4}else{q.dead=q.w==='hit';if(q.dead)q.o.removeFromParent();else q.stuck=2.4}
      if(q.last&&S==='play'){SND.play(q.w==='hit'?'pat':'splat',1,.9);shake=.2;wipe();
        if(q.w==='hit'){ouch=.9;atkT=Math.max(atkT,1.2);hurt(1)}if(q.w==='slip'){dizzy=2.4;atkT=2.5;SND.play('slam',1)}if(q.w==='blind'){blind=4;atkT=.7}}}}
  TH=TH.filter(q=>!q.dead)}
const shed=k=>{if((S!=='play'&&S!=='rage')||tut)return;used=1;$('slip').classList.remove('new');const safe=()=>{if(S==='play'){slow=1.1;inv=Math.max(inv,1.3)}};if(k==='sauce'){if(Z.sauce>0){spill(0,rand(-1,1),.5,1);safe();if(S==='play')fast=6;cap('ソース、抜き。',1.3)}}else{const f0=PZ.fly.length,n=PZ.fling(99,rand(-1,1),.6,null,k);if(n){if(S==='play')throwAt(k,PZ.fly.splice(f0).map(q=>q.o));safe();SND.play('splat',.8,1.1);cap(PZ.I[k].n+'、抜き。',1.3);Z.wob=1.2;slip()}}};
function clearA(){A.forEach(a=>{if(a.o)a.o.visible=false});A=[];marks.forEach(m=>m.visible=false);for(const k of['peel','cutter','pin','crate','can','fork','dome','hatT'])ST[k].clear();ST.beams.forEach(b=>b.visible=false);big('')}
const big=(a,b='')=>{const e=$('big');e.style.opacity=a?1:0;if(a){e.firstChild.textContent=a;e.lastChild.textContent=b}};

function setHome(k){H.forEach((h,i)=>{h.home.set(...HOME[k][i]);h.o.S.copy(h.home);h.s='hid';h.a=null;h.o.show(false)})}
function base(){clearA();C=null;shake=slow=inv=drop=jump=g=gcd=eH=ouch=flour=0;TH.forEach(q=>q.o.removeFromParent());TH=[];hp=HP;dizzy=blind=fast=0;Z.slim=1;ST.plasters.forEach(p=>p.visible=false);chef.g.scale.setScalar(1);chef.g.visible=true;man.scale.setScalar(1);ST.hat.rotation.z=0;$('flour').style.opacity=0;$('fx').className='';ST.ring.visible=false;Object.assign(P,{x:0,z:.2,tx:0,tz:.2,vx:0,vz:0});hold=true;ST.fire.clear();ST.dot.clear();chef.mouth(false);chef.wide=0;chef.open=1;ST.hat.visible=true;$('str').style.display='none';txt('hint','',0);txt('cap','',0);capT=0}
function title(){base();$('say').style.display='none';kind=(kind+3)%3;PZ.reset(kind);ST.scene('counter');setHome('counter');show('title',1);show('res',0);show('book',0);$('slip').style.display='none';$('pn').textContent=PZ.KIND[kind].n;$('bk').textContent=`結末 ${ENDS.n()}/${ENDS.L.length}`;black(0);SND.music(null);setS('title')}
// 最初の10秒は、変な攻撃を続けて見せる
const OPEN=['peel','slap','fire','rain','beam'];// 負けるたびに予告を1割ずつ長くする（3回まで）。逃げ切るか倒すと元に戻る
const TELE0={...TELE};let loss=0,opening=[],said={},killer='',used=0,guide=false; // guide: 「練習から」で始めたときだけ案内を出す
function start(practice){base();opening=OPEN.slice();$('slip').style.display='none';for(const k in TELE)TELE[k]=TELE0[k]*(1+.1*Math.min(3,loss));said={};killer=last='';used=0;$('slip').classList.remove('new');seen={};burnt=caught=nHit=nDef=combo=0;lvl=0;pt=0;zone='counter';atkT=.7;goal=false;flourAt=-99;guide=practice===true||Q.has('tut');tut=guide?1:0;tutT=0;PZ.reset(kind);ST.scene('counter');setHome('counter');show('title',0);show('res',0);slip();black(0);chef.open=0;chef.wide=0;SND.music(null);setS('intro')}
function shop(){clearA();ST.scene('shop');setHome('shop');pt=0;zone='kitchen';atkT=1.3;P.x=P.tx=0;P.z=P.tz=.2;Z.wob=1;black(0);txt('hint','',0);SND.music('m2');lvl=2;cap('お客様が、お待ちです。',2.6);setS('play')}

/* ---- 攻撃 ----
 T:動き出す秒 mv:動く向き(z/x) f,to:始点と終点 d:かかる秒 hw,hl:幅の半分 fx:当たったとき(catch/hit/cut/fire/flat) */
const over=(a,x,z,rx,rz)=>Math.max(Math.abs(x-a.x)-a.hw-rx*.8,Math.abs(z-a.z)-a.hl-rz*.8);
const SH=[[.46,.46,0],[.26,.46,.16],[.46,.26,.16],[.26,.26,.12]]; // ふつう、丸、縦のび
function fair(L){for(const[rx,rz,c]of SH)if(rx+rz>.6||L.some(a=>a.def))for(let x=-BX;x<=BX+.01;x+=.115)for(let z=Z0;z<=Z1+.01;z+=.19)if(Math.hypot(x-P.x,z-P.z)+c<1.05&&L.every(a=>over(a,x,z,rx,rz)>.03||(a.def&&rx+rz<.6)))return true;return false}
const live=()=>A.filter(a=>!a.done&&a.fx);
function mark(a,tx,w,h,rot,col){const m=marks.find(q=>!q.visible);if(!m)return;m.visible=true;m.material.map=tx;m.material.needsUpdate=true;m.material.opacity=0;m.scale.set(w,h,1);m.rotation.z=rot;a.mk=m;a.col=col||0x5a0508}
function hand(ids){for(const i of ids)if(H[i].s==='hid'||(H[i].s==='gait'&&ids.length<3))return H[i];return null}
const hs=()=>zone==='counter'?[0,1,2,3,4]:[2,3,4];
function take(a,ids=hs()){const h=hand(ids);if(!h)return false;a.h=h;h.a=a;h.s='atk';h.t=0;h.o.show(true);h.o.tip.copy(h.home);h.o.dir.copy(h.o.out);SND.play('whoosh',.5,rand(.9,1.2));return true}
function mk(k,o){const te=TELE[zone],a={k,t:0,T:te,x:P.x,z:P.z,hw:.42,hl:9,lock:.4,...o};
  if(k==='peel'){Object.assign(a,{mv:'z',f:-2.6,to:1.5,d:.34,fx:'catch'},o)}
  if(k==='peelx'){Object.assign(a,{mv:'x',f:-(a.dir||1)*2.6,to:(a.dir||1)*2.4,d:.42,hw:9,hl:.4,fx:'catch'},o)}
  if(k==='slap')Object.assign(a,{hw:.4,hl:.75,fx:'hit'},o);
  if(k==='grab')Object.assign(a,{hw:.38,hl:.72,fx:'catch'},o);
  if(k==='sweep')Object.assign(a,{mv:'x',f:-a.dir*2.2,to:a.dir*2.4,d:.4,hw:9,hl:.34,fx:'hit'},o);
  if(k==='guest')Object.assign(a,{mv:'x',f:-a.dir*2.4,to:a.dir*.15,d:.4,hw:9,hl:.32,fx:'hit'},o);
  if(k==='cut')Object.assign(a,{mv:'z',f:-3,to:4.5,d:1.05,hw:.05,fx:'cut'},o);
  if(k==='pin')Object.assign(a,{mv:'z',f:-2.2,to:3.4,d:1.15,hw:.72,fx:'flat'},o);
  if(k==='crate')Object.assign(a,{mv:'z',f:6,to:-9,d:2.75,T:.45,hw:.38,fx:'hit',lock:0},o);
  if(k==='fire')Object.assign(a,{hw:.36,d:.75,fx:'fire'},o);
  if(k==='can')Object.assign(a,{hw:.17,hl:.17,lock:0,fx:'hit'},o);
  if(k==='fork')Object.assign(a,{hw:.27,hl:.3,fx:'hit'},o);
  if(k==='hat')Object.assign(a,{mv:'x',f:-a.dir*3,to:a.dir*3,d:.75,hw:9,hl:.36,fx:'hit'},o);
  if(k==='beam')Object.assign(a,{mv:'x',f:-a.dir*1.5,to:a.dir*1.5,d:.95,hw:9,hl:9,T:te+.15,lock:0,fx:'fire'},o);
  if(k==='dome')Object.assign(a,{hw:.5,hl:.5,T:te+.2,fx:'catch'},o);
  if(k==='oil')Object.assign(a,{hw:.3,hl:.3,lock:0,d:2.6,fx:'fire'},o);
  if(k==='suck')Object.assign(a,{x:99,lock:0,hw:0,hl:0,T:te+.1,d:1.9,fx:'catch'},o);
  a.def=['slap','sweep','guest','cut','pin','crate','can','fork','hat','beam'].includes(k);
  if(k==='bite')Object.assign(a,{hw:.5,hl:.95,T:te+.35,fx:'catch'},o);
  return a}
function put(a){
  const k=a.k;if(['slap','grab','sweep','guest'].includes(k)){if(!take(a,k==='sweep'?(a.dir<0?[2,4]:[3]):k==='guest'?[a.dir<0?2:3,4]:undefined))return false;if(k==='guest')a.h.o.S.set(-a.dir*2.4,1.3,a.z-.9)}
  if(k==='peel'||k==='peelx'){a.o=ST.peel.get();if(!a.o)return false;a.o.rotation.y=k==='peel'?0:a.dir*Math.PI/2;if(k==='peel'&&!a.free)take(a,a.x>0?[0,2]:[1,3])}
  if(k==='cut')a.o=ST.cutter.get();if(k==='pin')a.o=ST.pin.get();if(k==='crate')a.o=ST.crate.L.find((q,i)=>!q.visible&&(i%2)===(zone==='dining'?1:0));if(k==='can')a.o=ST.can.get();if(k==='fork')a.o=ST.fork.get();if(k==='hat')a.o=ST.hatT.get();if(k==='dome')a.o=ST.dome.get();if(['cut','pin','crate','can','fork','hat','dome'].includes(k)){if(!a.o)return false;a.o.visible=true}
  if(k==='suck'){a.head=1;SND.play('sting',.4,.7);a.t=0;a.tn=tut;A.push(a);return true}
  if(k==='bite'||k==='fire'||k==='beam'){a.head=1;SND.play('sting',.4,k==='fire'?.8:.55)}
  if(k==='slap'||k==='grab')mark(a,ST.tHand,1.35,2.2,0);else if(k==='bite')mark(a,ST.tBall,1.5,2.3,0);else if(k==='dome')mark(a,ST.tBall,1.75,1.75,0);else if(k==='oil')mark(a,ST.tBall,.86,.86,0,0xff5a10);else if(k==='can')mark(a,ST.tBallS,.62,.66,0);else if(k==='fork')mark(a,ST.tBallS,.9,.95,0);else if(k==='beam')mark(a,ST.tBandS,.4,5.5,0);else if(a.mv==='x')mark(a,a.def?ST.tBandS:ST.tBand,a.hl*2.4,5.5,Math.PI/2);else mark(a,a.def?ST.tBandS:ST.tBand,Math.max(.2,a.hw*2.4),k==='fire'?3.6:5.5,0,k==='fire'?0xff4a10:0);
  if(a.mk&&a.def)a.col=0x18dcff;
  a.t=0;a.tn=tut;A.push(a);return true}
function attack(){
  const u=clamp(pt/(zone==='counter'?LEN1:zone==='kitchen'?LEN2:LEN3)),busy=A.some(a=>a.head),pool=POOL[zone].filter(q=>u>=q[2]&&q[0]!==(['peel','grab'].includes(last)?'':last)&&!(busy&&['fire','bite','beam','suck'].includes(q[0]))&&!(q[0]==='flour'&&t-flourAt<14)&&!(['beam','rush','bite','suck'].includes(q[0])&&live().length)&&!(q[0]==='hat'&&A.some(a=>a.k==='hat'))),wt=q=>q[0]==='cut'?q[1]:q[1],sum=pool.reduce((s,q)=>s+wt(q),0);let r=Math.random()*sum,k=pool[0][0];for(const q of pool){r-=wt(q);if(r<=0){k=q[0];break}}if(zone==='counter'&&opening.length&&!busy)k=opening[0];else if(zone==='counter'&&opening.length){atkT=.12;return}
  const opn=opening.length>0;
  const x=blind>0?rand(-BX,BX):clamp(P.x+P.vx*.1+rand(-.1,.1),-BX,BX),z=clamp(P.z+rand(-.1,.1),Z0,Z1),dir=Math.random()<.5?1:-1;let L;
  if(k==='twin'){const c=clamp(P.x*.6+rand(-.2,.2),-.4,.4);L=[-1,1].map(s=>mk('peel',{x:c+s*.73,lock:0,T:TELE.counter+.25,free:s>0,gap:'z'}))}
  else if(k==='twinx'){const c=clamp(P.z*.5,-.2,.25);L=[-1,1].map(s=>mk('peelx',{dir:s,z:c+s*.71,lock:0,T:TELE.counter+.25,gap:'x'}))}
  else if(k==='rain'){L=Array.from({length:5},(_,i)=>mk('can',{x:i?rand(-BX,BX):x,z:i?rand(-.8,.8):z,T:TELE[zone]-.1+i*.17}))}
  else if(k==='fork')L=[0,1,2].map(i=>mk('fork',{T:TELE[zone]+i*.42,lock:1-.5/(TELE[zone]+i*.42),x,z}));
  else if(k==='rush')L=[0,1,2].map(i=>mk('slap',{T:TELE[zone]+i*.4,lock:1-.5/(TELE[zone]+i*.4),x,z}));
  else if(k==='hat')L=[mk('hat',{dir,z:clamp(z,-.55,.6)}),mk('hat',{dir:-dir,z:clamp(z,-.55,.6),T:TELE[zone]+1.0,lock:.72})];
  else if(k==='beam')L=[mk('beam',{dir})];
  else if(k==='suck')L=[mk('suck',{})];
  else if(k==='oil')L=[0,1,2].map(i=>mk('oil',{x:i?rand(-.85,.85):x,z:i?rand(-.7,.7):clamp(z,-.7,.7),T:TELE[zone]+i*.12}));
  else if(k==='flour'){flour=1;flourAt=t;SND.play('puff',1);cap('打ち粉です。',1.4);last=k;atkT=.35;return}
  else if(k==='gate'){const c=clamp(rand(-.5,.5),-.45,.45);L=[-1,1].map(s=>mk('crate',{x:c+s*.71,T:.6}))}
  else if(k==='cut'){const n=u>.5||zone!=='counter'?3:2,c=clamp(x,-.4,.4);L=Array.from({length:n},(_,i)=>mk('cut',{x:c+(i-(n-1)/2)*.64,lock:0,T:TELE[zone]+i*.05}))}
  else if(k==='pin')L=[mk('pin',{x:(P.x>0?1:-1)*.42,lock:0,T:TELE.counter+.2})];
  else if(k==='crate')L=[mk('crate',{x:clamp(x,-.75,.75)})];
  else if(k==='guest')L=[mk('guest',{dir,z:clamp(z,-.55,.6)})];
  else if(k==='peelx'||k==='sweep')L=[mk(k,{dir:k==='sweep'?(H[3].s==='hid'&&Math.random()<.5?1:-1):dir,z:clamp(z,-.6,.6),T:TELE[zone]+.1})];
  else L=[mk(k,{x,z})];
  const seqd=['fork','rush','hat','rain'].includes(k);if(fair([...live(),...(seqd?L.slice(0,k==='rain'?5:1):L)])){let ok=true;for(const a of L)ok=put(a)&&ok;last=k;if(opn)opening.shift();atkT=lerp(...GAP[zone],u)*rand(.85,1.15)+({bite:.4,beam:.6,rush:.75,fork:.7,hat:.6,rain:.3,suck:1.9,oil:.2}[k]||0);
    if(k==='cut')once('c1',()=>cap('切るだけです。',1.8));if(k==='fire')once('f1',()=>cap('厨房ですから。',1.8));if(k==='suck')once('su',()=>cap('いただきます。',1.5));if(k==='dome')once('do',()=>cap('ふたです。',1.4));if(k==='oil')once('oi',()=>cap('油です。',1.4));if(k==='beam')once('b1',()=>cap('目からも、出ます。',1.5));if(k==='hat')once('ha',()=>cap('帽子です。',1.4));if(k==='rain')once('ra',()=>cap('トマト缶です。',1.4))
  }else atkT=.12}
/* 具とソースを飛ばす */
function spill(n,dx,dz,s,sec){n=Math.max(0,Math.min(n,PZ.num()-1)); // 最後の1個は、攻撃では落ちない
  const k=PZ.fling(n,dx,dz,sec),c=Z.kind.s;if(Z.sauce>0){Z.sauce=Math.max(0,Z.sauce-s);if(Z.sauce<.03)Z.sauce=0;PZ.paint();for(let i=0;i<10+s*70;i++)ST.dot.add(P.x,.25,P.z,rand(-2.2,2.2)+dx*2,rand(1.5,4),rand(-1.6,2)+dz*2,1.6,c[0]**2.2*1.4,c[1]**2.2*1.4,c[2]**2.2*1.4);ST.stain(P.x+dx*.5+rand(-.3,.3),P.z+.25,c,.4+s*2.2)}
  if(k||s)SND.play('splat',.45+.1*k,rand(.9,1.2));slip();$('slip').classList.remove('hit');void $('slip').offsetWidth;$('slip').classList.add('hit');return k}
function hit(a){
  const dx=a.mv==='x'?a.dir:Math.sign(P.x-a.x)||1,dz=a.mv==='z'?Math.sign(a.to-a.f):0;combo=0;nHit++;hits[a.k]=(hits[a.k]||0)+1;Z.wob=1.6;shake=.22;
  if(a.fx==='catch')return grab(a);
  inv=1;SND.play('pat',1);jump=.35;
  if(a.fx==='hit'){spill(1,dx,dz,.06);P.tx=clamp(P.tx+dx*.4,-BX,BX)}
  if(a.fx==='cut'){const th=Math.atan2(rand(-.4,1),a.x-P.x||.1),k=Math.floor(((th%6.2832)+6.2832)%6.2832/6.2832*8),c=[k,(k+1)%8,(k+7)%8,(k+4)%8,(k+3)%8].find(q=>!Z.cut.includes(q));if(c!=null&&Z.cut.length<5){Z.cut.push(c);spill(9,dx,.5,.05,c)}SND.play('shing',.9,1.3);cap(['ひと切れ、減りました。','ふた切れ、減りました。','まだ、丸いつもり。','もう、半分です。','ほぼ、耳です。'][Z.cut.length-1],1.4)}
  if(a.fx==='flat'){spill(1,0,1,.05);Z.flat=1;SND.play('boing',.8,.7);cap('のびました。',1.2)}
  if(a.fx==='fire'){burnt++;spill(0,0,.4,.05);Z.bake=burnt*.2;PZ.paint();SND.play('fire',.5,1.4);if(burnt>=4)return finish('self');cap(['耳が、焼けました。','いい匂いが、してきました。','次で、焼き上がります。'][burnt-1],1.6)}}
function pass(a,m){combo++;if(m<.12&&Math.abs(Z.e)>.7&&t-roughT>1.6){roughT=t;spill(0,Math.sign(P.x-a.x)||1,.4,.02);SND.play('boing',.7,rand(.9,1.3));slow=.18;Z.wob=1;cap('むにっ',.7)}else if(m<.12){slow=.16;cap('紙一重',.7)}
  }
/* 丸まってはじく：飛び道具は職人に返る */
function repel(a){combo++;nDef++;Z.wob=1.5;slow=.14;shake=.12;g=Math.max(g,.35);SND.play('clang',1,rand(.9,1.15));cap(['はじいた','もちっ','返品です。'][nDef%3],.7);for(let i=0;i<14;i++)ST.dot.add(P.x,.3,P.z,rand(-3,3),rand(1,4),rand(-3,1),.6,1,.93,.75);
  if(a.k==='beam'){ouch=.7;a.over=1;ST.beams.forEach(b=>b.visible=false);hurt(1)}else if(a.o&&a.k!=='pin'){a.ref=.001;a.rf=a.o.position.clone()}else if(a.o)a.to=a.f;if(a.h)back(a.h);atkT=Math.max(atkT,.45)}
function judge(a){if(a.done)return;a.done=1;const[rx,rz]=PZ.radii(),m=over(a,P.x,P.z,rx,rz);if(a.def&&g>0&&m<.12)return repel(a);if(tut&&m<0){if(tut!==a.tn){tut=a.tn;tutT=0;big('もう一度','');Z.wob=1.4;SND.play('boing',.6,.7)}return}if(m<0&&!noHit&&inv<=0)hit(a);else if(m>=0&&m<9)pass(a,m)}
/* 捕まる → 暴れる */
function grab(a){caught++;killer=a.gap?'gap':a.k;C={a,t:0,need:[7,12,18,27,40][Math.min(4,caught-1)],got:0,n:0,oven:zone==='counter',o:null};A.forEach(q=>{if(q!==a){q.done=1;if(q.mk){q.mk.visible=false;q.mk=null}if(q.o)q.o.visible=false}});A=A.filter(q=>q===a);if(a.mk){a.mk.visible=false;a.mk=null}SND.play('slam',.8);$('str').style.display='block';$('str').style.setProperty('--p',0);txt('hint','指を、はげしく振る');txt('cap',null,0);setS('caught')}
function struggle(d){if(!C)return;C.got+=d;const k=Math.floor(C.got/2.6);if(k>C.n){C.n=k;spill(k%3===1?1:0,Math.random()<.5?-1:1,.6,.02);Z.wob=1.6}$('str').style.setProperty('--p',clamp(C.got/C.need))}
function free(){const a=C.a;a.done=1;if(a.o)a.o.visible=false;if(a.h)back(a.h);A=[];C=null;$('str').style.display='none';txt('hint','',0);inv=1.3;atkT=1;jump=.5;P.tz=.5;SND.play('boing',1);cap(['逃げた。','また、逃げた。','まだ、逃げる。'][Math.min(2,caught-1)],1.3);H.forEach(h=>{if(h.s==='atk')back(h)});setS('play')}
/* 終わり */
function finish(how){
  const l=PZ.left(),c={how,lost:Z.total-PZ.num(),f:PZ.num()/Z.total,s:Z.sauce,cut:Z.cut.length,ball:Z.b>.5||gcd>0,kinds:Object.keys(l).filter(k=>l[k]>0),full:Z.kind.full};end=ENDS.pick(c);end.c=c;end.new=ENDS.save(end.id);$('str').style.display='none';txt('hint','',0);txt('cap',null,0);SND.music(null);$('fx').className='';clearA();H.forEach(h=>{if(h.s!=='hid')back(h)});setS('end');end.how2=how;
  if(how==='self'){Z.bake=1.75;Z.sauce*=.6;PZ.paint();SND.play('fire',1);for(let i=0;i<70;i++)ST.fire.add(P.x+rand(-.4,.4),.1,P.z+rand(-.4,.4),rand(-.5,.5),rand(1,3),rand(-.5,.5),rand(.4,1))}
  if(how==='escape'){black(1);SND.play('slam',.7,.8)}}
function result(){const c=end.c,e=end;$('slip').style.display='none';$('rk').textContent=(e.new?'新しい':'')+(e.sec?'隠し結末':'結末')+`　${ENDS.n()}/${ENDS.L.length}`;$('rh').textContent=e.t?e.t(c):e.n;const where=c.how==='eat'?'職人を、完食':c.how==='escape'?'逃げ切った':zone==='counter'?'調理台で終了':zone==='kitchen'?'厨房で終了':'客席で終了';$('rp').innerHTML='';const add=s=>{const d=document.createElement('span');d.style.display='block';d.textContent=s;$('rp').append(d)};if(e.star)add('★'.repeat(e.star)+'☆'.repeat(5-e.star));add(typeof e.l==='function'?e.l(c):e.l);add(`${Z.kind.n}　具 ${PZ.num()}/${Z.total}　${where}`);const left=Math.ceil(zone==='counter'?LEN1-pt+LEN2+LEN3:zone==='kitchen'?LEN2-pt+LEN3:Math.max(0,LEN3-pt)),lost=['oven','raw','self'].includes(c.how);loss=lost?loss+1:0;
  $('rt').textContent=lost?(c.how==='self'?'橙の床は、火。横にずれる。':killer==='gap'?'すき間は、はらって細くなると抜けられる。':killer==='suck'?'すいこみは、下へ逃げる。丸まると、もっと吸われる。':killer==='bite'?'顔が真上に来たら、大きくずれる。':'赤い影は、はじけない。ずれて逃げる。')+(left>0?`\n出口まで、あと${left}秒でした。`:'\n出口は、目の前でした。'):'';show('res',1)}

/* ---- 手 ---- */
const v1=V(),v2=V(),v3=V();
function back(h){if(h.s==='hid')return;h.s='back';h.t=0;h.a=null;h.from.copy(h.o.tip);h.fd.copy(h.o.dir)}
function upHand(h,dt){
  const o=h.o,a=h.a;h.t+=dt;if(eating()&&h.i===0&&st>1.2){const u=eT0(),q=ez(clamp((u-2.7)/.3))*(1-ez(clamp((u-4.6)/.45)));o.show(u>2.7&&u<5.05);h.s='hid';o.S.set(0,.7,.1);o.tip.set(.16*Math.sin(u*9),lerp(1.0,3.1,q),.1);o.dir.set(.3*Math.sin(u*9+1),1,.12).normalize();o.curl=.35+.35*Math.sin(u*13);o.spread=.2;o.pose(t);o.place();return}let curl=.4,spr=.09;const rest=h.i<2&&!(eating()&&st>1)&&S!=='res'&&!(S==='end'&&st>1&&end.c.how!=='raw'),sg=h.i%2?-1:1;
  if(h.s==='hid'){if(!rest)return;h.s='gait';o.show(true);o.tip.copy(h.home);o.dir.copy(o.out)}
  if(h.s==='gait'){if(!rest){h.s='hid';o.show(false);return}
    if(ST.s2.visible){const q=t*9+h.i*3.14;v1.set(sg*1.3,.16+Math.max(0,Math.sin(q))*.8,-1.9+Math.cos(q)*.75);v2.set(-sg*.1,-.12+Math.max(0,Math.cos(q))*.4,1).normalize();curl=.12;spr=.16;if(S==='play'&&Math.sin(q)<0&&!h.dn){h.dn=1;SND.play('pat',.28,rand(.7,.9));shake=Math.max(shake,.025)}if(Math.sin(q)>0)h.dn=0}
    else{v1.set(sg*1.35,.17,-1.05+Math.sin(t*1.3+h.i)*.04);v2.set(-sg*.22,-.06,1).normalize();curl=.1+.08*Math.sin(t*5+h.i)*(S==='rage'?3:1);spr=.12}
    o.tip.lerp(v1,Math.min(1,dt*13));o.dir.lerp(v2,Math.min(1,dt*13))}
  else if(h.s==='atk'&&a){const r=a.T-a.t;
    if(S==='caught'&&C&&C.a===a){if(a.k==='peel'){v1.set(a.o.position.x,a.o.position.y+.17,a.o.position.z-1.3);v2.set(0,-.2,1);curl=1.1}else{v1.set(P.x,jump+.62,P.z+.45);v2.set(0,-.25,1);curl=.75}o.tip.lerp(v1,Math.min(1,dt*25));o.dir.lerp(v2.normalize(),Math.min(1,dt*20))}
    else if(a.k==='slap'||a.k==='grab'){const U=clamp((a.t-a.T*.55)/(a.T*.3));if(r>.09&&!a.done){v1.set(a.x+Math.sin(t*23)*.02,1.6+U*.7,a.z+.35);v2.set(0,lerp(-.75,a.k==='grab'?-.35:.1,U),lerp(.66,1,U)).normalize();curl=lerp(.5,a.k==='grab'?.25:-.06,U);spr=lerp(.06,.25,U);o.tip.lerp(v1,Math.min(1,dt*12));o.dir.lerp(v2,Math.min(1,dt*12))}else{v1.set(a.x,.2,a.z+.9);v2.set(0,-.06,1).normalize();const k=Math.min(1,dt*34);o.tip.lerp(v1,k);o.dir.lerp(v2,k);curl=a.k==='grab'&&a.done?.6:.03;spr=.2}}
    else if(a.mv==='x'){const s=a.dir;if(a.t<a.T){v1.set(-s*(a.k==='guest'?1.75:lerp(.9,1.5,clamp(1-r*3))),a.k==='guest'?.5:.75,a.z);v2.set(s,-.15,.12).normalize();o.tip.lerp(v1,Math.min(1,dt*10));curl=.05+.1*Math.sin(t*20);spr=.2}else{v1.set(clampS(a),.33,a.z);v2.set(s,-.08,.1).normalize();o.tip.lerp(v1,Math.min(1,dt*40));curl=a.k==='guest'?.35:.06}o.dir.lerp(v2,Math.min(1,dt*12))}
    else if(a.k==='peel'&&a.o){v1.set(a.o.position.x,.2+a.o.position.y,a.o.position.z-1.25);v2.set(0,-.12,1).normalize();o.tip.lerp(v1,Math.min(1,dt*30));o.dir.lerp(v2,Math.min(1,dt*20));curl=1.15}
    if(a.done&&a.dt>(a.mv==='x'?.4:.28)&&S!=='caught')back(h)}
  else if(h.s==='atk')back(h);
  else if(h.s==='back'){const u=clamp(h.t/.4),e=ez(u);if(rest&&h.i<2){h.s='gait'}else{o.tip.lerpVectors(h.from,h.home,e);o.tip.y+=Math.sin(e*3.14)*.7;o.dir.lerpVectors(h.fd,v2.copy(o.out).multiplyScalar(-.5).setZ(.8),e).normalize();curl=lerp(.3,1.1,e);if(u>=1){h.s='hid';o.S.copy(h.home);o.show(false);return}}}
  o.curl+=(curl-o.curl)*Math.min(1,dt*18);o.spread+=(spr-o.spread)*Math.min(1,dt*14);o.pose(t);o.place()}
const clampS=a=>lerp(a.f,a.to,clamp((a.t-a.T)/a.d));

/* ---- 攻撃を進める ---- */
const mo=V();
function stepA(a,dt){a.t+=dt;const L=a.T*a.lock,v=clamp((a.t-L)/(a.T-L));if(a.done)a.dt=(a.dt||0)+dt;
  if(a.lock&&a.t<L&&!a.done&&blind<=0){const f=Math.min(1,dt*9);if(a.mv!=='x')a.x+=(clamp(P.x,-BX,BX)-a.x)*f;if(a.mv==='x'||a.hl<2)a.z+=(clamp(P.z,-.65,.65)-a.z)*f}
  if(a.mk){const m=a.mk;m.position.x=a.mv==='x'?0:a.x;m.position.z=a.mv==='x'||a.hl<2?a.z:.4;m.material.color.setHex(a.t<L&&!a.def?0x140604:a.col);m.material.opacity=(a.done?Math.max(0,1-(a.dt||0)*6):.2+.55*v)}
  const go=a.t>=a.T;
  if(a.ref){a.ref+=dt;const u=clamp(a.ref/.34),o=a.o;v3.copy(chef.g.position);v3.y+=.1;v3.z+=.9;o.position.lerpVectors(a.rf,v3,u);o.position.y+=Math.sin(u*3.14)*.9;o.rotation.x-=dt*21;if(u>=1){o.rotation.set(0,0,0);ouch=.7;a.over=1;SND.play(a.k==='cut'?'shing':'pat',1,.8);shake=.15;hurt(1)}return}
  if(a.k==='dome'&&a.o){const r=a.T-a.t;a.o.position.set(a.x,r>0?Math.min(6,r*r*15+r*1.2):a.dt>.25?(a.dt-.25)*18:0,a.z);a.o.rotation.z=r>0?.25*Math.sin(a.t*9)*clamp(r):0}
  if((a.k==='can'||a.k==='fork')&&a.o){const r=a.T-a.t,o=a.o;o.position.set(a.x,r>0?Math.min(7,r*r*26+(a.k==='can'?r*4:0)):a.k==='can'?Math.max(0,Math.sin(clamp((a.dt||0)/.3)*3.14))*.35:0,a.z);if(a.k==='can')o.rotation.set(r>0?r*9:(a.dt||0)*4,0,r>0?r*4:0);else{o.rotation.set(.16,.1,0);if(a.dt>.22)o.position.y=(a.dt-.22)*22}}
  if(a.mv){const s=clampS(a),u=clamp((a.t-a.T)/a.d);if(a.o){const o=a.o;if(a.mv==='z'){o.position.x=a.x;o.position.z=go?s:a.f+(a.k==='crate'?0:.15*Math.sin(a.t*22)+.45*v)}else{o.position.z=a.z;o.position.x=go?s:a.f+a.dir*.5*v}
      o.position.y=a.k==='hat'?.42:a.k==='cut'?.42:a.k==='pin'?.2:a.k==='crate'?(a.fly?(a.fly+=dt,Math.max(0,a.fly*4.5-a.fly*a.fly*9)):0):go?.0:.25*(1-v)+.05;if(a.k==='cut')o.rotation.x+=dt*17;if(a.k==='hat'){o.rotation.y+=dt*16;o.visible=go&&u<1}if(a.k==='pin')o.rotation.x+=dt*(go?13:3);if(a.k==='crate'&&a.fly){o.rotation.y+=dt*6;}else if(a.k==='crate')o.rotation.y=0}
    if(go&&!a.snd){a.snd=1;SND.play(a.k==='beam'?'beam':a.k==='cut'?'shing':'whoosh',a.k==='crate'?.3:.8,rand(.9,1.2))}
    if(go&&!a.done){const pr=a.mv==='z'?P.z:P.x,dr=Math.sign(a.to-a.f),ld=a.k==='peel'?.45:a.k==='peelx'?.45:a.k==='pin'?.2:a.k==='cut'?.35:a.k==='hat'?.55:a.k==='crate'?.3:0;if((s+dr*ld-pr)*dr>-.05){const h0=nHit;judge(a);if(a.k==='crate'&&nHit>h0)a.fly=.01}else if(u>=1)a.done=1}
    if(u>=1&&(a.k!=='peel'&&a.k!=='peelx'||a.dt>.25))a.over=1}
  else if(a.k==='suck'){if(go){ // 口へ吸われる。丸まっていると転がって、もっと速い
      const f=(a.t-a.T)/a.d;if(!a.snd||a.t-a.snd>.8){a.snd=a.t;SND.play('whoosh',1,.42)}chefMouth(mo);const v=Z.b>.4?2.9:1.15;P.tz-=v*dt;P.z-=v*dt*.5;P.tx+=(mo.x-P.x)*dt*.5;eT=-1;eH=Math.max(eH,.08);
      for(let i=0;i<3;i++){v3.set(rand(-1.3,1.3),rand(.05,.9),rand(-.4,1.8));sp.copy(mo).sub(v3).multiplyScalar(2.1);ST.dot.add(v3.x,v3.y,v3.z,sp.x,sp.y+2.2,sp.z,.42,1,.95,.85)}
      if(P.z<-.78&&!noHit&&inv<=0){a.done=1;hit(a)}else if(f>=1){a.done=1;a.over=1;pass(a,1)}}}
  else if(a.k==='oil'){if(go){const f=(a.t-a.T)/a.d;if(!a.snd){a.snd=1;SND.play('splat',.5,.7);SND.play('fire',.25,1.6)}if(Math.random()<.3)ST.fire.add(a.x+rand(-.25,.25),.05,a.z+rand(-.25,.25),0,rand(.4,1.1),0,.3,.35,.35,.35);
      if(f<.92){const[rx,rz]=PZ.radii();if(over(a,P.x,P.z,rx,rz)<0&&!noHit&&inv<=0){hit(a);if(S!=='play')return;inv=1.3}}if(f>=1){a.done=1;a.over=1}}}
  else if(a.k==='fire'){if(go){const f=(a.t-a.T)/a.d;if(!a.snd){a.snd=1;SND.play('fire',1)}chefMouth(mo);for(let i=0;i<5;i++){v3.set(a.x+rand(-.25,.25),.1,rand(-1,1.6)).sub(mo).multiplyScalar(rand(1.9,2.4));ST.fire.add(mo.x,mo.y,mo.z,v3.x,v3.y,v3.z,rand(.35,.55))}if(f<.85&&!a.done){const[rx,rz]=PZ.radii(),m=over(a,P.x,P.z,rx,rz);if(m<0&&!noHit&&inv<=0){a.done=1;hit(a)}}if(f>=1){if(!a.done){a.done=1;pass(a,1)}a.over=1}}}
  else if(go&&!a.done){SND.play(a.k==='bite'||a.k==='dome'?'slam':a.k==='fork'?'shing':'pat',.9,a.k==='can'?1.3:1);shake=Math.max(shake,.12);judge(a)}
  if(!a.mv&&a.done&&a.dt>.45)a.over=1}
/* 必要な瞬間だけ、ピザの上に、やることを出す（1プレイで各3回まで） */
const sp=V();function say(){let w='',e=9,key=null;if(guide&&S==='play'&&!tut)for(const a of A){if(a.done||a.ref)continue;const q=a.T-a.t;if(a.def){if(ST.ring.visible&&over(a,P.x,P.z,...PZ.radii())<.08&&!w){w='離す！';key=a}continue}
    if(a.k!=='suck'&&(over(a,P.x,P.z,.46,.46)>.02||q<-.6))continue;if(q<e){e=q;w=a.k==='suck'?'↓ さがる！':a.gap?(a.gap==='z'?'↕ はらう！':'↔ はらう！'):a.lock&&a.t<a.T*a.lock*.8?'':'よける！';key=a}}
  if(w&&!key.s1){const n=said[w]||0;if(n>=3&&key.s1!==0)key.s1=2;else{said[w]=n+1;key.s1=1}if(key.gap)for(const b of A)if(b.gap&&b!==key&&!b.s1)b.s1=key.s1}
  const el=$('say');if(!w||key.s1!==1){el.style.display='none';return}if(el.textContent!==w)el.textContent=w;el.style.display='block';el.style.color=w==='離す！'?'#6cf0ff':w==='よける！'||w==='↓ さがる！'?'#ff8a70':'#ffe08a';
  sp.set(P.x,.2,P.z).project(cam);const x=(sp.x+1)/2*innerWidth,y=(1-sp.y)/2*innerHeight+innerHeight*.085,m=el.offsetWidth/2+8;el.style.transform=`translate(${clamp(x,m,Math.max(m,innerWidth-m))-m+8}px,${Math.min(y,innerHeight-90)}px) scale(${1+.06*Math.sin(t*22)})`}
/* はじける攻撃が当たる直前に、ピザのまわりへ輪を出す。出ている間に離せば、必ずはじける */
function cue(){let e=9;if(S==='play'&&g<=0)for(const a of A){if(!a.def||a.done||a.ref)continue;const[rx,rz]=PZ.radii();if(over(a,P.x,P.z,rx,rz)>.08)continue;const q=a.T-a.t+(a.mv?a.d*clamp(((a.mv==='z'?P.z:P.x)-a.f)/(a.to-a.f)):0);if(q>-.05&&q<e)e=q}
  const r=ST.ring,on=e<.75;if(on&&!r.visible)SND.play('ding',.16,1.5);r.visible=on;if(on){r.position.set(P.x,.12,P.z);r.scale.setScalar(1+Math.max(0,e)*1.7);r.material.opacity=.95}}
/* 目からビーム */
function beamView(){const a=A.find(q=>q.k==='beam'&&!q.over);ST.beams.forEach((b,i)=>{if(!a){b.visible=false;return}const u=clamp((a.t-a.T)/a.d),on=a.t>=a.T&&u<1,pre=a.t>a.T*.35;b.visible=on||(pre&&Math.floor(t*22)%2===0);chef.E[i].b.getWorldPosition(b.position);v3.set((on?clampS(a):a.f)+(i-.5)*.1,.02,P.z*.6+.3);const l=b.position.distanceTo(v3);b.lookAt(v3);const w=on?1:.25;b.scale.set(w,w,on?l:.5+.2*Math.sin(t*50));if(on)for(let k=0;k<2;k++)ST.fire.add(v3.x,.08,v3.z,rand(-1,1),rand(1,2.6),rand(-1,1),.22,1,.35,.2)});if(a&&a.mk){a.mk.position.x=clampS(a);a.mk.position.z=.4}}
const chefMouth=o=>o.set(0,-.86,.95).applyMatrix4(chef.g.matrixWorld);

/* ---- 1コマ ---- */
function step(dt0){
  slow=Math.max(0,slow-dt0);const dt=S==='play'?(slow>0?dt0*.35:dt0)*wait():dt0;if(S==='play')tutT+=dt0-dt;t+=dt;st+=dt;Z.t=t;if($('hint').textContent!==hintS){hintS=$('hint').textContent;hintT=4.5}if(S==='play'&&hintT>0&&(hintT-=dt0)<=0)txt('hint',null,0);if(capT>0&&(capT-=dt0)<=0)txt('cap',null,0);inv=Math.max(0,inv-dt);let sc=0;
  // 目を閉じた顔 → 見開く → 引いて、すぐ始まる
  if(S==='intro'){if(st>.4)once('i1',()=>{chef.open=1;chef.wide=1;shake=.12;SND.play('slam',.9);SND.play('sting',.8,.8);cap('ご注文、入りました。',1.5)});if(st>1.2){SND.music('m0');SND.play('whoosh',.9);$('slip').style.display='block';setS('play')}}
  if(S==='play'){if(tut)teach(dt);else pt+=dt;move(wait()<1?dt0:dt);tune();
    if(zone==='counter'){if(pt>LEN1&&!A.some(a=>!a.done)){clearA();SND.music(null);txt('hint','',0);setS('rage')}else if(!tut&&pt<LEN1-1){atkT-=dt;if(atkT<=0)attack()}}
    else{const v=lerp(4.6,6,clamp((pt+(zone==='dining'?LEN2:0))/(LEN2+LEN3)));sc=v;const din=zone==='dining'||pt>LEN2-3;ST.run(v*dt,din);if(zone==='kitchen'&&pt>LEN2){zone='dining';pt=0;cap('まだですか。',2.4);SND.play('sting',.5,.6)}
      if(zone==='dining'&&pt>LEN3){if(!ST.door.visible){ST.door.visible=true;ST.door.position.z=8;cap('出口',1.6)}ST.door.position.z-=v*dt;if(ST.door.position.z<P.z&&!goal){goal=true;finish('escape')}}
      else{atkT-=dt;if(atkT<=0&&!(zone==='dining'&&pt>LEN3-2))attack()}
      flopT-=dt;if(flopT<0){flopT=.19;SND.play('flop',.4,rand(.85,1.2))}}
    flour=Math.max(0,flour-dt/2.4);$('flour').style.opacity=Math.min(.8,flour*1.2)}
  if(S==='rage'){chef.wide=1;chef.open=1;if(st>.3)once('r0',()=>txt('hint','いまなら、左上の具を静かに捨てられる'));if(st>.9)once('r1',()=>cap('……。',1.6));if(st>2.7)once('r2',()=>{SND.play('sting',.9);SND.play('slam',1);shake=.4});if(st>3.5)once('r3',()=>black(1));if(st>3.9)shop()}
  if(S==='caught'){C.t+=dt;if(auto&&Q.get('auto')!=='die')struggle(dt*9.5);if(C.got>=C.need)free();else if(C.t>2.4)finish(C.oven?'oven':'raw')}
  if(S==='end')ending(dt);
  if(S==='play'||S==='caught'||S==='rage'){A.forEach(a=>S==='play'&&stepA(a,dt));if(S==='play')A=A.filter(a=>{if(a.over&&a.done){if(a.o&&!(a.h&&a.h.s==='atk'&&a.k==='peel'))a.o.visible=false;if(a.mk){a.mk.visible=false;a.mk=null}if(a.h&&a.h.a===a)back(a.h);if(a.o)a.o.visible=false;return false}return true})}
  body(dt,sc);beamView();cue();say();thrown(dt0);if(guide&&S==='play'&&zone==='counter'&&!tut&&!used&&pt>11)once('nw',()=>{$('slip').classList.add('new');txt('hint','ピンチなら、左上の具を押す')});ST.hat.rotation.z=(1-Math.max(0,hp)/HP)*.32;ouch=Math.max(0,ouch-dt);ST.hat.visible=!A.some(a=>a.k==='hat'&&!a.over)&&!(end&&end.id==='legend'&&ST.s3.visible);H.forEach(h=>upHand(h,dt));PZ.flyStep(dt,sc);ST.fire.step(dt,-1.5,1.2,0);ST.dot.step(dt,10,.8,0);camera(dt)}
/* 曲：進むほど壊れる */
let lvl=0;function tune(){const u=pt/(zone==='counter'?LEN1:zone==='kitchen'?LEN2:LEN3),w=zone==='counter'?(u<.45?0:1):zone==='kitchen'?(u<.7?2:3):(u<.35?3:u<.6?4:5);if(w!==lvl){lvl=w;if(w===5){$('fx').className='last';cap('ラストオーダーです。',2)}SND.music('m'+w)}SND.rate(1+(w===5?.32*clamp((u-.6)/.5)+.07*Math.sin(t*9):w===1?.1*Math.sin(t*2.2)*u:w>=3?.05*Math.sin(t*5)+.08*u:.04*u),.08)}
let eh=null;const eating=()=>(S==='end'||S==='res')&&end.how2==='eat',eT0=()=>S==='res'?9:st;
function ending(dt){const w=end.how2;
  if(w==='oven'){if(st>.5)once('e1',()=>black(1));if(st>.9)once('e2',()=>SND.play('fire',.7,.7));if(st>2.3)once('e3',()=>{SND.play('ding',1);Z.bake=1;Z.b=Z.e=Z.wob=Z.flat=0;PZ.paint();ST.scene('counter');ST.plate.visible=true;P.x=P.z=0});if(st>2.7)once('e4',()=>{black(0);cap('焼き上がりました。',2)});if(st>4.4)once('e5',()=>{result();setS('res')})}
  if(w==='raw'){for(let i=0;i<4;i++)if(st>.5+i*.42)once('c'+i,()=>{SND.play('chew',1,rand(.85,1.1))});chef.mouth(st<.35||(st>.5&&st<2.2&&Math.floor(st/.21)%2===0));if(st>2.6)once('w1',()=>{chef.mouth(false);cap('……。',1.2)});if(st>3.6)once('w2',()=>{result();setS('res')})}
  if(w==='self'){if(st<1.6&&Math.random()<.5)ST.fire.add(P.x+rand(-.3,.3),.15,P.z+rand(-.3,.3),0,rand(.6,1.4),0,.5,.5,.5,.5);if(st>.6)once('s1',()=>{cap('……焼けました。',2);SND.play('ding',.9)});if(st>3)once('s2',()=>{result();setS('res')})}
  if(w==='eat'){$('slip').style.display='none';if(st>.2)once('q1',()=>cap('……。',1));if(st>1)once('q2',()=>{cap('いただきます。',1.6);SND.play('sting',.9,.6)});if(st>1.1)once('q3',()=>SND.play('boing',1,.5));if(st>2.5)once('q4',()=>{SND.play('slam',1);shake=.35});
    for(let i=0;i<4;i++)if(st>3.1+i*.4)once('m'+i,()=>{SND.play('chew',1,rand(.7,.9));Z.wob=1.3;shake=.06});if(st>5)once('q5',()=>{SND.play('splat',1,.6);SND.play('boing',.8,.6);Z.wob=1.5});if(st>5.9)once('q6',()=>{const h=ST.hatT.get();if(h){h.visible=true;h.rotation.set(0,0,.18);eh=h}SND.play('flop',1);cap('ごちそうさまでした。',1.8)});if(st>7.6)once('q7',()=>{result();setS('res')})}
  if(w==='escape'){if(st>.7)once('n1',()=>{ST.scene('night');P.x=P.z=0;H.forEach(h=>{h.s='hid';h.o.show(false)});black(0);if(end.id==='legend')ST.hat.visible=false});if(st>3.2)once('n2',()=>{result();setS('res')})}}
/* はらう → のびる。離す → 丸まって、はじく */
const flick=d=>{if(eH<.75)Z.wob=Math.max(Z.wob,.9);if(eT!==d||eH<=0)SND.play('boing',.3,d>0?1:1.25);eT=d;eH=.95};
const guard=()=>{if(S!=='play'||g>0||gcd>0)return;g=GUARD;eH=0;SND.play('flop',.8,.8);if(Z.sauce>0){Z.sauce=Math.max(0,Z.sauce-.01);PZ.paint();slip();ST.stain(P.x,P.z,Z.kind.s,.22)}};
/* 「練習から」の練習。正しい動きをするまで、時間がゆっくりになる */
function teach(dt){tutT+=dt;const a=A.find(q=>!q.done);
  if(tut===1&&tutT>.4){put(mk('peel',{x:P.x,lock:0,T:1.1}));big('ずらして、よける','赤い影は、捕まる');tut=2;tutT=0}
  else if(tut===2&&!a&&tutT>1){const c=clamp(P.x,-.3,.3);P.tx=c;[-1,1].forEach(s=>put(mk('peel',{x:c+s*.73,lock:0,T:1.1,free:s>0})));big('上下に、はらう','細くなって、すき間を抜ける');tut=3;tutT=0}
  else if(tut===3&&!a&&tutT>1){put(mk('slap',{x:P.x,z:P.z,lock:0,T:1.1}));big('指を、離す','水色の影は、丸まってはじける');tut=4;tutT=0}
  else if(tut===4&&!a&&tutT>1){big('');tut=0;atkT=.6;cap('では、焼きます。',1.6);}}
const wait=()=>{const a=A.find(q=>!q.done);if(!tut||!a||a.T-a.t>.42||tutT>7)return 1;return tut===2?(over(a,P.x,P.z,...PZ.radii())>.02?1:.04):tut===3?(Z.e<-.55||Z.b>.5?1:.04):tut===4?(g>.1?1:.04):1};
/* 指の動き → 位置と形 */
function move(dt){
  if(auto&&Q.get('auto')!=='die')bot(dt);const ox=P.x,oz=P.z,k=1-Math.exp(-dt*(Z.b>.6?9:fast>0?28:16)),mx=dt*(fast>0?12:7);fast=Math.max(0,fast-dt);blind=Math.max(0,blind-dt);dizzy=Math.max(0,dizzy-dt);Z.slim=fast>0?.8:1;let dx=(P.tx-P.x)*k,dz=(P.tz-P.z)*k;const l=Math.hypot(dx,dz);if(l>mx){dx*=mx/l;dz*=mx/l}P.x+=dx;P.z+=dz;P.vx=lerp(P.vx,(P.x-ox)/dt,.35);P.vz=lerp(P.vz,(P.z-oz)/dt,.35);
  eH=Math.max(0,eH-dt);Z.e+=((eH>0?eT:0)-Z.e)*Math.min(1,dt*(eH>0?26:9));
  const g0=g;g=Math.max(0,g-dt);if(g0>0&&!g)gcd=.25;gcd=Math.max(0,gcd-dt);Z.b+=((g>0?1:0)-Z.b)*Math.min(1,dt*(g>0?28:18))}
function body(dt,sc){
  const g=PZ.root;Z.wob*=Math.exp(-dt*2.6);Z.wob=Math.max(Z.wob,.12+(sc?.25:0));Z.flat=Math.max(0,Z.flat-dt/5);jump=Math.max(0,jump-dt*(S==='caught'?0:1.6));
  if(S!=='play'&&S!=='caught'){Z.e*=Math.exp(-dt*4);if(!eating()&&(S==='title'||S==='rage'||S==='intro'||S==='res'||S==='end'&&end.how2!=='escape'))Z.b*=Math.exp(-dt*6)}
  let y=Math.sin(clamp(jump/.35)*3.14)*.35,tl=S==='title'?.5:.16;
  if(sc){y+=Math.abs(Math.sin(t*13))*.13*(1-Z.b);tl=.5}
  if(S==='caught'&&C.a.k==='dome')C.a.o.position.y=C.t*6;
  if(S==='caught'){const a=C.a,u=ez(clamp(C.t/2.4)),w=Math.sin(t*41)*.07*(1+C.got/C.need);if(C.oven){if(a.o&&a.k!=='dome'){a.o.position.y=.1+u*.5;a.o.position.z=lerp(P.z,-1.6,u);a.o.position.x=P.x}g.position.set(P.x+w,.24+u*.5+Math.abs(w),lerp(P.z,-1.6,u))}else{jump=lerp(.1,1.75,u);g.position.set(lerp(P.x,chef.g.position.x,u)+w,.1+jump,lerp(P.z,-1.3,u));P.gx=g.position.x}g.rotation.set(.3+w*2,w*3,w*4)}
  else if(S==='end'&&end.how2==='raw'){g.visible=st<1.4;const k=clamp(1-st/1.5,.05,1);g.scale.setScalar(k);chefMouth(mo);g.position.lerp(mo,Math.min(1,dt*9))}
  else if((S==='end'||S==='res')&&end.how2==='escape'&&ST.s3.visible){g.position.set(0,.02+Math.abs(Math.sin(t*3))*.03,.2);g.rotation.set(.45,Math.sin(t*.5)*.1,0);if(end.c.ball)Z.b=1}
  else if(eating()){const u=eT0(),q=ez(clamp((u-1)/1)),z=ez(clamp((u-5)/.5)),s=lerp(lerp(1,4.1,q),2.3,z);Z.e=0;Z.b=ez(clamp((u-2.1)/.5));g.visible=true;g.scale.setScalar(s*(1+(u>3&&u<5?.05*Math.sin(u*15.7):0)));g.position.set(lerp(P.x,0,q),.05,lerp(P.z,.1,q));g.rotation.set(0,0,u>3&&u<5?.07*Math.sin(u*7.8):0);if(eh){eh.scale.setScalar(.72);eh.position.set(.05,1.35+Math.max(0,.9-(u-5.9)*3),.1)}}
  else if(ST.plate.visible){g.position.set(0,.12,0);g.rotation.set(0,.4,0);g.scale.setScalar(1.55)}
  else{g.position.set(P.x,.015+y,S==='title'?.15:P.z);g.rotation.set(tl*(1-Z.b)+clamp(P.vz*.05,-.25,.25),sc&&Z.b>.5?0:Math.sin(t*.8)*.08,-clamp(P.vx*.07,-.35,.35));if(Z.b>.5&&sc)g.rotation.x=-t*11;if(tl>.3&&Z.b<.5)g.position.y+=.18}
  if(S!=='end'&&!eating()&&!ST.plate.visible){g.scale.setScalar(S==='title'?1.25:Z.slim||1);g.visible=true}if(S==='res'&&end.how2==='raw')g.visible=false;if(inv>0&&S==='play')g.visible=Math.floor(t*16)%4!==0;
  PZ.shape();
  /* 職人 */
  const ha=A.find(a=>a.head),shopp=ST.s2.visible,c=chef.g;let hx,hy,hz,rx=.22,rz=0,k=6;
  if(shopp){man.visible=true;man.position.set(P.x*.15,1.55+Math.abs(Math.sin(t*9))*.12,-4.7);man.rotation.set(.75,0,Math.sin(t*9)*.09);hx=P.x*.55+Math.sin(t*3)*.12;hy=2.75+Math.sin(t*9)*.08;hz=-2.7;rz=Math.sin(t*2.2)*.22;rx=.3}
  else{man.position.set(0,.75,-3.15);man.rotation.set(.12,0,0);man.visible=true;if(ST.s3.visible){man.position.set(.35,.55,-5.35);man.rotation.set(.1,0,-.05)}hx=S==='title'?0:P.x*.3;hy=2.42+Math.sin(t*1.6)*.02;hz=-2.75;rz=S==='title'?Math.sin(t*.7)*.12:-P.x*.12}
  if(S==='rage'){const u=ez(clamp((st-1.7)/1.2));hx=0;hy=lerp(2.42,2.55,u);hz=lerp(-2.75,.7,u);rz=lerp(0,.35,u);k=9;rx=.1}
  if(ha){const go=ha.t>=ha.T;if(ha.k==='beam'){hx=0;hy=shopp?2.6:2.4;hz=-2.2;rx=.3;rz=Math.sin(t*40)*.02;k=12}else if(ha.k==='suck'){hx=P.x*.4;hy=shopp?2.45:2.3;hz=-2.1;rx=go?.42+.03*Math.sin(t*37):-.1;rz=0;k=12;mouthT=.15}else if(ha.k==='fire'){hx=ha.x*.7;hy=shopp?2.7:2.45;hz=-2.2;rx=go?.5:lerp(.1,-.25,clamp(ha.t/ha.T));rz=0;k=12;mouthT=.15}else{const f=clamp(ha.t/(ha.T*.8));if(!ha.done&&ha.T-ha.t>.12){hx=ha.x;hy=lerp(2.6,3.1,f);hz=-1.7;rx=.1;k=9;mouthT=.2}else if((ha.dt||0)<.35){hx=ha.x;hy=1.05;hz=-.35;rx=.75;k=30;mouthT=ha.done?0:.1}rz=0}}
  if(S==='caught'){if(!C.oven){hx=0;hy=2.55;hz=-2.4;rx=.15;mouthT=.2;rz=0}else rx=.35}
  if((S==='end'||S==='res')&&end.how2==='raw'){hx=0;hy=2.6;hz=-1.6;rx=.12;rz=S==='res'?.12:0}
  if(ST.plate.visible){hx=0;hy=2.05;hz=-1.9;rx=.42;rz=.1}
  if(ST.s3.visible){hx=-.05;hy=2.75;hz=-4.7;rx=.12;rz=.25;k=99}
  if(dizzy>0&&S==='play'){hy-=1.0*Math.sin(clamp(dizzy/2.4)*3.14);rx=.9;rz=.9*Math.sin(clamp(dizzy/2.4)*3.14);k=11}
  if(ouch>0&&S==='play'){hz-=.9;hy+=.25;rx=-.5;rz=.35*Math.sin(ouch*30);k=14}
  if(eating()){const u=eT0(),q=clamp((u-1.5)/1),s=lerp(1,.42,ez(q));hx=u<1.5?.25*Math.sin(u*5):0;hy=u<1.5?2.3:lerp(3.1,.9,ez(clamp((u-2)/.55)));hz=u<1.5?-2.2:0;rx=.1;rz=u<1.5?.4*Math.sin(u*5):.15*Math.sin(u*30);k=16;c.scale.setScalar(s);man.scale.setScalar(Math.max(.01,1-q*1.2));c.visible=u<2.62;man.visible=u<2.2}
  c.position.lerp(v1.set(hx,hy,hz),Math.min(1,dt*k));c.rotation.x+=(rx-c.rotation.x)*Math.min(1,dt*k*1.3);c.rotation.z+=(rz-c.rotation.z)*Math.min(1,dt*k);mouthT-=dt;if(!(S==='end'&&end.how2==='raw'))chef.mouth(mouthT>0);
  const far=shopp||S==='rage'||ha||S==='caught';if(S==='play'||S==='caught')chef.wide=shopp||pt/LEN1>.45||ouch>0?1:0;if(ST.plate.visible||S==='res')chef.wide=1;chef.tgt=S==='intro'?v2.set(0,2.3,3):v2.copy(g.position);if(ST.s3.visible)chef.tgt=v2.set(0,1.5,5);chef.set(dt);c.updateMatrixWorld();{ST.neckT.o.visible=!(eating()&&eT0()>1.6);if(ST.neckT.o.visible)ST.neck()}
  if(shopp)for(const q of guests){if(!ST.mods[q.i].d.visible)continue;const h=q.h;h.g.lookAt(g.position.x,1.1,g.position.z+1);h.g.rotateZ(q.s*.2+Math.sin(t*2+q.i)*.06);h.open=1;h.wide=1;h.tgt=g.position;h.set(dt)}
  ST.oven.intensity=26+6*Math.sin(t*13)+4*Math.sin(t*31)}
const cp=V(),cl=V(),cs=V(0,2.4,4.6),ls=V(0,1.2,-1.4);let snap='';
function camera(dt){
  const sp=ST.s2.visible?'shop':ST.s3.visible?'night':'counter';cp.set(P.x*.16,3.35,4.7);cl.set(P.x*.08,.98,-1.3);
  if(sp==='shop'){cp.set(P.x*.2,4.35,6.0);cl.set(P.x*.1,1.0,-1.6)}if(S==='title'){cp.set(Math.sin(t*.3)*.15,3.0,4.6);cl.set(0,.8,-1.4)}
  if(S==='intro'){const u=ez(clamp(st/1.2));cp.set(0,2.42,lerp(.25,-.2,u));cl.set(0,2.36,-2.6)}if(S==='caught'){cp.z-=.6;cp.y-=.4;if(sp==='shop')cl.y+=.5}if(S==='rage'){cp.set(0,2.6,4.6);cl.set(0,1.5,-1.4)}
  if((S==='end'||S==='res')&&end.how2==='raw'){cp.set(0,2.7,3.4);cl.set(0,1.7,-1.6)}
  if((S==='end'||S==='res')&&end.how2==='self'){cp.set(P.x*.6,2.5,P.z+2.9);cl.set(P.x,-.35,P.z)}
  if(eating()){cp.set(0,3.5,6.3);cl.set(0,.75,-.3)}
  if(ST.plate.visible){cp.set(0,2.9,3.5);cl.set(0,-.45,-.45)}if(sp==='night'){cp.set(0,2.6,4.4);cl.set(0,-.15,-1.2)}
  const key=sp+(ST.plate.visible?1:0),k=key!==snap||S==='intro'?1:Math.min(1,dt*4.5);snap=key;cs.lerp(cp,k);ls.lerp(cl,k);shake*=Math.exp(-dt*7);const q=shake;cam.position.copy(cs);cam.position.x+=(Math.random()-.5)*q;cam.position.y+=(Math.random()-.5)*q;cam.lookAt(ls);if(S==='play'&&lvl===5&&zone==='dining')cam.rotateZ(.06*Math.sin(t*3.1))}

/* ---- 自動で遊ぶ（撮影・確認用） ---- */
let bT=0;function bot(dt,delay=.16){bT-=dt;if(bT>0)return;bT=.05;const L=A.filter(a=>!a.done&&a.t>(a.lock?a.T*a.lock:0)+delay);let b=1e9,w=[P.x,P.z,0];for(const[rx,rz,c0]of SH.slice(0,3))for(let x=-BX;x<=BX+.01;x+=.115)for(let z=Z0+.1;z<=Z1;z+=.14){let c=Math.hypot(x-P.x,z-P.z)+Math.abs(x)*.25+Math.abs(z-.2)*.25+c0*4;for(const a of L){const m=over(a,x,z,rx,rz);if(m<.06)c+=(a.def?5:12)-m*9}if(c<b){b=c;w=[x,z,c0,rz<.4]}}P.tx=w[0];P.tz=w[1];if(w[2]&&L.some(a=>a.T-a.t<.35))flick(w[2]===.16&&over({x:0,z:0,hw:0,hl:9},0,0,1,1)<0&&w[3]?1:-1);const y=L.find(a=>a.def&&(a.mv?a.t>=a.T-.1&&a.t<a.T+a.d:a.T-a.t<.28)&&over(a,P.x,P.z,.46,.46)<.05);if(y)guard()}

/* ---- 入力 ---- */
let pid=null,lx=0,ly=0;const keys={},trail=[];
const drag=(dx,dy)=>{const q=2.9/Math.min(innerWidth,innerHeight*.62);if(S==='caught')struggle(Math.hypot(dx,dy)*q);if(S!=='play')return;P.tx=clamp(P.tx+dx*q,-BX,BX);P.tz=clamp(P.tz+dy*q*1.35,Z0,Z1);
  const n=performance.now();trail.push([n,dx,dy]);while(trail.length&&n-trail[0][0]>130)trail.shift();let sx=0,sy=0;for(const p of trail){sx+=p[1];sy+=p[2]}const need=Math.min(innerWidth,520)*.085;if(Math.abs(sy)>need&&Math.abs(sy)>Math.abs(sx)*1.4)flick(-1);else if(Math.abs(sx)>need*1.25&&Math.abs(sx)>Math.abs(sy)*1.4)flick(1)};
// 指の信号は touch と pointer の両方で受ける（後から来る touch が優先。pointer が横取りで切れても touch で続く）。
// 受け取るのは画面全体の透明な板 #pad と window の両方。iPhone で window だけだと届かないことがある
const pad=$('pad'),both=(t,f)=>{for(const o of[pad,window])o.addEventListener(t,f,{passive:false})},ui=e=>e.target.closest&&e.target.closest('button,a,#book'),snd=()=>{try{SND.init()}catch(_){}};
const press=(id,x,y)=>{pid=id;lx=x;ly=y;hold=true;kb=false;trail.length=0;if(g<GUARD-.3)g=0},slide=(x,y)=>{drag(x-lx,y-ly);lx=x;ly=y},lift=()=>{pid=null;hold=false;guard()};
both('touchstart',e=>{if(!ui(e)){if(e.cancelable)e.preventDefault();const t=e.changedTouches[0];if(pid!=='t'+t.identifier)press('t'+t.identifier,t.clientX,t.clientY)}snd()});
both('touchmove',e=>{if(!e.target.closest('#list')&&e.cancelable)e.preventDefault();for(const t of e.changedTouches)if('t'+t.identifier===pid)slide(t.clientX,t.clientY)});
const tend=e=>{snd();for(const t of e.changedTouches)if('t'+t.identifier===pid)lift()};both('touchend',tend);both('touchcancel',tend);
both('pointerdown',e=>{if(ui(e)||pid===e.pointerId)return;snd();if(e.cancelable)e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(_){}press(e.pointerId,e.clientX,e.clientY)});
let hx=null,hy=0; // マウスは、押さずに動かすだけでも動く
both('pointermove',e=>{if(e.pointerId===pid)slide(e.clientX,e.clientY);else if(pid===null&&e.pointerType==='mouse'){if(hx!==null&&!paused){kb=false;drag(e.clientX-hx,e.clientY-hy)}}hx=e.pointerType==='mouse'?e.clientX:null;hy=e.clientY});
document.addEventListener('mouseleave',()=>{hx=null});
const rel=e=>{if(e.pointerId===pid)lift()};both('pointerup',rel);both('pointercancel',rel);addEventListener('contextmenu',e=>e.preventDefault());
const WASD={KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'ArrowUp',KeyS:'ArrowDown'},code=e=>WASD[e.code]||e.code;
addEventListener('keydown',e=>{const c=code(e);if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat&&playing()){pause(!paused);return}if(paused)return;if(/^(Arrow|Space)/.test(c)&&S!=='title'&&S!=='res'){e.preventDefault();kb=true;if(!e.repeat&&S==='caught')struggle(1.5);if(!e.repeat&&S==='play'){if(c==='Space')guard();else flick(/Up|Down/.test(c)?-1:1)}}keys[c]=1});addEventListener('keyup',e=>{keys[code(e)]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const keyMove=dt=>{if(!kb)return;const x=(keys.ArrowRight||0)-(keys.ArrowLeft||0),z=(keys.ArrowDown||0)-(keys.ArrowUp||0);P.tx=clamp(P.tx+x*dt*3.8,-BX,BX);P.tz=clamp(P.tz+z*dt*3.8,Z0,Z1)};
document.addEventListener('visibilitychange',()=>{pid=null;if(document.hidden)pause(true);SND.mute(document.hidden||paused)});
$('start').onclick=()=>{SND.init();start()};$('how').onclick=()=>{SND.init();start(true)};$('again').onclick=()=>{SND.init();start()};$('top').onclick=title;$('pl').onclick=()=>{kind--;title()};$('pr').onclick=()=>{kind++;title()};
$('mus').onclick=()=>{SND.init();$('mus').classList.toggle('off',!SND.toggle())};
$('bk').onclick=()=>{const l=$('list');l.textContent='';for(const e of ENDS.L){const li=document.createElement('li'),s=document.createElement('small'),g=ENDS.got[e.id];li.textContent=g?e.n:'？？？';s.textContent=g?(e.sec?'隠し結末':''):(e.sec?'ヒント：'+e.sec:e.h);li.append(s);l.append(li)}show('book',1)};$('cl').onclick=()=>show('book',0);
/* ---- 回す ---- */
let paused=false;const playing=()=>!['title','res'].includes(S);
function pause(v){if(v&&!playing())return;paused=v;show('pz',v);pid=null;SND.mute(v||document.hidden);if(!v){lt=performance.now();hold=true}}
$('pb').onclick=()=>pause(true);$('go').onclick=()=>pause(false);$('re').onclick=()=>{pause(false);start()};$('qt').onclick=()=>{pause(false);title()};
let lt=0,sl=0,cn=0;function loop(n){requestAnimationFrame(loop);const d=(n-lt)/1000;lt=n;show('pb',playing()&&!paused);if(paused)return;const q=clamp(d,0,.05);if(S==='play')keyMove(q);step(q);AC.draw();cn++;sl+=d;if(cn===60){if(sl/60>.024)AC.slower();cn=sl=0}}
kind=Math.floor(Math.random()*3);title();
if(Q.has('test'))window.G5={pause,loss(v){loss=v},hp(v){if(v){HP=hp=v}return HP-hp},A:()=>A,shed,run(s,dt=1/60){for(let i=0;i<s/dt-.01;i++)step(dt)},draw(){AC.draw()},st:()=>({S,zone,pt,hits,nDef,tut,g,num:PZ.num(),total:Z.total,sauce:Z.sauce,b:Z.b,e:Z.e,caught,nHit,burnt,cut:Z.cut.length,end:end&&end.id,A:A.map(a=>a.k),x:P.x,z:P.z}),to(x,z,h=true){P.tx=x;P.tz=z;hold=h},bot,start,shop,title,add(k,o){return put(mk(k,o))},quiet(){atkT=1e9},pt(v){pt=v},zone(z){zone=z},no(v){noHit=v},struggle,spill,finish,guard,flick,atk(k){const p=POOL[zone];POOL[zone]=[[k,1,0]];attack();POOL[zone]=p},kind(k){kind=k},Z,fair:()=>fair(live())};
else requestAnimationFrame(loop);
})();
