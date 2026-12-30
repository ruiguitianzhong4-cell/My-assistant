// 結末。上から順に条件を見て、最初に合ったものになる。sec は隠し（一覧にヒントだけ出る）
const ENDS=(()=>{
const only={mozz:['ただのチーズパン','チーズだけ、守りました。'],basil:['サラダになった','草だけ、残りました。'],tomato:['トマトを、守った','むしろ、トマトの勝ちです。'],chicken:['焼き鳥屋に、転職','串のほうが、向いていました。'],corn:['コーンだけは、守った','一粒ずつ、数えてください。'],nori:['おにぎりに、あこがれて','のりだけ、残りました。'],pine:['それは、もうデザート','パイナップルだけ、残りました。'],ham:['ハムトーストになった','朝食として、やり直します。'],shrimp:['海へ、帰った','エビだけ、連れて帰りました。'],squid:['イカ、だった','最初から、イカだったのかもしれない。'],olive:['オリーブの、ひとり勝ち','誰も、最後まで残すとは思わなかった。']};
// c: how=oven/raw/self/escape f=具の残り(0〜1) s=ソース cut=切られた数 ball=丸まっているか kinds=残った具の種類
const L=[
 {id:'eat',how:'eat',n:'シェフを、丸呑み',l:'ごちそうさまでした。次は、お客様です。',sec:'はじいた物は、職人も痛い。'},
 {id:'self',how:'self',n:'セルフで、焼けた',l:'火を、浴びすぎました。',sec:'火が、好きすぎた。'},
 {id:'niku',how:'escape',n:'肉まんとして、生きる',l:'丸まったまま、別の店に並びました。',sec:'出口を、丸まって通る。',ok:c=>c.ball},
 {id:'legend',how:'escape',n:'伝説の一枚',l:'ひとつも落とさず。職人が、帽子を置きました。',sec:'何も、失わずに。',ok:c=>c.f===1&&c.s>.5&&!c.cut},
 {id:'nan',how:'escape',n:'ナンですか？',l:'具もソースも、ありません。もう、ピザではない。',sec:'すべてを、捨てて。',ok:c=>c.f===0&&c.s<.35},
 ...Object.keys(only).map(k=>({id:'only-'+k,how:'escape',n:only[k][0],l:only[k][1],sec:PZ.I[k].n+'だけで、逃げ切る。',ok:c=>c.kinds.length===1&&c.kinds[0]===k})),
 {id:'half2',how:'escape',h:'4切れ以上切られて、逃げ切る。',n:'半分だけ、逃げた',l:'残りの半分は、お客様のもとへ。',ok:c=>c.cut>=4},
 {id:'good',how:'escape',h:'具を半分より多く残して、逃げ切る。',n:'夜に、逃げた',l:'自由です。だんだん、冷めています。',ok:c=>c.f>=.55},
 {id:'bad',how:'escape',h:'具が半分以下で、逃げ切る。',n:'身軽に、逃げた',l:'具は、だいたい置いてきました。'},
 {id:'half',how:['oven','raw'],h:'4切れ以上切られて、捕まる。',n:'ハーフサイズ',l:'残りの半分は、まだ見つかっていません。',ok:c=>c.cut>=4},
 {id:'perf',how:'oven',h:'具がほぼ全部のまま、調理台で焼かれる。',n:'完璧な一枚',l:c=>c.full,star:5,ok:c=>c.f>=.95},
 {id:'ok',how:'oven',h:'具を少し失って、調理台で焼かれる。',n:'ふつうにおいしい',l:'「まあ、こんなものかな。」',star:4,ok:c=>c.f>=.55},
 {id:'few',how:'oven',h:'具が半分以下で、調理台で焼かれる。',n:'具が、迷子',l:'「写真と、ちがう。」',star:2,ok:c=>c.f>0},
 {id:'none',how:'oven',h:'具なしで、調理台で焼かれる。',n:'焼いた、まる',l:'「これは、何ですか。」',star:1},
 {id:'raw',how:'raw',h:'店の中で、捕まる。',n:'生で、いかれた',l:'焼くのが、待てませんでした。',ok:c=>c.f>=.4},
 {id:'raw2',how:'raw',h:'具が少ないまま、店の中で捕まる。',n:'粉の味がした',l:'生地だけ、もちもちと食べられました。'}];
const KEY='pizza.ends';let got={};try{got=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
return{L,got,pick:c=>L.find(e=>[].concat(e.how).includes(c.how)&&(!e.ok||e.ok(c))),save(id){const nw=!got[id];got[id]=1;try{localStorage.setItem(KEY,JSON.stringify(got))}catch(e){}return nw},n:()=>L.filter(e=>got[e.id]).length}
})();
