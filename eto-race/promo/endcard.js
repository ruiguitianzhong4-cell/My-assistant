// 最後の紹介カード（ゲームのタイトル画面の絵＋紹介文）。GAME=… FONT=… node endcard.js 完成.mp4 秒数
const L=require('./lib'),fs=require('fs'),{spawn}=require('child_process');const[out,sec]=process.argv.slice(2),FONT=process.env.FONT;
(async()=>{const b=await L.launch(),p=await L.open(b,2);
 const css=fs.readFileSync(FONT+'/400.css','utf8').replace(/src:[^;]*?([\w-]+\.woff2)[^;]*;/g,(m,f)=>`src:url(data:font/woff2;base64,${fs.readFileSync(FONT+'/files/'+f).toString('base64')}) format('woff2');`).replace(/(['"])Dela Gothic One\1/g,"'Cap'");
 const T=[[0,'未、未定。',176,250,'#ffffff',0],[.35,'2027年の干支は、',74,1215,'#ffffff',0],[.35,'レースで決めます。',74,1310,'#ffffff',0],[.9,'関係ない人も来ます。',84,1420,'#ffd23c',0],[1.6,'無料・ダウンロードなし',58,1545,'#ffffff',1],[1.6,'プロフィールのリンクから',58,1650,'#ffd23c',1]];
 await p.addStyleTag({content:css});await p.evaluate(s=>document.fonts.load('80px Cap',s),T.map(a=>a[1]).join('')+'ひつじみてい');
 await p.evaluate(T=>{const cv=document.getElementById('cv'),o=document.createElement('canvas');o.width=1080;o.height=1920;const x=o.getContext('2d'),I='#1a0d08';
  window.card=t=>{G.step(1/30);paint();x.drawImage(cv,0,0,1080,1920);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
   for(const[a,s,z,y,c,box]of T){if(t<a)continue;const q=Math.min(1,(t-a)/.14+.25),k=1+.3*(1-q);x.save();x.translate(540,y);x.scale(k,k);x.globalAlpha=q;x.font=z+'px Cap';const w=x.measureText(s).width;
    if(box){x.fillStyle=I;x.beginPath();x.roundRect(-w/2-30,-z*.78,w+60,z*1.56,18);x.fill()}else{x.strokeStyle=I;x.lineWidth=z*.2;x.strokeText(s,0,0)}x.fillStyle=c;x.fillText(s,0,0);
    if(z>150){x.font='34px Cap';x.lineWidth=10;const u=w/5;for(const[r,i]of[['ひつじ',.5],['み',2.5],['てい',3.5]]){const X=-w/2+u*i;x.strokeText(r,X,-118);x.fillStyle='#fff';x.fillText(r,X,-118)}}x.restore()}
   return o.toDataURL('image/jpeg',.96)}},T);
 const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','14','-preset','fast',out],{stdio:['pipe','inherit','inherit']});
 for(let n=0;n<sec*30;n++)f.stdin.write(Buffer.from((await p.evaluate(t=>card(t),n/30)).split(',')[1],'base64'));f.stdin.end();await new Promise(r=>f.on('close',r));await b.close()})().catch(e=>{console.log(e);process.exit(1)});
