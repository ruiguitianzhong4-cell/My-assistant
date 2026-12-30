// 顔・髪・手の形を作って models.js に書き出す。 node pizza/tools/bake.js
const fs=require('fs'),path=require('path');
const len=(x,y,z)=>Math.sqrt(x*x+y*y+z*z),cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const smax=(a,b,k)=>-smin(-a,-b,k);
const sph=(x,y,z,c,r)=>len(x-c[0],y-c[1],z-c[2])-r;
const ell=(x,y,z,c,r)=>{x-=c[0];y-=c[1];z-=c[2];const k0=len(x/r[0],y/r[1],z/r[2]),k1=len(x/r[0]**2,y/r[1]**2,z/r[2]**2);return k1<1e-6?-Math.min(...r):k0*(k0-1)/k1};
const cap=(x,y,z,a,b,ra,rb=ra)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],h=cl(((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/(X*X+Y*Y+Z*Z),0,1);return len(x-a[0]-X*h,y-a[1]-Y*h,z-a[2]-Z*h)-mix(ra,rb,h)};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};

/* ---- 顔 ---- 上が y、正面が z */
function head(x0,y,z){
  const x=Math.sqrt(x0*x0+.0004);
  let d=ell(x,y,z,[0,.3,-.18],[.8,.93,.98]);
  d=smin(d,ell(x,y,z,[0,-.32,.12],[.6,.8,.7]),.3);
  d=smin(d,sph(x,y,z,[0,-.98,.52],.17),.28);
  d=smin(d,sph(x,y,z,[.43,-.22,.52],.2),.25);           // 頬骨
  d=smin(d,cap(x,y,z,[.12,.24,.82],[.52,.22,.62],.07),.2);// 眉の骨
  d=smax(d,-sph(x,y,z,[.32,.02,.98],.21),.16);            // 眼窩
  d=smax(d,-ell(x,y,z,[.56,-.55,.62],[.14,.22,.14]),.25); // こけた頬
  d=smin(d,cap(x,y,z,[0,.14,.79],[0,-.26,1.0],.06,.095),.13);
  d=smin(d,sph(x,y,z,[0,-.3,1.02],.115),.08);
  d=smin(d,sph(x,y,z,[.115,-.335,.91],.07),.07);
  d=smax(d,-ell(x,y,z,[.062,-.405,.97],[.035,.04,.05]),.03);
  d=smax(d,-cap(x,y,z,[0,-.43,.96],[0,-.52,.92],.025),.05);  // 人中
  d=smin(d,cap(x,y,z,[0,-.575,.83],[.2,-.62,.7],.045,.02),.06);
  d=smin(d,cap(x,y,z,[0,-.7,.81],[.17,-.665,.71],.055,.025),.06);
  d=smax(d,-cap(x,y,z,[0,-.63,.9],[.26,-.655,.74],.012),.035);
  // 目の袋
  d=smin(d,cap(x,y,z,[.2,-.17,.76],[.42,-.16,.68],.03),.09);
  let e=ell(x,y,z,[.83,-.03,-.12],[.09,.26,.17]);
  e=smax(e,-ell(x,y,z,[.93,-.01,-.07],[.07,.16,.1]),.05);
  d=smin(d,e,.07);
  d=smin(d,cap(x,y,z,[0,-.8,-.25],[0,-2.1,-.5],.42,.46),.2);
  return d;
}
const lum=(c,f)=>[c[0]*f,c[1]*f,c[2]*f],mx=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),lin=c=>c.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
const bump=(d,r)=>Math.exp(-(d*d)/(r*r));
const SK=[.86,.67,.55];
function noise(x,y,z){const h=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);let s=0;for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2;s+=h(X+a,Y+b,Z+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w)}return s}
function headCol(x0,y,z){
  const x=Math.abs(x0);let c=SK;
  c=mx(c,[.8,.42,.36],.5*bump(len(x-.45,y+.28,z-.7),.24));
  c=mx(c,[.78,.38,.33],.6*bump(len(x,y+.32,z-1.05),.17));
  c=mx(c,[.75,.4,.35],.5*bump(len(x-.88,y,z+.1),.25));
  c=mx(c,[.42,.25,.3],.75*bump(len((x-.31)*.8,(y+.14)*1.5,z-.75),.13)); // くま
  c=mx(c,[.5,.3,.3],.4*bump(len(x-.3,y-.02,z-.8),.25));
  const lx=x/.23;if(z>.55&&lx<1.15){const up=-.56-.05*x/.2+.0,lo=-.765+.09*lx*lx;const m=cl((up+.03-y)/.02,0,1)*cl((y-lo)/.03,0,1)*cl((1.1-lx)/.15,0,1);c=mx(c,[.66,.34,.32],.75*m);
    c=mx(c,[.16,.05,.06],.95*bump(y+.632+.1*x*x*1.5,.014)*cl((1.13-lx)/.1,0,1));}
  // 眉
  const by=.27+.09*cl((x-.12)/.25,0,1)-.13*cl((x-.4)/.2,0,1),ew=.035*cl((.62-x)/.25,0,1);
  if(z>.3){const n=noise(x0*60+y*30,y*18,3);c=mx(c,[.1,.07,.06],cl(bump(y-by,ew+.005)*1.3*(.55+n*.7),0,1)*cl((x-.1)/.05,0,1)*cl((.63-x)/.06,0,1));}
  // 無精ひげ
  const bd=cl((-.42-y)/.2,0,1)*cl((z-.15)/.3,0,1);c=mx(c,[.38,.36,.38],.28*bd*(.4+noise(x0*45,y*45,z*45)));
  return lum(c,.94+.1*noise(x0*9,y*9,z*9));
}

