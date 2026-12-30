// 結末。上から順に条件を見て、最初に合ったものになる。sec は隠し（一覧にヒントだけ出る）
const ENDS=(()=>{
const only={mozz:['ただのチーズパン','チーズだけ、守りました。'],basil:['サラダになった','草だけ、残りました。'],tomato:['トマトを、守った','むしろ、トマトの勝ちです。'],chicken:['焼き鳥屋に、転職','串のほうが、向いていました。'],corn:['コーンだけは、守った','一粒ずつ、数えてください。'],nori:['おにぎりに、あこがれて','のりだけ、残りました。'],shrimp:['海へ、帰った','エビだけ、連れて帰りました。'],squid:['イカ、だった','最初から、イカだったのかもしれない。'],olive:['オリーブの、ひとり勝ち','誰も、最後まで残すとは思わなかった。']};
// c: how=oven/raw/self/escape f=具の残り(0〜1) s=ソース cut=切られた数 ball=丸まっているか kinds=残った具の種類
const pc=c=>c.f>=.55?0:1;
const L=[
 {id:'eat',how:'eat',n:'シェフを、丸呑み',l:'ごちそうさまでした。次は、お客様です。',sec:'はじいた物は、職人も痛い。'},
 {id:'self',how:'self',n:'セルフで、焼けた',l:'火を、浴びすぎました。',sec:'火が、好きすぎた。'},
 {id:'niku',how:'escape',n:'肉まんとして、生きる',l:'丸まったまま、別の店に並びました。',sec:'出口を、丸まって通る。',ok:c=>c.ball},
 {id:'legend',how:'escape',n:'伝説の一枚',l:'ほぼ、無傷。職人が、帽子を置きました。',sec:'具を、2個までしか落とさずに逃げる。',ok:c=>c.lost<=2&&c.s>.4&&!c.cut},
 {id:'nan',how:'escape',n:'ナンですか？',l:'具もソースも、ありません。もう、ピザではない。',sec:'すべてを、捨てて。',ok:c=>c.f===0&&c.s<.35},
 // 名前とひとことは、残った具で変わる（数えるのは1つ）
 {id:'only',how:'escape',n:'推しだけ、残った',t:c=>only[c.kinds[0]][0],l:c=>only[c.kinds[0]][1],sec:'具を、1種類だけ連れて逃げる。',ok:c=>c.kinds.length===1},
 {id:'good',how:'escape',h:'出口まで、逃げ切る。',n:'夜に、逃げた',l:c=>c.cut>=4?'残りの半分は、お客様のもとへ。':['自由です。だんだん、冷めています。','具は、だいたい置いてきました。'][pc(c)]},
 {id:'perf',how:'oven',h:'具を残したまま、調理台で焼かれる。',n:'完璧な一枚',l:c=>c.full,star:5,ok:c=>c.f>=.8},
 {id:'few',how:'oven',h:'具を失って、調理台で焼かれる。',n:'具が、迷子',l:c=>c.f?'「写真と、ちがう。」':'「これは、何ですか。」',star:2},
 {id:'raw',how:'raw',h:'店の中で、捕まる。',n:'生で、いかれた',l:c=>['焼くのが、待てませんでした。','生地だけ、もちもちと食べられました。'][pc(c)]}];
const KEY='pizza.ends';let got={};try{got=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
if(Object.keys(got).some(k=>k.startsWith('only-')))got.only=1; // 前の版の記録を引き継ぐ
return{L,got,pick:c=>L.find(e=>[].concat(e.how).includes(c.how)&&(!e.ok||e.ok(c))),save(id){const nw=!got[id];got[id]=1;try{localStorage.setItem(KEY,JSON.stringify(got))}catch(e){}return nw},n:()=>L.filter(e=>got[e.id]).length}
})();
