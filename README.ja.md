<div align="center">

# MakeMeClick

**どんなに難しい概念も、腑に落ちるまでアニメーションで。**

Claude に難しいことの説明を頼むと、答えがチャットの中でそのまま再生されます。再生・一時停止・操作ができる、ステップごとのアニメーション解説です。多くの人がつまずくポイントを見つけ、数式を正しく確かめたうえで「なぜか」を見せます。概念が本当に三次元なら 3D で。Claude Code、Codex、Cursor でも動きます。

[**Claude に追加**](#install) · `npx skills add ShinyJay2/make-me-click`

[English](README.md) · [한국어](README.ko.md) · [简体中文](README.zh-CN.md)

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/claude-demo.gif" alt="A real Claude.ai session: asked why a too-big learning rate blows up training, Claude uses the skill and the explanation plays as an interactive figure right inside the chat message" width="880">

<sub>実際の Claude.ai セッション（回答には数分かかりました。ここでは結果を示しています）。Claude がスキルを選び、図を作って確認し、説明がチャットのメッセージの中でそのまま再生されます。サイドパネルも新しいタブもありません。</sub>

</div>

## 学びながら使う

論文を読んでいるとき、デバッグ中、エージェントと勉強しているときに、何かがしっくりこなかったら、こう聞いてみてください：

```
make me click: why does softmax stop us from reordering attention?
make me click on this function. what does the event loop do with it?
explain consistent hashing with make-me-click
make me click: なぜ softmax があると attention の計算順序を入れ替えられないの？
```

エージェントは何がわかりにくいのかを正確に突き止め、数式を検証してから解説を作ります。質問がタイトルになり、答えは一文で示され、その下に「なぜそうなるのか」を見せるアニメーションが続きます。アニメーションは自動で再生され、一度に変わるのは一か所だけ、各ステップにはキャプションが付きます。一時停止したり、一歩ずつ進めたり、肝心のパラメータを一つ変えたりすると、すべてがそれに追従します。画面上の数字はすべて、描画に使うのと同じ計算から出ています。

**質問したその場で再生されます。**

- **Claude（claude.ai、デスクトップ、モバイル）：** 説明がチャットのメッセージの中でそのまま再生されます。スキルを一度アップロードしてインストールします（下記参照）。
- **ChatGPT：** チャットの中でそのまま再生されます。インストール：スキル → 追加 → コンピューターからアップロードで `make-me-click.zip` を選びます。ChatGPT はまだ自分から選ばないことがあるので、質問で名前を出してください（"use the make me click skill: ..."）。

  <details><summary>ChatGPT で見る</summary>

  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/chatgpt-demo.gif" alt="A real ChatGPT session: asked to explain why 0.1 + 0.2 is not 0.3 with the skill, the figure plays inside the chat" width="640">

  </details>
- **コーディングエージェント（Claude Code、Codex、Cursor）：** すべての解説が 1 冊の学習ノートにまとまります。プロジェクトごとに 1 ページで、ターミナルやエディタの横に開いておけば、質問するたびに更新されます。
- **共有するとき：** 自己完結した HTML ファイル 1 つ、自分のサイトに埋め込む図、または任意の図の GIF や MP4。

## 解説の見た目

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-dark.gif">
  <img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hero-light.gif" alt="Four MakeMeClick explainers playing: a neural network folding a surface, gradient descent leaving a loss bowl, word vectors in 3D, and the LLM temperature terrain" width="880">
</picture>

## ギャラリー

以下の解説はすべてこのスキルで作りました。どれか一つ開いてみてください。

<details>
<summary><b>LLM は次の単語をどうやって選ぶ？</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

いきなり一つに決めるわけではありません。モデルは知っているすべての単語にスコアを付け、スコアを確率に変え、必要ならありそうにない裾を切り落とし、それから重み付きのサイコロを振ります。temperature と top-p が変えるのはサイコロであって、モデルではありません。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/llm-sampling.gif" alt="LLM は次の単語をどうやって選ぶ？" width="640">

[ソース](examples/llm-sampling) · `examples/llm-sampling/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>学習率が大きすぎると、なぜ学習が発散する？</b> &nbsp;<sub>機械学習 · 3D</sub></summary>
<br>

勾配降下の一歩は、最小値までの距離に一定の係数 1 − η × 曲率 を掛けます。学習率 η が 2 / 曲率 を超えると、この係数は −1 より小さくなります。毎回、修正する以上に行き過ぎてしまい、誤差は縮むどころか大きくなります。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/learning-rate.gif" alt="学習率が大きすぎると、なぜ学習が発散する？" width="640">

[ソース](examples/learning-rate) · `examples/learning-rate/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>なぜ king − man + woman は queen に近い？</b> &nbsp;<sub>AI · 3D</sub></summary>
<br>

埋め込みは単語の使われ方を位置に変えるもので、man から woman への一歩は、king から queen への一歩とほぼ同じ矢印だからです。king から出発してその矢印をたどると、着いた先に一番近い単語が queen です。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/embeddings.gif" alt="なぜ king − man + woman は queen に近い？" width="640">

[ソース](examples/embeddings) · `examples/embeddings/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>ニューラルネットはどうやって直線を曲線に曲げる？</b> &nbsp;<sub>機械学習 · 3D</sub></summary>
<br>

隠れユニット一つは、一本の線に沿って折り曲げた平面です。折った平面を足し合わせると折り目のある曲面になり、その曲面がゼロを横切る場所である決定境界は、折り目ごとに曲がります。ユニットが増えるほど、曲がりも増えます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/neural-boundary.gif" alt="ニューラルネットはどうやって直線を曲線に曲げる？" width="640">

[ソース](examples/neural-boundary) · `examples/neural-boundary/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>なぜ 0.1 + 0.2 は 0.3 にならない？</b> &nbsp;<sub>数値</sub></summary>
<br>

0.1 も 0.2 も二進数では正確に保存できないので、どちらもわずかに大きく保存されます。その小さな誤差が足し合わさると、保存可能な二つの数のちょうど中間に落ち、同点は切り上げられて 0.30000000000000004 になります。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/floating-point.gif" alt="なぜ 0.1 + 0.2 は 0.3 にならない？" width="640">

[ソース](examples/floating-point) · `examples/floating-point/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>JavaScript はシングルスレッドでどうやって非同期コードを動かす？</b> &nbsp;<sub>JavaScript</sub></summary>
<br>

非同期コードを並列に実行しているわけではありません。一度に一つずつ実行し、待ち時間はブラウザに任せ、スタックが空になるとイベントループがキューに溜まったコールバックを渡します。まず promise のコールバックをすべて、そのあとで次のタイマーやイベントです。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/event-loop.gif" alt="JavaScript はシングルスレッドでどうやって非同期コードを動かす？" width="640">

[ソース](examples/event-loop) · `examples/event-loop/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>ハッシュテーブルはなぜ O(1) で、いつそうでなくなる？</b> &nbsp;<sub>データ構造</sub></summary>
<br>

ハッシュ関数がキーをバケット番号に変えるので、検索せずに一つのバケットへ直接飛べます。O(1) を保てるのは各バケットのキーが数個のうちだけで、だからテーブルは埋まってくると拡張されます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/hash-table.gif" alt="ハッシュテーブルはなぜ O(1) で、いつそうでなくなる？" width="640">

[ソース](examples/hash-table) · `examples/hash-table/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>全員が聞いている中で、見知らぬ二人はどうやって秘密を共有する？</b> &nbsp;<sub>セキュリティ</sub></summary>
<br>

秘密そのものは決して送りません。それぞれが自分だけの数を公開の数に混ぜ、混ぜた結果だけを交換します。相手の混合物に自分の秘密を混ぜると二人とも同じ鍵になり、混合を元に戻すことは事実上不可能です。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/diffie-hellman.gif" alt="全員が聞いている中で、見知らぬ二人はどうやって秘密を共有する？" width="640">

[ソース](examples/diffie-hellman) · `examples/diffie-hellman/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>Git のブランチって、結局なに？</b> &nbsp;<sub>Git</sub></summary>
<br>

ブランチは一つのコミットを指す名前です。コミットするとその名前が前に進み、ブランチを作ると新しい名前が一つ書かれるだけで、何もコピーされません。HEAD は今どの名前の上にいるかを示しているだけです。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/git-branches.gif" alt="Git のブランチって、結局なに？" width="640">

[ソース](examples/git-branches) · `examples/git-branches/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>なぜ行方向のループは列方向より速い？</b> &nbsp;<sub>システム</sub></summary>
<br>

メモリは数を一つずつではなく、64 バイトのキャッシュラインとして CPU に届きます。行に沿って進めば読み込んだラインの数をすべて使えますが、列に沿って下ると各ラインから一つだけ使って残りは捨ててしまいます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/cpu-cache.gif" alt="なぜ行方向のループは列方向より速い？" width="640">

[ソース](examples/cpu-cache) · `examples/cpu-cache/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>誤差逆伝播は、実際には何を後ろへ送っている？</b> &nbsp;<sub>機械学習</sub></summary>
<br>

接続ごとに一つの数、つまりその値が少し変わったら損失がどれだけ変わるかです。損失のところで 1 から始まり、戻る途中の演算ごとに、その演算自身の局所的な傾きが掛けられます。これが連鎖律で、重みごとではなく辺ごとに一回だけ計算されます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/backprop.gif" alt="誤差逆伝播は、実際には何を後ろへ送っている？" width="640">

[ソース](examples/backprop) · `examples/backprop/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>コンシステントハッシュでは、サーバーが増えてもなぜ少しのキーしか動かない？</b> &nbsp;<sub>分散システム</sub></summary>
<br>

hash mod N では各キーのサーバーが N に依存するので、サーバーを一台足すとほぼすべてのキーの答えが変わります。ハッシュリングでは、キーは時計回りに一番近いサーバーにしか依存しないので、新しいサーバーが引き受けるのは自分が置かれた一つの弧のキー、約 1/(N + 1) だけです。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/consistent-hashing.gif" alt="コンシステントハッシュでは、サーバーが増えてもなぜ少しのキーしか動かない？" width="640">

[ソース](examples/consistent-hashing) · `examples/consistent-hashing/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>データベースのインデックスは、数百万行から一行をどうしてそんなに速く見つける？</b> &nbsp;<sub>データベース</sub></summary>
<br>

テーブルの大部分をそもそも見ないからです。B-tree インデックスはキーをソートして、一ページに数百個ずつ格納しています。検索は一階層につき一ページ読むだけで、十億行でも四階層ほどで済みます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/btree-index.gif" alt="データベースのインデックスは、数百万行から一行をどうしてそんなに速く見つける？" width="640">

[ソース](examples/btree-index) · `examples/btree-index/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>Bloom フィルタはなぜ「絶対にない」とは言えるのに「ある」は「たぶん」なのか？</b> &nbsp;<sub>データ構造</sub></summary>
<br>

Bloom フィルタは要素そのものではなく、ビットしか保存しないからです。要素ごとにいくつかのビットを立てます。まだ 0 のビットは、そこに何もハッシュされていない証拠なので「ない」は確実です。1 のビットは別の要素が立てたかもしれないので、「ある」は間違うことがあります。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/bloom-filter.gif" alt="Bloom フィルタはなぜ「絶対にない」とは言えるのに「ある」は「たぶん」なのか？" width="640">

[ソース](examples/bloom-filter) · `examples/bloom-filter/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<details>
<summary><b>二分探索はなぜ log₂ n ステップで済む？</b> &nbsp;<sub>アルゴリズム</sub></summary>
<br>

配列がソートされているので、探す値を真ん中の要素と比べるだけで候補の半分を一度に除外できます。百万個を半分にし続けると 20 回で一つになるので、ステップ数は n そのものではなく n の桁数に比例して増えます。

<img src="https://github.com/ShinyJay2/make-me-click/releases/download/media/binary-search.gif" alt="二分探索はなぜ log₂ n ステップで済む？" width="640">

[ソース](examples/binary-search) · `examples/binary-search/explainer.html` をブラウザで開くと、自分で再生できます。

</details>

<a id="install"></a>
## インストール

**Claude（claude.ai、デスクトップ、モバイル）：** [`make-me-click.zip`](https://github.com/ShinyJay2/make-me-click/releases/latest/download/make-me-click.zip) をダウンロードし、Claude で **Plugins → Add → Upload plugin** を開いてファイルを選びます。コード実行をオンにしておく必要があります（Settings → Capabilities → "Create and edit files"）。

**コーディングエージェント：**

```
npx skills add ShinyJay2/make-me-click
```

[skills CLI](https://github.com/vercel-labs/skills) が、Claude Code、Codex、Cursor、OpenCode など Agent Skills に対応したエージェントにインストールします。現在のプロジェクトではなくユーザー全体に入れたい場合は `-g` を付けてください。

<details>
<summary>手動でインストール</summary>
<br>

`skills/make-me-click` をエージェントのスキルフォルダにコピーします：

| エージェント | フォルダ |
|---|---|
| Claude Code | `~/.claude/skills/make-me-click` |
| Codex CLI | `~/.agents/skills/make-me-click` |
| Cursor、OpenCode など | 各エージェントのスキルフォルダ |

```
git clone --depth 1 https://github.com/ShinyJay2/make-me-click
cp -R make-me-click/skills/make-me-click ~/.claude/skills/
```

</details>

Node.js 22 以上と、ビジュアルチェック用に Chrome または Chromium が必要です。生成物には何も要りません。ファイルを直接開くか、好きな場所でホストしてください。

<a id="how-it-works"></a>
## しくみ

多くの AI 製ビジュアルは見栄えのためのものです。これは教えるためのものです。スキルはエージェントに次の流れを守らせます：

1. **トピックではなく、つまずきを見つける。**「ハッシュテーブル」はトピックです。「キーが衝突しうるのに、なぜ検索は O(1) なの？」がつまずきで、それを軸に作った図には、はっきりした「わかった」の瞬間があります。一番の手がかりはあなたの追加の質問で、その次は元の資料がステップを飛ばしている箇所です。
2. **まず事実を固める。** 図の裏にあるモデルを小さな関数として書き、手計算で確認します。形、動き、キャプション、リアルタイムの数値はすべてそこから生まれます。
3. **本当に 3D なら 3D にする。** 二つの重みに対する損失は地形であり、二つの入力に対するネットワークの出力は折れた曲面であり、単語ベクトルは空間内の点です。こうしたものは回転できる 3D 図にし、質問に答える視点へカメラが動きます。平らなものは平らなままにします。
4. **一ステップに一つの変化。** 構造は順番に組み上がり、別案は互いに変形しながら移り変わり、質問に答えるステップは見逃しようがありません。
5. **レビュアーのように検証する。** ヘッドレスチェックがすべての図を、ライトとダーク、デスクトップとスマホで一ステップずつ動かし、誤った値、重なったり切れたりしたラベル、読めない文字、エラーがあれば失敗にします。そのうえでエージェントが、初めて見る読者の目でスクリーンショットを確認します。

成果物は、たいてい 25〜60 KB の HTML ファイル一つで、ライト／ダークテーマ、キーボード操作、視差効果を減らす設定に対応しています。スマホでも動きます。図を共有したいときは、スキルが GIF や MP4 に録画できます。

## 自分のサイトに図を埋め込む

図は小さなエンジン（`engine/figures.js`、約 14 KB）の上で動く普通の ES モジュールです。エンジンとスタイルを一度読み込めば、どこにでも図を置けます：

```html
<link rel="stylesheet" href="figures.css">
<script type="module" src="figures.js"></script>

<div data-figure="hash-collisions" data-module="fig-hash"></div>
```

サイトの配色を `--mmc-*` トークンに割り当てれば、図はサイトのテーマに従います。スクロールで近づいたときだけ読み込まれ、何かが変わったときだけ再描画されます。

## リポジトリ構成

```
skills/make-me-click/    スキル本体：SKILL.md、エンジン、テンプレート、スクリプト、リファレンス
examples/                ギャラリーのすべての解説：ソースとすぐ開ける explainer.html
```

## コントリビュート

新しい解説を歓迎します。スキルで一つ作り、`check.mjs` がきれいに通るまで実行してから、`examples/` 以下のフォルダをプルリクエストで送ってください。良い解説とは、人が実際に抱く疑問に、平易な言葉と正確な数字で答えるものです。

## ライセンス

MIT
