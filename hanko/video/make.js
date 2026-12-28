// 紹介ショート動画を作る： node make.js 出力.mp4 [ffmpegのパス]
// 本物のゲームを仮想の時計で1コマずつ進めて撮る。音はゲームの音をオフラインで書き出す。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const OUT=path.resolve(process.argv[2]||'short1.mp4'),FF=process.argv[3]||'ffmpeg',FPS=30,SHARD=4,TMP=fs.mkdtempSync(path.join(os.tmpdir(),'hanko-'));
let html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const rep=(a,b)=>{if(!html.includes(a))throw Error('見つからない: '+a);html=html.replace(a,b)};
rep('devicePixelRatio||1,2)','devicePixelRatio||1,3)');           // 1080×1920 で撮る
rep('docs=DOCS.map(pick)','docs=[DOCS[0][0],DOCS[1][1],DOCS[2][0]]'); // 最後はプリン
rep('if(/[?&]test\\b/.test(location.search))','');
rep('</style>',`#snd,#home h1,#home>p{display:none}#cap{position:fixed;left:0;right:0;z-index:20;text-align:center;font:900 29px/1.35 var(--go);color:#fff;-webkit-text-stroke:7px #210709;paint-order:stroke fill;white-space:pre-line;pointer-events:none}</style>`);
rep('</body>','<div id="cap"></div></body>');
function init(){
  let seed=7;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let raf=[],iv=[];const V=window.V={t:0};window.requestAnimationFrame=f=>raf.push(f);window.setInterval=f=>iv.push(f);
  window.AudioContext=function(){const c=new OfflineAudioContext(2,44100*45,44100);Object.defineProperty(c,'currentTime',{get:()=>V.t});Object.defineProperty(c,'state',{get:()=>'running'});c.resume=async()=>{};c.suspend=async()=>{};V.ac=c;return c};
  V.step=()=>{V.t+=1/30;iv.forEach(f=>f());const q=raf;raf=[];q.forEach(f=>f(V.t*1000))};
  V.wav=async()=>{const b=await OfflineAudioContext.prototype.startRendering.call(V.ac),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2);for(let i=0;i<l.length;i++){o[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  // 1コマ進めて、撮るコマなら true
  let n=0,home=0,res=0;const cap=(s='',y=0)=>{const c=document.getElementById('cap');c.textContent=s;c.style.top=y+'px'};
  const ev=k=>document.getElementById('cv').dispatchEvent(new PointerEvent(k,{isPrimary:true,pointerId:1,bubbles:true}));
  V.tick=()=>{const g=window.__t;
    if(!n++){Object.assign(g.S,{c:'suit',s:'plain',f:'fire'});ev('pointerdown');ev('pointerup')}   // 触れて音を始める
    if(g.st==='home'&&++home>52)g.S.c='armor',document.getElementById('go').click();
    if(g.st==='aim'){V.a??=0;if(g.ph>.15&&!V.dn){ev('pointerdown');V.dn=1;V.a=g.ph}else if(V.dn&&g.ph-V.a>1.15&&Math.abs(g.ang)<1&&Math.abs(g.ox)<7){ev('pointerup');V.dn=0;V.k=(V.k||0)+1}}
    if(g.st==='hit'&&g.ph>1.9)ev('pointerdown'),ev('pointerup'),V.dn=0;
    if(g.st==='final'&&g.ph>8)ev('pointerdown'),ev('pointerup');
    V.step();const s=g.st,p=g.ph,k=g.hits.length;
    if(s==='home')cap('ハンコを押すだけの\nゲームを作りました',62);
    else if(s==='hen'&&p>.15&&p<1.95)cap('まず、変身します',455);
    else if(k===2&&s==='aim')cap('冷蔵庫のプリンの\n持ち主を決める書類です',66);
    else if(s==='res'&&p>.35)cap('「絶対押印」開発中\n遊びたい人はコメントで',146);
    else cap();
    if(s==='res'&&++res>=75)V.end=1;
    return s==='home'||s==='hen'||s==='res'||s==='final'||(k===2&&(s==='intro'||s==='aim'))};
}
(async()=>{const br=await chromium.launch();
 const run=async sh=>{const p=await br.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});p.on('pageerror',e=>{console.error(e);process.exit(1)});
  await p.route('http://game.test/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));await p.addInitScript(init);await p.goto('http://game.test/');
  // 使う文字のフォントを先に読み込む
  await p.evaluate(async()=>{const s=document.documentElement.textContent;await Promise.all(['800 20px "Shippori Mincho B1"','500 20px "Zen Kaku Gothic New"','900 20px "Zen Kaku Gothic New"'].map(f=>document.fonts.load(f,s)));await document.fonts.ready});
  const keep=[];let shot=0;for(let i=0;i<1300;i++){const [k,e]=await p.evaluate(()=>[V.tick(),V.end]);if(k){keep.push(i);if((shot/15|0)%SHARD===sh)await p.screenshot({path:`${TMP}/${String(shot).padStart(5,'0')}.jpg`,type:'jpeg',quality:95});shot++}if(e)break}
  if(!sh){fs.writeFileSync(TMP+'/a.raw',Buffer.from(await p.evaluate(()=>V.wav()),'base64'));console.log(JSON.stringify(await p.evaluate(()=>__t.hits.map(h=>[h.a,h.s,h.k]))))}
  return keep};
 const ks=await Promise.all([...Array(SHARD).keys()].map(run));await br.close();const keep=ks[0];if(ks.some(k=>k.join()!==keep.join()))throw Error('コマがそろわない');
 // 音も同じところだけ残す（つなぎ目は短くなめらかに）
 const A=fs.readFileSync(TMP+'/a.raw'),N=1470,out=Buffer.alloc(keep.length*N*4);keep.forEach((f,j)=>{const cutIn=j&&keep[j-1]!==f-1,cutOut=j+1<keep.length&&keep[j+1]!==f+1,end=(keep.length-j)/20;for(let i=0;i<N;i++){let v=Math.min(1,(cutIn?i/N:1)*(cutOut?1-i/N:1),end-i/N/20);for(let c=0;c<2;c++){const o=(f*N+i)*4+c*2;out.writeInt16LE(o+1<A.length?A.readInt16LE(o)*v|0:0,(j*N+i)*4+c*2)}}});fs.writeFileSync(TMP+'/b.raw',out);
 execFileSync(FF,['-y','-loglevel','error','-framerate',FPS,'-i',TMP+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',TMP+'/b.raw','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-color_range','tv','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT].map(String));
 console.log(OUT,(keep.length/FPS).toFixed(1)+'秒');fs.rmSync(TMP,{recursive:true})})();
