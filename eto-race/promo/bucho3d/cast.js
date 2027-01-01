import * as T from 'three';
import {tex,mat,glow,box,grp,person,faceTex} from './kit.js';
const D='#1a0d08';
// 血走った目。m＝open／shut／shock／hurt
function eyes(p,m,x1=3,x2=14,y=6,s=7){for(const[x,o]of[[x1,-1],[x2,1]]){
 if(m=='shut'){p(D,x,y+3,s,2);p(D,x+1,y+5,1,1);p(D,x+s-2,y+5,1,1);continue}
 if(m=='hurt'){for(let i=0;i<s;i++){p(D,x+i,y+i,2,1);p(D,x+s-1-i,y+i,2,1)}continue}
 const q=m=='shock'?1:0;p(D,x-q,y-q,s+q*2,s+q*2);p('#fff',x+1-q,y+1-q,s-2+q*2,s-2+q*2);p(D,x+(s>>1)-(q?0:0),y+(s>>1),q?1:2,q?1:2);
 const vx=o<0?x+1-q:x+s-2+q;p('#e0261b',vx,y+2,1,.5);p('#e0261b',vx,y+4,1,.5);p('#e0261b',vx-o,y+(q?1.5:3),1,.5)}}
const mouth=(p,m,y=18)=>{if(m=='shock'){p(D,8,y-1,8,6);p('#7a1020',9,y,6,4);p('#e06070',10,y+2,4,2)}else{p(D,9,y,6,1);p(D,8,y+1,1,1);p(D,15,y+1,1,1)}};
const F={ // 顔の下半分。目は共通
 丑(p,m){eyes(p,m);p('#ffb3b0',3,14,18,9);p(D,7,17,2,3);p(D,15,17,2,3);p('#ffd23c',10,20,4,3);p('#ffb3b0',11,20,2,2)},
 寅(p,m){p(D,9,0,6,1);p(D,9,2,6,1);p(D,11,0,2,4);for(const y of[13,16,19]){p(D,0,y,3,1);p(D,21,y,3,1)}eyes(p,m);p('#fff',7,14,10,8);p('#e0261b',10,14,4,2);mouth(p,m,18)},
 卯(p,m){eyes(p,m);p('#ff8fa8',10,14,4,2);p('#ffc0cc',1,15,4,3);p('#ffc0cc',19,15,4,3);p(D,9,17,6,5);p('#fff',10,17,2,4);p('#fff',12,17,2,4);p(D,12,17,.3,4)},
 辰(p,m){eyes(p,m);p('#8fd99a',2,14,20,9);p(D,8,16,2,1);p(D,14,16,2,1);p(D,5,19,14,1);p('#fff',6,20,2,2);p('#fff',16,20,2,2)},
 巳(p,m){eyes(p,m,1,16,5);p(D,9,14,1,1);p(D,14,14,1,1);p(D,4,17,16,1);p(D,3,16,1,1);p(D,20,16,1,1);p('#e0261b',11,18,2,4);p('#e0261b',10,22,1,2);p('#e0261b',13,22,1,2)},
 午(p,m){eyes(p,m);p('#e8c096',4,14,16,10);p(D,7,16,2,3);p(D,15,16,2,3);p(D,9,21,6,1)},
 未(p,m){eyes(p,m);p(D,10,14,4,2);if(m=='shock')mouth(p,m,18);else{p(D,9,18,6,1);p(D,8,19,1,1);p(D,15,19,1,1)}},
 申(p,m){p('#ffc59a',2,4,20,10);p('#ffc59a',4,13,16,10);eyes(p,m);p(D,10,15,1,1);p(D,13,15,1,1);p(D,7,19,10,1)},
 酉(p,m){eyes(p,m);p(D,8,13,8,1);p('#ffb020',9,14,6,3);p('#e0901a',10,17,4,1);p('#e0261b',10,18,4,5)},
 戌(p,m){p('#fff',0,14,24,10);eyes(p,m);p(D,10,14,4,2);p(D,8,18,8,1);p('#ff8fa0',10,19,4,4)},
 亥(p,m){eyes(p,m);p('#d99578',6,14,12,7);p(D,8,16,2,3);p(D,14,16,2,3);p('#fff',3,18,2,5);p('#fff',19,18,2,5)},
 猫(p,m){eyes(p,m);p('#fff',7,15,10,7);p('#ff8fa0',11,15,2,1);p(D,9,19,2,1);p(D,13,19,2,1);p(D,11,18,2,1);for(const y of[15,18]){p(D,0,y,4,1);p(D,20,y,4,1)}},
 宇(p){for(const x of[2,15]){p(D,x,6,7,9);p(D,x+(x<9?2:-1),13,6,3);p('#fff',x+1,7,2,3)}p(D,9,20,6,1)},
 部(p,m){eyes(p,m,3,14,7);p(D,2,6,9,1);p(D,13,6,9,1);p(D,2,14,9,1);p(D,13,14,9,1);p(D,2,6,1,9);p(D,10,6,1,9);p(D,13,6,1,9);p(D,21,6,1,9);p(D,11,9,2,1);p(D,3,3,7,1);p(D,14,3,7,1);p('#f29a80',10,13,4,3);p(D,6,17,12,2);p(D,5,18,3,2);p(D,16,18,3,2);if(m=='open')p(D,9,21,6,1);else{p(D,7,20,10,4);p('#fff',8,20,8,1);p('#a02030',9,22,6,2)}},
 部笑(p){F.部(p,'x');p('#ffd23c',4,8,5,5);p('#ffd23c',15,8,5,5);p('#fff',6,9,1,3);p('#fff',5,10,3,1);p('#fff',17,9,1,3);p('#fff',16,10,3,1)},
 恐(p,m){eyes(p,m,2,15,2);p(D,1,11,22,12);p('#7a1020',2,12,20,10);for(let i=0;i<7;i++){p('#fff',2+i*3,12,2,2);p('#fff',2.5+i*3,14,1,1);p('#fff',2+i*3,20,2,2);p('#fff',2.5+i*3,19,1,1)}},
 亀(p,m){eyes(p,m);p(D,10,15,1,1);p(D,13,15,1,1);p(D,8,19,8,1)},
 聖(p,m){eyes(p,m);p('#fff',0,15,24,9);p('#ff6a5a',10,13,4,4);p('#a03040',10,19,4,2)},
 石(p,m){p('#77726a',2,4,20,3);eyes(p,m,2,15,8);p('#8f8a80',9,6,6,11);p(D,9,16,6,1);p(D,6,19,12,4);p('#8f8a80',7,20,10,2)},
 蛸(p,m){eyes(p,m);p('#ff9a80',0,15,4,3);p('#ff9a80',20,15,4,3);p(D,9,15,6,6);p('#ff9a80',10,16,4,4);p(D,11,17,2,2)},
 婆(p,m){eyes(p,m);p('#ffaf98',1,15,5,3);p('#ffaf98',18,15,5,3);p(D,7,17,10,4);p('#fff',8,17,8,2);p(D,2,5,9,1);p(D,13,5,9,1)},
 忍(p,m){p('#3a3f5c',0,0,24,5);p('#3a3f5c',0,14,24,10);p('#2a2e46',2,17,16,1);p('#2a2e46',5,20,16,1);eyes(p,m)},
 熊(p,m){p(D,1,5,9,10);p(D,14,5,9,10);eyes(p,m);p(D,10,15,4,2);p(D,9,19,6,1);p('#3fae5a',13,18,11,2)},
 霊(p,m){eyes(p,m);p(D,10,15,4,7)},
 機(p,m){p(D,1,3,22,12);p('#1a3a50',2,4,20,10);eyes(p,m,3,14,5);p(D,4,17,16,6);p('#fff',5,18,14,4);for(let i=0;i<4;i++)p(D,7+i*3,18,1,4)},
 神(p,m){for(const x of[4,15]){if(m=='open'){p(D,x-1,7,7,7);p('#fff',x,8,5,5);p(D,x+2,10,1,1)}else{p(D,x,10,5,1);p(D,x-1,9,1,1);p(D,x+5,9,1,1)}}p('#fff',3,4,6,2);p('#fff',15,4,6,2);p('#ffb8a0',1,13,4,2);p('#ffb8a0',19,13,4,2);p('#fff',4,16,16,8);p(D,9,18,6,m=='open'?4:2)},
};
export const gameFace=(k,m='open')=>tex('gf_'+k+m,48,48,g=>F[k]((c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x*2),Math.round(y*2),Math.round(w*2),Math.round(h*2))},m));
const wool=(g,w,h,d,y,col='#fff6e0',n=0)=>{const q=.34;for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let k=0;k<d;k++){if(i>0&&i<w-1&&j>0&&j<h-1&&k>0&&k<d-1)continue;if(n&&k==d-1&&j<n&&i>0&&i<w-1)continue;const s=q*(1.02+((i*7+j*5+k*3)%4)*.09);g.add(box(s,s,s,(i+j+k)%3?col:'#ffffff',(i-(w-1)/2)*q,y+j*q,(k-(d-1)/2)*q))}};
const ears=(h,col,x,y,w=.26,hh=.34,inn,d=.16)=>{for(const s of[-1,1]){h.add(box(w,hh,d,col,s*x,y,0));if(inn)h.add(box(w*.5,hh*.6,.03,inn,s*x,y-.02,d/2+.01))}};
const C={ // [頭の色, 体の色, 頭の幅,高さ, かざり]
 丑:['#ffffff','#ffffff',1.15,1.1,(h)=>{h.add(box(.5,.5,.06,D,.34,.86,.55),box(.5,.3,1.1,D,.34,1.1,0));for(const s of[-1,1])h.add(box(.3,.18,.18,'#ffe6b0',s*.66,1.12,0),box(.16,.36,.16,'#ffe6b0',s*.8,1.3,0),box(.4,.2,.12,'#fff',s*.78,.82,0))}],
 寅:['#ff9d1e','#ff9d1e',1.2,1.05,(h,b)=>{ears(h,'#ff9d1e',.46,1.16,.34,.3,'#fff');for(const s of[-1,1])for(const y of[.3,.55,.8])h.add(box(.03,.08,.5,D,s*.61,y,-.1));for(const y of[.15,.4])b.add(box(.94,.08,.64,D,0,y,0))}],
 卯:['#ffffff','#ffffff',1.1,1.02,h=>{ears(h,'#fff',.28,1.55,.28,1.15,'#ffb0c4')}],
 辰:['#2f9e58','#2f9e58',1.15,1.05,(h,b)=>{for(const s of[-1,1])h.add(box(.13,.6,.13,'#ffd23c',s*.36,1.3,0),box(.34,.12,.12,'#ffd23c',s*.5,1.42,0),box(.12,.3,.12,'#ffd23c',s*.64,1.54,0),box(.34,.5,.08,'#ffd23c',s*.74,.66,-.1),box(.06,.06,.7,D,s*.66,.3,.5));b.add(box(.6,.5,.06,'#ffe9a0',0,.3,.31))}],
 巳:['#f4f0df','#f4f0df',1.3,.85,(h,b)=>{for(let i=1;i<5;i++)b.add(box(.72-i*.06,.5,.6,i%2?'#e0d8ba':'#f4f0df',Math.sin(i*1.4)*.25,.05,-i*.5))}],
 午:['#a8602f','#a8602f',1.02,1.25,h=>{ears(h,'#a8602f',.34,1.42,.24,.4,'#7a4020');h.add(box(.34,.36,1.1,D,0,1.3,-.06),box(.3,.9,.2,D,0,.8,-.6))}],
 申:['#8c5a3c','#8c5a3c',1.1,1.02,h=>ears(h,'#ffc59a',.66,.56,.24,.4)],
 酉:['#ffffff','#ffffff',1.05,1.05,(h,b)=>{h.add(box(.2,.3,.3,'#e0261b',0,1.16,.24),box(.2,.44,.3,'#e0261b',0,1.2,-.05),box(.2,.3,.3,'#e0261b',0,1.14,-.34));for(const s of[-1,1])b.add(box(.12,.42,.5,'#f0ece0',s*.52,.34,0))}],
 戌:['#e8a04c','#e8a04c',1.15,1.02,h=>ears(h,'#e8a04c',.42,1.22,.3,.46,'#ffe0b8')],
 亥:['#7a5238','#7a5238',1.15,1.05,h=>{ears(h,'#7a5238',.44,1.2,.26,.36,'#b07a5a');h.add(box(.5,.24,1.1,D,0,1.12,-.05))}],
 猫:['#6b6f80','#6b6f80',1.15,1,h=>ears(h,'#6b6f80',.42,1.18,.3,.44,'#ffb0c4')],
 宇:['#9be15d','#9be15d',1.25,1.2,h=>{for(const s of[-1,1])h.add(box(.07,.4,.07,D,s*.3,1.38,0),box(.22,.22,.22,'#ff7ab0',s*.3,1.62,0))}],
 恐:['#b05ad0','#b05ad0',1.35,1.3,(h,b)=>{for(let i=0;i<4;i++)h.add(box(.18,.34-i*.04,.24,'#ffd23c',0,1.42,.4-i*.34));b.add(box(.5,.4,.9,'#b05ad0',0,.1,-.6),box(.3,.25,.7,'#b05ad0',0,.05,-1.2),box(.6,.5,.06,'#d9a0ee',0,.3,.31))}],
 亀:['#8ccf6a','#3f8f4f',1.02,1,(h,b)=>b.add(box(1.35,1,.5,'#c98a2c',0,.36,-.4),box(1,.7,.16,'#a06a1c',0,.38,-.7))],
 聖:['#ffd9b8','#e0261b',1.08,1,(h,b)=>{h.add(box(1.24,.24,1.24,'#fff',0,1.04,0),box(.95,.3,.95,'#e0261b',0,1.28,0),box(.6,.3,.6,'#e0261b',.08,1.54,0),box(.3,.26,.3,'#fff',.2,1.8,0));b.add(box(.94,.12,.66,D,0,.2,0),box(.2,.18,.06,'#ffd23c',0,.2,.34))}],
 石:['#a9a497','#a9a497',1.15,1.5,h=>{h.add(box(1.0,.36,1,'#8a6a5a',0,1.68,0));for(const s of[-1,1])h.add(box(.16,.6,.3,'#8f8a80',s*.64,.75,0))}],
 蛸:['#ff6a4d','#ff6a4d',1.2,1.15,(h,b)=>{h.add(box(1.26,.16,1.26,'#fff',0,1,0));for(const s of[-1,1])for(const q of[.5,.8])b.add(box(.18,.18,.6,'#ff6a4d',s*q,-.1,.1),box(.18,.3,.18,'#ff6a4d',s*q,0,.44))}],
 婆:['#ffd9b8','#8f6bb8',1.05,1,(h,b)=>{h.add(box(1.24,.34,1.2,'#cfccd8',0,1.02,-.04),box(1.24,.9,.26,'#cfccd8',0,.6,-.52),box(.2,.6,.8,'#cfccd8',-.58,.72,-.2),box(.2,.6,.8,'#cfccd8',.58,.72,-.2),box(.48,.42,.48,'#cfccd8',0,1.38,-.1));b.add(box(.7,.56,.06,'#fff',0,.25,.32))}],
 忍:['#ffd9b8','#3a3f5c',1.08,1,h=>h.add(box(1.14,.2,1.14,'#e0261b',0,.86,0),box(.5,.16,.06,'#e0261b',.75,.9,-.4),box(.4,.16,.06,'#e0261b',.8,.68,-.44),box(1.12,.24,1.1,'#3a3f5c',0,1.06,0),box(.03,1,1,'#3a3f5c',.55,.5,0),box(.03,1,1,'#3a3f5c',-.55,.5,0),box(1,1,.03,'#3a3f5c',0,.5,-.55))],
 熊:['#ffffff',D,1.2,1.05,h=>ears(h,D,.48,1.16,.34,.32)],
 霊:['#eef3ff','#eef3ff',1.05,1.1,h=>h.add(box(.5,.3,.1,'#fff',0,1.24,.4),box(.26,.24,.1,'#fff',0,1.48,.4),box(1.1,.08,1.1,'#c8d0e8',0,1.06,0))],
 機:['#b9c6d3','#b9c6d3',1.25,1.05,h=>{h.add(box(.08,.4,.08,D,0,1.24,0),box(.24,.24,.24,'#e0261b',0,1.5,0,{e:'#e0261b',ei:.6}));for(const s of[-1,1])h.add(box(.16,.4,.4,'#8896a6',s*.7,.55,0))}],
};
function finish(g,k){g.k=k;g.face=m=>{g.fm.material.map=gameFace(k,m);return g};
 g.run=(t,a=1)=>{const s=Math.sin(t*16);g.lL.rotation.x=s*.95*a;g.lR.rotation.x=-s*.95*a;g.body.position.y=g.by+Math.abs(Math.cos(t*16))*.14*a;g.body.rotation.z=Math.sin(t*16)*.06*a;if(g.aL){g.aL.rotation.x=-s*1.1*a;g.aR.rotation.x=s*1.1*a}return g};return g}
