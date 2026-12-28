// アプリのアイコン（A1：ドラム缶ゾンビ）を書き出す。使い方：node make.js（playwright が必要）
// icon-1024.png＝iPhone 用（すけない四角。角は端末が丸める） icon-512.png＝Google Play 用 android-*.png＝Android 用（絵と背景を分けた形）
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();
const out=await p.evaluate(()=>{let N=64;const mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c},K='#0d0a16';
const layer=(draw,ol=2)=>{const c=mk(),g=c.getContext('2d',{willReadFrequently:true}),P=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};draw(P,g);if(ol){const d=g.getImageData(0,0,N,N).data,on=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&d[(y*N+x)*4+3]>0,q=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!on(x,y)){let h=0;for(let j=-ol;j<=ol&&!h;j++)for(let i=-ol;i<=ol;i++)if(i*i+j*j<=ol*ol+1&&on(x+i,y+j)){h=1;break}if(h)q.push([x,y])}for(const[x,y]of q)P(K,x,y)}return c};
const rays=(P,cx,cy,cols,n)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=Math.atan2(y-cy,x-cx)/6.2832*n,d=Math.hypot(x-cx,y-cy);P(cols[(Math.floor(a+n)&1)+(d>30?2:0)],x,y)}};
const blob=(P,cx,cy,R,col,seed,n=11,amp=.16)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=Math.atan2(y-cy,x-cx),r=R*(1+amp*Math.sin(a*n+seed)+amp*.5*Math.sin(a*(n-4)+seed*2));if(Math.hypot(x-cx,y-cy)<r)P(col,x,y)}};
const tape=(P,X,Y,W,h)=>{for(let j=0;j<h;j++)for(let k=0;k<W;k++)P((k+j)%12<6?'#ffd24a':'#1c1420',X+k,Y+j)};
const eye=(P,x,y,s,dx)=>{P(K,x,y,s,s);P('#fff27a',x+1,y+1,s-2,s-2);P('#ff3a2a',x+dx,y+s*.4,Math.max(2,s*.34),Math.max(2,s*.34))};
const mouth=(P,x,y,w,h)=>{P(K,x-1,y-1,w+2,h+2);P('#5a1228',x,y,w,h);const n=Math.floor(w/5);for(let i=0;i<n;i++)P('#f8f0d8',x+1+i*5,i%2?y+h-4:y,4,4)};
// 背景：オレンジの放射と爆発。cx,cy＝中心
const back=(cx,cy,R)=>[layer(P=>rays(P,cx,cy-2,['#ff9a2a','#ffb83a','#f0641e','#ff8a26'],18),0),layer(P=>blob(P,cx,cy,R,'#ffe27a',1),0)];
// 本体：ox,oy＝ずらす量
const zombie=(ox,oy)=>[layer((P0)=>{const P=(c,x,y,w,h)=>P0(c,x+ox,y+oy,w,h);
 P('#e2383a',13,17,38,41);P('#e2383a',15,15,34,45);P('#ff7a5a',16,18,5,4);P('#98202c',44,17,7,5);P('#ffb08a',15,15,34,3);P('#98202c',18,16,28,1);
 P('#8fc45a',13,25,38,25);P('#b8e07a',16,25,5,25);P('#5a8a3a',44,25,7,25);P('#4f7a34',13,25,38,2);
 P('#ff8a6a',12,21,40,1);P('#7a1622',12,22,40,3);P('#ff8a6a',12,50,40,1);P('#7a1622',12,51,40,2);tape(P,13,53,38,5);P('#98202c',44,58,7,1);P('#98202c',44,59,5,1);
 eye(P,17,28,12,6);eye(P,34,27,13,3);mouth(P,19,42,26,6)}),
 layer(P=>{for(let k=0;k<10;k++)P('#f0e4c8',38+k*.9+ox,15-k*.75+oy,3,3)}),
 layer(P=>{const x=50+ox,y=9+oy;P('#ff8a2a',x-6,y-1,13,3);P('#ff8a2a',x-1,y-6,3,13);P('#ff8a2a',x-4,y-4,9,9);P('#ffd24a',x-3,y-3,7,7);P('#fff6c8',x-1,y-1,3,3)},1)];
const flat=(L,px,solid)=>{const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d',{alpha:!solid});g.imageSmoothingEnabled=false;for(const l of L)g.drawImage(l,0,0,px,px);return c};
const r={};const A=[...back(32,36,29),...zombie(0,0)];r['icon-1024']=flat(A,1024,1);
{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d',{alpha:false});g.imageSmoothingQuality='high';g.drawImage(r['icon-1024'],0,0,512,512);r['icon-512']=c}
N=108;r['android-back']=flat(back(54,57,31),1080,1);r['android-front']=flat(zombie(22,20),1080);
// 確かめ用：いろいろな形と大きさ
const S=document.createElement('canvas');S.width=1000;S.height=420;const g=S.getContext('2d');g.fillStyle='#e8ecf4';g.fillRect(0,0,1000,420);g.imageSmoothingQuality='high';
const cut=(x,y,s,rr,f)=>{g.save();g.beginPath();g.roundRect(x,y,s,s,rr);g.clip();f();g.restore()};
const ad=(x,y,s,rr)=>cut(x,y,s,rr,()=>{for(const k of['android-back','android-front'])g.drawImage(r[k],x-s/4,y-s/4,s*1.5,s*1.5)}),ip=(x,y,s)=>cut(x,y,s,s*.225,()=>g.drawImage(r['icon-1024'],x,y,s,s));
ip(30,40,256);ad(330,40,256,128);ad(630,40,256,70);ip(60,330,60);ip(150,340,40);ad(380,330,60,30);ad(470,340,40,20);ad(680,330,60,16);r._check=S;
const o={};for(const k in r)o[k]=r[k].toDataURL();return o});
for(const k in out)fs.writeFileSync((k[0]==='_'?process.argv[2]||require('os').tmpdir():__dirname)+'/'+k+'.png',Buffer.from(out[k].split(',')[1],'base64'));await b.close()})();
// iPhone 用はすけ情報があると受けつけられないので、RGB だけにする（Pillow が必要）
require('child_process').execFileSync('python3',['-c',"import sys;from PIL import Image\nfor f in sys.argv[1:]: Image.open(f).convert('RGB').save(f,optimize=True)",...['icon-1024','android-back'].map(k=>__dirname+'/'+k+'.png')]);
})();
