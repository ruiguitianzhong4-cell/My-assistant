// 進行：調理台でピールをよける → 職人が本気を出す → 店の中を逃げる → 出口
(()=>{
const $=i=>document.getElementById(i),{cam,Head}=AC,{S:Z}=PZ,{chef,man,hands,marks,guests}=ST,Q=new URLSearchParams(location.search),rand=(a,b)=>a+Math.random()*(b-a);
const BX=.92,Z0=-.95,Z1=.95,LEN1=34,LEN2=30,LEN3=30; // 広さ、調理台・厨房・客席の秒数
// 攻撃の出やすさ [種類,重み,出はじめ(0〜1)]
const POOL={counter:[['peel',3,0],['peelx',1.6,.12],['slap',1.5,.18],['twin',1.3,.3],['cut',1.5,.36],['pin',1,.45],['fire',1.4,.52]],
 kitchen:[['grab',3,0],['crate',2.2,0],['cut',1.5,.1],['fire',1.5,.15],['gate',1.3,.3],['sweep',1.1,.35]],
 dining:[['grab',2.6,0],['guest',2,0],['crate',1.6,.05],['bite',1.6,.12],['gate',1.2,.2],['fire',1.3,.2],['cut',1.2,.3]]};
const TELE={counter:1.02,kitchen:.95,dining:.88},GAP={counter:[1.7,1.05],kitchen:[1.25,.95],dining:[1.05,.78]};
const hits={};let roughT=-9,S='title',st=0,t=0,pt=0,zone='counter',kind=0,A=[],atkT=0,seen={},shake=0,slow=0,inv=0,burnt=0,caught=0,C=null,last='',noHit=false,end=null,nHit=0,auto=Q.has('auto'),drop=0,goal=false,mouthT=0,combo=0,kb=false,hold=false,relT=0,flopT=0,jump=0;
const P={x:0,z:.2,tx:0,tz:.2,vx:0,vz:0};
const H=hands.map((o,i)=>({o,i,a:null,s:'hid',t:0,from:V(),fd:V(),home:V()}));
const HOME={counter:[[1.2,1.75,-3.1],[-1.2,1.75,-3.1],[1.1,1.4,-3.2],[-1.1,1.4,-3.2],[0,1.9,-3.4]],shop:[[1.1,1.5,-4.4],[-1.1,1.5,-4.4],[1.2,1.9,-4.6],[-1.2,1.9,-4.6],[.2,2.3,-4.8]]};
const txt=(e,s,on=1)=>{if(s!=null)$(e).textContent=s;$(e).style.opacity=on?1:0};let capT=0;const cap=(s,d=2)=>{txt('cap',s);capT=d};
const show=(i,v)=>$(i).style.display=v?'flex':'none',black=(a,h='')=>{$('black').style.opacity=a;$('black').textContent=h},once=(k,f)=>{if(!seen[k]){seen[k]=1;f()}},setS=s=>{S=s;st=0};
const slip=()=>{$('sn').textContent=Z.kind.n;$('sg').textContent=`${PZ.num()}/${Z.total}`;$('ss').textContent=Math.round(Z.sauce*100)+'%'};
function clearA(){A.forEach(a=>{if(a.o)a.o.visible=false});A=[];marks.forEach(m=>m.visible=false);for(const k of['peel','cutter','pin','crate'])ST[k].clear()}
function setHome(k){H.forEach((h,i)=>{h.home.set(...HOME[k][i]);h.o.S.copy(h.home);h.s='hid';h.a=null;h.o.show(false)})}
function base(){clearA();C=null;shake=slow=inv=drop=jump=0;Object.assign(P,{x:0,z:.2,tx:0,tz:.2,vx:0,vz:0});hold=true;ST.fire.clear();ST.dot.clear();chef.mouth(false);chef.wide=0;chef.open=1;ST.hat.visible=true;$('str').style.display='none';txt('hint','',0);txt('cap','',0);capT=0}
function title(){base();kind=(kind+4)%4;PZ.reset(kind);ST.scene('counter');setHome('counter');show('title',1);show('res',0);show('book',0);$('slip').style.display='none';$('pn').textContent=PZ.KIND[kind].n;$('bk').textContent=`結末 ${ENDS.n()}/${ENDS.L.length}`;black(0);SND.music(null);setS('title')}
function start(){base();seen={};burnt=caught=nHit=combo=0;pt=0;zone='counter';atkT=1.6;goal=false;PZ.reset(kind);ST.scene('counter');setHome('counter');show('title',0);show('res',0);$('slip').style.display='block';slip();black(1,'ご注文、入りました。');SND.play('ding',.7);SND.music(null);setS('intro')}
function shop(){clearA();ST.scene('shop');setHome('shop');pt=0;zone='kitchen';atkT=1.8;P.x=P.tx=0;P.z=P.tz=.2;Z.wob=1;black(0);SND.music('m2');cap('お客様が、お待ちです。',2.6);setS('play')}

/* ---- 攻撃 ----
 T:動き出す秒 mv:動く向き(z/x) f,to:始点と終点 d:かかる秒 hw,hl:幅の半分 fx:当たったとき(catch/hit/cut/fire/flat) */
const over=(a,x,z,rx,rz)=>Math.max(Math.abs(x-a.x)-a.hw-rx*.8,Math.abs(z-a.z)-a.hl-rz*.8);
const SH=[[.46,.46,0],[.26,.26,.12],[.26,.46,.16]]; // ふつう、丸、縦のび
function fair(L){for(const[rx,rz,c]of SH)for(let x=-BX;x<=BX+.01;x+=.115)for(let z=Z0;z<=Z1+.01;z+=.19)if(Math.hypot(x-P.x,z-P.z)+c<1.05&&L.every(a=>over(a,x,z,rx,rz)>.03))return true;return false}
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
  if(k==='bite')Object.assign(a,{hw:.5,hl:.95,T:te+.35,fx:'catch'},o);
  return a}
function put(a){
  const k=a.k;if(['slap','grab','sweep','guest'].includes(k)){if(!take(a,k==='sweep'?(a.dir<0?[2,4]:[3]):k==='guest'?[a.dir<0?2:3,4]:undefined))return false;if(k==='guest')a.h.o.S.set(-a.dir*2.4,1.3,a.z-.9)}
  if(k==='peel'||k==='peelx'){a.o=ST.peel.get();if(!a.o)return false;a.o.rotation.y=k==='peel'?0:a.dir*Math.PI/2;if(k==='peel'&&!a.free)take(a,a.x>0?[0,2]:[1,3])}
  if(k==='cut')a.o=ST.cutter.get();if(k==='pin')a.o=ST.pin.get();if(k==='crate')a.o=ST.crate.L.find((q,i)=>!q.visible&&(i%2)===(zone==='dining'?1:0));if(['cut','pin','crate'].includes(k)){if(!a.o)return false;a.o.visible=true}
  if(k==='bite'||k==='fire'){a.head=1;SND.play('sting',.4,k==='fire'?.8:.55)}
  if(k==='slap'||k==='grab')mark(a,ST.tHand,1.35,2.2,0);else if(k==='bite')mark(a,ST.tBall,1.5,2.3,0);else if(a.mv==='x')mark(a,ST.tBand,a.hl*2.4,5.5,Math.PI/2);else mark(a,ST.tBand,Math.max(.16,a.hw*2.4),k==='fire'?3.6:5.5,0,k==='fire'?0xff5a10:k==='cut'?0xe8eef2:k==='crate'?0x2a1206:0);
  a.t=0;A.push(a);return true}
function attack(){
  const u=clamp(pt/(zone==='counter'?LEN1:zone==='kitchen'?LEN2:LEN3)),busy=A.some(a=>a.head),pool=POOL[zone].filter(q=>u>=q[2]&&q[0]!==(['peel','grab'].includes(last)?'':last)&&!(busy&&(q[0]==='fire'||q[0]==='bite'))),sum=pool.reduce((s,q)=>s+q[1],0);let r=Math.random()*sum,k=pool[0][0];for(const q of pool){r-=q[1];if(r<=0){k=q[0];break}}
  const x=clamp(P.x+P.vx*.1+rand(-.1,.1),-BX,BX),z=clamp(P.z+rand(-.1,.1),Z0,Z1),dir=Math.random()<.5?1:-1;let L;
  if(k==='twin'){const c=clamp(P.x*.6+rand(-.2,.2),-.4,.4);L=[-1,1].map(s=>mk('peel',{x:c+s*.73,lock:0,T:TELE.counter+.25,free:s>0}))}
  else if(k==='gate'){const c=clamp(rand(-.5,.5),-.45,.45);L=[-1,1].map(s=>mk('crate',{x:c+s*.71,T:.6}))}
  else if(k==='cut'){const n=u>.5||zone!=='counter'?3:2,c=clamp(x,-.4,.4);L=Array.from({length:n},(_,i)=>mk('cut',{x:c+(i-(n-1)/2)*.64,lock:0,T:TELE[zone]+i*.05}))}
  else if(k==='pin')L=[mk('pin',{x:(P.x>0?1:-1)*.42,lock:0,T:TELE.counter+.2})];
  else if(k==='crate')L=[mk('crate',{x:clamp(x,-.75,.75)})];
  else if(k==='guest')L=[mk('guest',{dir,z:clamp(z,-.55,.6)})];
  else if(k==='peelx'||k==='sweep')L=[mk(k,{dir:k==='sweep'?(H[3].s==='hid'&&Math.random()<.5?1:-1):dir,z:clamp(z,-.6,.6),T:TELE[zone]+.1})];
  else L=[mk(k,{x,z})];
  if(fair([...live(),...L])){let ok=true;for(const a of L)ok=put(a)&&ok;last=k;atkT=lerp(...GAP[zone],u)*rand(.85,1.15)+(k==='bite'?.4:0);
    if(k==='cut')once('c1',()=>cap('切るだけです。',1.8));if(k==='fire')once('f1',()=>cap('厨房ですから。',1.8));if(k==='twin'||k==='gate')once('t1',()=>txt('hint','すき間は、丸まるか、縦にのびて抜ける'))
  }else atkT=.12}
/* 具とソースを飛ばす */
function spill(n,dx,dz,s,sec){const k=PZ.fling(n,dx,dz,sec),c=Z.kind.s;if(Z.sauce>0){Z.sauce=Math.max(0,Z.sauce-s);if(Z.sauce<.03)Z.sauce=0;PZ.paint();for(let i=0;i<10+s*70;i++)ST.dot.add(P.x,.25,P.z,rand(-2.2,2.2)+dx*2,rand(1.5,4),rand(-1.6,2)+dz*2,1.6,c[0]**2.2*1.4,c[1]**2.2*1.4,c[2]**2.2*1.4);ST.stain(P.x+dx*.5+rand(-.3,.3),P.z+.25,c,.4+s*2.2)}
  if(k||s)SND.play('splat',.45+.1*k,rand(.9,1.2));slip();$('slip').classList.remove('hit');void $('slip').offsetWidth;$('slip').classList.add('hit');return k}
function hit(a){
  const dx=a.mv==='x'?a.dir:Math.sign(P.x-a.x)||1,dz=a.mv==='z'?Math.sign(a.to-a.f):0;combo=0;nHit++;hits[a.k]=(hits[a.k]||0)+1;Z.wob=1.6;shake=.22;
  if(a.fx==='catch'||(PZ.num()===0&&a.fx==='hit'))return grab(a);
  inv=1;SND.play('pat',1);jump=.35;
  if(a.fx==='hit'){spill(3,dx,dz,.1);P.tx=clamp(P.tx+dx*.4,-BX,BX)}
  if(a.fx==='cut'){const th=Math.atan2(rand(-.4,1),a.x-P.x||.1),k=Math.floor(((th%6.2832)+6.2832)%6.2832/6.2832*8),c=[k,(k+1)%8,(k+7)%8,(k+4)%8,(k+3)%8].find(q=>!Z.cut.includes(q));if(c!=null&&Z.cut.length<5){Z.cut.push(c);spill(9,dx,.5,.05,c)}SND.play('shing',.9,1.3);cap(['ひと切れ、減りました。','ふた切れ、減りました。','まだ、丸いつもり。','もう、半分です。','ほぼ、耳です。'][Z.cut.length-1],1.4)}
  if(a.fx==='flat'){spill(2,0,1,.08);Z.flat=1;SND.play('boing',.8,.7);cap('のびました。',1.2)}
  if(a.fx==='fire'){burnt++;spill(1,0,.4,.06);Z.bake=burnt*.26;PZ.paint();SND.play('fire',.5,1.4);if(burnt>=3)return finish('self');cap(burnt===1?'耳が、焼けました。':'次で、焼き上がります。',1.6)}}
function pass(a,m){combo++;if(m<.12&&(Math.abs(Z.e)>.7||Z.b>.5)&&t-roughT>1.6){roughT=t;const k=spill(1,Math.sign(P.x-a.x)||1,.4,.03);SND.play('boing',.7,rand(.9,1.3));slow=.18;Z.wob=1;cap(Z.b>.5?'きゅっ':'むにっ',.7)}else if(m<.12){slow=.16;cap('紙一重',.7)}
  if(combo===3)once('hh',()=>txt('hint','速く動かすと、のびる'));if(combo===6)once('h2',()=>txt('hint','指を離すと、丸まる'));if(combo===9)once('h3',()=>txt('hint','',0))}
function judge(a){if(a.done)return;a.done=1;const[rx,rz]=PZ.radii(),m=over(a,P.x,P.z,rx,rz);if(m<0&&!noHit&&inv<=0)hit(a);else if(m>=0&&m<9)pass(a,m)}
/* 捕まる → 暴れる */
function grab(a){caught++;C={a,t:0,need:[7,12,18,27,40][Math.min(4,caught-1)],got:0,n:0,oven:zone==='counter',o:null};A.forEach(q=>{if(q!==a){q.done=1;if(q.mk){q.mk.visible=false;q.mk=null}if(q.o)q.o.visible=false}});A=A.filter(q=>q===a);if(a.mk){a.mk.visible=false;a.mk=null}SND.play('slam',.8);$('str').style.display='block';$('str').style.setProperty('--p',0);txt('hint','指を、はげしく振る');txt('cap',null,0);setS('caught')}
function struggle(d){if(!C)return;C.got+=d;const k=Math.floor(C.got/2.6);if(k>C.n){C.n=k;spill(1,Math.random()<.5?-1:1,.6,.03);Z.wob=1.6}$('str').style.setProperty('--p',clamp(C.got/C.need))}
function free(){const a=C.a;a.done=1;if(a.o)a.o.visible=false;if(a.h)back(a.h);A=[];C=null;$('str').style.display='none';txt('hint','',0);inv=1.3;atkT=1;jump=.5;P.tz=.5;SND.play('boing',1);cap(['逃げた。','また、逃げた。','まだ、逃げる。'][Math.min(2,caught-1)],1.3);H.forEach(h=>{if(h.s==='atk')back(h)});setS('play')}
/* 終わり */
function finish(how){
  const l=PZ.left(),c={how,f:PZ.num()/Z.total,s:Z.sauce,cut:Z.cut.length,ball:Z.b>.5,kinds:Object.keys(l).filter(k=>l[k]>0),full:Z.kind.full};end=ENDS.pick(c);end.c=c;end.new=ENDS.save(end.id);$('str').style.display='none';txt('hint','',0);txt('cap',null,0);SND.music(null);clearA();H.forEach(h=>{if(h.s!=='hid')back(h)});setS('end');end.how2=how;
  if(how==='self'){Z.bake=1.75;Z.sauce*=.6;PZ.paint();SND.play('fire',1);for(let i=0;i<70;i++)ST.fire.add(P.x+rand(-.4,.4),.1,P.z+rand(-.4,.4),rand(-.5,.5),rand(1,3),rand(-.5,.5),rand(.4,1))}
  if(how==='escape'){black(1);SND.play('slam',.7,.8)}}
function result(){const c=end.c,e=end;$('slip').style.display='none';$('rk').textContent=(e.new?'新しい':'')+(e.sec?'隠し結末':'結末')+`　${ENDS.n()}/${ENDS.L.length}`;$('rh').textContent=e.n;const where=c.how==='escape'?'逃げ切った':zone==='counter'?'調理台で終了':zone==='kitchen'?'厨房で終了':'客席で終了';$('rp').innerHTML='';const add=s=>{const d=document.createElement('span');d.style.display='block';d.textContent=s;$('rp').append(d)};if(e.star)add('★'.repeat(e.star)+'☆'.repeat(5-e.star));add(typeof e.l==='function'?e.l(c):e.l);add(`${Z.kind.n}　具 ${PZ.num()}/${Z.total}　${where}`);show('res',1)}

/* ---- 手 ---- */
const v1=V(),v2=V(),v3=V();
function back(h){if(h.s==='hid')return;h.s='back';h.t=0;h.a=null;h.from.copy(h.o.tip);h.fd.copy(h.o.dir)}
function upHand(h,dt){
  const o=h.o,a=h.a;h.t+=dt;let curl=.4,spr=.09;const rest=h.i<2&&S!=='res'&&!(S==='end'&&st>1&&end.c.how!=='raw'),sg=h.i%2?-1:1;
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
  if(a.lock&&a.t<L&&!a.done){const f=Math.min(1,dt*9);if(a.mv!=='x')a.x+=(clamp(P.x,-BX,BX)-a.x)*f;if(a.mv==='x'||a.hl<2)a.z+=(clamp(P.z,-.65,.65)-a.z)*f}
  if(a.mk){const m=a.mk;m.position.x=a.mv==='x'?0:a.x;m.position.z=a.mv==='x'||a.hl<2?a.z:.4;m.material.color.setHex(a.t<L?0x140604:a.col);m.material.opacity=(a.k==='cut'?.55:1)*(a.done?Math.max(0,1-(a.dt||0)*6):.2+.55*v)}
  const go=a.t>=a.T;
  if(a.mv){const s=clampS(a),u=clamp((a.t-a.T)/a.d);if(a.o){const o=a.o;if(a.mv==='z'){o.position.x=a.x;o.position.z=go?s:a.f+(a.k==='crate'?0:.15*Math.sin(a.t*22)+.45*v)}else{o.position.z=a.z;o.position.x=go?s:a.f+a.dir*.5*v}
      o.position.y=a.k==='cut'?.42:a.k==='pin'?.2:a.k==='crate'?(a.fly?(a.fly+=dt,Math.max(0,a.fly*4.5-a.fly*a.fly*9)):0):go?.0:.25*(1-v)+.05;if(a.k==='cut')o.rotation.x+=dt*17;if(a.k==='pin')o.rotation.x+=dt*(go?13:3);if(a.k==='crate'&&a.fly){o.rotation.y+=dt*6;}else if(a.k==='crate')o.rotation.y=0}
    if(go&&!a.snd){a.snd=1;SND.play(a.k==='cut'?'shing':'whoosh',a.k==='crate'?.3:.8,rand(.9,1.2))}
    if(go&&!a.done){const pr=a.mv==='z'?P.z:P.x,dr=Math.sign(a.to-a.f),ld=a.k==='peel'?.45:a.k==='peelx'?.45:a.k==='pin'?.2:a.k==='cut'?.35:a.k==='crate'?.3:0;if((s+dr*ld-pr)*dr>-.05){const h0=nHit;judge(a);if(a.k==='crate'&&nHit>h0)a.fly=.01}else if(u>=1)a.done=1}
    if(u>=1&&(a.k!=='peel'&&a.k!=='peelx'||a.dt>.25))a.over=1}
  else if(a.k==='fire'){if(go){const f=(a.t-a.T)/a.d;if(!a.snd){a.snd=1;SND.play('fire',1)}chefMouth(mo);for(let i=0;i<5;i++){v3.set(a.x+rand(-.25,.25),.1,rand(-1,1.6)).sub(mo).multiplyScalar(rand(1.9,2.4));ST.fire.add(mo.x,mo.y,mo.z,v3.x,v3.y,v3.z,rand(.35,.55))}if(f<.85&&!a.done){const[rx,rz]=PZ.radii(),m=over(a,P.x,P.z,rx,rz);if(m<0&&!noHit&&inv<=0){a.done=1;hit(a)}}if(f>=1){if(!a.done){a.done=1;pass(a,1)}a.over=1}}}
  else if(go&&!a.done){SND.play(a.k==='bite'?'slam':'pat',.9);shake=Math.max(shake,.12);judge(a)}
  if(!a.mv&&a.done&&a.dt>.45)a.over=1}
const chefMouth=o=>o.set(0,-.86,.95).applyMatrix4(chef.g.matrixWorld);

/* ---- 1コマ ---- */
function step(dt0){
  slow=Math.max(0,slow-dt0);const dt=S==='play'&&slow>0?dt0*.35:dt0;t+=dt;st+=dt;Z.t=t;if(capT>0&&(capT-=dt0)<=0)txt('cap',null,0);inv=Math.max(0,inv-dt);let sc=0;
  if(S==='intro'&&st>1.2){black(0);SND.music('m1');cap('あとは、焼くだけです。',2);txt('hint','指でずらして、逃げる');setS('play')}
  if(S==='play'){pt+=dt;move(dt);
    if(zone==='counter'){if(pt>LEN1&&!A.some(a=>!a.done)){clearA();SND.music(null);txt('hint','',0);setS('rage')}else if(pt<LEN1-1){atkT-=dt;if(atkT<=0)attack()}}
    else{const v=lerp(4.6,6,clamp((pt+(zone==='dining'?LEN2:0))/(LEN2+LEN3)));sc=v;const din=zone==='dining'||pt>LEN2-3;ST.run(v*dt,din);if(zone==='kitchen'&&pt>LEN2){zone='dining';pt=0;cap('まだですか。',2.4);SND.play('sting',.5,.6)}
      if(zone==='dining'&&pt>LEN3){if(!ST.door.visible){ST.door.visible=true;ST.door.position.z=8;cap('出口',1.6)}ST.door.position.z-=v*dt;if(ST.door.position.z<P.z&&!goal){goal=true;finish('escape')}}
      else{atkT-=dt;if(atkT<=0&&!(zone==='dining'&&pt>LEN3-2))attack()}
      flopT-=dt;if(flopT<0){flopT=.19;SND.play('flop',.4,rand(.85,1.2))}}
    if(Z.b>.7&&Z.sauce>0){drop+=dt;if(drop>.6){drop=0;Z.sauce=Math.max(0,Z.sauce-.02);PZ.paint();slip();ST.stain(P.x,P.z,Z.kind.s,.22)}}}
  if(S==='rage'){chef.wide=1;chef.open=1;if(st>.9)once('r1',()=>cap('……。',1.6));if(st>2.7)once('r2',()=>{SND.play('sting',.9);SND.play('slam',1);shake=.4});if(st>3.5)once('r3',()=>black(1));if(st>3.9)shop()}
  if(S==='caught'){C.t+=dt;if(auto&&Q.get('auto')!=='die')struggle(dt*9.5);if(C.got>=C.need)free();else if(C.t>2.4)finish(C.oven?'oven':'raw')}
  if(S==='end')ending(dt);
  if(S==='play'||S==='caught'||S==='rage'){A.forEach(a=>S==='play'&&stepA(a,dt));if(S==='play')A=A.filter(a=>{if(a.over&&a.done){if(a.o&&!(a.h&&a.h.s==='atk'&&a.k==='peel'))a.o.visible=false;if(a.mk){a.mk.visible=false;a.mk=null}if(a.h&&a.h.a===a)back(a.h);if(a.o)a.o.visible=false;return false}return true})}
  body(dt,sc);H.forEach(h=>upHand(h,dt));PZ.flyStep(dt,sc);ST.fire.step(dt,-1.5,1.2,0);ST.dot.step(dt,10,.8,0);camera(dt)}
function ending(dt){const w=end.how2;
  if(w==='oven'){if(st>.5)once('e1',()=>black(1));if(st>.9)once('e2',()=>SND.play('fire',.7,.7));if(st>2.3)once('e3',()=>{SND.play('ding',1);Z.bake=1;Z.b=Z.e=Z.wob=Z.flat=0;PZ.paint();ST.scene('counter');ST.plate.visible=true;P.x=P.z=0});if(st>2.7)once('e4',()=>{black(0);cap('焼き上がりました。',2)});if(st>4.4)once('e5',()=>{result();setS('res')})}
  if(w==='raw'){for(let i=0;i<4;i++)if(st>.5+i*.42)once('c'+i,()=>{SND.play('chew',1,rand(.85,1.1))});chef.mouth(st<.35||(st>.5&&st<2.2&&Math.floor(st/.21)%2===0));if(st>2.6)once('w1',()=>{chef.mouth(false);cap('……。',1.2)});if(st>3.6)once('w2',()=>{result();setS('res')})}
  if(w==='self'){if(st<1.6&&Math.random()<.5)ST.fire.add(P.x+rand(-.3,.3),.15,P.z+rand(-.3,.3),0,rand(.6,1.4),0,.5,.5,.5,.5);if(st>.6)once('s1',()=>{cap('……焼けました。',2);SND.play('ding',.9)});if(st>3)once('s2',()=>{result();setS('res')})}
  if(w==='escape'){if(st>.7)once('n1',()=>{ST.scene('night');P.x=P.z=0;H.forEach(h=>{h.s='hid';h.o.show(false)});black(0);if(end.id==='legend')ST.hat.visible=false});if(st>3.2)once('n2',()=>{result();setS('res')})}}
/* 指の動き → 位置と形 */
function move(dt){
  if(auto&&Q.get('auto')!=='die')bot(dt);const ox=P.x,oz=P.z,k=1-Math.exp(-dt*(Z.b>.6?9:16)),mx=dt*7;let dx=(P.tx-P.x)*k,dz=(P.tz-P.z)*k;const l=Math.hypot(dx,dz);if(l>mx){dx*=mx/l;dz*=mx/l}P.x+=dx;P.z+=dz;P.vx=lerp(P.vx,(P.x-ox)/dt,.35);P.vz=lerp(P.vz,(P.z-oz)/dt,.35);
  const v=Math.hypot(P.vx,P.vz),q=clamp((v-1.3)/2.2)*(v>.01?(P.vx*P.vx-P.vz*P.vz)/(v*v):0);if(Math.abs(q)>Math.abs(Z.e)||q*Z.e<0&&Math.abs(q)>.3){Z.e+=(q-Z.e)*Math.min(1,dt*22);if(Math.abs(Z.e)>.75&&!Z.bo){Z.bo=1;Z.wob=Math.max(Z.wob,.8)}}else{Z.e*=Math.exp(-dt*3.2);if(Math.abs(Z.e)<.3)Z.bo=0}
  relT=hold?0:relT+dt;const b=!hold&&relT>.1?1:0;Z.b+=(b-Z.b)*Math.min(1,dt*(b?13:18))}
function body(dt,sc){
  const g=PZ.root;Z.wob*=Math.exp(-dt*2.6);Z.wob=Math.max(Z.wob,.12+(sc?.25:0));Z.flat=Math.max(0,Z.flat-dt/5);jump=Math.max(0,jump-dt*(S==='caught'?0:1.6));
  if(S!=='play'&&S!=='caught'){Z.e*=Math.exp(-dt*4);if(S==='title'||S==='rage'||S==='intro'||S==='res'||S==='end'&&end.how2!=='escape')Z.b*=Math.exp(-dt*6)}
  let y=Math.sin(clamp(jump/.35)*3.14)*.35,tl=S==='title'?.5:.16;
  if(sc){y+=Math.abs(Math.sin(t*13))*.13*(1-Z.b);tl=.5}
  if(S==='caught'){const a=C.a,u=ez(clamp(C.t/2.4)),w=Math.sin(t*41)*.07*(1+C.got/C.need);if(C.oven&&a.o){a.o.position.y=.1+u*.5;a.o.position.z=lerp(P.z,-1.6,u);a.o.position.x=P.x;g.position.set(P.x+w,.24+u*.5+Math.abs(w),lerp(P.z,-1.6,u))}else{jump=lerp(.1,1.75,u);g.position.set(lerp(P.x,chef.g.position.x,u)+w,.1+jump,lerp(P.z,-1.3,u));P.gx=g.position.x}g.rotation.set(.3+w*2,w*3,w*4)}
  else if(S==='end'&&end.how2==='raw'){g.visible=st<1.4;const k=clamp(1-st/1.5,.05,1);g.scale.setScalar(k);chefMouth(mo);g.position.lerp(mo,Math.min(1,dt*9))}
  else if((S==='end'||S==='res')&&end.how2==='escape'&&ST.s3.visible){g.position.set(0,.02+Math.abs(Math.sin(t*3))*.03,.2);g.rotation.set(.45,Math.sin(t*.5)*.1,0);if(end.c.ball)Z.b=1}
  else if(ST.plate.visible){g.position.set(0,.12,0);g.rotation.set(0,.4,0);g.scale.setScalar(1.55)}
  else{g.position.set(P.x,.015+y,S==='title'?.15:P.z);g.rotation.set(tl*(1-Z.b)+clamp(P.vz*.05,-.25,.25),sc&&Z.b>.5?0:Math.sin(t*.8)*.08,-clamp(P.vx*.07,-.35,.35));if(Z.b>.5&&sc)g.rotation.x=-t*11;if(tl>.3&&Z.b<.5)g.position.y+=.18}
  if(S!=='end'&&!ST.plate.visible){g.scale.setScalar(S==='title'?1.25:1);g.visible=true}if(S==='res'&&end.how2==='raw')g.visible=false;if(inv>0&&S==='play')g.visible=Math.floor(t*16)%4!==0;
  PZ.shape();
  /* 職人 */
  const ha=A.find(a=>a.head),shopp=ST.s2.visible,c=chef.g;let hx,hy,hz,rx=.22,rz=0,k=6;
  if(shopp){man.visible=true;man.position.set(P.x*.15,1.55+Math.abs(Math.sin(t*9))*.12,-4.7);man.rotation.set(.75,0,Math.sin(t*9)*.09);hx=P.x*.55+Math.sin(t*3)*.12;hy=2.75+Math.sin(t*9)*.08;hz=-2.7;rz=Math.sin(t*2.2)*.22;rx=.3}
  else{man.position.set(0,.75,-3.15);man.rotation.set(.12,0,0);man.visible=true;if(ST.s3.visible){man.position.set(.35,.55,-5.35);man.rotation.set(.1,0,-.05)}hx=S==='title'?0:P.x*.3;hy=2.42+Math.sin(t*1.6)*.02;hz=-2.75;rz=S==='title'?Math.sin(t*.7)*.12:-P.x*.12}
  if(S==='rage'){const u=ez(clamp((st-1.7)/1.2));hx=0;hy=lerp(2.42,2.55,u);hz=lerp(-2.75,.7,u);rz=lerp(0,.35,u);k=9;rx=.1}
  if(ha){const go=ha.t>=ha.T;if(ha.k==='fire'){hx=ha.x*.7;hy=shopp?2.7:2.45;hz=-2.2;rx=go?.5:lerp(.1,-.25,clamp(ha.t/ha.T));rz=0;k=12;mouthT=.15}else{const f=clamp(ha.t/(ha.T*.8));if(!ha.done&&ha.T-ha.t>.12){hx=ha.x;hy=lerp(2.6,3.1,f);hz=-1.7;rx=.1;k=9;mouthT=.2}else if((ha.dt||0)<.35){hx=ha.x;hy=1.05;hz=-.35;rx=.75;k=30;mouthT=ha.done?0:.1}rz=0}}
  if(S==='caught'){if(!C.oven){hx=0;hy=2.55;hz=-2.4;rx=.15;mouthT=.2;rz=0}else rx=.35}
  if((S==='end'||S==='res')&&end.how2==='raw'){hx=0;hy=2.6;hz=-1.6;rx=.12;rz=S==='res'?.12:0}
  if(ST.plate.visible){hx=0;hy=2.05;hz=-1.9;rx=.42;rz=.1}
  if(ST.s3.visible){hx=-.05;hy=2.75;hz=-4.7;rx=.12;rz=.25;k=99}
  c.position.lerp(v1.set(hx,hy,hz),Math.min(1,dt*k));c.rotation.x+=(rx-c.rotation.x)*Math.min(1,dt*k*1.3);c.rotation.z+=(rz-c.rotation.z)*Math.min(1,dt*k);mouthT-=dt;if(!(S==='end'&&end.how2==='raw'))chef.mouth(mouthT>0);
  const far=shopp||S==='rage'||ha||S==='caught';if(S==='play'||S==='caught')chef.wide=shopp||pt/LEN1>.55?1:0;if(ST.plate.visible||S==='res')chef.wide=1;chef.tgt=v2.copy(g.position);if(ST.s3.visible)chef.tgt=v2.set(0,1.5,5);chef.set(dt);c.updateMatrixWorld();ST.neck();
  if(shopp)for(const q of guests){if(!ST.mods[q.i].d.visible)continue;const h=q.h;h.g.lookAt(g.position.x,1.1,g.position.z+1);h.g.rotateZ(q.s*.2+Math.sin(t*2+q.i)*.06);h.open=1;h.wide=1;h.tgt=g.position;h.set(dt)}
  ST.oven.intensity=26+6*Math.sin(t*13)+4*Math.sin(t*31)}
const cp=V(),cl=V(),cs=V(0,2.4,4.6),ls=V(0,1.2,-1.4);let snap='';
function camera(dt){
  const sp=ST.s2.visible?'shop':ST.s3.visible?'night':'counter';cp.set(P.x*.16,3.35,4.7);cl.set(P.x*.08,.98,-1.3);
  if(sp==='shop'){cp.set(P.x*.2,4.35,6.0);cl.set(P.x*.1,1.0,-1.6)}if(S==='title'){cp.set(Math.sin(t*.3)*.15,3.0,4.6);cl.set(0,.8,-1.4)}
  if(S==='caught'){cp.z-=.6;cp.y-=.4;if(sp==='shop')cl.y+=.5}if(S==='rage'){cp.set(0,2.6,4.6);cl.set(0,1.5,-1.4)}
  if((S==='end'||S==='res')&&end.how2==='raw'){cp.set(0,2.7,3.4);cl.set(0,1.7,-1.6)}
  if((S==='end'||S==='res')&&end.how2==='self'){cp.set(P.x*.6,2.5,P.z+2.9);cl.set(P.x,-.35,P.z)}
  if(ST.plate.visible){cp.set(0,2.9,3.5);cl.set(0,-.45,-.45)}if(sp==='night'){cp.set(0,2.6,4.4);cl.set(0,-.15,-1.2)}
  const key=sp+(ST.plate.visible?1:0),k=key!==snap||S==='intro'?1:Math.min(1,dt*4.5);snap=key;cs.lerp(cp,k);ls.lerp(cl,k);shake*=Math.exp(-dt*7);const q=shake;cam.position.copy(cs);cam.position.x+=(Math.random()-.5)*q;cam.position.y+=(Math.random()-.5)*q;cam.lookAt(ls)}

/* ---- 自動で遊ぶ（撮影・確認用） ---- */
let bT=0;function bot(dt,delay=.16){bT-=dt;if(bT>0)return;bT=.05;const L=A.filter(a=>!a.done&&a.t>(a.lock?a.T*a.lock:0)+delay);let b=1e9,w=[P.x,P.z,0];for(const[rx,rz,c0]of SH.slice(0,2))for(let x=-BX;x<=BX+.01;x+=.115)for(let z=Z0+.1;z<=Z1;z+=.14){let c=Math.hypot(x-P.x,z-P.z)+Math.abs(x)*.25+Math.abs(z-.2)*.25+c0*4;for(const a of L){const m=over(a,x,z,rx,rz);if(m<.06)c+=12-m*9}if(c<b){b=c;w=[x,z,c0]}}P.tx=w[0];P.tz=w[1];hold=!(w[2]&&Math.hypot(P.x-w[0],P.z-w[1])<.12)}

/* ---- 入力 ---- */
let pid=null,lx=0,ly=0;const keys={};
const drag=(dx,dy)=>{const q=2.9/Math.min(innerWidth,innerHeight*.62);if(S==='caught')struggle(Math.hypot(dx,dy)*q);if(S!=='play')return;P.tx=clamp(P.tx+dx*q,-BX,BX);P.tz=clamp(P.tz+dy*q*1.35,Z0,Z1)};
addEventListener('pointerdown',e=>{SND.init();if(e.target.closest('button,#book'))return;if(e.cancelable)e.preventDefault();pid=e.pointerId;lx=e.clientX;ly=e.clientY;hold=true;kb=false},{passive:false});
addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;drag(e.clientX-lx,e.clientY-ly);lx=e.clientX;ly=e.clientY});
const rel=e=>{if(e.pointerId===pid){pid=null;hold=false}};addEventListener('pointerup',rel);addEventListener('pointercancel',rel);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('touchmove',e=>{if(!e.target.closest('#list'))e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if(/^(Arrow|Space)/.test(e.code)&&S!=='title'&&S!=='res'){e.preventDefault();kb=true;if(!e.repeat&&S==='caught')struggle(1.5)}keys[e.code]=1});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;pid=null});
const keyMove=dt=>{if(!kb)return;hold=!keys.Space;const x=(keys.ArrowRight||0)-(keys.ArrowLeft||0),z=(keys.ArrowDown||0)-(keys.ArrowUp||0);P.tx=clamp(P.tx+x*dt*3.8,-BX,BX);P.tz=clamp(P.tz+z*dt*3.8,Z0,Z1)};
document.addEventListener('visibilitychange',()=>{pid=null;SND.mute(document.hidden)});
$('start').onclick=()=>{SND.init();start()};$('again').onclick=()=>{SND.init();start()};$('top').onclick=title;$('pl').onclick=()=>{kind--;title()};$('pr').onclick=()=>{kind++;title()};
$('mus').onclick=()=>{SND.init();$('mus').classList.toggle('off',!SND.toggle())};
$('bk').onclick=()=>{const l=$('list');l.textContent='';for(const e of ENDS.L){const li=document.createElement('li'),s=document.createElement('small'),g=ENDS.got[e.id];li.textContent=g?e.n:'？？？';s.textContent=g?(e.sec?'隠し結末':''):(e.sec?'ヒント：'+e.sec:e.how==='escape'?'逃げ切った先に。':'捕まった先に。');li.append(s);l.append(li)}show('book',1)};$('cl').onclick=()=>show('book',0);
/* ---- 回す ---- */
let lt=0,sl=0,cn=0;function loop(n){requestAnimationFrame(loop);const d=(n-lt)/1000;lt=n;const q=clamp(d,0,.05);if(S==='play')keyMove(q);step(q);AC.draw();cn++;sl+=d;if(cn===60){if(sl/60>.024)AC.slower();cn=sl=0}}
kind=Math.floor(Math.random()*4);title();
if(Q.has('test'))window.G5={run(s,dt=1/60){for(let i=0;i<s/dt-.01;i++)step(dt)},draw(){AC.draw()},st:()=>({S,zone,pt,hits,num:PZ.num(),total:Z.total,sauce:Z.sauce,b:Z.b,e:Z.e,caught,nHit,burnt,cut:Z.cut.length,end:end&&end.id,A:A.map(a=>a.k),x:P.x,z:P.z}),to(x,z,h=true){P.tx=x;P.tz=z;hold=h},bot,start,shop,title,add(k,o){return put(mk(k,o))},quiet(){atkT=1e9},pt(v){pt=v},zone(z){zone=z},no(v){noHit=v},struggle,spill,finish,kind(k){kind=k},Z,fair:()=>fair(live())};
else requestAnimationFrame(loop);
})();
