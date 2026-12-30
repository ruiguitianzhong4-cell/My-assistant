// 音は全部その場で計算して作る（音源ファイルなし）
(()=>{
let A,out,lo,bell,bellG,br,brG,dr,drG,B={};const R=22050;
const buf=(s,f)=>{const b=A.createBuffer(1,R*s,R),d=b.getChannelData(0);f(d,d.length);return b};
const S=Math.sin,E=Math.exp,W=2*Math.PI,N=()=>Math.random()*2-1;
function make(){
  const wrap=(sec,rate)=>buf(sec,(d,n)=>{const k=Math.round(sec*rate);for(let h=0;h<k;h++){const o=Math.floor(h*n/k),f=h&1?1:1.07;for(let i=0;i<n;i++){const t=i/R;d[(o+i)%n]+=.13*(S(W*2093*f*t)*E(-t*9)+.7*S(W*3340*f*t)*E(-t*13)+.5*S(W*5210*f*t)*E(-t*20)+.35*S(W*1180*f*t)*E(-t*11))+.12*N()*E(-t*300)}}});
  B.bell=wrap(.5,18);
  B.tail=buf(.9,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.16*(S(W*2093*t)+.5*S(W*3340*t))*E(-t*7)}});
  B.pat=buf(.35,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.12;d[i]=.8*S(W*(62*t+1.6*(1-E(-t*30))))*E(-t*15)+l*1.1*E(-t*26)}});
  B.slam=buf(1.3,d=>{let l=0;for(let i=0;i<d.length;i++){const t=i/R;l+=(N()-l)*.35;d[i]=Math.tanh(1.8*S(W*(44*t+3*(1-E(-t*22))))*E(-t*5)+2*l*E(-t*15)+.25*S(W*2093*t)*E(-t*8)+.2*S(W*2790*t)*E(-t*6))*.9}});
  B.cloth=buf(.8,d=>{let l=0,p=0;for(let i=0;i<d.length;i++){const u=i/d.length;l+=(N()-l)*.3;p+=(l-p)*.03;d[i]=(l-p)*.55*S(Math.PI*u)**2*(.6+.4*S(u*40))}});
  B.sting=buf(1.1,d=>{for(let i=0;i<d.length;i++){const t=i/R;let v=0;for(const f of[311,329,466,494,698,740])v+=S(W*f*t+3*S(t*37));d[i]=v*.06*Math.min(1,t*60)*E(-t*3.2)}});
  B.tick=buf(.05,d=>{for(let i=0;i<d.length;i++){const t=i/R;d[i]=.25*(N()*.5+S(W*1900*t))*E(-t*170)}});
  B.heart=buf(.5,d=>{for(let i=0;i<d.length;i++){const t=i/R;const b=q=>q<0?0:S(W*52*q)*E(-q*17);d[i]=.7*(b(t)+.7*b(t-.17))}});
  B.breath=buf(4,(d,n)=>{let l=0,p=0;for(let i=0;i<n;i++){const u=i/n;l+=(N()-l)*.16;p+=(l-p)*.02;const e=u<.42?S(Math.PI*u/.42)**1.5:u<.5?0:.7*S(Math.PI*(u-.5)/.5)**2;const sn=u<.42?.55+.45*S(W*27*i/R):1;d[i]=(l-p)*e*sn*.8}});
  B.drone=buf(4,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=.16*(S(W*41*t)+.7*S(W*43.5*t)+.35*S(W*87.25*t+S(W*.5*t)*2)+.2*S(W*130.5*t+S(W*.25*t)*3))}});
}
const loop=(b,g)=>{const s=A.createBufferSource(),v=A.createGain();s.buffer=b;s.loop=true;v.gain.value=g;s.connect(v);v.connect(out);s.start();return[s,v]};
const to=(p,v,t)=>p.setTargetAtTime(v,A.currentTime,t);
window.SND={
  init(){if(A){if(A.state!=='running')A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{A=new C()}catch(e){return}
    out=A.createDynamicsCompressor();out.threshold.value=-10;lo=A.createGain();lo.gain.value=.9;out.connect(lo);lo.connect(A.destination);make();
    [bell,bellG]=loop(B.bell,0);[br,brG]=loop(B.breath,0);[dr,drG]=loop(B.drone,0);A.resume()},
  play(n,v=1,r=1){if(!A)return;const s=A.createBufferSource(),g=A.createGain();s.buffer=B[n];s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(out);s.start()},
  ring(on){if(!A)return;to(bellG.gain,on?.85:0,on?.008:.012);if(!on)this.play('tail',.5)},
  breath(v,r=1){if(A){to(brG.gain,v,.08);to(br.playbackRate,r,.1)}},
  drone(v,r=1){if(A){to(drG.gain,v,.4);to(dr.playbackRate,r,.4)}},
  mute(m){if(A)m?A.suspend():A.resume()}
};
})();
