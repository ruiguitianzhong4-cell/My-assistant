const {chromium}=require('playwright');const D=process.argv[2];
const css=`*{margin:0}body{font-family:"Noto Sans CJK JP",sans-serif;overflow:hidden}
.t{font-weight:900;background:linear-gradient(#fff3b0,#ffc21a);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 0 #1a1430) drop-shadow(0 0 14px rgba(0,0,0,.6));text-align:center}
.c{font-weight:900;color:#fff;-webkit-text-stroke:10px #1a1430;paint-order:stroke fill;text-align:center}
.p{font-weight:900;background:#ffc21a;color:#1a1430;border-radius:999px;display:inline-block}`;
const pages={
 'thumb-vertical-1080x1920':[1080,1920,`<div style="width:1080px;height:1920px;background:url(field.png) center/cover;position:relative">
  <div style="position:absolute;inset:0;background:linear-gradient(rgba(10,12,30,.75),rgba(10,12,30,0) 22%,rgba(10,12,30,0) 55%,rgba(10,12,30,.92))"></div>
  <div class="c" style="position:absolute;top:110px;width:100%;font-size:96px;line-height:1.2">並べ方で<br>城を落とせ！</div>
  <div style="position:absolute;bottom:170px;width:100%;text-align:center"><div class="t" style="font-size:200px">陣形攻城戦</div>
  <div class="p" style="font-size:58px;padding:16px 46px;margin-top:30px">無料で遊べる</div></div></div>`],
 'thumb-1280x720':[1280,720,`<div style="width:1280px;height:720px;background:url(field.png) 0% 68%/cover;position:relative">
  <div style="position:absolute;inset:0;background:linear-gradient(270deg,rgba(10,12,30,.94),rgba(10,12,30,.6) 50%,rgba(10,12,30,0) 75%)"></div>
  <div style="position:absolute;right:50px;top:120px;text-align:right"><div class="c" style="font-size:64px;text-align:right">並べ方で城を落とせ！</div>
  <div class="t" style="font-size:150px;text-align:right;margin-top:10px">陣形攻城戦</div>
  <div class="p" style="font-size:42px;padding:12px 36px;margin-top:30px">無料で遊べる</div></div></div>`]};
(async()=>{const b=await chromium.launch();
 for(const [n,[w,h,html]] of Object.entries(pages)){const p=await b.newPage({viewport:{width:w,height:h}});
  await p.goto('file://'+D+'/blank.html');await p.setContent('<style>'+css+'</style>'+html,{waitUntil:'load'});await p.waitForTimeout(300);
  await p.screenshot({path:D+'/'+n+'.png'});await p.close()}
 await b.close()})();
