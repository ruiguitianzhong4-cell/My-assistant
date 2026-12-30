// 画面・光・人（顔と手）。形は models.js（tools/bake.js で作る）
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ez=t=>t*t*(3-2*t);
const AC=(()=>{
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
const gHead=geo(MODELS.head),gLo=geo(MODELS.headLo),gHair=geo(MODELS.hair),gOpen=geo(MODELS.headOpen),gHand=geo(MODELS.hand);
{const w=dec(MODELS.hand.w,Uint8Array),n=w.length/3,I=new Uint8Array(n*4),Wt=new Float32Array(n*4);for(let i=0;i<n;i++){I[i*4]=w[i*3];I[i*4+1]=w[i*3+1];Wt[i*4]=w[i*3+2]/255;Wt[i*4+1]=1-w[i*3+2]/255}gHand.setAttribute('skinIndex',new T.BufferAttribute(I,4));gHand.setAttribute('skinWeight',new T.BufferAttribute(Wt,4))}
// 遠くの客用に、髪の束を3分の1に減らす（1束=210）
const gHairLo=gHair.clone();gHairLo.setIndex(Array.from(gHair.index.array).filter((_,i)=>Math.floor(i/210)%3===0));
const mSkin=std({vertexColors:true,roughness:.58}),mHair=std({vertexColors:true,roughness:.5,side:2}),mArm=std({color:0xc89478,roughness:.6}),mLid=std({color:0xc98e74,roughness:.55}),mLash=std({color:0x140c0a,roughness:.8});
const eyeTex=ir=>tex(512,512,(g,w,h)=>{const y=a=>a/Math.PI*h;let s=g.createLinearGradient(0,0,0,h*.5);s.addColorStop(0,'#f4efe6');s.addColorStop(.55,'#efe2d6');s.addColorStop(1,'#d79a88');g.fillStyle=s;g.fillRect(0,0,w,h);
  g.strokeStyle='#b8322a';for(let i=0;i<54;i++){let X=Math.random()*w,Y=y(1.45);g.globalAlpha=.35+Math.random()*.4;g.lineWidth=.8+Math.random()*1.8;g.beginPath();g.moveTo(X,Y);const e=y(ir+.12+Math.random()*.5);while(Y>e){X+=(Math.random()-.5)*20;Y-=7;g.lineTo(X,Y)}g.stroke()}g.globalAlpha=1;
  g.fillStyle='#1c100b';g.fillRect(0,0,w,y(ir));for(let i=0;i<240;i++){g.strokeStyle=`hsl(${18+Math.random()*14} 50% ${14+Math.random()*20}%)`;g.lineWidth=1.5;const X=Math.random()*w;g.beginPath();g.moveTo(X,y(ir*.42));g.lineTo(X+(Math.random()-.5)*5,y(ir*.9));g.stroke()}g.fillStyle='#030203';g.fillRect(0,0,w,y(ir*.45))});
const mEye=std({map:eyeTex(.5),roughness:.12,envMapIntensity:1}),mEyeS=std({map:eyeTex(.27),roughness:.12,envMapIntensity:1});
const gEye=new T.SphereGeometry(.215,28,24).rotateX(Math.PI/2),gUp=new T.SphereGeometry(.232,28,12,0,6.2832,0,Math.PI/2),gDn=gUp.clone().rotateX(Math.PI),gLash=new T.TorusGeometry(.234,.0075,6,24,Math.PI).rotateX(Math.PI/2);
const gTooth=new T.BoxGeometry(.05,.075,.03),mTooth=std({color:0xe9dfc4,roughness:.35}),gTongue=new T.SphereGeometry(.17,18,12).scale(1,.35,1.3),mTongue=std({color:0xa8433f,roughness:.4});
function Head(low){
  const g=new T.Group(),face=mesh(low?gLo:gHead,mSkin,g,!low);mesh(low?gHairLo:gHair,mHair,g,!low);const E=[],teeth=new T.Group();
  if(!low){for(let i=-4;i<=4;i++)for(const u of[0,1]){const a=i*.21,o=mesh(gTooth,mTooth,teeth,0,0);o.position.set(Math.sin(a)*.21,u?-.665:-1.06,.62+Math.cos(a)*.15);o.rotation.y=a}const tg=mesh(gTongue,mTongue,teeth,0,0);tg.position.set(0,-1.07,.6);teeth.visible=false;g.add(teeth)}
  for(const k of[-1,1]){const e=new T.Group();e.position.set(.315*k,.03,.665);const b=mesh(gEye,mEye,e,0),u=mesh(gUp,mLid,e,0),d=mesh(gDn,mLid,e,0);mesh(gLash,mLash,u,0,0);g.add(e);E.push({b,u,d})}
  const q=V(0,0,0);let open=0,look=V(0,0,1);
  return{g,E,teeth,mouth(o){face.geometry=o?gOpen:low?gLo:gHead;teeth.visible=!!o},open:0,wide:0,tgt:null,blink:2+Math.random()*4,set(dt){
    this.blink-=dt;let o=this.open;if(this.blink<0&&!this.wide){o*=clamp(Math.abs(this.blink+.09)/.09);if(this.blink<-.18)this.blink=2+Math.random()*5}
    open+=(o-open)*Math.min(1,dt*(this.wide?40:22));const m=this.wide>.5?mEyeS:mEye;
    for(const e of E){e.b.material=m;e.u.rotation.x=lerp(.2,-.62-.2*this.wide,open);e.d.rotation.x=lerp(.19,.5+.18*this.wide,open);
      if(this.tgt){q.copy(this.tgt);e.b.parent.worldToLocal(q).normalize();q.x=clamp(q.x,-.5,.5);q.y=clamp(q.y,-.42,.42);q.z=Math.max(q.z,.6);look.lerp(q,Math.min(1,dt*9));const w=e.b.position;e.b.rotation.set(-Math.atan2(look.y,look.z),Math.atan2(look.x,look.z),0)}}
  }}
}
const mWhite=std({map:tex(64,64,g=>{g.fillStyle='#f3efe6';g.fillRect(0,0,64,64);g.fillStyle='#0000000a';for(let i=0;i<64;i+=4)g.fillRect(0,i,64,1)},3,3),roughness:.9,side:2});
/* 腕つきの手 */
const FG=MODELS.fingers,_x=V(),_y=V(),_z=V(),_m=new T.Matrix4(),NS=30,NR=12;
function Tube(m){const g=new T.BufferGeometry(),n=(NS+1)*(NR+1),P=new T.BufferAttribute(new Float32Array(n*3),3),N=new T.BufferAttribute(new Float32Array(n*3),3),U=new Float32Array(n*2),I=[];for(let i=0;i<=NS;i++)for(let j=0;j<=NR;j++){const k=i*(NR+1)+j;U[k*2]=j/NR;U[k*2+1]=i/NS;if(i<NS&&j<NR)I.push(k,k+NR+1,k+1,k+1,k+NR+1,k+NR+2)}g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(I);const o=mesh(g,m,sc);o.frustumCulled=false;return{o,P,N}}
function Hand(S,out,scale=.95){
  const g=new T.Group(),m=new T.SkinnedMesh(gHand,mSkin);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const root=new T.Bone(),bs=[root],J=[];
  FG.forEach((f,i)=>{let par=root,pp=[0,0,0];J[i]=[];for(let k=0;k<3;k++){const b=new T.Bone();b.position.set(f[k][0]-pp[0],f[k][1]-pp[1],f[k][2]-pp[2]);par.add(b);pp=f[k];par=b;bs.push(b);J[i].push(b)}});
  m.add(root);m.updateMatrixWorld(true);m.bind(new T.Skeleton(bs));g.add(m);g.scale.setScalar(scale);sc.add(g);
  const arm=Tube(mSkin.clone()),slv=Tube(mWhite);arm.o.material.vertexColors=false;arm.o.material.color.set(0xc4907a);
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
let pr=Math.min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.75?56:46;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
return{R,sc,cam,hemi,key,rim,fill,tex,std,mesh,Head,Hand,Tube,mSkin,mWhite,geo,draw(){R.render(sc,cam)},slower(){if(pr>1){pr=Math.max(1,pr-.4);size()}}}
})();
