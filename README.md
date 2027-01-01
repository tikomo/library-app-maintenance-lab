# AIと図書館アプリの開発・保守を試す

このリポジトリでは、図書館アプリを題材に、AIと一緒に継続的な開発・保守の進め方を試しています。Issueの確認、Gitのブランチとworktreeによる作業場所の準備、修正・テスト・プルリクエストまでの流れを、一つずつ確かめるプロジェクトです。

題材のアプリは、前のシリーズ「[AIとアプリ開発](https://github.com/tikomo/library-learning-app/blob/main/articles/00-series-introduction.md)」で作りました。このリポジトリでは、そのアプリの保守を想定した進め方を検討しています。

## このリポジトリで試したこと

- 開発・保守の流れや、ブランチとworktreeの使い方を相談しました。
- GitHub Issueを作成し、Issueに対応する作業ブランチとworktreeを準備しました。
- 実際の配置を見て、管理資料とアプリを分けた別の構成も検討しました。

Issueから修正、テスト、PR、マージまでの一連の作業は、まだ通して試していません。

## 記事

「AIとアプリ保守」の記録は、このリポジトリの [シリーズ紹介と記事一覧](articles/00-introduction.md) にまとめています。

- [#1 開発・保守の進め方を考える](articles/01-development-workflow.md)
- [#2 開発用リポジトリとAIの作業準備](articles/02-maintenance-repository.md)
- [#3 Issueを読み、worktreeを作ってみた](articles/03-issue-worktree.md)
- [#4 管理用リポジトリとworktreeの構成を考え直す](articles/04-management-and-worktrees.md)
- [#5 クローンした後、AIとの進め方を自分たちで考える](https://github.com/tikomo/library-workflow-project/blob/main/articles/05-workflow-skills.md)（管理用リポジトリ）
- [#6 こんな進め方、誰かがもう考えているのでは？](https://github.com/tikomo/library-workflow-project/blob/main/articles/06-published-workflow-skills.md)（管理用リポジトリ）

## 別の構成での試行

管理資料とアプリを分ける構成も用意しました。このリポジトリでの検討経緯を残しながら、新しい構成は次のリポジトリで試していきます。

- [library-workflow-project](https://github.com/tikomo/library-workflow-project) — 管理資料とAI向けスキル
- [library-workflow-app](https://github.com/tikomo/library-workflow-app) — アプリのコードと実行用テスト

新しい構成でスキルを使い、修正からPR、管理資料への反映までを通して確認するのはこれからです。

## 引き継いだ資料

以前のアプリ開発で作成した設計書やテスト資料も、このリポジトリに残しています。検討当時の記録を含むため、現在の運用ルールと区別して参照してください。

- [現在の状況と判断一覧](docs/project-status.md)
- [要件定義書](docs/requirements/requirements.md)・[基本設計書](docs/design/basic-design.md)
- [アプリの起動と確認](docs/implementation/getting-started.md)
- [画面の確認項目とシナリオ](docs/verification/test-cases.md)
- [画面別テストケース](docs/verification/manual-test-cases.md)・[Excel出力の使い方](docs/verification/excel-guide.md)
- [リリース前のシナリオ案](docs/verification/release-test-scenarios.md)・[Playwrightによる確認](docs/verification/playwright-scenarios.md)
- [画面キャプチャーの一覧](docs/verification/captures/README.md)
- [要件レビュー](docs/reviews/01-requirements-reframe.md)・[基本設計レビュー](docs/reviews/02-basic-design-architect.md)・[レビュー後の検討メモ](docs/reviews/03-basic-design-follow-up.md)
- [動作確認スキル](.agents/skills/verify-library-app/SKILL.md)・[画面別テスト設計スキル](.agents/skills/manual-testing/SKILL.md)