/* ---- 手 ---- 指先が y、手のひらが -z、親指が -x */
const F=[
 [[-.27,.12,-.04],[-.52,.42,-.12],[-.68,.72,-.15],[-.77,.98,-.16],.15,.105],
 [[-.28,.9,.01],[-.35,1.3,.02],[-.39,1.58,.01],[-.41,1.8,0],.12,.082],
 [[-.09,.96,.03],[-.11,1.42,.04],[-.12,1.74,.03],[-.125,1.99,.02],.122,.085],
 [[.1,.92,.02],[.13,1.35,.03],[.15,1.65,.02],[.16,1.89,.01],.118,.08],
 [[.27,.82,-.01],[.36,1.13,0],[.41,1.36,0],[.44,1.55,-.01],.1,.068]];
function hand(x,y,z){
  let d=cap(x,y,z,[0,-.75,0],[0,.02,0],.235,.215);
  d=smin(d,ell(x,y,z,[0,.45,.0],[.36,.6,.165]),.22);
  d=smin(d,ell(x,y,z,[-.2,.32,-.09],[.18,.32,.13]),.12);
  d=smin(d,ell(x,y,z,[.22,.4,-.07],[.13,.36,.12]),.1);
  let fd=9;
  F.forEach((f,i)=>{let g=9;for(let k=0;k<3;k++){const r0=mix(f[4],f[5],k/3),r1=mix(f[4],f[5],(k+1)/3);g=smin(g,cap(x,y,z,f[k],f[k+1],r0,r1),.03);if(k)g=smin(g,sph(x,y,z,f[k],r0*1.035),.05)}
    const h=Math.min(1,Math.max(0,(y-.9)/.3));d=smin(d,g,i?mix(.13,.02,h):.14)});
  F.slice(1).forEach(f=>{d=smin(d,sph(x,y,z,[f[0][0],f[0][1]-.02,.09],.075),.09);d=smin(d,cap(x,y,z,[f[0][0]*.95,.86,.125],[f[0][0]*.4,.2,.12],.018),.06)});
  return d;
}
function nail(f,i){const a=f[2],b=f[3];let Y=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=len(...Y);Y=Y.map(v=>v/l);let up=i?[0,0,1]:[-.55,0,.83];const dt=up[0]*Y[0]+up[1]*Y[1]+up[2]*Y[2];up=up.map((v,k)=>v-Y[k]*dt);const u=len(...up);up=up.map(v=>v/u);const X=[Y[1]*up[2]-Y[2]*up[1],Y[2]*up[0]-Y[0]*up[2],Y[0]*up[1]-Y[1]*up[0]];return{o:b.map((v,k)=>v+up[k]*f[5]*.8+Y[k]*.0),X,Y,Z:up,s:f[5]/.082}}
function loc(n,x,y,z){const p=[(x-n.o[0])/n.s,(y-n.o[1])/n.s,(z-n.o[2])/n.s];return[n.X,n.Y,n.Z].map(a=>a[0]*p[0]+a[1]*p[1]+a[2]*p[2])}
function handCol(x,y,z,n){
  let c=[.87,.7,.6];
  F.forEach((f,i)=>{for(let k=0;k<4;k++)c=mx(c,[.82,.42,.36],(k==3?.55:.4)*bump(len(x-f[k][0],y-f[k][1],z-f[k][2]),.14));
    if(i)[f[1],f[2]].forEach(j=>{const s=y-j[1];if(n[2]>.2)c=mx(c,[.55,.33,.28],.4*(bump(s-.025,.01)+bump(s+.02,.01)+bump(s,.008))*bump(x-j[0],.09));if(n[2]<-.3)c=mx(c,[.6,.33,.28],.6*bump(s,.014)*bump(x-j[0],.1))});
    const q=loc(nail(f,i),x,y,z);if(q[2]>-.2&&Math.abs(q[0])<.066&&q[1]>-.055&&q[1]<.125){c=[.93,.74,.68];if(q[1]>.085)c=[.93,.89,.82];if(q[1]<-.035)c=[.86,.62,.55]}
  });
  if(n[2]<-.3&&y<.9){const l=(ax,ay,bx,by,cv)=>{const t=cl(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1);return bump(len(x-mix(ax,bx,t)-cv*4*t*(1-t),y-mix(ay,by,t),0),.017)};
    c=mx(c,[.62,.33,.28],.6*Math.max(l(-.3,.72,-.08,.05,.13),l(-.3,.7,.28,.5,0),l(-.18,.85,.3,.72,0)))}
  c=mx(c,[.5,.52,.62],.22*bump(x-.05-.05*Math.sin(y*7),.025)*(n[2]>0&&y<.75?1:0));
  return lum(c,.94+.1*noise(x*9,y*9,z*9));
}

