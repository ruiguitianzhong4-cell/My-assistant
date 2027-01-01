const {chromium}=require('playwright'),fs=require('fs'),P=require('./plan');const [,,a,b]=process.argv.map(Number),list=process.argv[4]?process.argv[4].split(',').map(Number):null;
(async()=>{const br=await chromium.launch({args:['--allow-file-access-from-files']}),p=await br.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const meta={};for(const k of new Set(P.cuts.map(c=>c.src)))meta[k]=JSON.parse(fs.readFileSync(`f/${k}/m.json`));
fs.writeFileSync(`c${a}.html`,`<!DOCTYPE html><meta charset=utf-8><link rel=stylesheet href="font/rocknroll-one/package/400.css"><canvas id=c width=1080 height=1920></canvas><script src=ptext.js></script>`);await p.goto('file://'+process.cwd()+`/c${a}.html`);
await p.evaluate(s=>document.fonts.load('30px "RocknRoll One"',s),P.text.map(t=>t[2]).join('')+'0123456789体のこり');
await p.evaluate(({P,meta})=>{const c=document.getElementById('c'),g=c.getContext('2d'),F='"RocknRoll One"',cache={};const img=async u=>{if(cache[u])return cache[u];const i=new Image();i.src=u;await i.decode();return cache[u]=i};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=k=>1-(1-cl(k,0,1))**3,rnd=n=>{const v=Math.sin(n*127.1)*43758.5;return v-Math.floor(v)};
const put=(m,x,y,s)=>g.drawImage(m,Math.round(x-m.width*s/2),Math.round(y-m.height*s/2),m.width*s,m.height*s);
// 文字は看板のように上から落ちて、着いた時に少しつぶれる
const text=(t,[s,e,str,z,y,col,dx=0,drip=0])=>{if(t<s||t>=e)return;const m=ptext(str,F,30,col,1,drip),d=t-s,k=cl(d/.1,0,1),sq=d<.1?1:1-.13*Math.exp(-(d-.1)*16)*Math.cos((d-.1)*34),S=Math.min(z,1000/m.width);g.save();g.globalAlpha=cl(d/.05,0,1);g.translate(540+dx,y-(1-k)*170+m.height*S*(1-sq)/2);g.scale(2-sq,sq);g.drawImage(m,-m.width*S/2,-m.height*S/2,m.width*S,m.height*S);g.restore()};
const srcT=(C,t)=>{if(!C.warp)return t-C.t0+C.at;const w=P.warp[C.src];for(let i=1;i<w.length;i++)if(t<=w[i][0])return w[i-1][1]+(t-w[i-1][0])*(w[i][1]-w[i-1][1])/(w[i][0]-w[i-1][0]);return w.at(-1)[1]};
const kill=(C,t)=>{const k=meta[C.src].kills;return C.src=='hook'||C.src=='self'?0:k[cl(Math.round(srcT(C,t)*30),0,k.length-1)][0]-k[Math.max(0,Math.round(C.at*30))][0]};
const total=t=>P.cuts.reduce((q,C)=>t<C.t0?q:q+kill(C,Math.min(t,C.t1-1/30)),0);let disp=null;
const button=async t=>{const tap=P.taps[0],d=t-tap;if(t<tap-.9||t>tap+.17)return;const im=await img('f/phone/00120.png'),r=[730,261,102,116],h=400,w=h*r[2]/r[3],y=1310,dn=d>-.07,ap=ease((d+.9)/.14),q=(dn?.86:1+.04*Math.sin(t*18))*ap;g.save();g.translate(540,y+(dn?14:0));g.scale(q,q);g.fillStyle='#0d0a16';g.fillRect(-w/2-14,-h/2-14,w+28,h+(dn?28:52));g.imageSmoothingEnabled=false;g.drawImage(im,r[0]*2,r[1]*2,r[2]*2,r[3]*2,-w/2,-h/2,w,h);if(dn){g.fillStyle='#fff8';g.fillRect(-w/2,-h/2,w,h)}g.restore()};
const big=(s,y,nw,col,t,w=800)=>{const m=ptext(s,F,30,col,1),z=Math.min(nw?9.6:8.6,w/m.width);put(m,520,y+(nw?(Math.floor(t*30)%2?6:-6):0),z)};
const counter=(C,t)=>{const K=meta[C.src].kills,q=x=>K[cl(Math.round(srcT(C,x)*30),0,K.length-1)];
 if(C.src=='ten'||C.src=='hundred'){const v=q(t)[0];if(v)big(v+'体',1380,q(t-.1)[0]!==v,'fire',t)}
 if(C.src=='mega'&&C.t0>5){const a=q(t);if(t<P.taps[0]-.9)big((a[6]+(a[3]>a[6]?1:0))+'体',1380,t<9||t>9.9,'slime',t);else if(t>=P.taps[0]+.05&&t<17.25){const n=a[0];if(n)big(n+'体',1380,q(t-.1)[0]!==n,'fire',t)}}
 if(C.src=='last'||t>=17.25&&t<P.logo)big('のこり1体',1380,0,'slime',t,760)};
window.frame=async n=>{const t=n/30,ci=Math.max(0,P.cuts.findIndex(c=>t>=c.t0-1e-6&&t<c.t1-1e-6)),C=P.cuts[ci],m=meta[C.src],end=t>=P.logo-1e-6;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=false;
 const i=cl(Math.round(srcT(C,t)*30),0,m.n-1),im=await img(`f/${C.src}/${String(i).padStart(5,'0')}.png`);let z=1,fy=960;
 let oy=960,cy=960;if(ci==0)z=1.3-.25*ease(t/.5);if(C.src=='ten')z=1.35;if(C.src=='hundred')z=1.15;if(C.src=='mega'&&ci){z=1;if(t>17.25){const k=ease((t-17.25)/.5);z=1+1.1*k;cy=960-k*330}}if(C.src=='last'&&!end){const h=t-P.hit;z=1.6+(h>=0?.35*Math.exp(-h*5):0);cy=1000;oy=940}if(ci&&C.t0<11)z*=1+.25*(1-ease((t-C.t0)/.22));if(t>P.taps[0]&&t<15){const s=Math.sin(t*90)*9;oy+=s}
 g.save();g.translate(540,oy);g.scale(z,z);g.drawImage(im,-540,-cy,1080,1920);g.restore();
 const sh=g.createLinearGradient(0,0,0,640);sh.addColorStop(0,'#0b0a14c0');sh.addColorStop(1,'#0b0a1400');g.fillStyle=sh;g.fillRect(0,0,1080,640);
 if(!end){await button(t);counter(C,t);for(const x of P.text)text(t,x)}
 else{const d=t-P.logo;g.fillStyle='rgba(11,8,20,.86)';g.fillRect(0,0,1080,1920);const L=await img('logo.png'),I=await img('icon.png'),k=ease(d/.2),q=1.9-.9*k;for(let i=0;i<46;i++){const an=rnd(i)*6.28,r=(rnd(i*3)*75+30)*ease(d/1.1),u=1-d/1.3;if(u>0){g.fillStyle=['#fff3c0','#ffc23c','#ff8a2a','#dd4a1e'][i%4];const s=Math.ceil(u*3)*8;g.fillRect(Math.round(45+Math.cos(an)*r*.8)*12,Math.round(56+Math.sin(an)*r*.8)*12,s,s)}}
 g.save();g.imageSmoothingEnabled=true;g.translate(540,350);g.scale(q,q);g.beginPath();g.roundRect(-125,-125,250,250,56);g.save();g.clip();g.drawImage(I,-125,-125,250,250);g.restore();g.lineWidth=7;g.strokeStyle='#fff3da';g.stroke();g.restore();g.save();g.imageSmoothingEnabled=false;g.translate(540,700);g.scale(q,q);const s=1020/L.width;g.drawImage(L,-510,-L.height*s/2,1020,L.height*s);g.restore();for(const x of P.text)text(t,x)}
 if(!end)for(const x of P.flash){const d=t-x;if(d>=0&&d<.14){g.fillStyle=`rgba(255,246,200,${.8*(1-d/.14)})`;g.fillRect(0,0,1080,1920)}}
 for(const k of Object.keys(cache))if(!/logo|icon|phone/.test(k)&&Object.keys(cache).length>9)delete cache[k];return c.toDataURL('image/jpeg',.93)};window.TOT=()=>0},{P,meta});
if(a===0)console.log(JSON.stringify(await p.evaluate(()=>TOT())));
fs.mkdirSync('out',{recursive:true});for(const n of list||Array.from({length:b-a},(_,i)=>a+i))fs.writeFileSync(`out/${String(n).padStart(5,'0')}.jpg`,Buffer.from((await p.evaluate(n=>frame(n),n)).split(',')[1],'base64'));await br.close()})();
