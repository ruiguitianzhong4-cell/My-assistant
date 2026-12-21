# サクットファイターズ — アプリ版（iPhone）

ゲーム本体は `../fighting/`。ここはそれを Capacitor でアプリに包むための入れ物。
**ゲームの修正は `fighting/` 側だけでよい**（ビルドのときに `www/` へコピーされる）。

## 中身
- `capacitor.config.json`：アプリID `com.sakuttofighters.game`、名前「サクットファイターズ」
  （アプリIDはストアに出す前なら変えられる。出した後は変えられない）
- `ios/`：iPhone 用の Xcode プロジェクト（横画面だけ・iPhone だけ。ライブラリは Swift Package Manager）
- `scripts/copy-web.js`：ゲームのファイルを `www/` にコピー（オンライン対戦の PeerJS も同梱。ネットから読み込まない）
- アイコン：`ios/App/App/Assets.xcassets/AppIcon.appiconset/`（元は `fighting/icon-1024.png`）

## TestFlight に送る（Codemagic）
見切りと同じ。Codemagic の「Start new build」→ ワークフロー **fighting-ios** → main で動かす。
Apple の鍵（グループ「appstore」）は見切りのものをそのまま使う。

最初の1回だけ、Apple 側で次の準備がいる：
1. Apple Developer の「Identifiers」で App ID `com.sakuttofighters.game` を登録（In-App Purchase にチェック）
2. App Store Connect で「新規 App」を作る（バンドルID に上の ID を選ぶ。名前は「サクットファイターズ」）

## 手元に Mac がある場合
```
npm ci
npm run sync:ios      # ゲームをコピーして ios/ に反映（Node 24 以上）
npx cap open ios
```

## アプリ内課金
- `@capgo/native-purchases` を入れてある（見切りと同じ）。製品 ID と売り方は決めてから `fighting/index.html` のショップを差し替える。
- アプリ版では、外で買った購入コードを入力する画面は出さない（Apple の決まりで、アプリ内のデジタル商品は Apple の課金で売る）。
