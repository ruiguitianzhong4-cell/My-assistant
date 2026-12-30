// 主人公のピザ。伸びる・丸まる・具が飛ぶ・切られる・焼ける
const n3=(x,y)=>Math.sin(x*3.1+y*1.7)*.5+Math.sin(x*6.3-y*5.1+1)*.3+Math.sin(x*13+y*11)*.2;
const PZ=(()=>{
const{std,mesh,tex,sc}=AC,TAU=Math.PI*2,rr=(a,b)=>a+Math.random()*(b-a);
const blob=(rx,ry,rz,k=.12,seg=14)=>{const g=new T.SphereGeometry(1,seg,Math.ceil(seg*.7)),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=1+k*n3(x*2+y,z*2-y);p.setXYZ(i,x*rx*q,Math.max(y,-.4)*ry*q,z*rz*q)}g.computeVertexNormals();return g};
const leaf=()=>{const g=new T.PlaneGeometry(1,1,8,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)+.5,w=.5*Math.sin(Math.PI*Math.pow(v,.8));p.setXYZ(i,u*w*.17,.028+.03*Math.sin(v*3.1)-Math.abs(u)*-.022*Math.sin(v*3.1),(v-.5)*.27)}g.computeVertexNormals();return g};
const tomT=tex(128,128,g=>{g.fillStyle='#c9261b';g.fillRect(0,0,128,128);g.fillStyle='#e2543a';g.beginPath();g.arc(64,64,52,0,7);g.fill();for(let i=0;i<5;i++){g.save();g.translate(64,64);g.rotate(i*TAU/5);g.fillStyle='#b81f14';g.beginPath();g.ellipse(0,-29,12,17,0,0,7);g.fill();g.fillStyle='#f1c667';for(let k=0;k<4;k++){g.beginPath();g.ellipse((k%2?5:-5),-22-k*4,2,3.4,0,0,7);g.fill()}g.restore()}});
const m=(c,r=.5,o={})=>std({color:c,roughness:r,...o});
const disc=(r,h,s=20)=>new T.CylinderGeometry(r,r,h,s).translate(0,h/2,0);
const arc=(R,r,a)=>new T.TorusGeometry(R,r,9,16,a).rotateX(Math.PI/2);
const I={ // 具
 mozz:{n:'モッツァレラ',g:blob(.115,.05,.105),m:m(0xfbf5e6,.38)},
 basil:{n:'バジル',g:leaf(),m:m(0x2f7d2a,.5,{side:2})},
 tomato:{n:'トマト',g:disc(.085,.03),m:[m(0xb81f14,.35),std({map:tomT,roughness:.3}),m(0xb81f14)]},
 chicken:{n:'チキン',g:blob(.1,.065,.075,.3),m:m(0x9a4f1f,.25)},
 corn:{n:'コーン',g:blob(.038,.034,.03,.05,10),m:m(0xf7c52b,.3)},
 nori:{n:'のり',g:new T.BoxGeometry(.03,.008,.2,1,1,6).translate(0,.03,0),m:m(0x16231a,.6)},
 pine:{n:'パイナップル',g:new T.CylinderGeometry(.13,.13,.045,12,1,false,0,1.25).translate(0,.025,-.07),m:m(0xf6d23c,.35)},
 ham:{n:'ハム',g:disc(.1,.018),m:m(0xe58d8c,.45)},
 shrimp:{n:'エビ',g:arc(.062,.034,4.1).translate(0,.034,0),m:std({map:tex(64,16,g=>{g.fillStyle='#f6b79a';g.fillRect(0,0,64,16);g.fillStyle='#e2653c';for(let i=0;i<6;i++)g.fillRect(i*11,0,5,16)}),roughness:.35})},
 squid:{n:'イカ',g:arc(.062,.021,TAU).translate(0,.022,0),m:m(0xf5efe6,.35)},
 olive:{n:'オリーブ',g:arc(.03,.018,TAU).translate(0,.02,0),m:m(0x23202a,.3)}};
