// 撮影と字幕。node render.js 出力フォルダ → video.mp4（音なし）と events.json
const L=require('./lib'),P=require('./plan'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const out=process.argv[2],FONT=process.env.FONT,FPS=30;
const css=fs.readFileSync(FONT+'/400.css','utf8').replace(/src:[^;]*?([\w-]+\.woff2)[^;]*;/g,(m,f)=>`src:url(data:font/woff2;base64,${fs.readFileSync(FONT+'/files/'+f).toString('base64')}) format('woff2');`).replace(/(['"])Dela Gothic One\1/g,"'Cap'");
const setup=P=>{window.PLAN=P;const cv=document.getElementById('cv'),o=window.O2=document.createElement('canvas');o.width=1080;o.height=1920;const x=o.getContext('2d'),INK='#1a0d08';
  window.text=t=>{for(const[a,z,s,size,y,col]of PLAN.text){if(t<a-1e-6||t>=z-1e-6)continue;const q=Math.min(1,(t-a+.034)/.13),k=1+.25*(1-q);x.save();x.translate(540,y);x.scale(k,k);x.globalAlpha=Math.min(1,q*1.6);x.rotate(-.02);x.font=size+'px Cap';x.textAlign='center';x.textBaseline='middle';const w=x.measureText(s).width;if(w>1000)console.log('WIDE',s,w);x.fillStyle=INK;x.beginPath();x.roundRect(-w/2-34,-size*.72,w+68,size*1.44,22);x.fill();x.fillStyle=col;x.fillText(s,0,size*.03);x.restore()}};
  window.game=()=>{paint();x.drawImage(cv,0,0,1080,1920)};
  window.card=u=>{x.fillStyle='#12a5a0';x.fillRect(0,0,1080,1920);x.fillStyle='#25bdb4';for(let i=0;i<12;i++){const a=u*.12+i*.5236;x.beginPath();x.moveTo(540,865);x.arc(540,865,1400,a,a+.2618);x.fill()}
   const im=document.getElementById('card'),q=Math.min(1,u/.32),e=1-(1-q)**3,w=720,h=w*1.48;x.save();x.translate(540,865-(1-e)*1100);x.rotate(-.32*(1-e)+.015);x.fillStyle='#0004';x.fillRect(-w/2+14,-h/2+16,w,h);x.drawImage(im,-w/2,-h/2,w,h);x.strokeStyle=INK;x.lineWidth=10;x.strokeRect(-w/2,-h/2,w,h);x.restore()};
  window.snap=()=>o.toDataURL('image/jpeg',.96)};
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await L.launch();
 let p=await L.open(b,1); // 1回目：乱入の時刻を調べる
 const c1=await p.evaluate(([s,k])=>{begin(s);const r=[];let c=null;for(let i=0;i<6600&&G.st!='result';i++){tick(k);if(G.cut&&G.cut!==c)r.push([G.cut.k,G.cut.back?1:0,+T.toFixed(2)]);c=G.cut}return{r,win:G.fin[0],rank:G.rank}},[P.SEED,P.SKILL]);
 console.log(JSON.stringify(c1));await p.close();
 for(const c of P.cuts)if(c.k)c.src=c1.r.find(r=>r[0]==c.k&&r[1]==(c.back||0))[2]+.1;
 const jobs=[];P.cuts.forEach(c=>{const n0=Math.round(c.t*FPS),n1=Math.round((c.t+c.d)*FPS);for(let n=n0;n<n1;n++)jobs.push({n,s:c.card?null:c.src+(n-n0)/FPS,u:(n-n0)/FPS})});
 p=await L.open(b,2);p.on('console',m=>console.log(m.text())); // 2回目：同じレースを頭から走らせ、使うコマだけ撮る
 await p.addStyleTag({content:css});await p.evaluate(s=>document.fonts.load('80px Cap',s),P.text.map(a=>a[2]).join(''));
 await p.evaluate(setup,P);
 const frames=[],race=jobs.filter(j=>j.s!=null).sort((a,b)=>a.s-b.s);
 await p.evaluate(s=>begin(s),P.SEED);let ti=0;
 for(const j of race){const want=Math.round(j.s*60);const u=await p.evaluate(([n,k,t])=>{for(let i=0;i<n;i++)tick(k);game();text(t);return snap()},[want-ti,P.SKILL,j.n/FPS]);ti=want;frames[j.n]=u}
 await p.evaluate(k=>{for(let i=0;i<6600&&G.st!='result';i++)tick(k)},P.SKILL);
 await p.evaluate(()=>document.getElementById('card').decode());
 console.log(await p.evaluate(()=>document.getElementById('card').alt+G.rank));
 for(const j of jobs.filter(j=>j.s==null))frames[j.n]=await p.evaluate(([u,t])=>{card(u);text(t);return snap()},[j.u,j.n/FPS]);
 const ev=await p.evaluate(()=>EV);fs.writeFileSync(out+'/events.json',JSON.stringify({cuts:P.cuts,end:P.END,ev}));
 const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+FPS,'-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','15',out+'/video.mp4'],{stdio:['pipe','inherit','inherit']});
 for(const u of frames)f.stdin.write(Buffer.from(u.split(',')[1],'base64'));f.stdin.end();await new Promise(r=>f.on('close',r));await b.close();console.log('frames',frames.length)})().catch(e=>{console.log(e);process.exit(1)});
