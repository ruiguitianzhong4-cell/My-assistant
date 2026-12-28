# 紹介ショート1本目（縦 1080×1920・約26秒）

型：「不満への問いかけ → まとめてドカンで、よくない？ → 操作 → 1秒ごとの技 → オチ → 質問」。
台本は `plan.js`。動画ファイルはリポジトリに入れない。

作り直す順番：このフォルダの中身を作業用の場所に写す → `font/` に npm の @fontsource/dela-gothic-one（OFL）、`icon.png` に icon/icon-1024.png →
`node scenes.js 場面名…`・`node phone.js`（撮影）→ `node bank.js`（曲と効果音）→ `python3 mix.py` → `node compose.js 0 788` → ffmpeg で結合。
撮影では敵を多めに置いている。倒した数の字幕は、撮影中にゲームが数えた本当の数。
