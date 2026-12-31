# 3Dショート「ドパガキプレイヤー vs じっくりプレイヤー」（縦1080×1920・54.5秒・声なし）
2人のキャラも部屋もゲーム画面もオリジナル。`kit.py`＝キャラと部品、`shots.py`＝場面、`plan.json`＝秒数と文字、`mix.py`＝曲と効果音、`comp.js`＝文字を重ねる、`scr.js`＝作中の架空のゲーム画面。
作り直し方：Python の `bpy`（Blender）を入れ、`shots.py` の D を作業場所に変える → `node scr.js`（FONT=@fontsource/dela-gothic-one）と、`scr_hitsuji.jpg`（未、未定。の紹介画像）・`scr_bucho.png`（部長年の年賀状）を置く → `python shots.py 720 1280 10 r 0 場面名…`（全152枚・4コアで約25分） → `KIRE=mikiri-app/store/promo/kire_sfx.py python3 mix.py` → `node comp.js o 0 1` → `bash enc.sh`（YouTube用と、余白を付けたインスタ用）。サムネは `shots.py` の thumb（1080 1920 16）を描いて `node thumb.js`。
