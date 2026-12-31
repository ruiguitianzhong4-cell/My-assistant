// ゲームの音と曲（その場で合成するもの）を取り出す
const fs=require('fs');let s=1;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
global.window=global;global.AudioBuffer=class{constructor(o){this.d=new Float32Array(o.length)}getChannelData(){return this.d}};const st=global.setTimeout;global.setTimeout=()=>0;
let c=fs.readFileSync((process.env.GAME||'/home/user/jibuniro/pizza')+'/sound.js','utf8');const i=c.lastIndexOf('})();');eval(c.slice(0,i)+'make();window.__B=B;window.__t=tune;'+c.slice(i));
fs.mkdirSync('snd',{recursive:true});for(const k of ['m0','m2','m3'])__t(+k[1]);for(const k in __B)fs.writeFileSync('snd/'+k+'.f32',Buffer.from(__B[k].d.buffer));console.log(Object.keys(__B).join())
