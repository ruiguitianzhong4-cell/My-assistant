// 「部長年」の年賀状を、ゲームが実際に作る画像のまま取り出す
const L=require('./lib'),P=require('./plan'),fs=require('fs');(async()=>{const b=await L.launch(),p=await L.open(b,1);
const u=await p.evaluate(([s,k])=>{const mk=document.createElement.bind(document);document.createElement=t=>{const o=mk(t);if(t!='canvas')return o; // 3倍の細かさで描かせる
  const D=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width'),E=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height');
  Object.defineProperty(o,'width',{set:v=>D.set.call(o,v*3),get:()=>D.get.call(o)});Object.defineProperty(o,'height',{set:v=>E.set.call(o,v*3),get:()=>E.get.call(o)});
  const gc=o.getContext.bind(o);o.getContext=k=>{const x=gc(k);x.scale(3,3);return x};return o};
 begin(s);for(let i=0;i<6600&&G.st!='result';i++)tick(k);return document.getElementById('card').src},[P.SEED,P.SKILL]);fs.writeFileSync(process.argv[2],Buffer.from(u.split(',')[1],'base64'));await b.close()})()
