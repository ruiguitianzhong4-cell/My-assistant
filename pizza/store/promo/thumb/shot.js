// 使い方: node th.js 名前 幅 高さ 倍率 '準備JS'
const{chromium}=require('playwright'),http=require('http'),fs=require('fs');const[,,n,w,h,d,js]=process.argv,ROOT='/home/user/My-assistant';
(async()=>{const s=http.createServer((q,r)=>{const f=ROOT+decodeURIComponent(q.url.split('?')[0]);fs.readFile(f.endsWith('/')?f+'index.html':f,(e,b)=>{r.writeHead(e?404:200,{'content-type':/html$|\/$/.test(f)?'text/html':/js$/.test(f)?'text/javascript':'application/octet-stream'});r.end(b)})}).listen(0);
const b=await chromium.launch(),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+d});p.setDefaultTimeout(90000);await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
await p.goto(`http://localhost:${s.address().port}/pizza/?test=1`);await p.waitForFunction(()=>window.G5);
await p.addStyleTag({content:'body>*:not(#cv){display:none!important}#fx{animation:none!important}'});
await p.evaluate(([js,d])=>{let q=7;Math.random=()=>(q=q*16807%2147483647)/2147483647;AC.R.setPixelRatio(d);AC.R.setSize(innerWidth,innerHeight);(0,eval)('G5.kind(0);'+js);G5.draw()},[js,+d]);
await p.screenshot({path:n+'.png'});await b.close();s.close();console.log(n)})()
