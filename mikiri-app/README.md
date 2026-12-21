# 見切り — アプリ版（Android）

ゲーム本体は `../mikiri/index.html`。ここはそれを Capacitor でアプリに包むための入れ物。
**ゲームの修正は `mikiri/` 側だけでよい**（ビルドのときに `www/` へコピーされる）。

## 試し版（APK）の作り方
`mikiri/` か `mikiri-app/` を変えて GitHub に push すると、GitHub Actions が自動で APK を作る。
1. GitHub のリポジトリ →「Actions」→「mikiri-android」→ いちばん上の実行
2. 下の「Artifacts」から `mikiri-debug-apk` をダウンロード（zip の中に `app-debug.apk`）
3. Android スマホに入れる（「提供元不明のアプリ」を許可する必要あり）

## 中身
- `capacitor.config.json`：アプリID `com.mikiri.game`、名前「見切り」（ストアに出す前なら変えられる。出した後は変えられない）
- `android/`：Android のプロジェクト（縦画面固定）
- `assets/`：アイコンとスプラッシュの元画像（`npx @capacitor/assets generate --android` で各サイズを作る）
- `scripts/copy-web.js`：ゲームを `www/` にコピー

## 手元で作る場合（Android Studio がある PC）
```
npm ci
npm run sync          # ゲームをコピーして android/ に反映
npx cap open android  # Android Studio で開く
```
Node 24 以上が必要。

## 広告（AdMob）
- `@capacitor-community/admob` を入れてある。アプリの中では本物の広告、ブラウザではダミーの広告が出る。
- 今は **Google のテスト用 ID**。AdMob のアカウントを作ったら次の2か所を差し替える：
  - アプリID：`android/app/src/main/res/values/strings.xml` の `admob_app_id`（`ca-app-pub-…~…`）
  - 広告ユニットID：`mikiri/index.html` の `ADMOB`（リワード・インタースティシャル。`ca-app-pub-…/…`）
- リワード広告は最後まで見たときだけごほうびを渡す。ヨーロッパなどでは起動時に同意の画面が出る（UMP）。

## このあと
- ストア課金：`Shop` を Google Play Billing に差し替える
- 署名つきのリリース版（AAB）を作って Google Play に出す

## iPhone 版（ios/）
- `ios/`：iPhone 用の Xcode プロジェクト（縦画面だけ・iPhone だけ。ライブラリは Swift Package Manager）。
- GitHub の Mac（Actions の `mikiri-ios`）でビルドする。手元に Mac はいらない。
  - main で mikiri-app/ が変わったときと手動のとき：署名なしでシミュレーター用にビルドして確かめる（GitHub の Mac は混みやすいので、ゲームの更新ごとには動かさない）。
  - Apple の 4 つの secrets（`APPLE_TEAM_ID` / `APPSTORE_KEY_ID` / `APPSTORE_ISSUER_ID` / `APPSTORE_API_KEY_P8`）を登録すると、main に push したときに署名して TestFlight に送る。
  - API キーの中身はチャットに貼らない。GitHub の Settings → Secrets and variables → Actions に直接登録する。
- AdMob のアプリID：`ios/App/App/Info.plist` の `GADApplicationIdentifier`（今はテスト用）。起動時に「トラッキングを許可しますか？」をたずねる。
- 手元に Mac がある場合：`npm run sync:ios` のあと `npx cap open ios`。

## アプリ内課金
- 製品 ID：mikiri_coin_s / mikiri_coin_m / mikiri_coin_l / mikiri_coin_xl / mikiri_coin_xxl（消耗型）。App Store Connect で同じ ID を作る。
- ストアに出す文章・スクショ・プライバシーの答え：store/STORE.md と store/screenshots/

## TestFlight に送る（Codemagic）
- GitHub の Mac が割り当てられなくなったので、iPhone 版は Codemagic（リポジトリ直下の codemagic.yaml）でビルドする。
- Codemagic：アプリ My-assistant → Environment variables にグループ「appstore」で APPSTORE_ISSUER_ID / APPSTORE_KEY_ID / APPSTORE_API_KEY_P8 / APPLE_TEAM_ID（Secret）。
- 「Start new build」→ ワークフロー mikiri-ios → main で動かす。
