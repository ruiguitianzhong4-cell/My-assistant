// 紹介動画用の BGM をコードで作る(和風: 太鼓・三味線・笛・低音)。著作権の心配なし
// 使い方: node make-bgm.js <秒数> <勝利の秒> <出力.wav>
// 流れ: 前奏(笛) → 戦い(太鼓+三味線+笛のくり返し) → 勝利後は太鼓を止めて静かに終わる
const fs=require('fs');
const [,,DUR,WIN,OUT]=process.argv; const dur=+DUR, win=+WIN;
const R=44100, N=Math.ceil(dur*R), L=new Float32Array(N), Rt=new Float32Array(N);
const BPM=140, BEAT=60/BPM, BAR=BEAT*4, E8=BEAT/2;
const mf=m=>440*Math.pow(2,(m-69)/12);
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff*2-1};
const add=(t,arr,pan=0)=>{const s0=Math.round(t*R);const gl=Math.cos((pan+1)*Math.PI/4),gr=Math.sin((pan+1)*Math.PI/4);for(let i=0;i<arr.length&&s0+i<N;i++){if(s0+i<0)continue;L[s0+i]+=arr[i]*gl;Rt[s0+i]+=arr[i]*gr}};

// --- 楽器 ---
const taiko=(big)=>{const n=Math.round((big?.7:.35)*R),a=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/R;const f=big?48+80*Math.exp(-t*22):150+90*Math.exp(-t*30);ph+=f/R;a[i]=Math.sin(2*Math.PI*ph)*Math.exp(-t*(big?6:11))*(big?1:.55)+rnd()*Math.exp(-t*70)*(big?.35:.25)}return a};
const kane=()=>{const n=Math.round(.25*R),a=new Float32Array(n);let hp=0,prev=0;for(let i=0;i<n;i++){const t=i/R,x=rnd();hp=.85*(hp+x-prev);prev=x;a[i]=(hp*.5+Math.sin(2*Math.PI*2350*t)*.25+Math.sin(2*Math.PI*3420*t)*.12)*Math.exp(-t*28)}return a};
const pluck=(m,len,v)=>{const f=mf(m),p=Math.max(2,Math.round(R/f)),n=Math.round(len*R),a=new Float32Array(n),buf=new Float32Array(p);for(let i=0;i<p;i++)buf[i]=rnd();let j=0;for(let i=0;i<n;i++){const nx=(j+1)%p;const o=buf[j];buf[j]=.497*(buf[j]+buf[nx]);a[i]=o*v*Math.min(1,(n-i)/400);j=nx}
  // 三味線らしい「さわり」: 少しだけ歪ませる
  for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]*1.8)/1.4;return a};
const flute=(m,len,v)=>{const f=mf(m),n=Math.round(len*R),a=new Float32Array(n);let ph=0,lp=0;for(let i=0;i<n;i++){const t=i/R;const vib=1+(t>.15?.006*Math.sin(2*Math.PI*5.5*t):0);ph+=f*vib/R;
  const env=Math.min(1,t/.04)*Math.min(1,(len-t)/.09)*(1-.15*Math.min(1,t/len));lp+=.08*(rnd()-lp);
  a[i]=(Math.sin(2*Math.PI*ph)+.22*Math.sin(4*Math.PI*ph)+.06*Math.sin(6*Math.PI*ph)+lp*.9)*env*v}return a};
const drone=(m,len,v)=>{const f=mf(m),n=Math.round(len*R),a=new Float32Array(n);for(let i=0;i<n;i++){const t=i/R;const env=Math.min(1,t/.08)*Math.min(1,(len-t)/.15);a[i]=(Math.sin(2*Math.PI*f*t)+.3*Math.sin(4*Math.PI*f*t)+.12*Math.sin(6*Math.PI*f*t))*env*v}return a};

// --- 曲(音階: レ ファ ソ ラ ド の民謡音階) ---
const D4=62,F4=65,G4=67,A4=69,C5=72,D5=74,F5=77,G5=79,A5=81,C4=60;
const A=[[[D5,2],[C5,1],[A4,1],[G4,2],[A4,2]],[[D5,2],[F5,2],[D5,4]],[[C5,2],[A4,1],[G4,1],[F4,2],[G4,2]],[[A4,6],[0,2]],
         [[D5,2],[C5,1],[A4,1],[G4,2],[A4,2]],[[C5,2],[D5,2],[F5,2],[G5,2]],[[F5,2],[D5,1],[C5,1],[A4,2],[C5,2]],[[D5,6],[0,2]]];
