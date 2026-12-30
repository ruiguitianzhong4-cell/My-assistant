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
3. App Store Connect の「ビジネス」で、有料アプリの契約・口座・税金がすべて「有効」になっていること（まだだと、アプリの中に課金の商品が出ない）

## 手元に Mac がある場合
```
npm ci
npm run sync:ios      # ゲームをコピーして ios/ に反映（Node 24 以上）
npx cap open ios
```

## 課金（セットの買い切り＋遊んで貯まるコイン）
- **コイン**：試合（勝ち30・負け10、勝ち抜きの勝ちは+10）、ミッション（1つ50・全部で+100）、レベルアップ（100）で貯まる。お金では買えない。
  単品と交換：衣装・入場演出・足跡は600、守護獣は1200。はじめは300コイン。
- **セット（App Store の非消耗型）**：App Store Connect で次の ID の「非消耗型」App 内課金を作る。

| 商品ID | 中身 | 値段の目安 |
|---|---|---|
| sf_skin1 | 衣装セット 第1弾（4着） | 160円 |
| sf_skin2 | 衣装セット 第2弾（10着） | 480円 |
| sf_fx | 演出セット（入場4種・足跡4種） | 320円 |
| sf_gd | 守護獣セット（5種） | 480円 |
| sf_all | 全部入り（衣装14着・演出8種・守護獣5種） | 980円 |

- 値段はアプリの中では App Store の値段（ストアで決めたもの）がそのまま表示される。
- ショップに「購入を復元」ボタンあり。入れ直したときも、起動時に買ったセットを自動で戻す。
- ブラウザ版の公開は終了（`fighting/closed.html` に移る。作者の配信用に `?haishin` 付きで開いたブラウザだけ遊べる。`privacy.html` と `tokushoho.html` はアプリから使うので消さない）。アプリ版では購入コードの入力欄は出さない。

## セーブデータ
ゲームの記録（`sashikaeshi.*`）は、ブラウザ用の保存場所に加えて、iPhone 本体の保存領域（`@capacitor/preferences`）にも写しておく。
iOS がブラウザ用の保存場所を消したときは、起動時にそこから戻す。

## 申請の下書き
`store/STORE.md`（説明文・キーワード・年齢制限・プライバシーの回答・課金の登録内容・審査メモ）と `store/screenshots/`（2796×1290）。
