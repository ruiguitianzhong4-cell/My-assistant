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

## このあと
- AdMob（`@capacitor-community/admob`）：`Ads` を本物の広告に差し替える
- ストア課金：`Shop` を Google Play Billing に差し替える
- 署名つきのリリース版（AAB）を作って Google Play に出す
