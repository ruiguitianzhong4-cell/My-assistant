// 26秒版の字幕。筆書きの書体（Yuji Boku, OFL）を、にじませて震わせる。後半ほど強く壊れる。
// OUT=一時フォルダ FONT=@fontsource/yuji-boku の場所 node cap25.js → OUT/c_0000.png …（透明）
const{chromium}=require('playwright');const fs=require('fs');const{OUT,FONT}=process.env;
// [開始コマ, 終わり, HTML, 上からの位置%, 大きさ, 歪み, 震え]  <b>=赤
const C=[[0,60,'あなたは、<br>焼く前のピザ。',7,45,3,.4],[60,180,'焼かれたくない。<br>逃げます。',7,45,3.5,.6],[180,240,'火を吐かれても、<br>逃げます。',7,45,4.5,1],
[240,275,'職人が、',7,48,3,.3],[275,320,'職人が、<br><b>本気</b>を出しました。',6,45,8,2.6],[320,440,'店の中も、<br>逃げます。',7,46,5.5,1.3],[440,536,'<b>目から何か</b>出ても、<br>逃げます。',7,44,6.5,1.7],
[536,635,'お客様も、<br><b>食べる気</b>です。',7,47,8,2.4],[635,735,'<b>捕まると、</b>',7,60,9,3],[741,783,'<b style="writing-mode:vertical-rl;letter-spacing:.02em">焼かないで。</b>',11,86,6,1.8]];
const SUB=[13,57,'ご注文、入りました。',63,34,3,.4];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:432,height:768},deviceScaleFactor:2.5});
 const css=fs.readFileSync(FONT+'/index.css','utf8').replace(/url\(\.\/(files\/[^)]+\.woff2)\)/g,(m,x)=>`url(data:font/woff2;base64,${fs.readFileSync(FONT+'/'+x).toString('base64')})`);
 await p.setContent(`<style>${css}body{margin:0;background:transparent}div{position:absolute;left:-20px;right:-20px;text-align:center;font-family:'Yuji Boku';line-height:1.24;white-space:nowrap;color:#fff3dc;filter:url(#r)}b{font-weight:400;color:#f01414;font-size:1.12em}</style>
 <svg width="0" height="0" style="position:absolute"><filter id="r" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".07 .1" numOctaves="3" result="n"/><feDisplacementMap id="d" in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" result="d"/><feMorphology in="d" operator="dilate" radius="2.6" result="o"/><feFlood flood-color="#0b0202"/><feComposite in2="o" operator="in" result="k"/><feGaussianBlur in="o" stdDeviation="5" result="g"/><feFlood flood-color="#000" flood-opacity=".75"/><feComposite in2="g" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="k"/><feMergeNode in="d"/></feMerge></filter></svg><div id="a"></div>`);
 await p.evaluate(async t=>{const a=document.getElementById('a');a.innerHTML=t;await document.fonts.ready;await new Promise(r=>setTimeout(r,300));a.innerHTML=''},C.map(c=>c[2]).join('')+SUB[2]);
 const shot=async(c,k,f)=>{await p.evaluate(([c,k])=>{const a=document.getElementById('a'),r=()=>Math.sin(k*12.9+c[0]+(r.n=(r.n||0)+1)*7.7);if(!c[2]){a.innerHTML='';return}a.innerHTML=c[2];a.style.top=c[3]+'%';a.style.fontSize=c[4]+'px';document.querySelector('feTurbulence').setAttribute('seed',k*3+c[0]%50+1);document.getElementById('d').setAttribute('scale',c[5]);a.style.transform=`translate(${r()*c[6]}px,${r()*c[6]}px) rotate(${r()*c[6]*.28}deg)`},[c,k]);await p.screenshot({path:f,omitBackground:true})};
 await shot([0,0,''],0,OUT+'/cx.png');
 const N=5,link=(to,f)=>{try{fs.unlinkSync(f)}catch(e){}fs.symlinkSync(to,f)},z=i=>String(i).padStart(4,'0');
 for(let i=0;i<783;i++){link('cx.png',`${OUT}/c_${z(i)}.png`);link('cx.png',`${OUT}/e_${z(i)}.png`)}
 for(const[j,c]of C.entries()){for(let k=0;k<N;k++)await shot(c,k,`${OUT}/cv${j}_${k}.png`);for(let i=c[0];i<c[1];i++)link(`cv${j}_${(i/3|0)%N}.png`,`${OUT}/c_${z(i)}.png`)}
 for(let k=0;k<N;k++)await shot(SUB,k,`${OUT}/cs_${k}.png`);for(let i=SUB[0];i<SUB[1];i++)link(`cs_${(i/3|0)%N}.png`,`${OUT}/e_${z(i)}.png`);
 await b.close();console.log('字幕OK')})();