const B=[[[G5,3],[F5,1],[D5,4]],[[F5,3],[D5,1],[C5,4]],[[D5,2],[C5,2],[A4,2],[C5,2]],[[D5,8]],
         [[G5,3],[F5,1],[D5,4]],[[F5,2],[G5,2],[A5,4]],[[G5,2],[F5,2],[D5,2],[C5,2]],[[D5,8]]];
const OUTRO=[[[D5,4],[A4,4]],[[C5,4],[D5,4]],[[F5,6],[D5,2]],[[C5,8]],[[A4,4],[C5,4]],[[D5,8]],[[D5,8]],[[0,8]]];
const ost={D:[D4,A4,D5,A4,C5,A4,G4,A4],C:[C4,G4,C5,G4,A4,G4,F4,G4]};
const playBar=(t0,ph,v)=>{let k=0;for(const [m,l] of ph){if(m)add(t0+k*E8,flute(m,l*E8*.95,v),.15);k+=l}};

const intro=2, winBar=Math.floor(win/BAR), bars=Math.ceil(dur/BAR);
for(let b=0;b<bars;b++){
 const t0=b*BAR;
 if(b<intro){ // 前奏: 笛と低音だけ
   add(t0,drone(38,BAR,.10));playBar(t0,b===0?[[0,4],[A4,2],[C5,2]]:[[D5,6],[0,2]],.13);
   if(b===1){add(t0+6*E8,taiko(true),0);add(t0+7*E8,taiko(true),0)}
   continue}
 if(b<winBar){ // 戦い
   const i=b-intro, sec=Math.floor(i/8)%4, j=i%8; // A A B B のくり返し
   const ph=(sec<2?A:B)[j], root=(sec>=2&&j%2===1)?'C':'D';
   playBar(t0,ph,.11);
   ost[root].forEach((m,k)=>add(t0+k*E8,pluck(m,E8*1.6,.16),-.3));
   add(t0,drone(root==='C'?36:38,BAR,.09));
   const fill=j===7;
   for(let k=0;k<8;k++){const t=t0+k*E8;
     if(k===0||k===3||k===4) add(t,taiko(true),0);
     else if(fill&&k>=4) add(t,taiko(false),.2);
     else if(k===6||k===7) add(t,taiko(false),.2);
     if(k===2||k===6) add(t,kane(),.4)}
   continue}
 // 勝利後: 太鼓を止め、笛でゆっくり終わる
 const j=b-winBar; if(j<OUTRO.length) playBar(t0,OUTRO[j],.10);
 add(t0,drone(38,BAR,.08));
 [D4,A4,D5,A4].forEach((m,k)=>add(t0+k*BEAT,pluck(m,BEAT*1.8,.10),-.3));
 if(j===0) add(t0,taiko(true),0);
}
// --- 簡単な残響(左右で少しずらした遅延) ---
const rev=(x,ds,g)=>{const y=new Float32Array(N);for(const d of ds){const s=Math.round(d*R);let fb=new Float32Array(N);for(let i=0;i<N;i++){fb[i]=x[i]+(i>=s?fb[i-s]*g:0)}for(let i=0;i<N;i++)y[i]+=fb[i]/ds.length}return y};
const wl=rev(L,[.0297,.0371,.0411,.0437],.72), wr=rev(Rt,[.0313,.0359,.0421,.0453],.72);
// --- 最後の4秒でフェードアウト、全体を整える ---
let pk=0;const outL=new Float32Array(N),outR=new Float32Array(N);
for(let i=0;i<N;i++){const t=i/R;const fade=Math.min(1,Math.max(0,(dur-t)/4))*Math.min(1,t/.3);outL[i]=(L[i]+wl[i]*.25)*fade;outR[i]=(Rt[i]+wr[i]*.25)*fade;pk=Math.max(pk,Math.abs(outL[i]),Math.abs(outR[i]))}
const g=.89/pk,pcm=Buffer.alloc(N*4);for(let i=0;i<N;i++){pcm.writeInt16LE(Math.round(outL[i]*g*32767),i*4);pcm.writeInt16LE(Math.round(outR[i]*g*32767),i*4+2)}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(R,24);h.writeUInt32LE(R*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
fs.writeFileSync(OUT,Buffer.concat([h,pcm]));
