# ショート「格ゲーがうまいやつ vs ガチャガチャ押すだけのやつ」（縦1080×1920・35.8秒・声なし）
ゲーム本体に台本（`plan.js`）どおりの入力をさせて撮る。曲と効果音もゲームのもの。
作り直し方：`fighting/` を作業用に写し、`index.html` の最後の `}`（`</script>` の直前）の前に `window.__ev=c=>eval(c);` を1行足す（本体は変えない）。`GAME=写したindex.html FONT=@fontsource/dela-gothic-one` で `node shoot.js 出力フォルダ` と `node shoot.js --audio a.wav`、最後に ffmpeg で合わせる（音は volume=7dB と alimiter）。