const KIND=[
 {id:'marg',n:'マルゲリータ',s:[.68,.09,.045],top:{mozz:6,basil:5,tomato:6},full:'文句なし。王道でした。'},
 {id:'teri',n:'照り焼きチキン',s:[.3,.12,.035],top:{chicken:6,corn:8,nori:5},full:'白いごはんが、欲しくなりました。'},
 {id:'hawa',n:'ハワイアン',s:[.72,.13,.05],top:{pine:6,ham:6,corn:6},full:'パイナップルで、店内が二つに割れました。'},
 {id:'sea',n:'シーフード',s:[.76,.24,.1],top:{shrimp:6,squid:5,olive:7},full:'潮の香りが、しました。'}];
/* 生地 */
const NR=18,NA=64,cnt=(NR+1)*NA,g=new T.BufferGeometry(),P=new Float32Array(cnt*2*3),C=new Float32Array(cnt*2*3),idx=[];
for(let L=0;L<2;L++)for(let r=0;r<NR;r++)for(let a=0;a<NA;a++){const o=L*cnt,A=o+r*NA+a,B=o+r*NA+(a+1)%NA,D=A+NA,E=B+NA;L?idx.push(A,D,B,B,D,E):idx.push(A,B,D,B,E,D)}
for(let a=0;a<NA;a++){const A=NR*NA+a,B=NR*NA+(a+1)%NA;idx.push(A,B,A+cnt,B,B+cnt,A+cnt)}
g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(idx);
const root=new T.Group(),body=mesh(g,std({vertexColors:true,roughness:.62,side:2}),root);body.frustumCulled=false;sc.add(root);
const lin=v=>Math.pow(v,2.2),dough=[.93,.82,.62],brown=[.72,.4,.15],burn=[.13,.07,.04];
const S={kind:KIND[0],R:.46,e:0,b:0,sauce:1,cut:[],tops:[],total:0,bake:0,lean:0,wob:0,t:0,flat:0};
const cutAt=a=>{const k=Math.floor((((a%TAU)+TAU)%TAU)/TAU*8);return S.cut.includes(k)};
const o3=V(),o4=V();
function at(r,a,up,o){ // 皿の上の位置(r,a)と高さ up → 形
  const e=S.e,L=1+.85*Math.abs(e),W=1/(1+.95*Math.abs(e)),sx=e>0?L:W,sz=e>0?W:L,k=S.R*(1+S.flat*.2)*(cutAt(a)&&r>.12?.12/r:1)*(1+.025*Math.sin(a*3+1)+.015*Math.sin(a*7)),c=Math.cos(a),s=Math.sin(a);
  const w=S.wob*r*r,x=c*r*k*sx,z=s*r*k*sz,y=up+w*(.09*Math.sin(a*2+S.t*11)+.05*Math.sin(a*3-S.t*17))+Math.abs(e)*r*r*.05*Math.cos(a*2)*(e>0?1:-1)+.02*r*r;
  if(S.b<.01)return o.set(x,y,z);
  const f=r*2.85,rb=.27-up*.8,br=1+.06*Math.sin(S.t*13+a*2)*S.wob;return o.set(lerp(x,Math.sin(f)*c*rb*br,S.b),lerp(y,.27-Math.cos(f)*rb*br+(r>.9?.05*(r-.9)*10:0),S.b),lerp(z,Math.sin(f)*s*rb*br,S.b))}
const rim=r=>r<.8?0:Math.sin((r-.8)/.2*Math.PI*.86)*.085;
function shape(){
  for(let L=0;L<2;L++)for(let r=0;r<=NR;r++)for(let a=0;a<NA;a++){const u=r/NR,th=a/NA*TAU,i=(L*cnt+r*NA+a)*3;at(u,th,L?0:.05+rim(u)+.006*n3(u*9*Math.cos(th),u*9*Math.sin(th)),o3);P[i]=o3.x;P[i+1]=o3.y;P[i+2]=o3.z}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();
  for(const q of S.tops)if(q.on){at(q.r,q.a,.055+q.h,o3);q.o.position.copy(o3);const k=1-S.b*.65;q.o.scale.setScalar(k*q.s);q.o.rotation.set(0,q.rot,0);if(S.b>.3)q.o.rotation.z=S.b*1.2}}
