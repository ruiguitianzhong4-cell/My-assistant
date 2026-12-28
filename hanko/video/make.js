// 紹介動画を作る： node make.js good|bad 出力.mp4 [ffmpegのパス]  ／ カバー画像： node make.js cover 出力.jpg
// good=まっすぐ押す（YouTube用） bad=曲げて地球を割る（インスタ用）
// 2本目（共用）： node make.js boss 出力.mp4 [ffmpegのパス]  ／ カバー画像： node make.js cover2 出力.jpg　（一番高い衣装＝部長のスーツを買う）
// 本物のゲームを仮想の時計で1コマずつ進めて撮る。音はゲームの音をオフラインで書き出す。
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const MODE=process.argv[2],OUT=path.resolve(process.argv[3]),FF=process.argv[4]||'ffmpeg',FPS=30,SHARD=4,COVER=MODE.startsWith('cover'),BOSS=MODE==='boss',TMP=fs.mkdtempSync(path.join(os.tmpdir(),'hanko-'));
let html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const rep=(a,b)=>{if(!html.includes(a))throw Error('見つからない: '+a);html=html.replace(a,b)};
rep('devicePixelRatio||1,2)','devicePixelRatio||1,3)');           // 1080×1920 で撮る
rep('docs=DOCS.map(pick)','docs=[DOCS[0][0],DOCS[1][1],DOCS[2][0]]'); // 最後はプリン
rep("say:bow?'きみ、わかってるねえ':pick(SAY.find(x=>av>=x[0])[1])","say:SAY.find(x=>av>=x[0])[1][0]");
if(MODE==='cover'){rep("txt(h.s<45?'却下':'承認',0,0,128,PAPER,{st:SHU,sw:22})","0");
 rep('home();requestAnimationFrame(frame);',`window.cover=()=>{S.f='fire';hits=[0,0,{a:19,s:8,m:3,x:0}];doc=2;show('');g.setTransform(SC,0,0,SC,cv.width/2,0);const D=.04;go('final');ph=F.hitE;for(let i=0;i<18;i++){T+=D;ph+=D;g.setTransform(SC,0,0,SC,cv.width/2,-VH*.07*SC);final(D)}g.setTransform(SC,0,0,SC,cv.width/2,0);txt('ハンコが曲がっただけ',0,VH*.238,33,PAPER,{st:INK,sw:10,max:340});txt('却下',0,VH*.365,112,PAPER,{st:SHU,sw:22})};`)}
if(MODE==='cover2')rep('home();requestAnimationFrame(frame);',`window.cover=()=>{const y=VH*.6;show('');T=0;g.setTransform(SC,0,0,SC,cv.width/2,0);bgRed(0,y);circ(0,y,150,SHU);circ(0,y,142,GOLD);circ(0,y,132,DEEP);for(const [x,q,r] of[[-165,.13,26],[150,.08,18],[-60,.06,12],[60,.16,14],[172,.27,12],[-172,.46,15],[170,.47,24],[-150,.76,13],[158,.72,15]])star(x,VH*q,r,q>.3?GOLD:'#fff1b8');g.save();g.translate(0,y);g.scale(2.7,2.7);g.translate(0,240);hero('boss',0,{L:[-52,-100],R:[52,-100]});g.restore();txt('一番高い衣装を',0,VH*.262,45,PAPER,{st:INK,sw:14,max:320});txt('買いました',0,VH*.342,54,GOLD,{st:INK,sw:15,max:320})};`);
if(MODE==='boss'){rep('pick(BSAY)','BSAY[0]');rep('を購入。経費では','を購入。\\n経費では');   // 一言を固定。購入の文は途中で折れないように
 // 衣装画面の一覧を、投稿画面のボタンや説明文に隠れない高さへ上げる
 rep('</style>','#ward{padding:0 24px 166px 10px!important;transform-origin:310px 474px}#ward .panel{height:290px!important}#msg{white-space:pre-line;font-size:16px!important;font-weight:900;line-height:1.35!important}#cv{transform-origin:50% 100%}#cap2{position:fixed;left:0;right:0;top:481px;z-index:20;text-align:center;font:900 15px/1.4 var(--go);color:#fff;-webkit-text-stroke:5px #210709;paint-order:stroke fill;pointer-events:none}</style>');
 rep('</body>','<div id="cap2"></div></body>')}
