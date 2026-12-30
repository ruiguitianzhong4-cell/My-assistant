// 音と曲。全部その場で計算して作る（音源ファイルなし）
(()=>{
let now=null,A,out,mg,cur=null,B={},on=true;const R=22050,S=Math.sin,E=Math.exp,W=2*Math.PI,N=()=>Math.random()*2-1;
const buf=(s,f)=>{const n=Math.floor(R*s),b=A?A.createBuffer(1,n,R):new AudioBuffer({length:n,sampleRate:R,numberOfChannels:1}),d=b.getChannelData(0);f(d,d.length);return b};
// 曲：8分の6。lv 0=上機嫌 1=音が外れだす 2=追跡 3=錯乱 4=崩壊 5=最後の数秒。step=8分音符の秒
function song(step,lv){
  const ch=[[57,60,64],[52,56,59],[57,60,64],[52,56,59],[50,53,57],[57,60,64],[52,56,59],[57,60,64]],n=48,L=Math.floor(n*step*R);let sd=11+lv;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  return buf(n*step,d=>{
    const put=(t,l,f)=>{const o=Math.floor(t*R),k=Math.floor(l*R);for(let i=0;i<k;i++)d[(o+i)%L]+=f(i/R,i/k)};
    const pl=(t,m,v,l,br)=>{const f=440*2**((m-69+(lv?(rn()-.5)*.35*lv:0))/12);put(t,l,q=>v*E(-q*(5/l))*Math.min(1,q*300)*(S(W*f*q)+.5*S(W*2*f*q)*E(-q*9)+br*S(W*3*f*q)*E(-q*14)))};
    const box=(t,m,v)=>{const f=440*2**((m-69)/12)*(1+.018*lv*(rn()-.5));put(t,.7,q=>v*E(-q*6)*(S(W*f*q+.8*S(W*f*3.98*q)*E(-q*8))))};
    const voice=(t,m,l,v)=>{for(const dt of[-.17,0,.21]){const f=440*2**((m-69+dt)/12);put(t,l,(q,u)=>{const e=S(Math.PI*u)**.6,vb=.012*S(W*5.7*q+dt*9)*f;let x=0;for(let h=1;h<9;h++){const F=h*f,a=E(-(((F-760)/260)**2))+.7*E(-(((F-1250)/320)**2))+.12/h;x+=a*S(W*F*q+h*vb*.5)}return v*e*x})}};
    const thud=(t,v,f0=55)=>put(t,.16,q=>v*S(W*(f0*q+1.2*(1-E(-q*40))))*E(-q*22)),snap=(t,v)=>put(t,.07,q=>v*N()*E(-q*70)),scr=(t,l,v)=>put(t,l,(q,u)=>v*u*u*(S(W*(700+900*u)*q+4*S(W*31*q))+S(W*(742+960*u)*q)));
    for(let b=0;b<8;b++){let c=ch[b].slice();const t0=b*6*step,bar=6*step;if(lv>=3&&b%2)c=c.map(x=>x+6);if(lv>=4)c=c.map(x=>x+(b%3));
      pl(t0,c[0]-24,.2,.5,.2);pl(t0+3*step,(lv>=1&&b%4===3?c[0]+6:c[2])-24,.15,.4,.2);
      for(const k of[1,2,4,5]){pl(t0+k*step,c[1],.05,.22,.3);pl(t0+k*step,c[2]+(lv>=1&&k===5?1:0),.05,.22,.3)}
      const seq=[c[0]+12,c[1]+12,c[2]+12,c[1]+12+(b%2),c[2]+12,c[0]+24];
      seq.forEach((m,i)=>{if(lv>=2||[0,2,3,5].includes(i)){pl(t0+i*step,m,lv>=2?.08:.075,.34,.5);if(lv===1&&b>3)pl(t0+i*step+.018,m+1,.045,.3,.5)}
        if(lv>=2)pl(t0+(i+.5)*step,m-(lv>=3?i%2:0),.036,.14,.6);if(lv>=3)box(t0+(i+.5)*step,m+12+(i%3===2?1:0),.05);if(lv>=4){box(t0+(i+.25)*step,c[0]+30-i*2-(b%2),.045);box(t0+(i+.75)*step,c[0]+24+i*3,.045)}});
      if(lv===1&&b%4===3)for(let i=0;i<6;i++)box(t0+i*step,c[2]+24-i,.05);
      if(lv>=2){for(const k of[0,3])thud(t0+k*step,.22+.05*(lv-2));for(const k of[2,5])snap(t0+k*step,.06+.03*(lv-2))}
      if(lv>=3){voice(t0,c[0],bar*.5,.05);voice(t0+bar*.5,c[0]+(b%2?6:1),bar*.48,.05);voice(t0,c[0]+(lv>=4?1:7),bar*.5,.035)}
      if(lv===5){ // 笑い声、ずり上がる音、駆け回る鍵盤、つまずく拍
        for(let i=0;i<6;i++)voice(t0+i*step,c[0]+(b%2?19-i*2:12+i),step*.62,.085);
        for(let i=0;i<24;i++){const m=b%2?93-i:69+i;pl(t0+i*step/4,m+(i%3===2?6:0),.05,.13,.7)}
        put(t0,bar,(q,u)=>.05*S(Math.PI*u)*(S(W*(160*q+(300+40*b)*q*q))+S(W*(169*q+(318+40*b)*q*q))));
        for(let i=0;i<12;i++)snap(t0+i*step/2,i%3?.09:.16);if(b%4===3)for(let i=0;i<16;i++){thud(t0+bar*.5+i*bar/32,.3,60+i*7);box(t0+bar*.5+i*bar/32,c[0]+24+(i%2)*6,.08)}}
      if(lv>=4){for(let i=0;i<12;i++)thud(t0+i*step/2,.13+.1*(i%3===0),48+i*2);voice(t0,c[0]+13,bar*.9,.035)}
      if(lv>=3&&b%4===3)scr(t0+bar*.4,bar*.6,.03*(lv-1))}
    if(lv>=3){const k=1.2+.8*(lv-3);for(let i=0;i<L;i++)d[i]=(lv===5?.8:.68)*Math.tanh(d[i]*k*1.25)/k}})}
function make(){
  const nz=(s,a,dk,g)=>buf(s,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*a;d[i]=g*l*E(-t*dk)*Math.min(1,t*300)}});
  B.pat=buf(.3,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.14;d[i]=.6*S(W*(70*t+1.4*(1-E(-t*32))))*E(-t*17)+l*E(-t*30)}});
  B.slam=buf(.9,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.3;d[i]=Math.tanh(1.7*S(W*(44*t+3*(1-E(-t*22))))*E(-t*6)+1.8*l*E(-t*14))*.85}});
  B.flop=buf(.14,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.2;d[i]=.3*S(W*(150*t-260*t*t))*E(-t*34)+.35*l*E(-t*50)}});
  B.splat=buf(.4,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*(.4*E(-t*9)+.04);d[i]=l*1.1*E(-t*11)*(.6+.4*S(W*31*t))+.3*S(W*(190*t-300*t*t))*E(-t*18)}});
  B.boing=buf(.32,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.34*S(W*(180*t+260*t*t)+2*S(W*19*t))*E(-t*9)*Math.min(1,t*120)}});
  B.whoosh=buf(.45,d=>{let l=0,p=0;for(let i=0;i<d.length;i++){const u=i/d.length;l+=(N()-l)*(.1+.35*u);p+=(l-p)*.03;d[i]=(l-p)*.8*S(Math.PI*u)**2}});
  B.shing=buf(.7,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.09*(S(W*3150*t)+.8*S(W*4720*t)+.6*S(W*6310*t))*E(-t*6)*(.7+.3*S(W*23*t))+.05*N()*E(-t*20)}});
  B.fire=buf(1.1,d=>{let l=0,b=0;for(let i=0;i<d.length;i++){const u=i/d.length;l+=(N()-l)*.22;b+=(N()-b)*.02;d[i]=(l*.6+b*2.2)*Math.min(1,u*9)*(1-u)**1.2}});
  B.sting=buf(1.1,d=>{for(let i=0;i<d.length;i++){const t=i/R;let v=0;for(const f of[311,329,466,494,698,740])v+=S(W*f*t+3*S(t*37));d[i]=v*.055*Math.min(1,t*60)*E(-t*3.2)}});
  B.ding=buf(1.6,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.24*(S(W*2093*t)+.5*S(W*4186*t)*E(-t*4)+.3*S(W*5600*t)*E(-t*9))*E(-t*3.2)}});
  B.chew=buf(.28,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.3;d[i]=l*1.3*(E(-t*28)+.6*E(-Math.max(0,t-.09)*40)*(t>.09?1:0))}});
  B.heart=buf(.5,d=>{const b=q=>q<0?0:S(W*52*q)*E(-q*17);for(let i=0;i<d.length;i++){const t=i/R;d[i]=.7*(b(t)+.7*b(t-.17))}});
  B.clang=buf(.5,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.16*(S(W*1480*t)+.8*S(W*2217*t)+.6*S(W*3730*t))*E(-t*11)+.4*S(W*(210*t+300*t*t))*E(-t*13)}});
  B.beam=buf(1.2,d=>{for(let i=0;i<d.length;i++){const t=i/R,u=i/d.length;d[i]=.13*Math.tanh(3*S(W*(320-90*u)*t+5*S(W*61*t)))*Math.min(1,t*40)*(1-u)**.5}});
  B.puff=buf(.7,d=>{let l=0;for(let i=0;i<d.length;i++){const u=i/d.length;l+=(N()-l)*.3;d[i]=l*.7*S(Math.PI*Math.sqrt(u))*(1-u)}});
}
// 曲は題名の画面を見ている間に1つずつ作っておく。まだなら、使うときに作る
const ST=[.2,.19,.135,.122,.106,.092],tune=i=>B['m'+i]||(B['m'+i]=song(ST[i],i));
function ahead(i){if(i>5)return;setTimeout(()=>{try{tune(i)}catch(e){return}ahead(i+1)},120)}ahead(0);

window.SND={
  init(){if(A){if(A.state!=='running')A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{A=new C()}catch(e){return}
    out=A.createDynamicsCompressor();out.threshold.value=-10;out.connect(A.destination);mg=A.createGain();mg.gain.value=on?.85:0;mg.connect(out);make();A.resume()},
  play(n,v=1,r=1){if(!A)return;const s=A.createBufferSource(),g=A.createGain();s.buffer=B[n];s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(out);s.start()},
  music(n){if(!A)return;if(cur){try{cur.stop()}catch(e){}cur=null}if(n){cur=A.createBufferSource();cur.buffer=tune(+n[1]);cur.loop=true;cur.connect(mg);cur.start()}now=n},
  now:()=>now,rate(r,t=.2){if(A&&cur)cur.playbackRate.setTargetAtTime(r,A.currentTime,t)},
  toggle(){on=!on;if(A)mg.gain.value=on?.85:0;return on},
  mute(m){if(A)m?A.suspend():A.resume()}};
})();
