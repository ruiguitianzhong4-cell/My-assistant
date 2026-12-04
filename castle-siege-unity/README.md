# 陣形戦記 〜城攻めRTS〜 Unity版(unityroom 投稿用)

ブラウザ版(`castle-siege/castle-siege-fixed.html`)を Unity に移植したものです。
シーンに何も置かなくても、起動するとスクリプトが画面をすべて作ります。画像・音声ファイルは使っていません(絵も音もコードで作っています)。

## 入っているもの

| 場所 | 中身 |
|---|---|
| `Assets/Scripts/Sim/` | ゲームのルール(ブラウザ版と同じ結果になることを確認済み) |
| `Assets/Scripts/Render/` | 戦場の絵をコードで描く部分 |
| `Assets/Scripts/Game/` | 画面・ボタン・案内・効果音 |
| `Assets/Resources/Fonts/` | 日本語フォント BIZ UDPゴシック(SIL OFL 1.1。ゲームで使う文字だけに減らしてあります) |
| `Assets/link.xml` | WebGL ビルドで必要な部品が削られないようにする設定 |
| `Tests/` | 確認用(Unity では使いません) |

## 手順(Windows)

### 1. Unity を入れる(初回だけ・30分〜1時間)

1. https://unity.com/download から **Unity Hub** をダウンロードして入れる
2. Unity Hub を開いてサインイン(Unity ID を無料で作る)。個人なら「Personal」ライセンスで無料
3. 左の「インストール」→「エディターをインストール」→ **Unity 6 (LTS)** を選ぶ
4. 追加するモジュールで **「WebGL Build Support」に必ずチェック**(日本語化したいなら「言語パック → 日本語」も)

### 2. プロジェクトを作る

1. Unity Hub →「プロジェクト」→「新しいプロジェクト」
2. テンプレートは **「Universal 2D」**(または「2D (Built-In Render Pipeline)」)
3. 名前を `JinkeiSenki` などにして「プロジェクトを作成」

### 3. このフォルダのファイルを入れる

1. GitHub のこのブランチを ZIP でダウンロードして展開する
   (または、Claude から送った `castle-siege-unity-assets.zip` を展開する)
2. `castle-siege-unity/Assets` の中の **`Scripts` フォルダ・`Resources` フォルダ・`link.xml`** を、
   作ったプロジェクトの `Assets` フォルダへコピーする
   (Unity の「プロジェクト」ウィンドウの Assets にドラッグ&ドロップでもOK)
3. Unity が自動で読み込みます。下の「コンソール」に赤いエラーが出ていなければOK

### 4. 動かしてみる

1. 上の ▶(再生)ボタンを押す
2. デッキ選択画面が出れば成功。「Game」タブの上の解像度を **縦長(例 450×800)** にすると本番に近い見た目になります

### 5. WebGL の設定

1. メニュー「File → Build Profiles」(古い版は「Build Settings」)→ **Web(WebGL)** を選んで「Switch Platform」
2. 「Player Settings」を開いて:
   - **Company Name / Product Name**: 好きな名前(Product Name がゲーム名になります。例: 陣形戦記)
   - **Resolution and Presentation → Default Canvas Width / Height**: **450 / 800**
   - **Publishing Settings → Compression Format**: **Gzip**(unityroom の投稿画面の案内に合わせてください)
   - **Publishing Settings → Decompression Fallback**: オフのまま
3. シーンが一覧に無いときは「Add Open Scenes」で今のシーン(SampleScene)を入れる

### 6. ビルド

1. 「Build」を押し、保存先に新しいフォルダ(例 `WebGLBuild`)を作って選ぶ
2. 数分〜十数分待つ。終わると `Build` フォルダの中に次の4つができます
   - `〇〇.loader.js`
   - `〇〇.data.gz`
   - `〇〇.framework.js.gz`
   - `〇〇.wasm.gz`

### 7. unityroom に投稿

1. https://unityroom.com/ にログイン(X / GitHub アカウントなど)
2. 右上のメニュー →「ゲームを投稿する」(マイページ → 新規作成)
3. タイトル・説明・操作方法・サムネイル画像を入れる
   (サムネイルは `castle-siege/itch/images/` の画像を流用できます)
4. **WebGL のファイル**: 6. でできた4つのファイルをアップロード
5. **ゲーム画面のサイズ**: 幅 **360**、高さ **640**(450×800 だとノートパソコンで下が切れるため。ゲームは枠に合わせて自動で縮みます)
6. 「Unity のバージョン」などの欄があれば、使ったバージョンを選ぶ
7. 公開設定を「公開」にして保存 → 表示された URL を友達に送れば、誰でもブラウザで遊べます

### よくあるつまずき

- **文字が四角(□)になる**: 新しい文字を足したときに起きます。フォントはゲームで使う文字だけに減らしてあるので、
  文章を変えたら、BIZ UDPゴシックの元のフォント(Google Fonts で無料)に差し替えるか、もう一度減らし直してください
- **ボタンが押せない**: コンソールに Input System の警告が出ているときは、
  「Edit → Project Settings → Player → Active Input Handling」を **Both** にして再起動してください
- **真っ白・真っ黒のまま**: ブラウザのコンソールを確認。unityroom の場合は圧縮形式の設定(5.)が投稿画面の指定と合っているか確認

## 遊び方の違い(ブラウザ版との差)

- 絵文字は Unity の WebGL では表示できないため、文字や図形に置き換えています(天気は「晴」「雨」など)
- 保存(デッキ・難易度・消音)はブラウザ版と同じく、その端末に残ります

## 確認用(開発者向け)

- `Tests/SimParity`: C# 版のルールとブラウザ版が、同じ乱数で完全に同じ結果になることを確かめる
- `Tests/UnityCompile`: Unity が無い環境で、スクリプトに文法・型の間違いが無いかを確かめる(`dotnet build`)
