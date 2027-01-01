import * as T from 'three';
export const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=k=>1-(1-cl(k))**3,io=k=>{k=cl(k);return k*k*(3-2*k)},back=k=>{k=cl(k)-1;return 1+2.7*k*k*k+1.7*k*k};
export const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const texC={};
export function tex(n,w,h,draw){if(texC[n])return texC[n];const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.minFilter=T.LinearMipmapLinearFilter;t.colorSpace=T.SRGBColorSpace;return texC[n]=t}
// 8×8のむらが入った、単色のドット模様
export const noise=(amt=.07)=>tex('n'+amt,8,8,(g)=>{const r=rng(5);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=Math.round(255*(1-amt*2*r()));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,1,1)}});
const matC={};export const mat=(col,o={})=>{const k=col+JSON.stringify(o);return matC[k]=matC[k]||new T.MeshStandardMaterial({color:col,map:noise(o.n??.07),roughness:o.r??.85,metalness:0,emissive:o.e||0,emissiveIntensity:o.ei||1,transparent:!!o.o,opacity:o.o||1})};
export const glow=(col,o={})=>new T.MeshBasicMaterial({color:col,toneMapped:false,...o});
export function box(w,h,d,col,x=0,y=0,z=0,o){const m=new T.Mesh(new T.BoxGeometry(w,h,d),col.isMaterial?col:mat(col,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
export const grp=(x=0,y=0,z=0,...c)=>{const g=new T.Group();g.position.set(x,y,z);if(c.length)g.add(...c);return g};
// ---- 顔（24×24のドット絵） ----
const D='#2a1a22',FACES={
 normal(p){eye(p,5,9);eye(p,16,9);p(D,9,18,6,1)},
 happy(p){for(const x of[4,15]){p(D,x+1,9,3,1);p(D,x,10,1,2);p(D,x+4,10,1,2)}p(D,7,16,10,1);p('#7a2030',8,17,8,3);p('#fff',8,17,8,1);p('#ff9a8a',2,15,3,2);p('#ff9a8a',19,15,3,2)},
 tired(p){for(const x of[4,15]){p('#fff',x,10,5,3);p(D,x,9,5,2);p(D,x+2,11,2,2);p('#8a6a80',x,14,5,1);p('#a88094',x+1,15,3,1)}p(D,8,19,2,1);p(D,10,18,4,1);p(D,14,19,2,1);p(D,3,6,4,1);p(D,7,5,2,1);p(D,17,6,4,1);p(D,15,5,2,1)},
 shock(p){for(const x of[3,15]){p(D,x-1,6,8,8);p('#fff',x,7,6,6);p(D,x+2,9,2,2)}p(D,8,16,8,7);p('#7a2030',9,17,6,5);p('#e06070',10,20,4,2)},
 pain(p){p(D,4,8,2,1);p(D,6,9,2,1);p(D,7,10,2,1);p(D,6,11,2,1);p(D,4,12,2,1);p(D,18,8,2,1);p(D,16,9,2,1);p(D,15,10,2,1);p(D,16,11,2,1);p(D,18,12,2,1);p(D,6,15,12,7);p('#fff',7,16,10,1);p('#7a2030',7,17,10,4);p('#e06070',9,19,6,2);p('#7ad0ff',2,13,2,5);p('#7ad0ff',20,13,2,5)},
 squish(p){for(const x of[3,16]){p('#fff',x,10,5,4);p(D,x,9,5,1);p(D,x+(x<9?3:0),11,2,2)}p(D,8,16,8,1);p('#ff9a8a',1,14,6,5);p('#ff9a8a',17,14,6,5);p(D,9,17,1,4);p(D,14,17,1,4);p('#c05060',10,17,4,4);p(D,9,21,6,1)},
 awe(p){for(const x of[3,14]){p(D,x,6,7,8);p('#4a2a10',x+1,7,5,6);p('#ffc23c',x+1,10,5,3);p('#fff',x+1,7,3,3);p('#fff',x+4,11,1,1);p('#fff6c8',x+2,11,2,1)}p(D,9,17,6,5);p('#7a2030',10,18,4,3);p('#ff9a8a',1,15,3,2);p('#ff9a8a',20,15,3,2)},
 grin(p){for(const x of[4,15]){p(D,x,9,5,4);p('#ffc23c',x+1,10,3,2);p('#fff',x+1,9,2,2)}p(D,3,6,3,1);p(D,5,7,4,1);p(D,18,6,3,1);p(D,15,7,4,1);p(D,5,15,14,6);p('#fff',6,16,12,2);p('#7a2030',6,18,12,2);p('#e06070',9,19,6,1);p('#ff9a8a',1,14,3,2);p('#ff9a8a',20,14,3,2)},
 smirk(p){for(const x of[4,15]){p(D,x,9,5,1);p('#fff',x,10,5,3);p(D,x+2,10,2,3)}p(D,3,7,6,1);p(D,15,6,6,1);p(D,8,18,7,1);p(D,15,17,2,1);p(D,17,16,1,1)},
 boss(p){for(const x of[2,13]){p('#20202c',x,8,9,7);p('#dff2ff',x+1,9,7,5);p(D,x+3,10,3,3)}p('#20202c',11,10,2,1);p('#3a2a24',2,5,8,2);p('#3a2a24',14,5,8,2);p('#3a2a24',9,6,2,2);p('#3a2a24',13,6,2,2);p('#4a3428',5,16,14,3);p('#4a3428',4,17,2,3);p('#4a3428',18,17,2,3);p(D,8,19,8,4);p('#fff',9,19,6,1);p('#a03040',9,21,6,2)},
 zcalm(p){ze(p,0,0);p(LD,4,8,6,3);p(LD,15,9,5,2);p(D,6,18,12,1);p('#e8e0c0',9,18,2,2);zs(p)},
 zhappy(p){ze(p,0,-1);p('#fff',5,8,2,2);p('#fff',16,9,2,2);p(D,5,16,14,6);p('#e8e0c0',6,16,3,2);p('#e8e0c0',10,16,3,2);p('#e8e0c0',15,16,3,2);p('#7a2030',6,18,12,3);p('#e06070',9,20,6,1);p('#e88a7a',1,16,3,2);p('#e88a7a',20,16,3,2);zs(p)},
 zshock(p){for(const[x,y,w]of[[2,5,9],[13,6,9]]){p(D,x-1,y-1,w+2,w+1);p('#fff6c0',x,y,w,w-1);p('#d8342a',x+4,y+3,1,2)}p(D,8,16,8,7);p('#7a2030',9,17,6,5);p('#e8e0c0',9,17,2,1);p('#e8e0c0',13,21,2,1);zs(p)},
 zfirm(p){ze(p,0,1);p(LD,4,8,6,2);p(LD,15,9,5,1);p(D,2,5,5,2);p(D,6,6,4,2);p(D,17,5,5,2);p(D,14,6,4,2);p(D,7,18,10,2);p('#e8e0c0',9,18,2,1);p('#e8e0c0',13,18,2,1);zs(p)},
 zsad(p){ze(p,0,2);p(LD,4,8,6,2);p(LD,15,9,5,2);p(D,7,20,2,1);p(D,9,18,6,1);p(D,8,19,1,1);p(D,15,19,1,1);p(D,16,20,2,1);p('#7ad0ff',4,15,2,5);zs(p)},
 ztwitch(p){ze(p,2,0);p(D,5,17,14,4);for(let i=0;i<6;i++)p('#e8e0c0',6+i*2,18,1,2);p('#7ad0ff',21,5,2,4);p('#7ad0ff',1,15,1,3);zs(p)},
 zboss(p){p('#20202c',1,6,10,9);p('#20202c',13,6,10,9);p('#20202c',11,9,2,1);p('#fff6c0',2,7,8,7);p('#fff6c0',14,7,8,7);p('#d8342a',5,9,3,3);p('#d8342a',17,9,3,3);p('#3a3a40',4,16,16,3);p('#3a3a40',3,17,2,3);p('#3a3a40',19,17,2,3);p(D,6,19,12,4);p('#e8e0c0',7,19,2,2);p('#e8e0c0',11,19,2,1);p('#e8e0c0',15,19,2,2);p('#4a7a34',19,2,4,3)},
 zlady(p){ze(p,0,0);p(D,2,7,2,1);p(D,20,8,2,1);p('#b83a5a',7,17,10,4);p(D,8,18,8,2);p('#e8e0c0',9,18,2,1);p('#e8e0c0',13,18,2,1);p('#4a7a34',1,18,4,3)},
 zombie(p){p('#1a2018',3,8,7,6);p('#fff6c0',4,9,5,4);p('#d8342a',6,10,2,2);p('#1a2018',14,9,6,5);p('#fff6c0',15,10,4,3);p('#d8342a',16,11,2,1);p('#1a2018',5,17,14,5);p('#e8e0c0',6,17,2,2);p('#e8e0c0',10,17,2,1);p('#e8e0c0',15,17,2,2);p('#e8e0c0',8,20,2,2);p('#e8e0c0',13,20,2,2);p('#7a2030',10,19,3,1);p('#4a7a34',0,2,5,3);p('#4a7a34',18,4,4,2);p('#a3242f',19,14,3,4)},
};
const LD='#5f8a3c';function ze(p,a,b){p(D,3,7,8,8);p('#fff6c0',4,8,6,6);p('#d8342a',6+a,10+b,2,2);p(D,14,8,7,7);p('#fff6c0',15,9,5,5);p('#d8342a',16+a,11+b,2,2)}function zs(p){p('#4a7a34',0,1,5,3);p('#4a7a34',19,3,3,2);p(D,18,2,1,4);p(D,16,3,5,1)}function eye(p,x,y){p(D,x,y,3,5);p('#fff',x,y,1,2)}
export const faceTex=n=>tex('face_'+n,24,24,g=>FACES[n]((c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}));
// ---- 人（全部四角） ----
export function person(o={}){
 const c={skin:'#f0bd92',hair:'#3a2620',shirt:'#f2f0ea',pants:'#33405e',shoe:'#22202a',...o},g=new T.Group(),w=c.wide||1;
 const body=grp(0,.62,0),tor=box(.86*w,.9,.5*(c.wide?1.3:1),c.shirt,0,.45,0);body.add(tor);
 if(c.tie){body.add(box(.16,.14,.06,c.tie,0,.82,.26*(c.wide?1.3:1)),box(.13,.5,.04,c.tie,0,.5,.265*(c.wide?1.3:1)))}
 if(c.jacket){for(const s of[-1,1])body.add(box(.3*w,.92,.06,c.jacket,s*.3*w,.45,.25*(c.wide?1.3:1)));body.add(box(.88*w,.92,.06,c.jacket,0,.45,-.25*(c.wide?1.3:1)))}
 if(c.vest){body.add(box(.92*w,.6,.56,c.vest,0,.5,0),box(.94*w,.1,.58,'#ffe27a',0,.42,0))}
 const head=grp(0,.92,0),H=1.06;head.add(box(H,H,H,c.skin,0,H/2,0,{n:.02}));
 const fm=new T.MeshBasicMaterial({transparent:true,map:faceTex('normal')}),f=new T.Mesh(new T.PlaneGeometry(H,H),new T.MeshStandardMaterial({transparent:true,map:faceTex('normal'),roughness:1}));f.position.set(0,H/2,H/2+.006);head.add(f);
 const hair=grp();head.add(hair);
 if(c.hair){const q=c.hair;hair.add(box(1.16,.3,1.16,q,0,1.02,0),box(1.16,.72,.2,q,0,.72,-.5),box(.1,.5,.8,q,-.55,.76,-.14),box(.1,.5,.8,q,.55,.76,-.14));if(!c.bald)hair.add(box(.34,.2,.1,q,-.36,.86,.55),box(.26,.3,.1,q,-.06,.82,.56),box(.4,.16,.1,q,.34,.88,.55));
  if(c.tuft){const t=grp(.05,1.15,0);t.add(box(.12,.24,.12,q,0,.1,0),box(.12,.14,.12,q,.09,.24,0));hair.add(t);g.tuft=t}}
 if(c.helmet){hair.visible=false;head.add(box(1.24,.42,1.24,c.helmet,0,.98,0),box(1.3,.1,1.42,c.helmet,0,.78,.06),box(.2,.14,.06,'#ffe27a',0,1,.64))}
 const limb=(x,y,w,h,d,col,tip,tc)=>{const p=grp(x,y,0);p.add(box(w,h-tip,d,col,0,-(h-tip)/2,0),box(w*1.02,tip,d*1.02,tc,0,-h+tip/2,0,{n:.02}));return p};
 const sl=c.sleeve||c.jacket||c.shirt,aL=limb(-.43*w-.16,.84,.3,.82,.34,sl,.2,c.skin),aR=limb(.43*w+.16,.84,.3,.82,.34,sl,.2,c.skin);body.add(aL,aR,head);
 const lL=limb(-.22*w,.64,.36,.64,.4,c.pants,.16,c.shoe),lR=limb(.22*w,.64,.36,.64,.4,c.pants,.16,c.shoe);g.add(body,lL,lR);
 Object.assign(g,{body,head,hair,aL,aR,lL,lR,faceMesh:f,face(n){f.material.map=faceTex(n);return g}});return g.face(c.face||'normal');
}
// ---- まとめて描く立方体（爆発・破片・ロゴ用） ----
export class Cubes{constructor(n,material,shadow){this.m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,n);this.m.frustumCulled=false;this.m.castShadow=!!shadow;this.n=n;this.o=new T.Object3D();this.c=new T.Color();for(let i=0;i<n;i++)this.m.setColorAt(i,this.c)}
 set(i,x,y,z,s,rx=0,ry=0,rz=0,col){const o=this.o;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(Math.max(s,1e-5));o.updateMatrix();this.m.setMatrixAt(i,o.matrix);if(col){this.c.set(col);this.m.setColorAt(i,this.c)}}
 done(){this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true}}
// ゲームと同じ、白→黄→だいだい→煙の四角い爆発
export class Boom{constructor(n,seed=1){this.a=new Cubes(n,glow('#fff',{vertexColors:true}));{const g=this.a.m.geometry,v=[.8,.66,1,.5,.9,.6],c=[];v.forEach(q=>{for(let i=0;i<4;i++)c.push(q,q*q,q*q)});g.setAttribute('color',new T.Float32BufferAttribute(c,3))}const r=rng(seed);this.p=Array.from({length:n},()=>{const u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u);return{d:[q*Math.cos(a),Math.abs(u)*.9+.05,q*Math.sin(a)],v:.35+r()*.75,s:.5+r()*.9,t:r()*.14,sp:r()*6,l:.65+r()*.5}})}
 at(t,x,y,z,R){this.a.m.visible=t>0&&t<1.7;if(!this.a.m.visible)return;this.p.forEach((p,i)=>{const k=cl((t-p.t)/(p.l*1.35)),e=1-(1-k)**4,d=R*p.v*e,s=R*.25*p.s*(k<.12?k/.12:1-((k-.12)/.88)**2);const col=k<.1?'#ffffff':k<.24?'#fff3a0':k<.42?'#ffd23c':k<.6?'#ff8a2a':k<.76?'#c8401e':'#4a3a44';this.a.set(i,x+p.d[0]*d,y+p.d[1]*d+k*R*.25,z+p.d[2]*d,t<p.t?0:s,p.sp+k*2,p.sp*2,k,col)});this.a.done()}}
// 飛び散る破片
export class Bits{constructor(n,cols,seed=2,material){this.a=new Cubes(n,material||new T.MeshStandardMaterial({roughness:.9}),true);const r=rng(seed);this.p=Array.from({length:n},()=>({a:r()*6.283,e:r(),v:.4+r(),s:.5+r(),w:[r()*9,r()*9,r()*9],c:cols[r()*cols.length|0]}))}
 at(t,x,y,z,sp,size,g=14,fl=0){this.a.m.visible=t>0;if(t<=0)return;this.p.forEach((p,i)=>{const h=sp*p.v,yy=y+h*(.5+p.e)*t-g*t*t/2;this.a.set(i,x+Math.cos(p.a)*h*.7*t,Math.max(fl,yy),z+Math.sin(p.a)*h*.7*t,Array.isArray(size)?size.map(q=>q*p.s):size*p.s,p.w[0]*t,p.w[1]*t,p.w[2]*t,p.c)});this.a.done()}}
// ゾンビの群れ
const P={head:[1.06,1.06,1.06],hair:[1.14,.26,1.14],body:[.86,.9,.5],arm:[.28,.86,.32],leg:[.34,.64,.38],shoe:[.36,.18,.42]};
export class Horde{constructor(n,seed=3){this.n=n;const r=rng(seed),M=()=>new T.MeshStandardMaterial({roughness:.95,map:noise(.1)});this.k={head:new Cubes(n,M(),1),hair:new Cubes(n,M(),1),body:new Cubes(n,M(),1),arm:new Cubes(n*2,M(),1),hand:new Cubes(n*2,M(),0),leg:new Cubes(n*2,M(),1)};this.f=new T.InstancedMesh(new T.PlaneGeometry(1.06,1.06),new T.MeshStandardMaterial({map:faceTex('zombie'),transparent:true,alphaTest:.5,roughness:1}),n);this.f.frustumCulled=false;this.g=grp(0,0,0,...Object.values(this.k).map(c=>c.m),this.f);
  const sh=['#b8402e','#3e6a8a','#6a5a3a','#5a4a7a','#4a6a4a','#c8a24a','#8a8a92'],pt=['#33405e','#4a3a34','#2e4a44','#4a4a54'],hr=['#2a2420','#4a3222','#5a5a50','#22302a'],sk=['#7fae52','#8fbf5e','#6f9c4a','#98b86a'];
  this.p=Array.from({length:n},()=>({sh:sh[r()*7|0],pt:pt[r()*4|0],hr:hr[r()*4|0],sk:sk[r()*4|0],ph:r()*6.28,sz:.92+r()*.2,r:[r(),r(),r(),r()]}));this.A=new T.Object3D();this.m4=new T.Matrix4();this.q=new T.Object3D()}
 // s＝{x,y,z,ry,rx,rz,w(歩く速さ),k(大きさ)}
 set(i,s,t){const p=this.p[i],A=this.A,q=this.q,K=this.k;A.position.set(s.x,s.y||0,s.z);A.rotation.set(s.rx||0,s.ry||0,s.rz||0,'YXZ');A.scale.setScalar(Math.max(1e-4,(s.k??1)*p.sz));A.updateMatrix();const sw=Math.sin(t*7+p.ph)*(s.w??1),bob=Math.abs(Math.cos(t*7+p.ph))*.06;
  const put=(c,j,sz,x,y,z,rx,rz,ox,oy,col)=>{q.position.set(x,y,z);q.rotation.set(rx,0,rz);q.scale.set(1,1,1);q.updateMatrix();this.m4.multiplyMatrices(A.matrix,q.matrix);q.position.set(ox,oy,0);q.rotation.set(0,0,0);q.scale.set(...sz);q.updateMatrix();this.m4.multiply(q.matrix);c.m.setMatrixAt(j,this.m4);c.c.set(col);c.m.setColorAt(j,c.c)};
  const tl=.12*Math.sin(t*3.5+p.ph),by=.62+bob;put(K.body,i,P.body,0,by,0,.12,0,0,.45,p.sh);put(K.head,i,P.head,0,by+.92,.12,.05,tl,0,.53,p.sk);put(K.hair,i,P.hair,0,by+.92,.12,.05,tl,0,1.03,p.hr);
  const fly=s.fly||0;for(const[j,d]of[[0,-1],[1,1]]){const ax=-1.45+.18*Math.sin(t*6+p.ph+j)+fly*Math.sin(t*19+j*2+p.ph)*1.2;put(K.arm,i*2+j,P.arm,d*.58,by+.82,.05,ax,d*fly*.9,0,-.4,p.sh);put(K.hand,i*2+j,[.3,.22,.34],d*.58,by+.82,.05,ax,d*fly*.9,0,-.84,p.sk);put(K.leg,i*2+j,P.leg,d*.21,.64,0,d*sw*.6+fly*Math.sin(t*17+j*3)*.8,0,0,-.32,p.pt)}
  q.position.set(0,by+.92,.12);q.rotation.set(.05,0,tl);q.scale.set(1,1,1);q.updateMatrix();this.m4.multiplyMatrices(A.matrix,q.matrix);q.position.set(0,.53,.537);q.rotation.set(0,0,0);q.updateMatrix();this.m4.multiply(q.matrix);this.f.setMatrixAt(i,this.m4)}
 done(){for(const c of Object.values(this.k))c.done();this.f.instanceMatrix.needsUpdate=true}}
export const sun=(col,i,x,y,z,sz=9)=>{const l=new T.DirectionalLight(col,i);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-sz,right:sz,top:sz,bottom:-sz,near:.5,far:60});l.shadow.bias=-.0006;l.shadow.normalBias=.03;return l};
export const pt=(col,i,x,y,z,d=0)=>{const l=new T.PointLight(col,i,d,1.6);l.position.set(x,y,z);return l};
