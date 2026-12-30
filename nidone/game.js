// 進行：鳴りつづけながら、指でずらして手と頭をよける。枕に近いほど早く起きる。
(()=>{
const $=i=>document.getElementById(i),{cam,me,bust,clock,hands,madHeads,bed,key,marks,TX}=W3,Q=new URLSearchParams(location.search),rand=(a,b)=>a+Math.random()*(b-a);
// need:起こすのに必要な量 tele:しるしが出てから落ちるまでの秒 gap:攻撃の間隔（始め,終わり） atk:[種類,重み,出はじめる起床の割合]
const M=[
 {t:'7:00',need:25,tele:.8,gap:[1.5,.95],use:[0],atk:[['slap',3,0],['wait',1.2,.3],['sweep',1.6,.42]]},
 {t:'7:10',need:32,tele:.74,gap:[1.25,.8],use:[0,1,2,3],atk:[['slap',3,0],['sweep',1.7,.08],['wait',1.2,.2],['two',1.4,.35]]},
 {t:'7:10',need:38,tele:.67,gap:[1.1,.7],use:[3,0,4,1,2],atk:[['slap',2.4,0],['sweep',1.6,0],['two',1.4,.1],['wait',1,.15],['head',1.5,.06]]}];
const BX=.85,Z0=-1.05,Z1=.9; // 逃げられる広さ
const store={get:()=>{try{return+localStorage.getItem('nidone.dead')||0}catch(e){return 0}},set:v=>{try{localStorage.setItem('nidone.dead',v)}catch(e){}}};
let S='title',m=0,t=0,st=0,G=0,shake=0,dead=store.get(),next=0,atkT=0,heartT=0,killer=null,nHand=0,run,seen={},roll=1.15,hitT=0,combo=0,slow=0,lastG=0,auto=Q.has('auto'),noHit=false,headA=null,headK=0,lastAtk='';
const P={x:0,z:.3,tx:0,tz:.3,vx:0,vz:0,hop:0,spin:0};
const fresh=()=>({dodge:0,close:0,hands:0,best:0});run=fresh();
const H=hands.map((o,i)=>({o,i,a:null,s:'hid',t:0,home:o.S.clone(),from:V(),fd:V()}));let A=[];
const txt=(e,s,on=1)=>{if(s!=null)$(e).textContent=s;$(e).style.opacity=on?1:0};
let capT=0;const cap=(s,d=2.2)=>{txt('cap',s);capT=d};
const black=(a,h='')=>{$('black').style.opacity=a;$('black').innerHTML=h};
const show=(i,v)=>$(i).style.display=v?'flex':'none';
const once=(k,f)=>{if(!seen[k]){seen[k]=1;f()}};
function setS(s){S=s;st=0}
function reset(){G=shake=slow=combo=0;next=0;nHand=0;killer=null;seen={};A=[];headA=null;headK=0;atkT=1.1;Object.assign(P,{x:0,z:.3,tx:0,tz:.3,vx:0,vz:0,spin:0});SND.ring(0);H.forEach(h=>{h.s='hid';h.a=null;h.o.show(false)});marks.forEach(k=>k.visible=false);W3.neck(false);me.wide=0;me.open=0;bust.visible=false;clock.b.scale.set(1,1,1);clock.b.position.set(0,0,0);clock.g.visible=true}
function morning(i){m=i;reset();W3.mood(i);W3.setOld(dead);show('title',0);show('res',0);txt('hud',null,0);txt('hint','',0);txt('cap','',0);txt('mult','',0);black(1,`<div>${M[i].t}</div>`);$('clk').textContent=M[i].t;SND.breath(0);SND.drone(0);SND.play('tick',1);setS('intro')}
function title(){m=0;reset();W3.mood(0);W3.setOld(dead);show('res',0);show('title',1);txt('hud',null,0);txt('hint','',0);black(0);me.wide=1;SND.drone(0);setS('title')}

/* ---- 攻撃 ---- type: slap 叩く / sweep なぎ払う / head 頭突き。T 秒後に当たる */
const HW=.5,HL=.92,SW=.43,BW=.62,v1=V(),v2=V(),v3=V();
const inside=(a,x,z)=>a.k==='slap'?Math.max(Math.abs(x-a.x)-HW,Math.abs(z-a.z)-HL):a.k==='sweep'?Math.abs(z-a.z)-SW:Math.abs(x-a.x)-BW; // 0未満で当たり
const reach=.95;
function fair(list){ // 今いる所から行ける範囲に、安全な場所が必ずあること
  for(let x=-BX;x<=BX+.01;x+=.17)for(let z=Z0;z<=Z1+.01;z+=.195)if(Math.hypot(x-P.x,z-P.z)<reach&&list.every(a=>inside(a,x,z)>.07))return true;return false}
function freeHand(side){const u=M[m].use,ok=q=>q&&q.s==='hid'&&u.includes(q.i);if(side){const L=side<0?[0,2,4]:[3,1];for(const i of L)if(ok(H[i]))return H[i];return null}for(let i=0;i<u.length;i++){const h=H[u[(next+i)%u.length]];if(ok(h)){next=(next+i+1)%u.length;return h}}return null}
function add(k,o){const a={k,t:0,T:M[m].tele+.3,lock:.42,x:P.x,z:P.z,dir:-1,hit:0,...o};
  if(k!=='head'){const h=freeHand(k==='sweep'?a.dir:0);if(!h)return null;a.h=h;h.a=a;h.s='atk';h.t=0;h.n=++nHand;run.hands++;h.o.show(true);h.o.tip.copy(h.home);h.o.dir.copy(h.o.out);SND.play('cloth',.8,rand(.9,1.2));if(m===1&&h.i===2)once('h3',()=>say3())}else{headA=a;SND.play('sting',.45,.55)}
  a.mk=marks.find(q=>!q.visible);if(a.mk){const w=a.mk;w.visible=true;w.material.map=TX[k];w.material.opacity=0;w.material.needsUpdate=true}
  A.push(a);return a}
const say3=()=>{cap('ひとり暮らしです。',2.8);SND.play('sting',.35,.5)};
function attack(){
  const c=M[m],pool=c.atk.filter(q=>G>=q[2]&&!(q[0]===lastAtk&&q[0]!=='slap')&&!(q[0]==='head'&&headA)),sum=pool.reduce((s,q)=>s+q[1],0);let r=Math.random()*sum,k=pool[0][0];for(const q of pool){r-=q[1];if(r<=0){k=q[0];break}}
  if(m===2&&!seen.hd&&G>.08&&!headA){k='head';seen.hd=1;cap('首も、伸びます。',2.4)}
  const live=A.filter(a=>!a.hit);
  // 見越して少しだけ先を狙う
  const x=clamp(P.x+P.vx*.12+rand(-.12,.12),-BX,BX),z=clamp(P.z+P.vz*.1,Z0+.1,Z1-.1);let ok=null;
  if(k==='two'){const s=P.x>0?1:-1,L=[{k:'slap',x:s*.62,z},{k:'slap',x:-s*.36,z}];if(Math.random()<.5)L[1]={k:'slap',x:-s*.62,z};if(fair([...live,...L])){const a=add('slap',{x:L[0].x,z,lock:0});const b=a&&add('slap',{x:L[1].x,z,lock:0,T:a.T+.14});ok=a}}
  else if(k==='sweep'){const a={k,z:clamp(P.z,Z0+.3,Z1-.3),dir:c.use.length>1&&Math.random()<.5?1:-1};if(fair([...live,a]))ok=add(k,{...a,lock:.35,T:c.tele+.42})}
  else if(k==='head'){if(!live.length)ok=add(k,{x,z:0,T:1.2,lock:.55})}
  else if(k==='wait'){if(!live.length)ok=add('slap',{x,z,T:c.tele+rand(1.1,1.7),wait:1})}
  else if(fair([...live,{k:'slap',x,z}]))ok=add('slap',{x,z,T:c.tele+(m?.25:.35)});
  lastAtk=k;atkT=ok?lerp(c.gap[0],c.gap[1],G)*rand(.85,1.15)+(k==='wait'||k==='head'?.55:0):.15}
function judge(a){const d=inside(a,P.x,P.z);a.hit=1;a.ht=0;if(a.k!=='sweep'){shake=a.k==='head'?.3:.15;hitT=.2;SND.play(a.k==='head'?'slam':'pat',a.k==='head'?.7:1.1,a.k==='head'?.8:rand(.8,1));W3.puff(a.x,a.k==='head'?0:a.z,a.k==='head'?30:16,a.k==='head'?.8:.45);olds()}
  if(d<0&&!noHit)return die(a);run.dodge++;combo++;run.best=Math.max(run.best,combo);if(d<.17){run.close++;G+=.02;slow=.2;cap('紙一重',.8)}if(m===0&&combo===2)txt('hint','枕に近いほど、早く起きる')}
const olds=()=>W3.olds.forEach(o=>o.j=.22);
function step1(a,dt){ // しるしと当たり
  a.t+=dt;const u=a.t/a.T,L=a.wait?a.T-M[m].tele*.72:a.T*a.lock;
  if(!a.hit&&a.t<L&&a.lock){const f=Math.min(1,dt*(a.wait?7:9));if(a.k!=='sweep')a.x+=(clamp(P.x,-BX,BX)-a.x)*f;if(a.k==='slap')a.z+=(clamp(P.z,Z0+.1,Z1-.1)-a.z)*f;if(a.k==='sweep')a.z+=(clamp(P.z,Z0+.3,Z1-.3)-a.z)*f}
  if(a.mk){const w=a.mk,v=clamp((a.t-L)/(a.T-L)),q=a.hit?Math.max(0,1-a.ht*5):.22+.6*v;w.material.opacity=q;w.material.color.setHex(a.t<L?0x120006:0x5a0508);if(a.k==='slap'){w.position.x=a.x;w.position.z=a.z;w.scale.set(1.5*(1.25-.25*v),2.5*(1.12-.12*v),1);w.rotation.z=0}else if(a.k==='sweep'){w.position.x=0;w.position.z=a.z;w.scale.set(SW*2.3,5,1);w.rotation.z=Math.PI/2}else{w.position.x=a.x;w.position.z=.1;w.scale.set(1.75*(1.2-.2*v),2.9,1);w.rotation.z=0}}
  if(a.k==='sweep'){if(!a.hit&&a.t>=a.T-.16){a.sx=lerp(-a.dir*2.1,a.dir*2.4,clamp((a.t-a.T+.16)/.34));if((a.sx-P.x)*a.dir>-.1){judge(a);if(S==='play')shake=.08}}}
  else if(!a.hit&&a.t>=a.T)judge(a);
  if(a.hit)a.ht+=dt}
/* ---- 手の動き ---- */
function upHand(h,dt){
  const o=h.o,a=h.a;h.t+=dt;if(h.s==='hid')return;let curl=.4,spr=.09;
  if(h.s==='atk'){
    if(a.k==='slap'){const r=a.T-a.t,U=clamp((a.t-a.T*.6)/(a.T*.3));
      if(!a.hit&&r>.09){v1.set(a.x+Math.sin(t*23+h.i)*.02,1.75+U*.75+(a.wait?Math.sin(t*3)*.12:0),a.z+.35);v2.set(o.S.x*-.04,lerp(-.75,.1,U),lerp(.66,1,U)).normalize();curl=lerp(.5,-.06,U);spr=lerp(.06,.24,U);o.tip.lerp(v1,Math.min(1,dt*12));o.dir.lerp(v2,Math.min(1,dt*12))}
      else{v1.set(a.x,.2,a.z+.95);v2.set(0,-.06,1).normalize();const k=Math.min(1,dt*(a.hit?40:26));o.tip.lerp(v1,k);o.dir.lerp(v2,k);curl=.03;spr=.2}
      if(a.hit&&a.ht>.24)back(h)}
    else{const r=a.T-.16-a.t;if(r>0){v1.set(-a.dir*lerp(.75,1.35,clamp(1-r*3)),.75,a.z);v2.set(a.dir,-.18,.12).normalize();o.tip.lerp(v1,Math.min(1,dt*10));o.dir.lerp(v2,Math.min(1,dt*10));curl=-.02;spr=.17}else{const u=clamp((a.t-a.T+.16)/.34);v1.set(lerp(-a.dir*1.35,a.dir*2.5,u),.34,a.z);o.tip.lerp(v1,Math.min(1,dt*40));o.dir.set(a.dir,-.08,.1).normalize();curl=.06;spr=.14;if(!a.w){a.w=1;SND.play('cloth',1.3,1.9)}if(a.hit&&a.ht>.34)back(h)}}}
  else if(h.s==='back'){const u=clamp(h.t/.42),e=ez(u);o.tip.lerpVectors(h.from,h.home,e);o.tip.y+=Math.sin(e*3.14)*.7;o.dir.lerpVectors(h.fd,v2.copy(o.out).multiplyScalar(-.5).setZ(.8),e).normalize();curl=lerp(.3,1.1,e);if(u>=1){h.s='hid';o.show(false);return}}
  o.curl+=(curl-o.curl)*Math.min(1,dt*18);o.spread+=(spr-o.spread)*Math.min(1,dt*14);o.pose(t);o.place()}
function back(h){if(h.s!=='atk')return;h.s='back';h.t=0;h.a=null;h.from.copy(h.o.tip);h.fd.copy(h.o.dir)}
function die(a){killer=a;kn=a.h?a.h.n:0;SND.ring(0);SND.breath(0);SND.drone(0);SND.play('slam',1.2);shake=.45;txt('hint','',0);txt('mult','',0);txt('hud',null,0);txt('cap',null,0);setS('slam')}
let kn=0;

/* ---- 1コマ ---- */
function step(dt0){
  W3.cal.visible=S!=='title';slow=Math.max(0,slow-dt0);const dt=S==='play'&&slow>0?dt0*.3:S==='slam'&&st<.35?dt0*.55:dt0;
  t+=dt;st+=dt;if(capT>0&&(capT-=dt0)<=0)txt('cap',null,0);
  if(S==='title')me.open=Math.sin(t*.5)>-.2?1:0;
  if(S==='intro'&&st>1.1){black(0);txt('hud',null,1);SND.drone([.12,.5,.9][m],[1,1,1.25][m]);SND.ring(.36);if(m===0)txt('hint','指でずらして、逃げる');setS('play')}
  if(S==='play')play(dt);
  if(S==='slam'){if(st>.3&&!seen.bk){seen.bk=1;black(1)}
    if(st>1.4&&!seen.tx){seen.tx=1;black(1,'<div>あと5分。</div>')}
    if(st>3.3){const k=killer.k;dead++;store.set(dead);reset();W3.setOld(dead);clock.g.visible=false;black(0);me.open=1;me.wide=1;$('rh').textContent='止められた。';$('rp').innerHTML=(k==='head'?'とどめは、頭突きでした。':k==='sweep'?`${kn}本目の手に、払われました。`:`叩いたのは、${kn}本目の手でした。`)+`<br>起床 ${Math.floor(lastG*100)}%　連続 ${combo0}回<br>止まった時計が、${dead}個になりました。`;show('res',1);$('again').textContent='もう一度、鳴る';setS('res')}}
  if(S==='clear'){if(!seen.cb){seen.cb=1;A=[];headA=null;marks.forEach(k=>k.visible=false);H.forEach(back)}me.open=1;me.wide=m?1:0;if(st>2.0&&!seen.c){seen.c=1;cap('あと5分。',2)}if(st>3.6)me.open=0;if(st>4.2){if(m<2)morning(m+1);else rise()}}
  if(S==='rise'){const u=ez(clamp((st-1.4)/2.2)),d=ez(clamp((st-8)/.55));me.open=d>.3?0:1;me.wide=d>.3?0:1;
    me.g.position.set(.1,lerp(1.2,3.05,u*(1-d)),lerp(-2.6,-3.5,u));me.g.rotation.set(0,0,lerp(1.15,0,u*(1-d)));bust.visible=u>.2&&d<.6;
    if(st>4.6)once('r1',()=>cap('……今日、',1.5));if(st>6.1)once('r2',()=>cap('日曜。',2.2));if(st>8.3)once('r3',()=>{SND.play('pat',1,.7);shake=.08;SND.breath(.6)});
    if(st>10.5)once('r4',()=>{$('rh').textContent='おやすみなさい。';$('rp').innerHTML=`よけた回数 ${run.dodge}回<br>最高連続 ${run.best}回<br>紙一重 ${run.close}回`;$('again').textContent='もう一度、起こす';show('res',1)})}
  A.forEach(a=>S==='play'&&step1(a,dt));A=A.filter(a=>{const k=a.hit&&a.ht>(a.k==='sweep'?.38:.26);if(k&&a.mk){a.mk.visible=false;a.mk=null}return!(k&&(a.k!=='head'||a.ht>1.05))});if(headA&&!A.includes(headA))headA=null;
  H.forEach(h=>upHand(h,dt));body(dt);W3.dustStep(dt);camera(dt)}
let combo0=0;
function rise(){reset();show('title',0);setS('rise');W3.mood(3);W3.setOld(dead);txt('hud',null,0);SND.drone(0);black(0)}
/* 自動で遊ぶ（撮影・確認用）：しるしを見て、ぎりぎりの安全な所へ動く */
let bT=0;function bot(dt,delay=.16){bT-=dt;if(bT>0)return;bT=.05;const L=A.filter(a=>!a.hit&&a.t>(a.lock?(a.wait?a.T-M[m].tele*.72:a.T*a.lock):0)+delay);let b=1e9,bx=P.tx,bz=P.tz;for(let x=-BX;x<=BX+.01;x+=.1)for(let z=Z0;z<=Z1+.01;z+=.1){let c=Math.hypot(x-P.x,z-P.z)*1.1+Math.abs(x-Math.sin(t*.7)*.5)*.35+(z+.55)*.3;for(const a of L){const d=inside(a,x,z);if(d<.1)c+=20-d*9}if(c<b){b=c;bx=x;bz=z}}P.tx=bx;P.tz=bz}
function play(dt){
  const c=M[m];if(auto&&Q.get('auto')!=='die')bot(dt);
  const ox=P.x,oz=P.z,k=1-Math.exp(-dt*15),mx=dt*6.5;let dx=(P.tx-P.x)*k,dz=(P.tz-P.z)*k;const l=Math.hypot(dx,dz);if(l>mx){dx*=mx/l;dz*=mx/l}P.x+=dx;P.z+=dz;P.vx=lerp(P.vx,(P.x-ox)/dt,.3);P.vz=lerp(P.vz,(P.z-oz)/dt,.3);
  const near=clamp((.35-P.z)/(.35-Z0));G+=dt*lerp(.85,1.8,near)/c.need;txt('mult',near>.55?'耳元　×2':null,near>.55);
  if(m===0){if(G>.05)once('e1',()=>cap('起きる気は、ありません。',2.4));if(combo>=5)once('hh',()=>txt('hint','',0))}
  if(m===1&&G>.1)once('e2',()=>cap('目は、開いています。',2.2));if(m===2)once('h5',()=>cap('みんな、あと5分。',2.6));
  atkT-=dt;if(atkT<=0)attack();
  heartT-=dt;if(heartT<0){SND.play('heart',.35+.25*m);heartT=lerp(.95,.5,G)}
  $('gauge').style.transform=`scaleX(${clamp(G)})`;$('lab').textContent=combo>1?`起床　連続 ${combo}`:'起床';lastG=clamp(G);combo0=combo;
  if(G>=1&&S==='play'){SND.ring(0);SND.drone(0);txt('mult',null,0);txt('hint','',0);txt('hud',null,0);SND.play('tick',1);setS('clear')}}
const eyeT=V(0,.9,.1),hq=V();
function body(dt){
  hitT=Math.max(0,hitT-dt);const b=clock.b,ri=S==='play'?1:0,g=clock.g,sp=Math.min(1,Math.hypot(P.vx,P.vz)/2.5);P.hop+=dt*(10+sp*16);
  if(S==='slam'){const a=killer,u=clamp(st/.12);if(a.k==='sweep'){P.x+=a.dir*dt*9;P.spin+=a.dir*dt*14;b.rotation.z=-P.spin;b.position.y=Math.sin(clamp(st/.4)*3.14)*.9}else{b.scale.set(1+.45*u,1-.72*u,1+.45*u)}}
  else{b.position.set(ri?Math.sin(t*97)*.025:0,ri?Math.abs(Math.sin(P.hop))*.13*sp+Math.abs(Math.sin(t*71))*.025+hitT*.9:0,0);b.rotation.z=ri?Math.sin(t*83)*.035-clamp(P.vx*.13,-.42,.42)+Math.sin(P.hop)*.1*sp:0;b.rotation.x=ri?clamp(P.vz*.09,-.3,.3):0;if(S!=='res')b.scale.set(1,1,1)}
  clock.hm.rotation.z=ri?Math.sin(t*115)*.55:0;
  if(S==='title'){g.position.set(.04,0,.35);g.rotation.y=Math.PI+.28+Math.sin(t*.6)*.08}else if(S==='rise'){g.position.set(0,0,.3);g.rotation.y=.2}else{g.position.set(P.x,0,P.z);const r=.3-clamp(P.vx*.12,-.5,.5);g.rotation.y+=(r-g.rotation.y)*Math.min(1,dt*9)}
  W3.olds.forEach((o,i)=>{if(o.j>0){o.j-=dt;o.b.position.y=Math.max(0,Math.sin(o.j/.22*3.14))*.16}else o.b.position.y=0});
  // 人
  const ha=headA;
  if(S!=='rise'){const near0=S==='title'?-2.6:lerp(-2.75,[-2.5,-2.15,-2.0][m],G);hq.set(.12,1.32+Math.sin(t*1.55)*.02,near0);let rr=m===2&&S!=='title'?1.15-G*.6:1.15,rx=.02,k=S==='intro'||S==='res'?1:Math.min(1,dt*4);
    if(S==='clear'&&m===0)hq.y+=.03;
    if(ha){const r=ha.T-ha.t;if(!ha.hit&&r>.13){const u=clamp(ha.t/.5);hq.set(ha.x,lerp(1.4,3.0,u),lerp(near0,-1.55,u));rr=Math.sin(t*2)*.05;rx=.28;k=Math.min(1,dt*9)}else if(ha.ht===undefined||ha.ht<.42){hq.set(ha.x,.92,-.25);rr=0;rx=.85;k=Math.min(1,dt*30)}else k=Math.min(1,dt*6)}
    me.g.position.lerp(hq,k);roll+=(rr-roll)*(S==='intro'?1:Math.min(1,dt*(ha?10:5)));pitch+=(rx-pitch)*(S==='intro'?1:Math.min(1,dt*(ha?16:6)));me.g.rotation.set(pitch,-.06,roll);const far=me.g.position.y>1.55||me.g.position.z>-1.75;W3.neck(m===2&&S!=='title'&&far)}else W3.neck(false);
  if(S==='play'||S==='slam'){me.open=m===0&&G<.05?.35:m===0?.8:1;me.wide=m===0?0:1}
  eyeT.set(S==='rise'?0:g.position.x,S==='rise'?2:.6,S==='rise'?4.6:S==='title'?3:g.position.z);me.tgt=eyeT;me.set(dt);
  bed.futon.scale.y=1+.03*Math.sin(t*1.55)*(m===0||S==='rise'?1:.0);
  if(m===2&&S!=='rise')madHeads.forEach((h,i)=>{h.g.lookAt(eyeT.x,eyeT.y,2);if(hitT>.18)h.roll=h.r+rand(-.6,.6);h.cur=h.cur==null?h.roll:h.cur+(h.roll-h.cur)*Math.min(1,dt*18);h.g.rotateZ(h.cur);h.open=1;h.wide=1;h.tgt=eyeT;h.set(dt)});
  key.intensity=key.userData.i*(m&&S==='play'?1-.12*(Math.sin(t*31)>.93):1);
  if(m===2&&S!=='rise')W3.fill.intensity=2}
let pitch=0;
const cp=V(),cl=V(),cs=V(.2,1.75,3.9),ls=V(0,1.5,-2);
function camera(dt){
  cp.set(P.x*.22+Math.sin(t*.5)*.05,3.0+Math.sin(t*.8)*.03,4.75);cl.set(P.x*.12,1.12,-1.5);
  if(S==='title'){cp.set(.2+Math.sin(t*.3)*.12,1.75,3.9);cl.set(.08,1.5,-2)}
  if(S==='slam'){cp.set(P.x*.5,2.2,3.7);cl.set(killer.k==='sweep'?0:P.x*.6,.95,-1)}
  if(S==='clear'){cp.set(.05,1.9,lerp(4.4,1.6,ez(clamp(st/2.6))));cl.set(.1,1.4,-2.4)}
  if(S==='rise'){const u=ez(clamp((st-1.4)/2.6));cp.set(0,lerp(2,2.5,u),4.6);cl.set(0,lerp(1.6,2.5,u),-3)}
  const k=S==='intro'||S==='res'||st<.02&&S==='rise'?1:Math.min(1,dt*(S==='slam'?9:4));cs.lerp(cp,k);ls.lerp(cl,k);shake*=Math.exp(-dt*7);const q=shake+(S==='play'?.004:0);
  cam.position.copy(cs);cam.position.x+=(Math.random()-.5)*q;cam.position.y+=(Math.random()-.5)*q;cam.lookAt(ls)}

/* ---- 入力 ---- */
let pid=null,lx=0,ly=0;const keys={};
const drag=(dx,dy)=>{const q=2.9/Math.min(innerWidth,innerHeight*.62);P.tx=clamp(P.tx+dx*q,-BX,BX);P.tz=clamp(P.tz+dy*q*1.35,Z0,Z1)};
addEventListener('pointerdown',e=>{SND.init();if(e.target.tagName==='BUTTON')return;if(e.cancelable)e.preventDefault();pid=e.pointerId;lx=e.clientX;ly=e.clientY},{passive:false});
addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;if(S==='play')drag(e.clientX-lx,e.clientY-ly);lx=e.clientX;ly=e.clientY});
const rel=e=>{if(!e||e.pointerId===pid)pid=null};addEventListener('pointerup',rel);addEventListener('pointercancel',rel);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{keys[e.code]=1;if(/^Arrow/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;pid=null});
const keyMove=dt=>{const x=(keys.ArrowRight||0)-(keys.ArrowLeft||0),z=(keys.ArrowDown||0)-(keys.ArrowUp||0);if(x||z){P.tx=clamp(P.tx+x*dt*3.6,-BX,BX);P.tz=clamp(P.tz+z*dt*3.6,Z0,Z1)}};
document.addEventListener('visibilitychange',()=>{pid=null;SND.mute(document.hidden)});
$('start').onclick=()=>{SND.init();run=fresh();morning(clamp(+Q.get('m')||0,0,2)|0)};
$('again').onclick=()=>{SND.init();if(S==='rise'){run=fresh();morning(0)}else morning(m)};
$('top').onclick=()=>{SND.init();title()};
/* ---- 回す ---- */
let last=0,sl=0,cnt=0;function loop(n){requestAnimationFrame(loop);const d=(n-last)/1000;last=n;const q=clamp(d,0,.05);if(S==='play')keyMove(q);step(q);W3.draw();cnt++;sl+=d;if(cnt===60){if(sl/60>.024)W3.slower();cnt=sl=0}}
title();
if(Q.has('test'))window.G5={run(s,dt=1/60){for(let i=0;i<s/dt;i++)step(dt)},draw(){W3.draw()},st:()=>({S,m,G,x:P.x,z:P.z,combo,run,dead,A:A.map(a=>[a.k,+a.t.toFixed(2),+a.T.toFixed(2),a.hit])}),to(x,z){P.tx=x;P.tz=z},bot,morning,rise,add,hold(){atkT=99},setG(v){G=v},no(v){noHit=v}};
else requestAnimationFrame(loop);
})();