const plane=(w,h,k,m='open')=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({transparent:true,map:gameFace(k,m),roughness:1}));
export function critter(k){
 if(k=='部')return boss();if(k=='未')return sheep();if(k=='神')return god();
 const[sk,bd,w,h,deco]=C[k],g=new T.Group(),body=grp(0,.42,0),head=grp(0,.62,0);body.add(box(.9,.7,.62,bd,0,.33,0),head);head.add(box(w,h,1.08,sk,0,h/2,0,{n:.03}));const fm=plane(w*.98,Math.min(h,1.1)*.98,k);fm.position.set(0,h/2,.546);head.add(fm);deco(head,body);
 const leg=s=>{const q=grp(s*.24,.46,0);q.add(box(.2,.46,.22,D,0,-.23,0),box(.26,.12,.36,D,0,-.42,.06));return q},lL=leg(-1),lR=leg(1);g.add(body);if(k!='霊'&&k!='石'&&k!='巳')g.add(lL,lR);
 return finish(Object.assign(g,{body,head,lL,lR,fm,by:k=='石'||k=='巳'?.02:.42}),k)}
export function sheep(){const g=new T.Group(),body=grp(0,.42,0),head=grp(0,.66,0);wool(body,4,2,3,.06);head.add(box(1.04,1.12,1.1,'#ffd9b8',0,.56,.12,{n:.02}));const fm=plane(1.02,1.08,'未');fm.position.set(0,.55,.676);head.add(fm);
 const wh=grp(0,1.16,-.1);wool(wh,4,2,4,0);head.add(wh);for(const s of[-1,1])for(let j=0;j<2;j++)head.add(box(.34,.4,.7,'#fff6e0',s*.6,.45+j*.34,-.22));
 head.add(box(1.16,.2,1.22,'#e0261b',0,1,.12),box(.4,.16,.06,'#e0261b',.3,.86,-.58));
 for(const s of[-1,1])head.add(box(.34,.26,.28,'#c98a2c',s*.84,.9,.1),box(.26,.44,.28,'#b0741e',s*1.06,.7,.1),box(.3,.24,.28,'#c98a2c',s*.98,.42,.16),box(.2,.22,.26,'#b0741e',s*.8,.48,.24));
 body.add(head);const leg=s=>{const q=grp(s*.26,.46,0);q.add(box(.2,.46,.22,D,0,-.23,0),box(.26,.12,.36,D,0,-.42,.06));return q},lL=leg(-1),lR=leg(1);g.add(body,lL,lR);return finish(Object.assign(g,{body,head,lL,lR,fm,by:.42}),'未')}
