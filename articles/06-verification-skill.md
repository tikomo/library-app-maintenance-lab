# AIとアプリ開発 #6｜動作確認スキルと画面キャプチャー

[前回](https://github.com/tikomo/library-learning-app/blob/main/articles/05-implementation.md)、基本設計から学習用アプリを作りました。今回は、当初から気になっていたpotetoさんの[create-verification-skill](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md)を参考に、アプリの動作確認を試します。Codexのモデルは **gpt-6.1-terra**、MCPは使用していません。

PlaywrightやAIによる画面操作は、複雑なことを任せると抜け漏れが出そうだと感じています。ただ、今回のアプリなら、ログインして左メニューから画面を開き、表示した画像を残すところは試せそうです。

## スキルで何を作る？

元のスキルは、対象のアプリを調べて、起動、操作、結果の確認を別のAIが繰り返せるようにするものです。人が読むための網羅的なテスト仕様書を必ず生成するものではありません。

今回はその考え方を借りて、Codex向けの[図書館アプリ用スキル](https://github.com/tikomo/library-learning-app/blob/main/.agents/skills/verify-library-app/SKILL.md)と、人が読める[確認項目・シナリオ](https://github.com/tikomo/library-learning-app/blob/main/docs/verification/test-cases.md)、Playwrightの画面操作を作りました。公式のCodex移植版ではなく、このプロジェクト向けの調整です。

確認用のサーバーは、いつも開いているアプリとは別ポートで起動します。SQLiteも実行ごとに新しく作り、普段の開発用データに貸出や返却を追加しないようにしました。

## 画面を開いて、17枚を保存

一般ユーザーでログインし、蔵書検索から本を借りて、ダッシュボードから返却します。その後、管理者でログインし、蔵書管理、貸出履歴、ユーザー管理、それぞれの登録・編集ダイアログなどを開きます。

今回、最後まで実行できた画面は17枚でした。たとえば、[一般ユーザーのダッシュボード](https://github.com/tikomo/library-learning-app/blob/main/docs/verification/captures/2026-12-31T00-13-12-603Z-1f6d52b3/02-user-dashboard.png)や、[本の登録ダイアログ](https://github.com/tikomo/library-learning-app/blob/main/docs/verification/captures/2026-12-31T00-13-12-603Z-1f6d52b3/10-book-create.png)の状態が残っています。[結果と画像の一覧はこちら](https://github.com/tikomo/library-learning-app/blob/main/docs/verification/captures/2026-12-31T00-13-12-603Z-1f6d52b3/README.md)です。

画面名、一般ユーザーに管理者メニューが出ないこと、貸出・返却後の状態、一部の画面幅も自動で確認しています。画像は画面を保存した記録です。色や見切れなど、見た目の正しさをすべて自動判定しているわけではありません。

## 実行中につまずいたこと

最初は、すでに起動中のアプリと同じビルド先を使おうとして、検証用DBの準備がうまく進みませんでした。そこで、サーバーのコードを一時フォルダーにコピーし、別のDBとポートで動かすようにしました。

画面操作でも、PlaywrightがWebixの表やメニューを想定した役割名では見つけられなかったり、「管理番号」が別の入力欄の名前にも含まれていたりしました。実際に出力される要素を確認し、対象を指定し直すと、最後まで進むようになりました。

失敗した実行の画像やログもローカルに残しています。GitHubへは、内容を確認した最後の実行結果を掲載しました。

## スキルはどこで役立つ？

作業中に、Codexにも聞いてみました。

> 大抵こういうのでAIに中身のコードをもらって、その時点でお願いすれば同じようなことやってくれるじゃないですか。スキルを公開する意味ってどういうところにあるんですか？

以前、WinUI 3では、Microsoftが提供していたスキルを使うことで、それまでうまく動かなかったものを作れた経験があります。後から聞いた話では、そのスキルには失敗しやすい手順などが書かれていたようです。初めて触れる技術の環境設定が助けになったのかもしれません。

今回も、スキルなしで同じ依頼をすれば、似た確認手順やコードを作れる可能性はあります。比較していないので、どこまでスキル自体の効果なのかは分かりません。少なくとも、今回動いた起動手順や、Webixで画面を操作するときの指定方法は、次回の確認で再利用できる形に残りました。

画面確認の自動化は、全部を一度に保証するものではありません。今回は通知の発生、すべての入力エラーや同時操作、画面の見た目全体の自動判定までは対象にしていません。今後、アプリを変更しながら、必要な確認を増やしていきます。

## このプロジェクト

[tikomo/library-learning-app（GitHub）](https://github.com/tikomo/library-learning-app)
