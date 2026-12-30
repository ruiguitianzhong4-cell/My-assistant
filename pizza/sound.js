// 音と曲。全部その場で計算して作る（音源ファイルなし）
(()=>{
let A,out,mg,cur=null,B={},on=true;const R=22050,S=Math.sin,E=Math.exp,W=2*Math.PI,N=()=>Math.random()*2-1;
const buf=(s,f)=>{const b=A.createBuffer(1,Math.floor(R*s),R),d=b.getChannelData(0);f(d,d.length);return b};
// 曲：8分の6のピチカート。step=8分音符の秒
function song(step,chase){
  const ch=[[57,60,64],[52,56,59],[57,60,64],[52,56,59],[50,53,57],[57,60,64],[52,56,59],[57,60,64]],n=48,L=Math.floor(n*step*R);
  return buf(n*step,d=>{const pl=(t,m,v,l,br)=>{const f=440*2**((m-69)/12),o=Math.floor(t*R),k=Math.floor(l*R);for(let i=0;i<k;i++){const q=i/R,e=E(-q*(5/l))*Math.min(1,q*300);d[(o+i)%L]+=v*e*(S(W*f*q)+.5*S(W*2*f*q)*E(-q*9)+br*S(W*3*f*q)*E(-q*14)+.02*N()*E(-q*200))}};
    const mel=[[0,2],[2,1],[1,0],[2,3],[0,1],[2,1],[1,2],[0,-1]];
    for(let b=0;b<8;b++){const c=ch[b],t0=b*6*step;pl(t0,c[0]-24,.2,.5,.2);pl(t0+3*step,c[2]-24,.15,.4,.2);for(const k of[1,2,4,5]){pl(t0+k*step,c[1],.05,.22,.3);pl(t0+k*step,c[2],.05,.22,.3)}
      const seq=[c[0]+12,c[1]+12,c[2]+12,c[1]+12+(b%2),c[2]+12,c[0]+24];seq.forEach((m,i)=>{if(chase||[0,2,3,5].includes(i))pl(t0+i*step,m+(mel[b][0]&&i===0?0:0),chase?.085:.075,.34,.5);if(chase&&i%1===0)pl(t0+(i+.5)*step,m,.035,.14,.6)});
      if(chase)for(const k of[0,3]){const o=Math.floor((t0+k*step)*R);for(let i=0;i<R*.12;i++)d[(o+i)%L]+=.22*S(W*(55*i/R+1.2*(1-E(-i/R*40))))*E(-i/R*26)}}})}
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
  B.m1=song(.2,false);B.m2=song(.125,true);
}
window.SND={
  init(){if(A){if(A.state!=='running')A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{A=new C()}catch(e){return}
    out=A.createDynamicsCompressor();out.threshold.value=-10;out.connect(A.destination);mg=A.createGain();mg.gain.value=on?.5:0;mg.connect(out);make();A.resume()},
  play(n,v=1,r=1){if(!A)return;const s=A.createBufferSource(),g=A.createGain();s.buffer=B[n];s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(out);s.start()},
  music(n){if(!A)return;if(cur){try{cur.stop()}catch(e){}cur=null}if(n){cur=A.createBufferSource();cur.buffer=B[n];cur.loop=true;cur.connect(mg);cur.start()}},
  toggle(){on=!on;if(A)mg.gain.value=on?.5:0;return on},
  mute(m){if(A)m?A.suspend():A.resume()}};
})();
