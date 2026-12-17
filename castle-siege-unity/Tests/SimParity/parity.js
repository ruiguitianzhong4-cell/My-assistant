// ブラウザ版を同じ乱数・同じ操作で動かして経過を出力する
const {chromium}=require('playwright');
const [,,seed,dif,deck,steps]=process.argv;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.goto('file:///home/user/My-assistant/castle-siege/castle-siege-fixed.html');
const out=await p.evaluate(([seed,dv,deck,steps])=>{
 let s=+seed;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};
 Math.hypot=(a,b)=>Math.sqrt(a*a+b*b);Math.exp=x=>{let r=1,t=1;for(let i=1;i<=20;i++){t=t*x/i;r+=t}return r};
 dif=+dv;guided=false;const D0=deck.split(',');init(D0);tipOn=false;tut.on=false;tpz=false;
 let o='wx='+S.wx+' cd='+S.cd.join(',')+'\n',n=0;
 const L=i=>{let sh=0,sx=0,sy=0;for(const u of S.u){sh+=u.hp;sx+=u.x;sy+=u.y}return i+' t='+S.t+' hp='+S.hp+' pc='+S.pc+' cc='+S.cc+' n='+S.u.length+' sh='+sh+' sx='+sx+' sy='+sy+' th='+S.th.join('/')};
 for(let i=0;i<+steps&&!S.over;i++){
  for(const k of D0){const D=CFG.U[k];if(S.pc>=D.cost&&!atLim('p',k)){const f=fmOf(k)[0][0];S.pc-=D.cost;spawn('p',k,60+(n*47)%240,Math.max(420,Math.min(540,470)),f==='none'?null:f);n++;break}}
  for(const k of D0)castU('p',k);
  step(.03);
  if(i%50===0||S.over)o+=L(i)+'\n'}
 const et=document.getElementById('ot').textContent;o+='end='+(S.over?et.replace(/\d+秒.*$/,''):'-')+'\n';return o},[seed,dif,deck,steps]);
process.stdout.write(out);await b.close()})();