/* ---- 面を張る ---- */
function mesh(f,col,lo,hi,h){
  const N=lo.map((v,i)=>Math.ceil((hi[i]-v)/h)+1),[nx,ny,nz]=N,g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
  const vi=new Int32Array(g.length).fill(-1),P=[],I=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,sx=0,sy=0,sz=0;const v=[];for(let q=0;q<8;q++)v[q]=g[id(i+(q&1),j+(q>>1&1),k+(q>>2))];
    for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const u=v[a],w=v[a|b];if(u<0!==w<0){const t=u/(u-w);sx+=(a&1)+(b==1?t:0);sy+=(a>>1&1)+(b==2?t:0);sz+=(a>>2)+(b==4?t:0);c++}}
    if(c){vi[id(i,j,k)]=P.length;let p=[lo[0]+(i+sx/c)*h,lo[1]+(j+sy/c)*h,lo[2]+(k+sz/c)*h];P.push(p)}}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=g[id(i,j,k)]<0;
    if(s!==g[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!s);
    if(s!==g[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!s);
    if(s!==g[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!s)}
  const e=.006,NN=[],C=[];
  for(const p of P){let n;for(let r=0;r<2;r++){n=[f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)];const l=len(...n)||1;n=n.map(v=>v/l);if(!r){const d=f(...p);for(let a=0;a<3;a++)p[a]-=n[a]*cl(d,-h/2,h/2)}}
    let ao=0;for(const s of[.04,.1,.2,.34])ao+=Math.max(0,s-f(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s))/s*.25;
    NN.push(n);const c=col(p[0],p[1],p[2],n),o=1-.75*ao;C.push(lin([c[0]*mix(o,1,.35),c[1]*mix(o,1,.08),c[2]*o]))}
  return{P,N:NN,C,I};
}
/* ---- 寝ぐせの髪 ---- */
function hair(){
  const P=[],N=[],C=[],I=[];
  const onS=(a,b)=>[Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a)];
  const surf=d=>{let t=0,o=[0,.3,-.18];t=1.6;for(let i=0;i<40;i++){t-=head(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t)*.8}return o.map((v,k)=>v+d[k]*t)};
  const line=a=>{a=Math.abs(a);return a<.75?1.02+.1*Math.cos(a*4):a<1.25?1.2+(a-.75)*.9:a<1.75?1.62:2.25}; // 生え際
  const lock=(root,dir,L,w,cv)=>{const S=7,R=5,b=P.length;let p=[...root],d=[...dir];const sh=.6+rnd()*.7;
    for(let s=0;s<=S;s++){const t=s/S,r=w*Math.sin(Math.PI*Math.min(1,.28+t*.72))*(1-t*.35)+.003;const n0=len(...p.map((v,k)=>v-[0,.3,-.18][k]));let up=p.map((v,k)=>(v-[0,.3,-.18][k])/n0);let sx=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];const l=len(...sx)||1;sx=sx.map(v=>v/l);
      for(let q=0;q<R;q++){const a=q/R*6.283,cx=Math.cos(a),cy=Math.sin(a);P.push(p.map((v,k)=>v+sx[k]*cx*r+up[k]*cy*r*.45));N.push(sx.map((v,k)=>v*cx*.6+up[k]*(cy*.8+.35)));const g=sh*(.35+t*.75);C.push(lin([.13*g+.02,.1*g+.018,.095*g+.02]));
        if(s<S){const A=b+s*R+q,B=b+s*R+(q+1)%R;I.push(A,B,A+R,B,B+R,A+R)}}
      for(let k=0;k<3;k++){p[k]+=d[k]*L/S;d[k]+=cv[k]/S}
      const h=head(...p);if(h<.03){const m=len(...p.map((v,k)=>v-[0,.3,-.18][k]));p=p.map((v,k)=>v+(v-[0,.3,-.18][k])/m*(.03-h))}
      const l2=len(...d);d=d.map(v=>v/l2)}};
  for(let i=0;i<620;i++){const b=Math.acos(1-1.62*(i+.5)/620),a=((i*2.39996)%6.28318)-3.14159;if(b>line(a))continue;
    const o=onS(a,b),r=surf(o);if(Math.abs(o[0])>.7&&r[1]<-.05&&Math.abs(r[2]+.1)<.3)continue;
    const wild=rnd()<.12?1:0,front=o[2]>.45;
    let t=front?[o[0]*.7+.25,-.45,.55]:[o[0]*.8,-.9,-.35+o[2]*.5];const k=wild?.95:.28+rnd()*.2;let d=[0,1,2].map(q=>t[q]*(1-k)+o[q]*k+(rnd()-.5)*(wild?.9:.35));const l=len(...d);d=d.map(v=>v/l);
    lock(r.map((v,q)=>v-o[q]*.02),d,(front?.42:.5)+rnd()*.25+(wild?.12:0),.075+rnd()*.03,wild?[(rnd()-.5)*1.2,-.2,(rnd()-.5)]:[(rnd()-.5)*.5,-.75,front?.05:.1])}
  return{P,N:N.map(n=>{const l=len(...n);return n.map(v=>v/l)}),C,I};
}
function scalp(c,x,y,z){const a=Math.atan2(x,z+.18),b=Math.acos(cl((y-.3)/len(x,y-.3,z+.18),-1,1)),A=Math.abs(a),L=A<.75?1.02+.1*Math.cos(A*4):A<1.25?1.2+(A-.75)*.9:A<1.75?1.62:2.25;return mx(c,[.09,.07,.065],cl((L-b)/.1+.4,0,1))}
/* ---- 骨の重み ---- */
function skin(P){return P.map(p=>{const w=[];const seg=(a,b,i)=>w.push([Math.max(.004,cap(...p,a,b,0)),i]);
  w.push([Math.max(.004,Math.min(cap(...p,[0,-.75,0],[0,.3,0],.1),ell(...p,[0,.45,0],[.33,.5,.12])+.05,...F.slice(1).map(f=>cap(...p,[f[0][0]*.4,.2,0],f[0],.0)))),0]);
  F.forEach((f,i)=>{for(let k=0;k<3;k++)seg(f[k],f[k+1],1+i*3+k)});
  w.sort((a,b)=>a[0]-b[0]);const a=w[0],b=w[1],r=(a[0]/b[0])**4;const wa=1/(1+r);return[a[1],b[1],wa]})}
