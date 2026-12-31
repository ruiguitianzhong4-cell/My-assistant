// サムネ。CARD=大きい年賀状 FONT=… node thumb.js 出力.png 大きさ(1か.84)
const {chromium}=require('playwright'),fs=require('fs');const FONT=process.env.FONT,[,,out,z]=process.argv;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
const css=fs.readFileSync(FONT+'/400.css','utf8').replace(/src:[^;]*?([\w-]+\.woff2)[^;]*;/g,(m,f)=>`src:url(data:font/woff2;base64,${fs.readFileSync(FONT+'/files/'+f).toString('base64')}) format('woff2');`).replace(/(['"])Dela Gothic One\1/g,"'Cap'");
await p.setContent(`<style>${css}*{margin:0}</style><canvas id=c width=1080 height=1920></canvas><img id=i src="data:image/png;base64,${fs.readFileSync(process.env.CARD).toString('base64')}" hidden>`);
await p.evaluate(async z=>{const T=['来年の干支、','部長！？','自作ゲームで絶叫実況'];await document.fonts.load('80px Cap',T.join(''));const im=document.getElementById('i');await im.decode();const x=c.getContext('2d'),I='#1a0d08';
 x.fillStyle='#e0261b';x.fillRect(0,0,1080,1920);x.fillStyle='#f04a2c';for(let i=0;i<14;i++){const a=i*.4488;x.beginPath();x.moveTo(540,1130);x.arc(540,1130,1700,a,a+.2244);x.fill()}
 x.translate(540,960);x.scale(z,z);x.translate(-540,-960);
 const S=im.naturalWidth/800,w=800,h=w*850/800;x.save();x.translate(540,1150);x.rotate(-.06);x.fillStyle='#0005';x.fillRect(-w/2+20,-h/2+24,w,h);x.drawImage(im,0,0,800*S,850*S,-w/2,-h/2,w,h);x.strokeStyle=I;x.lineWidth=16;x.strokeRect(-w/2,-h/2,w,h);x.restore();
 x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 const t=(s,y,size,col,r=0)=>{x.save();x.translate(540,y);x.rotate(r);x.font=size+'px Cap';for(const[k,q]of[['#fff',.4],[I,.24]]){x.strokeStyle=k;x.lineWidth=size*q;x.strokeText(s,0,0)}x.fillStyle=col;x.fillText(s,0,0);x.restore()};
 t(T[0],285,140,'#fff',-.03);t(T[1],510,232,'#ffd23c',-.03);t(T[2],1660,84,'#fff',-.02)},+z);
await p.screenshot({path:out});await b.close()})()
