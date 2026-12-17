// 記録した効果音(ゲームの tone() の呼び出し)を、ゲームと同じ波形で WAV にする
// 使い方: node make-sound.js <sound.json> <秒数> <出力.wav>
const fs=require('fs');const [,,src,secs,out]=process.argv;
const R=44100,L=Math.ceil(+secs*R),buf=new Float32Array(L);
const wave=(ty,ph)=>{const x=ph-Math.floor(ph);return ty==='sine'?Math.sin(2*Math.PI*x):ty==='square'?(x<.5?1:-1):ty==='triangle'?(x<.5?4*x-1:3-4*x):2*x-1};
for(const [t,f,d,ty,v,f2] of JSON.parse(fs.readFileSync(src))){
 const s0=Math.round(t*R),n=Math.round(d*R);let ph=0;
 for(let i=0;i<n&&s0+i<L;i++){const k=i/n;const fr=f2?f*Math.pow(f2/f,k):f;const g=v*Math.pow(.001/v,k);ph+=fr/R;buf[s0+i]+=g*wave(ty,ph)}
}
const G=3.2; // ゲームの音量は小さめなので、動画用に全体を持ち上げる(割れないように tanh で丸める)
const pcm=Buffer.alloc(L*2);for(let i=0;i<L;i++)pcm.writeInt16LE(Math.round(Math.tanh(buf[i]*G)*32000),i*2);
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(R,24);h.writeUInt32LE(R*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
fs.writeFileSync(out,Buffer.concat([h,pcm]));
