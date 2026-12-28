// 3本目「会長が、地球になりました」： node make3.js 出力.mp4 [ffmpeg]  ／ カバー： node make3.js cover 出力.jpg
// 本物のゲーム（../nemuri/index.html）を仮想の時計で1コマずつ進めて撮る。字幕だけ動画用。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const COVER=process.argv[2]==='cover',OUT=path.resolve(process.argv[COVER?3:2]),FF=process.argv[3]||'ffmpeg',FPS=30,SHARD=4,TMP=fs.mkdtempSync(path.join(os.tmpdir(),'neko-'));
let html=fs.readFileSync(path.join(__dirname,'../nemuri/index.html'),'utf8');
const rep=(a,b)=>{if(html.split(a).length<2)throw Error('見つからない: '+a);html=html.split(a).join(b)};
rep('devicePixelRatio||1,2)','devicePixelRatio||1,3)');
rep("if(/[?&]test\\b/.test(location.search))","");
// 投稿画面の説明文に隠れない高さへ、下の文字を上げる
rep("0,H*.88,50,(q-.25)*2.2)","0,H*.765,50,(q-.25)*3.4)");rep("if(q>.5)txt('（まだ寝ている）',0,H*.945","if(q>.4)txt('（まだ寝ている）',0,H*.945");rep("0,H*.945,18,","0,H*.815,21,");rep("g.translate(0,H*.46);g.scale(z,z)","g.translate(0,H*.45);g.scale(z,z)");
rep("function talk(){const y=VH*.8;","function talk(){const y=VH*.68;");rep("fude('全面承認',0,VH*.86","fude('全面承認',0,VH*.79");
rep("'……まだ、生きとるよ'","'……ばあさんか？'");
rep("if(Math.random()<(twice?1:","if(V.nod){V.nod=0;setB('open');bd=1.35}else if(Math.random()<(twice?1:");
rep('</style>','#snd{display:none!important}#cap{position:fixed;left:14px;right:14px;z-index:20;text-align:center;font:900 29px/1.3 var(--go);color:#fff;-webkit-text-stroke:8px #210709;paint-order:stroke fill;white-space:pre-line;pointer-events:none}</style>');
rep("hy-262,24+masa*16","hy-262,30+masa*22");rep('</body>','<div id="cap"></div></body>');
rep('fill(k){seals=[];','setWarn(){setB("warn")},calm(){bd=99;bt=.2},fill(k){seals=[];');
function init(){
  let seed=11;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let raf=[];const V=window.V={t:0,n:0,nod:0};window.requestAnimationFrame=f=>raf.push(f);
  window.AudioContext=function(){const c=new OfflineAudioContext(2,44100*50,44100);Object.defineProperty(c,'currentTime',{get:()=>V.t});Object.defineProperty(c,'state',{get:()=>'running'});c.resume=async()=>{};c.suspend=async()=>{};V.ac=c;return c};
  V.step=()=>{V.t+=1/30;const q=raf;raf=[];q.forEach(f=>f(V.t*1000))};
  V.wav=async()=>{const b=await OfflineAudioContext.prototype.startRendering.call(V.ac),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2);for(let i=0;i<l.length;i++){o[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  const cap=(s='',y=0)=>{const c=document.getElementById('cap');c.textContent=s;c.style.top=y+'px';c.style.fontSize=s.length>11?'23px':''};V.cap=cap;
  let ph='go',k=0,last=0;
  V.tick=()=>{const g=window.__t;k++;
    if(ph==='go'){Object.assign(g.S,{free:true,top:4,stage:3,loop:0});g.S.c='space';g.home();g.start();ph='skip'}
    if(ph==='skip'){if(g.st!=='play'){g.press();g.release()}else{g.calm();ph='quiet';k=0}}
    // 静かなオフィス → 1発目 → 飛ばしながら巨大化 → 起きかけ → 最後の1印
    if(ph==='quiet'&&k===24){g.press();ph='one'}
    if(ph==='one'){g.calm();if(g.n===1&&++last>16){g.fill(4);ph='mid'}}
    if(ph==='mid'){g.calm();if(g.n===6){g.fill(9);ph='big'}}
    if(ph==='big'){g.calm();if(g.n===11&&g.p>.45){V.nod=1;g.setWarn();ph='warn';k=0}}
    if(ph==='warn'){if(k===7)g.release();if(g.bs==='sleep'&&k>3){ph='wait';k=0}}
    if(ph==='wait'){g.calm();if(k===22){g.fill(13);g.press();ph='last'}}
    if(ph==='last'){if(g.st==='play')g.calm();else{g.release();ph='fin'}}
    V.step();const s=g.st,p=g.ph;
    if(ph==='quiet'||ph==='one'&&g.n===0)cap('30秒前の会長',452);
    else if(ph==='one'||ph==='mid'&&g.n<5)cap('頭にハンコを押すと…',452);
    else if(ph==='warn'||ph==='wait'&&k<18)cap(ph==='wait'?'……セーフ':g.bs==='warn'?'起きる！':'',452);
    else if(s==='wake'&&p>.55)cap('「上司が寝ている」開発中',56);
    else cap();
    V.tease=()=>cap('なぜ、こうなった？',58);
    const stopt=g.stop>0;
    if(s==='wake'&&p>2.1||s==='res')return'end';
    return ph==='skip'||ph==='go'?null:[s==='play'?ph:s,p];
  }}
(async()=>{const br=await chromium.launch();
 const run=async sh=>{const p=await br.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});p.on('pageerror',e=>{console.error(e);process.exit(1)});
  await p.route('http://game.test/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));await p.addInitScript(init);await p.goto('http://game.test/');await p.waitForLoadState('networkidle');
  await p.evaluate(async()=>{const s=document.documentElement.textContent;await Promise.all(['800 20px "Shippori Mincho B1"','500 20px "Zen Kaku Gothic New"','900 20px "Zen Kaku Gothic New"'].map(f=>document.fonts.load(f,s)));await document.fonts.ready});
  const all=[];let shot=0;
  // 長い所は間引く。[場面]→残す範囲（秒）
  const want=([s,p])=>s==='full'?(p>.05&&p<1.28)||(p>1.6&&p<2.45)||(p>2.8):s==='wake'?p>.1:true;
  for(let i=0;i<1500;i++){const e=await p.evaluate(()=>V.tick());if(e==='end')break;if(!e||!want(e))continue;all.push([i,...e]);const tease=e[0]==='full'&&e[1]>6&&e[1]<6.85;
    if(COVER){if(e[0]==='full'&&e[1]>6.6){await p.evaluate(()=>V.tease());await p.screenshot({path:OUT,type:'jpeg',quality:93});return}continue}
    const mine=(shot++/15|0)%SHARD===sh;if(!mine)continue;const f=`${TMP}/s${i}`;await p.screenshot({path:f+'.jpg',type:'jpeg',quality:95});if(e[0]==='full'&&e[1]>5.35){await p.evaluate(()=>V.tease());await p.screenshot({path:f+'t.jpg',type:'jpeg',quality:95})}}
  if(!sh)fs.writeFileSync(TMP+'/a.raw',Buffer.from(await p.evaluate(()=>V.wav()),'base64'));return all};
 if(COVER){await run(0);await br.close();return}
 const ks=await Promise.all([...Array(SHARD).keys()].map(run));await br.close();const all=ks[0];if(ks.some(k=>k.join()!==all.join()))throw Error('コマがそろわない');
 const tz=all.filter(x=>x[1]==='full'&&x[2]>5.62),seq=[...tz.map(x=>[x[0],'t']),...all.map(x=>[x[0],''])],keep=seq.map(x=>x[0]);
 let q='';all.forEach((x,j)=>{if(x[1]!==q){q=x[1];console.log(q,((j+tz.length)/FPS).toFixed(1)+'秒〜')}});
 seq.forEach(([i,t],j)=>fs.linkSync(`${TMP}/s${i}${t}.jpg`,`${TMP}/${String(j).padStart(5,'0')}.jpg`));
 const A=fs.readFileSync(TMP+'/a.raw'),N=1470,out=Buffer.alloc(keep.length*N*4);keep.forEach((f,j)=>{const cutIn=j&&keep[j-1]!==f-1,cutOut=j+1<keep.length&&keep[j+1]!==f+1,end=(keep.length-j)/20;for(let i=0;i<N;i++){const v=Math.min(1,(cutIn?i/N:1)*(cutOut?1-i/N:1),end-i/N/20);for(let c=0;c<2;c++){const o=(f*N+i)*4+c*2;out.writeInt16LE(o+1<A.length?A.readInt16LE(o)*v|0:0,(j*N+i)*4+c*2)}}});fs.writeFileSync(TMP+'/b.raw',out);
 execFileSync(FF,['-y','-loglevel','error','-framerate',FPS,'-i',TMP+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',TMP+'/b.raw','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-color_range','tv','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT].map(String));
 console.log(OUT,(keep.length/FPS).toFixed(1)+'秒');fs.rmSync(TMP,{recursive:true})})();
