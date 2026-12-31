// 「部長年」の年賀状を、ゲームが実際に作る画像のまま取り出す
const L=require('./lib'),P=require('./plan'),fs=require('fs');(async()=>{const b=await L.launch(),p=await L.open(b,1);
const u=await p.evaluate(([s,k])=>{begin(s);for(let i=0;i<6600&&G.st!='result';i++)tick(k);return document.getElementById('card').src},[P.SEED,P.SKILL]);fs.writeFileSync(process.argv[2],Buffer.from(u.split(',')[1],'base64'));await b.close()})()
