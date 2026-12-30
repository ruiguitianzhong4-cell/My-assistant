# ZONDOKAN（ゾンドカン）— アプリ版（iPhone）

ゲーム本体は `../dead-rush/`。ここはそれを Capacitor でアプリに包むための入れ物（作りは `fighting-app/` と同じ）。
**ゲームの修正は `dead-rush/` 側だけでよい**（ビルドのときに `www/` へコピーされる）。

## 中身
- `capacitor.config.json`：アプリID `com.zondokan.game`、名前「ZONDOKAN」（アプリIDは、ストアに出した後は変えられない）
- `ios/`：iPhone 用の Xcode プロジェクト（横画面だけ・iPhone だけ・iOS 16 以上）
- `scripts/copy-web.js`：`index.html` と、そこから読むファイルだけを `www/` にコピー
- アイコン：元は `dead-rush/icon/icon-1024.png`

## TestFlight に送る（Codemagic）
「Start new build」→ ワークフロー **zondokan-ios** → ブランチを選んで動かす。Apple の鍵（グループ「appstore」）は前の2本と同じ物を使う。

最初の1回だけ、Apple 側で次の準備がいる：
1. Apple Developer の「Identifiers」で App ID `com.zondokan.game` を登録（In-App Purchase にチェック）
2. App Store Connect で「新規 App」を作る（バンドルID に上の ID を選ぶ。名前は「ZONDOKAN（ゾンドカン）」）
3. App 内課金を6つ登録（`store/STORE.md` の表のとおり）

## お店
`dead-rush/shop.js`。セットの買い切り（非消耗型）6つ。中身は `dead-rush/data.js` の `packs` と、`skins` の `pack`。`@capgo/native-purchases` を使う。

## セーブデータ
ブラウザ用の保存場所に加えて、iPhone 本体の保存領域にも写しておく（`dead-rush/native.js`）。消えていたら、起動時に戻す。

## 申請までに残っていること
- `dead-rush/privacy.html` と `tokushoho.html` を main に入れる（アプリのお店からも開くので、消さない・名前を変えない）
- お店の「買う」「復元」を TestFlight で確かめる
- 実機での確認（指の操作・音・重さ・画面の端）、スクリーンショット、実機の画面収録
- 下書きは `store/STORE.md`
