const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage();
fs.writeFileSync('th.html','<!DOCTYPE html><meta charset=utf-8><link rel=stylesheet href="font/rocknroll-one/package/400.css"><canvas id=c width=1080 height=1920></canvas><script src=ptext.js></script>');await p.goto('file://'+__dirname+'/th.html');
const u=await p.evaluate(async()=>{const F='"RocknRoll One"';await document.fonts.load('30px '+F,'ゾンビ1000体出してみた');const c=document.getElementById('c'),g=c.getContext('2d'),I=async s=>{const i=new Image();i.src=s;await i.decode();return i};g.imageSmoothingEnabled=false;
const im=await I('f/mega/00192.png'),z=5.2,k=im.width/270;g.fillStyle='#14101f';g.fillRect(0,0,1080,1920);g.drawImage(im,Math.round(540-135*z),Math.round(1230-385*z),270*z,480*z);
let q=g.createLinearGradient(0,0,0,1000);q.addColorStop(0,'#0b0a14f0');q.addColorStop(.6,'#0b0a1490');q.addColorStop(1,'#0b0a1400');g.fillStyle=q;g.fillRect(0,0,1080,1000);q=g.createLinearGradient(0,1380,0,1920);q.addColorStop(0,'#0b0a1400');q.addColorStop(1,'#0b0a14f0');g.fillStyle=q;g.fillRect(0,1380,1080,540);
const t=(s,y,w,col,d=0,r=0)=>{const m=ptext(s,F,30,col,1,d),z=w/m.width;g.save();g.translate(540,y);g.rotate(r);g.drawImage(m,-w/2,-m.height*z/2,w,m.height*z);g.restore()};
t('ゾンビ',400,560,'bone');t('1000体',650,960,'slime',1);const a=ptext('いける？',F,30,'bone',1);t('出してみた',895,860,'fire');
const L=await I('logo.png');g.drawImage(L,540-380,1480,760,760*L.height/L.width);return c.toDataURL()});
fs.writeFileSync('zondokan_02_thumb.png',Buffer.from(u.split(',')[1],'base64'));await b.close()})()