export function woolball(){const g=grp();for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){const x=i-2,y=j-2,z=k-2,r=Math.hypot(x,y,z);if(r>2.6||r<1.5)continue;g.add(box(.44,.44,.44,(i+j+k)%3?'#fff6e0':'#fff',x*.36,y*.36,z*.36))}g.add(box(2.02,.3,2.02,'#e0261b',0,0,0));return g}
export function boss(){const g=person({skin:'#ffc8a0',hair:0,shirt:'#ffffff',jacket:'#4a5c8c',tie:'#e0261b',pants:'#3b4a74',shoe:D});g.head.add(box(1.12,.5,.16,D,0,.5,-.5),box(.1,.34,.9,D,-.56,.62,-.06),box(.1,.34,.9,D,.56,.62,-.06));for(let i=0;i<4;i++)g.head.add(box(1.02-i*.05,.045,.09,D,0,1.09,-.3+i*.2));g.head.add(box(.14,.26,.2,'#f0b088',-.6,.42,.1),box(.14,.26,.2,'#f0b088',.6,.42,.1));
 g.faceMesh.scale.setScalar(.98);g.fm=g.faceMesh;g.by=.62;finish(g,'部');const f=g.face;g.face=m=>{if(m=='grin'){g.fm.material.map=gameFace('部笑');return g}return f(m)};return g.face('grin')}
export function god(){const g=person({skin:'#ffd9b8',hair:0,shirt:'#ffffff',pants:'#fff',shoe:'#e8d8c0',sleeve:'#fff'});const h=grp(0,1.16,-.14);wool(h,4,2,4,0,'#fff');g.head.add(h);for(const s of[-1,1])for(let j=0;j<3;j++)g.head.add(box(.3,.36,.5,'#fff',s*.62,.2+j*.3,-.12));g.head.add(box(.9,.36,.3,'#fff',0,-.06,.5),box(.6,.3,.26,'#fff',0,-.34,.5));
 const halo=grp(0,2.2,0);for(let i=0;i<12;i++){const a=i/12*6.283,b=box(.36,.1,.16,glow('#ffd23c'),Math.cos(a)*.66,0,Math.sin(a)*.66);b.rotation.y=-a+1.57;halo.add(b)}g.head.add(halo);g.halo=halo;g.body.add(box(1.06,.5,.66,'#fff',0,-.1,0),box(.94,.14,.6,'#ffd23c',0,.24,0));
 g.fm=g.faceMesh;g.by=.62;return finish(g,'神').face('calm')}
export const ALL='丑寅卯辰巳午未申酉戌亥猫宇部恐亀聖石蛸婆忍熊霊機';