rep('if(/[?&]test\\b/.test(location.search))','');
rep('</style>',`#snd,#home h1,#home>p{display:none}#cap{position:fixed;left:20px;right:20px;z-index:20;text-align:center;font:900 29px/1.35 var(--go);color:#fff;-webkit-text-stroke:7px #210709;paint-order:stroke fill;white-space:pre-line;pointer-events:none}</style>`);
rep('</body>','<div id="cap"></div></body>');
function init(MODE){
  let seed=7;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let raf=[],iv=[];const V=window.V={t:0};window.requestAnimationFrame=f=>raf.push(f);window.setInterval=f=>iv.push(f);
  window.AudioContext=function(){const c=new OfflineAudioContext(2,44100*45,44100);Object.defineProperty(c,'currentTime',{get:()=>V.t});Object.defineProperty(c,'state',{get:()=>'running'});c.resume=async()=>{};c.suspend=async()=>{};V.ac=c;return c};
  V.step=()=>{V.t+=1/30;iv.forEach(f=>f());const q=raf;raf=[];q.forEach(f=>f(V.t*1000))};
  V.wav=async()=>{const b=await OfflineAudioContext.prototype.startRendering.call(V.ac),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2);for(let i=0;i<l.length;i++){o[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  // 1コマ進めて、撮るコマなら true
  let n=0,home=0,res=0;const cap=(s='',y=0)=>{const c=document.getElementById('cap');c.textContent=s;c.style.top=y+'px'};
  const ev=k=>document.getElementById('cv').dispatchEvent(new PointerEvent(k,{isPrimary:true,pointerId:1,bubbles:true}));
  // 2本目：衣装画面で「部長のスーツ」を買い、着替えてそのまま始める（n=コマ数）
  const $=i=>document.getElementById(i),BUY=46,GO=82,shop=()=>{
    if(n===1)Object.assign(window.__t.S,{pt:1200,free:false}),$('wardB').click();
    if(n===BUY)$('c-boss').click();
    if(n===GO)$('wardX').click(),$('go').click()},
   shopCam=()=>{const on=n<GO,eo=t=>1-(1-Math.max(0,Math.min(1,t)))**3,row=$('c-boss'),l=$('list'),b=n>=BUY,e=eo((n-BUY)/11);
    $('cv').style.transform=on&&e<1?`scale(${1.9-.9*e})`:'';   // 買うまでは背景に寄り、買ったら引いて着替えた姿を見せる
    $('cap2').textContent=on&&!b?'朱肉＝遊んでためるポイント':'';if(!on)return;
    $('ward').style.transform=`scale(${1+.03*(b?1-e:eo((n-1)/14))})`;l.scrollTop+=row.getBoundingClientRect().bottom-l.getBoundingClientRect().bottom;
    row.style.boxShadow=b?'':`inset 0 0 0 ${2.5+1.5*Math.cos(n*.42)}px #f3c659`;row.style.background=b?'':'#6d1a18'};
  V.tick=()=>{const g=window.__t;
    if(!n++){Object.assign(g.S,{c:'suit',s:'plain',f:'fire'});ev('pointerdown');ev('pointerup')}   // 触れて音を始める
    if(MODE==='boss')shop();
    if(g.st==='home'&&++home>38)g.S.c='armor',document.getElementById('go').click();
    if(g.st==='aim'){
      if(!V.dn){if(MODE==='bad'?g.ang>19&&g.ang>V.pa&&g.ph>1.7:g.ph>.15){ev('pointerdown');V.dn=1;V.a=g.ph}}
      else if(MODE==='bad'?g.ph-V.a>.13&&g.ang>18:g.ph-V.a>1.15&&Math.abs(g.ang)<1&&Math.abs(g.ox)<7){ev('pointerup');V.dn=0}
      V.pa=g.ang}
    if(g.st==='hit'&&g.ph>1.9)ev('pointerdown'),ev('pointerup'),V.dn=0;
    if(g.st==='final'&&g.ph>7.9)ev('pointerdown'),ev('pointerup');
    V.step();const s=g.st,p=g.ph,k=g.hits.length,bad=MODE==='bad';
    if(MODE==='boss'){shopCam();
      if(s==='ward'&&n<BUY)cap('一番高い衣装を\n買いました',84);
      else if(k===2&&s==='aim')cap('書類は、プリンの件',230);
      else if(s==='boss'&&p>1.5)cap('「絶対押印」開発中',126);
      else cap()}
    else if(s==='home')cap(bad?'まっすぐ押すだけの\nゲームです':'ハンコを押すだけの\nゲームを作りました',62);
    else if(s==='hen'&&p<1.95)cap('まず、変身します',385);
    else if(k===2&&s==='aim')cap('書類は\n冷蔵庫のプリンの件',72);
    else if(s==='boss'&&p>1.2)cap('「絶対押印」開発中',122);
    else if(s==='final'&&bad&&p>3.75&&p<5)cap('地球、割れました',262);
    else cap();
    V.tease=()=>cap(bad?'ハンコが曲がった結果':'ハンコを押すゲームです',262);
    if(s==='res')V.end=1;
    // 撮る候補だけ返す。[場面, 経過秒]
    return s==='home'||s==='ward'||s==='hen'||s==='final'||s==='boss'||(k===2&&s==='aim')?[s,p]:null};
}
(async()=>{const br=await chromium.launch();
 const run=async sh=>{const p=await br.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});p.on('pageerror',e=>{console.error(e);process.exit(1)});
  await p.route('http://game.test/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));await p.addInitScript(init,MODE);await p.goto('http://game.test/');
  // 使う文字のフォントを先に読み込む
  await p.evaluate(async()=>{const s=document.documentElement.textContent;await Promise.all(['800 20px "Shippori Mincho B1"','500 20px "Zen Kaku Gothic New"','900 20px "Zen Kaku Gothic New"'].map(f=>document.fonts.load(f,s)));await document.fonts.ready});
  if(COVER){await p.evaluate(()=>{V.step();cover()});await p.screenshot({path:OUT,type:'jpeg',quality:93});return}
  const all=[];let shot=0;const want=([s,p])=>BOSS?s!=='final'||(p>.3&&p<1.65)||(p>2.65&&p<6.35)||(p>6.7&&p<7.5):s==='hen'?(p>.1&&p<.68)||(p>1.35&&p<3.0):s==='final'?p<1.95||p>2.25:true;
  for(let i=0;i<1300;i++){const [k,e]=await p.evaluate(()=>[V.tick(),V.end]);
    if(e)break;if(!k||!want(k))continue;all.push([i,...k]);const mine=(shot++/15|0)%SHARD===sh;if(!mine)continue;
    const f=`${TMP}/s${i}`;await p.screenshot({path:f+'.jpg',type:'jpeg',quality:95});
    if(!BOSS&&k[0]==='final'&&k[1]>3.3&&k[1]<4.6){await p.evaluate(()=>V.tease());await p.screenshot({path:f+'t.jpg',type:'jpeg',quality:95})}}
  if(!sh){fs.writeFileSync(TMP+'/a.raw',Buffer.from(await p.evaluate(()=>V.wav()),'base64'));console.log(JSON.stringify(await p.evaluate(()=>__t.hits.map(h=>[h.a,h.s,h.k]))))}
  return all};
 if(COVER){await run(0);await br.close();return}
 const ks=await Promise.all([...Array(SHARD).keys()].map(run));await br.close();const all=ks[0];if(ks.some(k=>k.join()!==all.join()))throw Error('コマがそろわない');
 // 並べる：一番派手な瞬間を先に見せてから、本編へ
 const tz=all.filter(x=>!BOSS&&x[1]==='final'&&x[2]>3.3&&x[2]<4.6),aim=all.filter(x=>x[1]==='aim').slice(BOSS?-36:-57),seq=[...tz.map(x=>[x[0],'t']),...all.filter(x=>x[1]!=='aim'||aim.includes(x)).map(x=>[x[0],''])],keep=seq.map(x=>x[0]);
 seq.forEach(([i,t],j)=>fs.linkSync(`${TMP}/s${i}${t}.jpg`,`${TMP}/${String(j).padStart(5,'0')}.jpg`));
 // 音も同じところだけ残す（つなぎ目は短くなめらかに）
 const A=fs.readFileSync(TMP+'/a.raw'),N=1470,out=Buffer.alloc(keep.length*N*4);keep.forEach((f,j)=>{const cutIn=j&&keep[j-1]!==f-1,cutOut=j+1<keep.length&&keep[j+1]!==f+1,end=(keep.length-j)/20;for(let i=0;i<N;i++){let v=Math.min(1,(cutIn?i/N:1)*(cutOut?1-i/N:1),end-i/N/20);for(let c=0;c<2;c++){const o=(f*N+i)*4+c*2;out.writeInt16LE(o+1<A.length?A.readInt16LE(o)*v|0:0,(j*N+i)*4+c*2)}}});fs.writeFileSync(TMP+'/b.raw',out);
 execFileSync(FF,['-y','-loglevel','error','-framerate',FPS,'-i',TMP+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',TMP+'/b.raw','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-color_range','tv','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT].map(String));
 console.log(OUT,(keep.length/FPS).toFixed(1)+'秒');fs.rmSync(TMP,{recursive:true})})();