function pack(m,s,sk){const n=m.P.length,b64=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength).toString('base64');
  const o={n,s,p:b64(Int16Array.from(m.P.flat().map(v=>cl(Math.round(v/s*32767),-32767,32767)))),m:b64(Int8Array.from(m.N.flat().map(v=>Math.round(v*127)))),c:b64(Uint8Array.from(m.C.flat().map(v=>Math.round(Math.sqrt(cl(v,0,1))*255)))),i:b64(n<65536?Uint16Array.from(m.I):Uint32Array.from(m.I))};
  if(sk)o.w=b64(Uint8Array.from(sk.flatMap(q=>[q[0],q[1],Math.round(q[2]*255)])));return o}
/* 口を大きく開けた顔：口の線から下を前だけ引き下げて、中をくりぬく */
const DROP=.5,wy=(y,z)=>{if(y>=-.63)return y;const w=cl((z+.05)/.4,0,1),d=DROP*w*w*(3-2*w);return Math.min(-.63,y+d)};
const cav=(x,y,z)=>ell(x,y,z,[0,-.63-DROP/2,.72],[.25,DROP/2+.05,.6]);
const headO=(x,y,z)=>smax(head(x,wy(y,z),z)*.8,-cav(x,y,z),.05);
const colO=(x,y,z)=>{const c=hc(x,wy(y,z),z),k=cav(x,y,z);return k<.012?mx([.33,.05,.06],[.08,.01,.02],cl((.95-z)/.5,0,1)):c};
const hc0=0;function hc(x,y,z){return scalp(headCol(x,y,z),x,y,z)}const B=[[-1.05,-2,-1.3],[1.05,1.35,1.25]];
const H=mesh(head,hc,...B,.03),L=mesh(head,hc,...B,.065),W=hair(),K=mesh(hand,handCol,[-1,-.8,-.4],[.65,2.15,.4],.024);
const O=mesh(headO,colO,[-1.05,-2.1,-1.3],[1.05,1.35,1.25],.036);
const out={head:pack(H,2.2),headOpen:pack(O,2.2),headLo:pack(L,2.2),hair:pack(W,2.6),hand:pack(K,2.2,skin(K.P)),fingers:F.map(f=>f.slice(0,4))};
fs.writeFileSync(path.join(__dirname,'../models.js'),'window.MODELS='+JSON.stringify(out)+';');
console.log('頂点',H.P.length,L.P.length,W.P.length,K.P.length,'KB',fs.statSync(path.join(__dirname,'../models.js')).size>>10);
