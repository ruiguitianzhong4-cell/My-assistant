// 部屋・人・手・時計の見た目
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ez=t=>t*t*(3-2*t);
const W3=(()=>{
const cv=document.getElementById('cv'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const sc=new T.Scene();sc.background=new T.Color(0x07070c);sc.fog=new T.Fog(0x0a0a12,8,22);
const cam=new T.PerspectiveCamera(50,.5,.1,60);
const hemi=new T.HemisphereLight(0x7f8fc4,0x4a2f20,.75);sc.add(hemi);
const key=new T.SpotLight(0xffc48a,150,30,.62,.7,2);key.position.set(-3.6,6.4,4.2);key.target.position.set(.2,.8,-2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=4;key.shadow.camera.near=2;key.shadow.camera.far=22;sc.add(key,key.target);
const rim=new T.DirectionalLight(0x7f9dff,1.5);rim.position.set(3,6,-8);sc.add(rim);
const fill=new T.PointLight(0xff6a50,0,9,2);fill.position.set(.4,.4,.8);sc.add(fill);
/* 反射用の小さな環境 */
{const e=new T.Scene();e.background=new T.Color(0x11131c);const q=(c,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};q(new T.Color(5,3.4,2),-4,4,3,2.4,2.4);q(new T.Color(1.2,1.8,3.4),2,4,-5,3,4);q(new T.Color(.5,.4,.35),4,0,3,3,5);const p=new T.PMREMGenerator(R);sc.environment=p.fromScene(e,.03).texture;}
const env=.45;
const tex=(w,h,f,rx=1,ry=1,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const std=o=>new T.MeshStandardMaterial({envMapIntensity:env,...o});
const mesh=(g,m,p,cast=1,rec=1)=>{const o=new T.Mesh(g,m);o.castShadow=!!cast;o.receiveShadow=!!rec;if(p)p.add(o);return o};
/* 焼いた形を読む */
const dec=(s,A)=>new A(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const geo=m=>{const g=new T.BufferGeometry(),p=dec(m.p,Int16Array),P=new Float32Array(p.length),c=dec(m.c,Uint8Array),C=new Float32Array(c.length);for(let i=0;i<p.length;i++){P[i]=p[i]/32767*m.s;C[i]=(c[i]/255)**2}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(dec(m.m,Int8Array),3,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(dec(m.i,m.n<65536?Uint16Array:Uint32Array),1));return g};
const gHead=geo(MODELS.head),gLo=geo(MODELS.headLo),gHair=geo(MODELS.hair),gHand=geo(MODELS.hand);
{const w=dec(MODELS.hand.w,Uint8Array),n=w.length/3,I=new Uint8Array(n*4),Wt=new Float32Array(n*4);for(let i=0;i<n;i++){I[i*4]=w[i*3];I[i*4+1]=w[i*3+1];Wt[i*4]=w[i*3+2]/255;Wt[i*4+1]=1-w[i*3+2]/255}gHand.setAttribute('skinIndex',new T.BufferAttribute(I,4));gHand.setAttribute('skinWeight',new T.BufferAttribute(Wt,4))}
const mSkin=std({vertexColors:true,roughness:.58}),mHair=std({vertexColors:true,roughness:.5,side:2}),mArm=std({color:0xc89478,roughness:.6}),mLid=std({color:0xc98e74,roughness:.55}),mLash=std({color:0x140c0a,roughness:.8});
const eyeTex=ir=>tex(512,512,(g,w,h)=>{const y=a=>a/Math.PI*h;let s=g.createLinearGradient(0,0,0,h*.5);s.addColorStop(0,'#f4efe6');s.addColorStop(.55,'#efe2d6');s.addColorStop(1,'#d79a88');g.fillStyle=s;g.fillRect(0,0,w,h);
  g.strokeStyle='#b8322a';for(let i=0;i<54;i++){let X=Math.random()*w,Y=y(1.45);g.globalAlpha=.35+Math.random()*.4;g.lineWidth=.8+Math.random()*1.8;g.beginPath();g.moveTo(X,Y);const e=y(ir+.12+Math.random()*.5);while(Y>e){X+=(Math.random()-.5)*20;Y-=7;g.lineTo(X,Y)}g.stroke()}g.globalAlpha=1;
  g.fillStyle='#1c100b';g.fillRect(0,0,w,y(ir));for(let i=0;i<240;i++){g.strokeStyle=`hsl(${18+Math.random()*14} 50% ${14+Math.random()*20}%)`;g.lineWidth=1.5;const X=Math.random()*w;g.beginPath();g.moveTo(X,y(ir*.42));g.lineTo(X+(Math.random()-.5)*5,y(ir*.9));g.stroke()}g.fillStyle='#030203';g.fillRect(0,0,w,y(ir*.45))});
const mEye=std({map:eyeTex(.5),roughness:.12,envMapIntensity:1}),mEyeS=std({map:eyeTex(.27),roughness:.12,envMapIntensity:1});
const gEye=new T.SphereGeometry(.215,28,24).rotateX(Math.PI/2),gUp=new T.SphereGeometry(.232,28,12,0,6.2832,0,Math.PI/2),gDn=gUp.clone().rotateX(Math.PI),gLash=new T.TorusGeometry(.234,.0075,6,24,Math.PI).rotateX(Math.PI/2);
function Head(low){
  const g=new T.Group();mesh(low?gLo:gHead,mSkin,g,!low);mesh(gHair,mHair,g,!low);const E=[];
  for(const k of[-1,1]){const e=new T.Group();e.position.set(.315*k,.03,.665);const b=mesh(gEye,mEye,e,0),u=mesh(gUp,mLid,e,0),d=mesh(gDn,mLid,e,0);mesh(gLash,mLash,u,0,0);g.add(e);E.push({b,u,d})}
  const q=V(0,0,0);let open=0,look=V(0,0,1);
  return{g,E,open:0,wide:0,tgt:null,blink:2+Math.random()*4,set(dt){
    this.blink-=dt;let o=this.open;if(this.blink<0&&!this.wide){o*=clamp(Math.abs(this.blink+.09)/.09);if(this.blink<-.18)this.blink=2+Math.random()*5}
    open+=(o-open)*Math.min(1,dt*(this.wide?40:22));const m=this.wide>.5?mEyeS:mEye;
    for(const e of E){e.b.material=m;e.u.rotation.x=lerp(.2,-.62-.2*this.wide,open);e.d.rotation.x=lerp(.19,.5+.18*this.wide,open);
      if(this.tgt){q.copy(this.tgt);e.b.parent.worldToLocal(q).normalize();q.x=clamp(q.x,-.5,.5);q.y=clamp(q.y,-.42,.42);q.z=Math.max(q.z,.6);look.lerp(q,Math.min(1,dt*9));const w=e.b.position;e.b.rotation.set(-Math.atan2(look.y,look.z),Math.atan2(look.x,look.z),0)}}
  }}
}
/* 布団の布 */
const quilt=(a,b,rx,ry)=>tex(512,512,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle=b;g.lineWidth=5;for(let i=-4;i<9;i++){g.globalAlpha=.6;g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128+512,512);g.moveTo(i*128+512,0);g.lineTo(i*128,512);g.stroke()}g.globalAlpha=.5;g.fillStyle=b;for(let i=0;i<4;i++)for(let j=0;j<4;j++){for(let k=0;k<5;k++){const t=k*1.2566;g.beginPath();g.arc(i*128+Math.cos(t)*13,j*128+64+Math.sin(t)*13,9,0,7);g.fill()}}g.globalAlpha=.05;for(let i=0;i<9000;i++){g.fillStyle=i&1?'#000':'#fff';g.fillRect(Math.random()*w,Math.random()*h,2,2)}},rx,ry);
const mFuton=std({map:quilt('#5d6f96','#d7d3c4',2.2,2.2),roughness:.95,side:2}),mSheet=std({color:0xb9b2a4,roughness:.95}),mPil=std({color:0xd4cdc0,roughness:.92});
const mSleeve=std({map:tex(64,64,(g)=>{g.fillStyle='#8fa3bd';g.fillRect(0,0,64,64);g.fillStyle='#e8e2d4';g.fillRect(0,0,22,64);g.fillStyle='#54688a';g.fillRect(40,0,5,64)},7,1),roughness:.9,side:2});
const room=new T.Group(),mad=new T.Group();sc.add(room,mad);
/* 畳と壁 */
const mTat=std({map:tex(512,512,(g,w,h)=>{g.fillStyle='#8f8455';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=3){g.fillStyle=`hsl(${46+Math.random()*10} 27% ${32+Math.random()*15}%)`;g.fillRect(0,y,w,2)}for(let i=0;i<2500;i++){g.fillStyle='#0002';g.fillRect(Math.random()*w,Math.random()*h,14,1)}g.fillStyle='#1d2b24';g.fillRect(0,0,26,h);g.fillStyle='#4d6048';for(let y=0;y<h;y+=32)g.fillRect(9,y,8,16)},2.6,2),roughness:.8});
const fl=mesh(new T.PlaneGeometry(16,20),mTat,sc,0);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-3);
const mWall=std({map:tex(256,256,(g,w,h)=>{g.fillStyle='#a39a84';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=Math.random()<.5?'#0000000c':'#ffffff0c';g.fillRect(Math.random()*w,Math.random()*h,3,3)}},4,3),roughness:1});
const wl=mesh(new T.PlaneGeometry(18,12),mWall,room,0);wl.position.set(0,6,-10);
const wood=std({color:0x3b2417,roughness:.6});const box=(w,h,d,m,x,y,z,p=room)=>{const o=mesh(new T.BoxGeometry(w,h,d),m,p);o.position.set(x,y,z);return o};
box(18,.3,.2,wood,0,.15,-9.9);box(18,.25,.25,wood,0,7.9,-9.9);
/* 窓とカーテン */
const mGl=new T.MeshBasicMaterial({color:0x9db8ff});const gl=mesh(new T.PlaneGeometry(4,3.4),mGl,room,0,0);gl.position.set(-1.1,5.4,-9.93);
for(const x of[-3.2,-1.1,1.0])box(.14,3.6,.16,wood,x,5.4,-9.85);for(const y of[3.65,5.4,7.15])box(4.3,.13,.16,wood,-1.1,y,-9.85);
const mCur=std({color:0x5b6a86,emissive:0x35518c,emissiveIntensity:.55,roughness:1,side:2});
for(const[x0,w]of[[-3.7,2.05],[-.75,2.1]]){const g=new T.PlaneGeometry(w,4.3,60,6),p=g.attributes.position;for(let i=0;i<p.count;i++){p.setZ(i,Math.sin(p.getX(i)*17+x0)*.09*(1.15-p.getY(i)*.12))}g.computeVertexNormals();const c=mesh(g,mCur,room,0);c.position.set(x0+w/2,5.3,-9.6)}
box(5,.09,.09,wood,-1.1,7.5,-9.55);
/* 光の筋 */
const mRay=new T.MeshBasicMaterial({map:tex(64,256,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#fff9');a.addColorStop(1,'#fff0');g.fillStyle=a;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';const b=g.createLinearGradient(0,0,w,0);b.addColorStop(0,'#0000');b.addColorStop(.5,'#000');b.addColorStop(1,'#0000');g.fillStyle=b;g.fillRect(0,0,w,h)}),transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false,side:2,color:0x9fb8ff,fog:false});
for(const r of[0,.12]){const q=mesh(new T.PlaneGeometry(1.3,9),mRay,room,0,0);q.position.set(-1.0+r*2,3.5,-6.6);q.rotation.set(-.85,0,.12+r)}
/* 日めくり：実は日曜 */
const cal=mesh(new T.PlaneGeometry(1.15,1.6),std({map:tex(256,356,(g)=>{g.fillStyle='#efe6d4';g.fillRect(0,0,256,356);g.fillStyle='#b3211c';g.fillRect(0,0,256,44);g.textAlign='center';g.font='bold 170px serif';g.fillText('7',128,215);g.font='bold 50px M,serif';g.fillText('日曜日',128,310)}),roughness:1}),room,0);cal.position.set(2.05,4.9,-9.9);
/* 棚 */
box(2.4,1.5,1,wood,3.4,.75,-9.2);for(let i=0;i<6;i++)box(.17,.5+.1*(i%3),.6,std({color:[0x7a3b32,0x36506b,0x8c7a4d,0x46543a,0x6b4a60,0x9a8f7c][i],roughness:.8}),2.6+i*.2,1.8,-9.1);
/* 布団 */
const bed=new T.Group();sc.add(bed);
const sheet=box(5.6,.34,8.2,mSheet,1.0,.17,-6.1,bed);
const n2=(x,y)=>Math.sin(x*2.1+y*1.3)*.5+Math.sin(x*4.7-y*3.1+1)*.27+Math.sin(x*9.3+y*7.7)*.12+Math.sin(y*12-x*5)*.08;
{const g=new T.PlaneGeometry(6.6,8,110,130),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),v=(4-y)/8;const cx=lerp(.15,.7,v),b=Math.exp(-((x-cx)**2)/1.5);let h=.42+1.2*b*(1-.35*v)+.32*Math.exp(-((x-cx-.7)**2)/.5-((v-.55)**2)/.02)+.1*n2(x*1.2,y*1.2)*(.6+b);const e=Math.min(1,(3.3-Math.abs(x))/.5,(4-Math.abs(y))/.42);h*=Math.sqrt(clamp(1-(1-e)**2));p.setXYZ(i,x+.05*n2(y,x),h+.03,-y)}
g.computeVertexNormals();const f=mesh(g,mFuton,bed);f.position.set(1.15,.2,-7.05);bed.futon=f}
{const g=new T.SphereGeometry(1,64,40),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=v=>Math.sign(v)*Math.abs(v)**.62;let X=q(x)*1.75,Y=q(y)*.4,Z=q(z)*.95;if(y>0)Y-=.2*Math.exp(-(X*X)/.8-Z*Z/.5);Y+=.03*n2(X*3,Z*3);p.setXYZ(i,X,Y,Z)}g.computeVertexNormals();const o=mesh(g,mPil,bed);o.position.set(-.15,.55,-2.75);o.rotation.y=.06}
/* 5回目の朝：全部ふとん */
const mMad=std({map:quilt('#9a3d4c','#e8c9b4',3,3),roughness:.95,side:2});const madHeads=[];
{const pl=(w,h,f)=>{const g=new T.PlaneGeometry(w,h,90,90),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.55*Math.abs(Math.sin(x*.95)*Math.sin(y*.95+.8))+.12*n2(x*1.4,y*1.4))}g.computeVertexNormals();const m=mesh(g,mMad,mad,0);f(m);return m};
pl(16,12,m=>m.position.set(0,5,-8.3));pl(16,14,m=>{m.position.set(0,7.2,-3);m.rotation.x=Math.PI/2});pl(14,10,m=>{m.position.set(-3.9,4,-4);m.rotation.y=Math.PI/2});pl(14,10,m=>{m.position.set(3.9,4,-4);m.rotation.y=-Math.PI/2});
for(const[x,y,z,r]of[[-1.75,3.5,-7.1,.3],[.25,4.5,-7.3,-.15],[2.0,3.4,-7,1.2],[-1.05,6.0,-6.9,-.7],[1.35,6.2,-6.6,2.7],[-2.6,5.1,-5.6,1.5],[2.65,5.1,-5.5,-1.4],[.1,6.4,-4.3,3.1]]){const h=Head(true);h.g.position.set(x,y,z);h.g.scale.setScalar(.8);h.roll=r;h.r=r;mad.add(h.g);madHeads.push(h)}}
mad.visible=false;
/* 主役の頭 */
const me=Head(false);sc.add(me.g);
/* 起き上がる胴 */
const bust=new T.Group();{const g=new T.SphereGeometry(1,40,30),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*1.55*(1-.12*y),y*1.5,z*.75)}g.computeVertexNormals();const m=mSleeve.clone();m.map=mSleeve.map.clone();m.map.repeat.set(16,1);mesh(g,m,bust).position.y=-2.75;const c=mesh(new T.TorusGeometry(.52,.13,10,30),m,bust);c.rotation.x=Math.PI/2-.25;c.position.set(0,-1.45,-.3)}me.g.add(bust);bust.visible=false;
/* 時計 */
const red=new T.MeshPhysicalMaterial({color:0xa81410,roughness:.28,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.9}),brass=std({color:0xd9a24e,metalness:1,roughness:.24,envMapIntensity:1.3}),steel=std({color:0xb9b4ac,metalness:1,roughness:.3,envMapIntensity:1.2});
const dial=std({map:tex(256,256,(g)=>{g.fillStyle='#f0e7d2';g.fillRect(0,0,256,256);g.translate(128,128);g.fillStyle='#1b1512';g.textAlign='center';g.textBaseline='middle';g.font='bold 27px serif';for(let i=1;i<13;i++){const a=i*Math.PI/6;g.fillText(i,Math.sin(a)*92,-Math.cos(a)*92)}for(let i=0;i<60;i++){g.save();g.rotate(i*Math.PI/30);g.fillRect(-1,-122,2,i%5?6:11);g.restore()}const h=(a,l,w)=>{g.save();g.rotate(a);g.fillRect(-w/2,-l,w,l+12);g.restore()};h(7.166*Math.PI/6,52,9);h(Math.PI/3,82,6);g.beginPath();g.arc(0,0,8,0,7);g.fill()}),roughness:.35});
function Clock(){const g=new T.Group(),b=new T.Group();g.add(b);g.scale.setScalar(.6);const put=(geo,m,x,y,z,rx=0,ry=0,rz=0,p=b)=>{const o=mesh(geo,m,p);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
  const H=Math.PI/2;put(new T.CylinderGeometry(.6,.6,.46,48),red,0,.8,0,H);put(new T.TorusGeometry(.59,.05,12,48),brass,0,.8,-.23);put(new T.TorusGeometry(.585,.045,12,48),red,0,.8,.23);
  put(new T.CircleGeometry(.56,40),dial,0,.8,-.236,0,Math.PI);put(new T.CylinderGeometry(.5,.54,.05,40),red,0,.8,.25,H);
  put(new T.CylinderGeometry(.13,.15,.05,24),brass,0,.84,.28,H);put(new T.CylinderGeometry(.05,.05,.2,14),brass,0,.84,.36,H);for(const k of[-1,1]){const w=put(new T.TorusGeometry(.1,.032,10,22),brass,.12*k,.84+.05*k,.47);w.scale.set(1.25,.8,1);w.rotation.z=.4}put(new T.CylinderGeometry(.045,.045,.09,14),steel,-.24,1.08,.3,H);put(new T.CylinderGeometry(.06,.06,.07,14),steel,.26,1.06,.3,H);
  for(let i=0;i<5;i++)put(new T.BoxGeometry(.3,.016,.01),std({color:0x2a0706}),0,.64-i*.0-.0+.0*i,.278).position.y=.56-i*.045+.0;
  for(const k of[-1,1]){put(new T.SphereGeometry(.3,30,14,0,6.2832,0,H),brass,.33*k,1.41,0,0,0,-.42*k);put(new T.CylinderGeometry(.03,.03,.24,10),steel,.3*k,1.36,0,0,0,-.42*k);put(new T.SphereGeometry(.045,12,10),steel,.45*k,1.7,0);put(new T.ConeGeometry(.075,.42,14),brass,.36*k,.2,0,Math.PI,0,.42*k)}
  const hm=new T.Group();hm.position.set(0,1.4,0);b.add(hm);put(new T.CylinderGeometry(.018,.018,.34,8),steel,0,.16,0,0,0,0,hm);put(new T.SphereGeometry(.075,16,12),steel,0,.33,0,0,0,0,hm);
  put(new T.TorusGeometry(.27,.028,10,30,Math.PI),steel,0,1.66,0);
  return{g,b,hm}}
const clock=Clock();sc.add(clock.g);
const olds=[];function setOld(n){const P=[[-1.3,-1.35,.5],[1.32,-1.25,-.45],[-1.3,-.55,.6],[1.36,-.4,-.6],[-1.75,-1.9,.4],[1.85,-1.8,-.4],[-1.3,.3,.7],[1.32,.45,-.7]];n=Math.min(n,P.length);while(olds.length<n){const c=Clock(),q=P[olds.length];c.g.position.set(q[0],0,q[1]);c.g.rotation.y=Math.PI+q[2]*.6;c.b.rotation.z=(olds.length%2?1:-1)*.07;c.b.scale.set(1.08,.8,1.08);sc.add(c.g);olds.push(c)}olds.forEach((c,i)=>c.g.visible=i<n)}
/* 腕つきの手 */
const FG=MODELS.fingers,_x=V(),_y=V(),_z=V(),_m=new T.Matrix4(),NS=30,NR=12;
function Tube(m){const g=new T.BufferGeometry(),n=(NS+1)*(NR+1),P=new T.BufferAttribute(new Float32Array(n*3),3),N=new T.BufferAttribute(new Float32Array(n*3),3),U=new Float32Array(n*2),I=[];for(let i=0;i<=NS;i++)for(let j=0;j<=NR;j++){const k=i*(NR+1)+j;U[k*2]=j/NR;U[k*2+1]=i/NS;if(i<NS&&j<NR)I.push(k,k+NR+1,k+1,k+1,k+NR+1,k+NR+2)}g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(I);const o=mesh(g,m,sc);o.frustumCulled=false;return{o,P,N}}
function Hand(S,out,scale=.95){
  const g=new T.Group(),m=new T.SkinnedMesh(gHand,mSkin);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const root=new T.Bone(),bs=[root],J=[];
  FG.forEach((f,i)=>{let par=root,pp=[0,0,0];J[i]=[];for(let k=0;k<3;k++){const b=new T.Bone();b.position.set(f[k][0]-pp[0],f[k][1]-pp[1],f[k][2]-pp[2]);par.add(b);pp=f[k];par=b;bs.push(b);J[i].push(b)}});
  m.add(root);m.updateMatrixWorld(true);m.bind(new T.Skeleton(bs));g.add(m);g.scale.setScalar(scale);sc.add(g);
  const arm=Tube(mSkin.clone()),slv=Tube(mSleeve);arm.o.material.vertexColors=false;arm.o.material.color.set(0xc4907a);
  const c0=V(),c1=V(),c2=V(),pt=V(),tn=V(),up=V(),sd=V(),pv=V();
  return{g,S,out,curl:.3,spread:.1,tip:V(...S.toArray()),dir:V(0,-1,.2).normalize(),show(v){g.visible=arm.o.visible=slv.o.visible=v},
   pose(t){J.forEach((j,i)=>j.forEach((b,k)=>{const w=Math.sin(t*2.3+i*1.7+S.x)*.05;if(!i){b.rotation.set(-this.curl*.35-w,this.curl*(k?.5:.15),-this.curl*.12)}else b.rotation.set(-(this.curl*[.55,1,.75][k]*(1+.12*(i-2)))-w,0,k?0:(2.5-i)*this.spread)}))},
   place(){ // tip:中指の先 dir:指の向き
     _y.copy(this.dir).normalize();_z.set(0,1,.001).addScaledVector(_y,-_y.y);if(_z.lengthSq()<.01)_z.set(0,0,1);if(this.dir.y<-.75)_z.set(0,.0,1).addScaledVector(_y,-_y.z);_z.normalize();_x.crossVectors(_y,_z);_m.makeBasis(_x,_y,_z);g.quaternion.setFromRotationMatrix(_m);
     g.position.copy(this.tip).addScaledVector(_y,-1.75*scale);
     c2.copy(g.position).addScaledVector(_y,-1.9);const d=S.distanceTo(g.position);c1.copy(S).addScaledVector(out,Math.min(3.2,d*.55));c0.copy(g.position).addScaledVector(_y,-.55*scale);
     pv.set(0,0,0);for(let i=0;i<=NS;i++){const t=i/NS,u=1-t;pt.set(0,0,0).addScaledVector(S,u*u*u).addScaledVector(c1,3*u*u*t).addScaledVector(c2,3*u*t*t).addScaledVector(c0,t*t*t);tn.set(0,0,0).addScaledVector(c1,3*u*u-6*u*t).addScaledVector(S,-3*u*u).addScaledVector(c2,6*u*t-3*t*t).addScaledVector(c0,3*t*t).normalize();
       if(!i)up.set(.3,.2,1);up.addScaledVector(tn,-up.dot(tn)).normalize();sd.crossVectors(tn,up);
       const ra=lerp(.44,.262,t*t)*scale,s=t/.66,rs=s>1?0.001:(lerp(.6,.42,s)+.035*Math.sin(t*47)+.02*Math.sin(t*91)+(s>.93?.05:0))*scale;
       for(let j=0;j<=NR;j++){const a=j/NR*6.2832,cx=Math.cos(a),cy=Math.sin(a),k=i*(NR+1)+j,nx=sd.x*cx+up.x*cy,ny=sd.y*cx+up.y*cy,nz=sd.z*cx+up.z*cy;arm.P.setXYZ(k,pt.x+nx*ra,pt.y+ny*ra,pt.z+nz*ra);arm.N.setXYZ(k,nx,ny,nz);if(s<=1.001||i==0){slv.P.setXYZ(k,pt.x+nx*rs,pt.y+ny*rs,pt.z+nz*rs);pv.copy(pt)}else slv.P.setXYZ(k,pv.x,pv.y,pv.z);slv.N.setXYZ(k,nx,ny,nz)}}
     arm.P.needsUpdate=arm.N.needsUpdate=slv.P.needsUpdate=slv.N.needsUpdate=true}
  }}
const hands=[Hand(V(1.5,.7,-3.9),V(.35,1,.1)),Hand(V(.2,1.1,-5.2),V(-.5,1,.1)),Hand(V(3.6,.2,2.2),V(-.1,1,-.2)),Hand(V(-3.6,4.6,-4),V(1,.4,.2)),Hand(V(1.4,7.1,-4.2),V(-.1,-.8,.6))];
hands.forEach(h=>h.show(false));
/* 長い首 */
const neckT=Tube(std({vertexColors:false,color:0xc4907a,roughness:.6})),nA=V(1.25,.75,-3.7),nB=V(),nC=V(),nD=V(),nP=V(),nT=V(),nU=V(),nS=V();
function neck(on){neckT.o.visible=on;if(!on)return;me.g.updateMatrixWorld();nD.set(0,-1.75,-.42).applyMatrix4(me.g.matrixWorld);nC.copy(nD).add(nB.set(.15,-.55,-1.3));nB.set(1.2,2.9,-3.6);
  for(let i=0;i<=NS;i++){const t=i/NS,u=1-t;nP.set(0,0,0).addScaledVector(nA,u*u*u).addScaledVector(nB,3*u*u*t).addScaledVector(nC,3*u*t*t).addScaledVector(nD,t*t*t);nT.set(0,0,0).addScaledVector(nA,-3*u*u).addScaledVector(nB,3*u*u-6*u*t).addScaledVector(nC,6*u*t-3*t*t).addScaledVector(nD,3*t*t).normalize();if(!i)nU.set(.3,.2,1);nU.addScaledVector(nT,-nU.dot(nT)).normalize();nS.crossVectors(nT,nU);
    const r=.44+.018*Math.sin(t*60);for(let j=0;j<=NR;j++){const a=j/NR*6.2832,k=i*(NR+1)+j,x=nS.x*Math.cos(a)+nU.x*Math.sin(a),y=nS.y*Math.cos(a)+nU.y*Math.sin(a),z=nS.z*Math.cos(a)+nU.z*Math.sin(a);neckT.P.setXYZ(k,nP.x+x*r,nP.y+y*r,nP.z+z*r);neckT.N.setXYZ(k,x,y,z)}}neckT.P.needsUpdate=neckT.N.needsUpdate=true}
neck(false);
/* 落ちてくる場所のしるし */
const blur=f=>tex(256,512,(g,w,h)=>{g.filter='blur(7px)';g.fillStyle=g.strokeStyle='#fff';g.lineCap='round';f(g,w,h)});
const tHand=blur(g=>{g.beginPath();g.ellipse(128,190,62,92,0,0,7);g.fill();g.lineWidth=74;g.beginPath();g.moveTo(128,60);g.lineTo(128,150);g.stroke();g.lineWidth=31;for(const[a,b,c,d]of[[82,240,58,400],[112,250,106,440],[145,250,152,425],[174,235,196,368]]){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()}g.lineWidth=38;g.beginPath();g.moveTo(180,150);g.lineTo(226,250);g.stroke()}),
 tBand=blur((g,w,h)=>{g.fillRect(24,-20,w-48,h+40)}),tBall=blur((g,w,h)=>{g.beginPath();g.ellipse(w/2,h/2,w*.42,h*.42,0,0,7);g.fill()});
const marks=[];for(let i=0;i<8;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x200006,fog:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.y=.012+i*.001;m.visible=false;sc.add(m);marks.push(m)}
const TX={slap:tHand,sweep:tBand,head:tBall};for(const k in TX)TX[k].wrapS=TX[k].wrapT=T.ClampToEdgeWrapping;
/* ほこり */
const dustG=new T.BufferGeometry(),dN=70,dP=new Float32Array(dN*3).fill(-9),dV=[];dustG.setAttribute('position',new T.BufferAttribute(dP,3));const dust=new T.Points(dustG,new T.PointsMaterial({size:.09,map:tex(32,32,(g)=>{const a=g.createRadialGradient(16,16,0,16,16,16);a.addColorStop(0,'#fffc');a.addColorStop(1,'#fff0');g.fillStyle=a;g.fillRect(0,0,32,32)}),transparent:true,opacity:.5,depthWrite:false,color:0xd8c8a8}));dust.frustumCulled=false;sc.add(dust);let dI=0;
for(let i=0;i<dN;i++)dV.push(V(0,0,0));
const puff=(x,z,n=16,w=.5)=>{for(let i=0;i<n;i++){const k=dI++%dN,a=Math.random()*6.28;dP[k*3]=x+Math.cos(a)*w;dP[k*3+1]=.06;dP[k*3+2]=z+Math.sin(a)*w*1.4;dV[k].set(Math.cos(a)*1.6,.8+Math.random()*1.6,Math.sin(a)*1.6)}};
const dustStep=dt=>{for(let k=0;k<dN;k++){if(dP[k*3+1]<0)continue;const v=dV[k];v.multiplyScalar(1-2.6*dt);v.y-=1.1*dt;dP[k*3]+=v.x*dt;dP[k*3+1]+=v.y*dt;dP[k*3+2]+=v.z*dt;if(dP[k*3+1]<.01)dP[k*3+1]=-9}dustG.attributes.position.needsUpdate=true};
let pr=Math.min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.75?52:44;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
function mood(m){const k=[
 {h:.75,hc:0x7f8fc4,k:150,kc:0xffc48a,r:1.5,rc:0x7f9dff,g:0x9db8ff,f:0,e:1.12},
 {h:.6,hc:0x7fa89a,k:125,kc:0xe6d79a,r:1.5,rc:0x7fd0b0,g:0x9fd8b8,f:0,e:1.05},
 {h:.62,hc:0xc47f8c,k:150,kc:0xffa080,r:1.9,rc:0xff5a6e,g:0xff8080,f:2.2,e:1.12},
 {h:2,hc:0xdfe8ff,k:170,kc:0xfff0dc,r:3,rc:0xfff2d8,g:0xffffff,f:0,e:1.2}][m];
 hemi.intensity=k.h;hemi.color.set(k.hc);key.userData.i=key.intensity=k.k;key.color.set(k.kc);rim.intensity=k.r;rim.color.set(k.rc);mGl.color.set(k.g);mRay.color.set(k.g);mCur.emissive.set(k.g).multiplyScalar(.3);fill.intensity=k.f;R.toneMappingExposure=k.e;mad.visible=m===2;room.visible=m!==2;sc.fog.color.set(m===2?0x2a0a12:m===3?0x8d97a8:0x0a0a12);sc.fog.near=m===3?14:8}
return{neck,marks,TX,puff,dustStep,olds,R,sc,cam,cal,me,bust,clock,hands,madHeads,bed,key,fill,setOld,mood,draw(){R.render(sc,cam)},slower(){if(pr>1){pr=Math.max(1,pr-.4);size()}}}
})();
