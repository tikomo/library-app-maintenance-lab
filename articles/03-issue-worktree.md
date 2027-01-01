# AIとアプリ保守 #3｜Issueを読み、worktreeを作ってみた

**個人的なおすすめ度：未評価**　Issueの確認から作業用worktreeの準備までを試した記録です。

> このシリーズでは、完成したアプリの保守を題材に、Issueから修正・PRまでの流れをAIと一緒に試しています。きっかけと全体像は[第0回](00-introduction.md)にまとめています。

[前回](02-maintenance-repository.md)は、保守用リポジトリにAI向けの指示書とworktree準備スキルを置き、新しくクローンした環境に届くところまで確認しました。今回は、実際のIssueを題材に、Codexと相談しながら作業場所を用意します。

## GitHub MCPでIssueを確認する

まず、新しいCodexセッションでGitHub MCPが使えるかを読み取りで確認しました。その時点では、[保守用リポジトリ](https://github.com/tikomo/library-app-maintenance-lab)のオープンなIssueは0件でした。

続いて、準備用の[PR #1](https://github.com/tikomo/library-app-maintenance-lab/pull/1)を`develop`にマージした後も、運用資料に「PR未マージ」など、検証当時の状態を前提にした記述が残っていることを題材にしました。当時の経緯を残しつつ、現在の状態と区別できるよう整理したい、という内容です。

Codexには資料を確認し、Issueの内容を先に提案してもらいました。内容を確認してから作成したのが、[Issue #2「運用資料の検証当時の経緯と現在の状態を整理する」](https://github.com/tikomo/library-app-maintenance-lab/issues/2)です。

運用案やスキルには外部MCPを使わないという記述がありましたが、今回は自分の指示でGitHub MCPを使いました。今後の利用方針まで決めたわけではありません。

## Issueに対応するworktreeを用意する

次に、このIssueを読み、作業用のブランチとworktreeを用意するところまでCodexに依頼しました。修正からPRまで進めたい気持ちはありましたが、今回はまず作業場所の準備で区切ります。

Codexは、文書の変更なのでブランチ名に`docs/`を使う案を提示しました。基点は`develop`、ブランチは`docs/2-update-workflow-status`です。worktreeの場所とあわせて確認され、今回の選択として了承しました。命名や配置を今後の共通ルールとして決めたわけではありません。

[worktree準備スキル](https://github.com/tikomo/library-app-maintenance-lab/blob/83655829fd480fee8f7fbc9325570e79f4f59316/.agents/skills/prepare-issue-worktree/SKILL.md)を置いたクローンから、実際のIssueに対応するworktreeを作れました。作成後の報告では、新しいworktreeに未コミットの変更はありませんでした。スキルが今回の準備に使えた一方、これだけでIssueが解決したわけではありません。

## 作ってみて気づいたフォルダの配置

作成したworktreeは、元のクローンと同じ親フォルダの下に並びました。

```text
作業用の親フォルダ/
├─ library-app-maintenance-lab/          # 元のクローン（develop）
└─ library-app-maintenance-lab-issue-2/  # Issue #2用のworktree
```

worktreeには、変更するファイルだけでなく、そのブランチの作業用ファイル一式が展開されます。それぞれのフォルダの作業ファイルは別々ですが、Gitの履歴などは共有されます。今回の配置は、元のクローンと作業場所を並べて扱う方法です。

実際に使ってみると、ブランチを切り替えずに別のフォルダで作業できるのは便利そうでした。一方、元のクローンのフォルダだけをエディターで開いていると、隣のworktreeはその外にあります。親フォルダを開くか、必要なフォルダを別途開くことになります。

## 今回のまとめ

GitHub MCPでIssueを確認し、内容を相談してIssueを作成し、スキルを置いた環境からIssue用のブランチとworktreeを作るところまで試せました。今回は資料の修正、作業ブランチのプッシュ、Issue #2に対応するPRの作成までは行っていません。

今回の配置も使える構成だと思います。ただ、実際にフォルダが並んだ状態を見てみると、自分が思い描いていた作業場所の形とは少し違っていました。

ひとまず今回の構成は残しておき、次はリポジトリや作業フォルダの配置をもう一度考えてみようと思います。

## このプロジェクト

- [前シリーズの学習記録とアプリ](https://github.com/tikomo/library-learning-app)
- [開発・保守を試すリポジトリ](https://github.com/tikomo/library-app-maintenance-lab)
- [今回のスキルを含むdevelopの検証時点](https://github.com/tikomo/library-app-maintenance-lab/tree/83655829fd480fee8f7fbc9325570e79f4f59316)
- [Issue #2](https://github.com/tikomo/library-app-maintenance-lab/issues/2)

---

**ここまでが今回のまとめです。** ここから先は、作業中のCodexとの会話ログを載せています。

## 作業中の会話ログ

利用者から共有されたやり取りと、保存されていた会話記録から、本題に関係する部分を時系列で抜粋しました。会話を取得できていない部分があり、すべての進捗メッセージは掲載できていません。記事作成の相談やツール呼び出しなども省略しています。私の発言は、音声入力の言いよどみや明らかな誤変換を、意味を変えない範囲で整えています。Codexの発言は、ローカルパスを一般化した箇所を除き、引用した範囲では原文のままです。会話中の状態は発言時点のものです。

### 私

GitHub MCPを使って、`tikomo/library-app-maintenance-lab`のオープンなIssueを読み取ってください。変更はしないでください。

### Codex

GitHub MCP で確認したところ、[`tikomo/library-app-maintenance-lab` のオープンな Issue](https://github.com/tikomo/library-app-maintenance-lab/issues) は **0件**でした。

リポジトリや Issue に変更は加えていません。

### 私

このプロジェクトでGitHub Issueを使った開発・保守を試したいです。まず`AGENTS.md`、`docs/project-status.md`、`docs/development-workflow-draft.md`を確認してください。

準備用PR #1が`develop`にマージされた後も、運用資料に「PR未マージ」など当時の状態を前提とした記述が残っているので、検証当時の経緯を残しつつ現在の状態と区別できるように整理したいです。

まずGitHub MCPがこのセッションで使えるか読み取りで確認し、Issueの内容を私と確認してから作成してください。まだファイルの修正やブランチ・worktreeの作成はしないでください。運用案にある未決定事項を確定済みとして扱わないでください。未コミット・未追跡ファイルなどの既存の作業を保護してください。

### Codex

指定された3つの資料を確認しました。このセッションでも **GitHub MCP による読み取りは成功**し、オープンな Issue は0件でした。

資料には、PR #1 のマージ前に検証した経緯が現在の状態にも読める箇所があります。また、「Issue作成はまだ」「外部MCPは使わない」という記載もあります。今回の GitHub MCP 利用は、ご指定のとおり今回限りの指示として扱い、今後の恒常的な運用が決まったとは扱いません。

［この後にIssueのタイトル・本文・完了条件の提案があり、確認を求められました。提案本文はここでは省略します。］

### 私

OK

### Codex

確認いただいた内容で [Issue #2：運用資料の検証当時の経緯と現在の状態を整理する](https://github.com/tikomo/library-app-maintenance-lab/issues/2) を作成し、本文を読み戻して確認しました。

ファイルの修正や、ブランチ・worktree の作成は行っていません。

### 私

Issueが書かれていることを確認しました。次は、このIssueを読み込んで修正し、プルリクエストを出すまでをやりたいです。まずはIssueを読み込み、対応するworktreeを作るところまでやってみたいです。

### Codex

[Issue #2](https://github.com/tikomo/library-app-maintenance-lab/issues/2) を読み込みました。対象は運用資料の整理なので、作業ブランチには `fix/` や機能追加を表す `feat/` も使えますが、今回は文書変更を表す `docs/` が分かりやすいと思います。

現在の作業場所は `develop` で、未コミット・未追跡の変更は表示されていません。ローカルの `develop` と GitHub 上の `develop` は同じコミットでした。

今回の作業場所として、次を提案します。

- 基点：`develop`
- ブランチ：`docs/2-update-workflow-status`
- worktree：`［作業用の親フォルダ］/library-app-maintenance-lab-issue-2`

**このブランチ名と場所で作成してよいですか？** 今回だけの選択として扱い、今後の命名や配置のルールは決めません。

［確認を求めた理由の説明は省略しています。］

### 私

OK

### Codex

Issue #2 の作業用ブランチと worktree を作成しました。

- 作業場所：`［作業用の親フォルダ］/library-app-maintenance-lab-issue-2`
- ブランチ：`docs/2-update-workflow-status`
- 基点：`develop`（コミット `8365582`）

新しい worktree に未コミットの変更がないことを確認しました。資料の修正、プッシュ、PR 作成はまだ行っていません。

### 私

worktreeは、変更に必要なものだけが置かれるものだと思っていました。クローンしたフォルダと同じものができたように見えます。

### Codex

勘違いしやすいところですが、Git の worktree は、**そのブランチのファイル一式を別のフォルダに展開する**仕組みです。変更に必要なファイルだけが置かれるわけではありません。

確認したところ、いまの構成は次のとおりです。

- `library-app-maintenance-lab`：`develop` ブランチ
- `library-app-maintenance-lab-issue-2`：`docs/2-update-workflow-status` ブランチ

両方とも現在は同じコミットを指しているため、ファイルの中身も基本的には同じです。これから issue-2 側でファイルを編集しても、もう一方の作業フォルダには直接反映されません。

一方、コミットの履歴などの Git データは共有されます。つまり、**作業用のファイルはそれぞれにあり、Git の履歴は共有する**のが worktree です。兄弟フォルダとして作られている現在の配置も、特におかしくありません。

### 私

それでも、チェックアウトを繰り返すよりは楽そうです。

### Codex

はい、まさにそこが worktree の便利なところです。ブランチを切り替えるたびに作業中の変更を退避したり、エディタでファイルが入れ替わるのを待ったりせず、それぞれのフォルダで作業を続けられます。

今回なら `develop` を開いたまま、別フォルダの `docs/2-update-workflow-status` で作業できます。
