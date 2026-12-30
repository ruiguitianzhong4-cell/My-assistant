// 撮影で記録した効果音の時刻と、ゲームの曲を合わせて音声ファイルを作る。 OUT=一時フォルダ node mix.js
const{chromium}=require('playwright');const fs=require('fs'),path=require('path');const OUT=process.env.OUT;
const ev=fs.readdirSync(OUT).filter(f=>/^ev_/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync(OUT+'/'+f)));
// 曲 [番号, 開始, 終わり, 音量, 速さ]
const MUS=[[0,1.4,4.7,.8,1],[3,4.7,7.5,.75,1.05],[5,7.5,9.1,.75,1.15],[0,13.45,15,1.7,1]];
(async()=>{const b=await chromium.launch(),p=await b.newPage();
 const src=fs.readFileSync(path.resolve(__dirname,'../../sound.js'),'utf8').replace('ahead(0);','').replace('window.SND={','window.BUF={B,make,tune};window.SND={');
 await p.addScriptTag({content:src});
 const out=await p.evaluate(([ev,MUS])=>{BUF.make();const R=44100,L=new Float32Array(R*15);
  const add=(d,t,v,r,len,fade)=>{const o=Math.round(t*R),n=Math.min(L.length-o,len?Math.round(len*R):Math.floor(d.length/r*2));for(let i=0;i<n;i++){let x=i*r/2;if(len)x%=d.length;else if(x>=d.length-1)break;const k=Math.floor(x),f=x-k,g=fade?Math.min(1,i/900,(n-i)/2200):1;L[o+i]+=v*g*(d[k]*(1-f)+d[(k+1)%d.length]*f)}};
  for(const m of MUS)add(BUF.tune(m[0]).getChannelData(0),m[1],m[3],m[4],m[2]-m[1],1);
  for(const e of ev)if(BUF.B[e.n])add(BUF.B[e.n].getChannelData(0),e.t,e.v,e.r);
  let s='';const d=new DataView(new ArrayBuffer(L.length*2));let pk=0;for(let i=0;i<L.length;i++){pk=Math.max(pk,Math.abs(L[i]));d.setInt16(i*2,Math.tanh(L[i]*.8)*32000,true)}const u=new Uint8Array(d.buffer);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return{s:btoa(s),pk}},[ev,MUS]);
 fs.writeFileSync(OUT+'/a.raw',Buffer.from(out.s,'base64'));console.log('効果音',ev.length,'ピーク',out.pk.toFixed(2));await b.close()})();