function paint(){const sc0=S.kind.s,bk=S.bake;for(let L=0;L<2;L++)for(let r=0;r<=NR;r++)for(let a=0;a<NA;a++){const u=r/NR,th=a/NA*TAU,x=u*Math.cos(th),y=u*Math.sin(th),i=(L*cnt+r*NA+a)*3,n=n3(x*3.3+4,y*3.3),nn=.5+.5*n3(x*7,y*7+3);
  let s=L?0:clamp((.79+.035*n-u)/.05)*clamp((S.sauce*1.5-.25-(.5+.5*n)*.85)*5+(S.sauce>.95?3:0));if(S.sauce<=0)s=0;
  for(let k=0;k<3;k++){let c=lerp(dough[k],brown[k],clamp(bk*(.45+.6*nn)*(u>.78?1:.6)))*(.93+.09*nn);if(bk>.5&&u>.8)c=lerp(c,burn[k],clamp((nn-.62)*3.2)*(bk-.4)*1.5);if(bk>1)c=lerp(c,burn[k],clamp(bk-1)*.85);C[i+k]=lerp(lin(c),lin(sc0[k]*(1.02-.16*nn)*(1-bk*.12)),s)}}
  g.attributes.color.needsUpdate=true}
function reset(k){S.kind=KIND[k];S.e=S.b=S.bake=S.flat=S.wob=0;S.cut=[];S.sauce=1;S.tops.forEach(q=>q.o.removeFromParent());S.tops=[];fly.forEach(f=>f.o.removeFromParent());fly.length=0;
  const L=[];for(const t in S.kind.top)for(let i=0;i<S.kind.top[t];i++)L.push(t);let sd=7+k*13;const R0=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};L.sort(()=>R0()-.5);
  L.forEach((t,i)=>{const o=mesh(I[t].g,I[t].m,root);S.tops.push({t,o,r:.12+.62*Math.sqrt((i+.5)/L.length),a:i*2.39996,rot:R0()*TAU,s:.95+R0()*.25,h:t==='nori'||t==='basil'?.02:0,on:true})});S.total=L.length;paint();shape()}
/* 飛んだ具 */
const fly=[];
const dirs=V();
function fling(n,dx=0,dz=0,sector,type){let k=0;const L=S.tops.filter(q=>q.on&&(!type||q.t===type)&&(sector==null||Math.floor(q.a%TAU/TAU*8)===sector)).sort(()=>Math.random()-.5);for(const q of L){if(k>=n)break;k++;q.on=false;q.o.getWorldPosition(o3);sc.add(q.o);q.o.position.copy(o3);q.o.scale.setScalar(q.s);fly.push({o:q.o,v:V(dx*rr(1,2.6)+rr(-1.6,1.6),rr(2.4,4.6),dz*rr(1,2.6)+rr(-1,1.4)),w:V(rr(-9,9),rr(-9,9),rr(-9,9)),l:4.5})}return k}
function flyStep(dt,scroll){for(let i=fly.length-1;i>=0;i--){const f=fly[i];f.l-=dt;f.v.y-=11*dt;f.o.position.addScaledVector(f.v,dt);f.o.rotation.x+=f.w.x*dt;f.o.rotation.z+=f.w.z*dt;if(f.o.position.y<.02&&f.v.y<0){f.o.position.y=.02;f.v.y*=-.32;f.v.x*=.55;f.v.z=f.v.z*.55-0;f.w.multiplyScalar(.4);if(Math.abs(f.v.y)<.4){f.v.set(0,0,0);f.w.set(0,0,0);f.o.rotation.set(0,f.o.rotation.y,0)}}if(f.o.position.y<.05)f.o.position.z-=scroll*dt;if(f.l<0){f.o.removeFromParent();fly.splice(i,1)}}}
const left=()=>{const o={};for(const t in S.kind.top)o[t]=0;S.tops.forEach(q=>q.on&&o[q.t]++);return o};
return{S,KIND,I,root,reset,shape,paint,fling,fly,flyStep,left,num:()=>S.tops.filter(q=>q.on).length,radii(){const e=S.e,L=1+.85*Math.abs(e),W=1/(1+.95*Math.abs(e)),R=S.R*(1+S.flat*.2)*(S.slim||1);return[lerp(R*(e>0?1:W),.26,S.b),lerp(R*(e>0?W:1),.26,S.b)]}}
})();
