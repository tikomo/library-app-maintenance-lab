# テスト項目書のYAMLとExcel

[画面別テストケース](manual-test-cases.md)から作った[中間ファイル](manual-test-cases.yaml)を正本として、Excelを作成する。Excelは閲覧・共有用であり、**Excelだけで編集した内容はYAMLには反映されない**。

今回の確認用：[初版テスト項目書](excel/test-cases-20261231-145105-64007480.xlsx)。先に作成した `test-cases-20261231-144833-6712f210.xlsx` も残しているが、ログインケースの前提を見直す前の確認用である。以降は新たに生成したファイルを使う。

## Excelの構成

- 「テスト項目」：ケースID、大分類（画面）、中分類、小分類・テスト項目、優先度、確認する利用者、実施役割、前提、操作・手順、期待結果、結果、担当者、実施日、結果メモ。
- 「実施上の注意」：準備と重複操作をまとめる条件。対象画面・役割や経路が異なる確認は別に扱う。
- 88ケースのうち「共通」は、一般・管理者での実施結果を分けられるよう、同じケースIDを役割ごとに表示する。実際に両方実施するかはレビュー後に決める。
- 前提には役割などの共通条件を入れ、ケース固有の開始状態は操作・手順にも記載している。期限日のデータ準備や期待結果が未決定のケースは[元の一覧](manual-test-cases.md)で確認する。

## 結果をYAMLに記録

各 `cases` にある `executions` の、対象となる `role` の結果を更新する。例は書き方の説明で、実施済みという意味ではない。

```yaml
executions:
  - role: 一般
    result: null       # 未実施ならnull、実施後はOK・NG・保留・対象外など
    assignee: null     # 実際の担当者名
    date: null         # 実施日。例: 2027-01-01
    notes: null        # 実際の結果、証拠への参照、省略理由など
```

`result` は空欄、`未実施`、`OK`、`NG`、`保留`、`対象外` を指定できる。日付は `YYYY-MM-DD` とする。画面の画像を取得しただけで合格にしない。まとめて確認した場合は、元ケースのIDと根拠を `notes` に残す。AIが記録する場合も、実際に確認できた内容だけを書く。

## Excelを出力

Pythonと、`PyYAML`・`openpyxl` が必要。リポジトリのルートから：

```powershell
python -m pip install -r scripts/verification/requirements.txt
python scripts/verification/export_test_cases.py
```

出力先は `docs/verification/excel/`。毎回異なる名前の `.xlsx` を作り、既存のExcelを上書きしない。出力先を明示することもできるが、同じ名前のファイルがすでにあればエラーで止まる。

```powershell
python scripts/verification/export_test_cases.py --output docs/verification/excel/テスト項目書.xlsx
```

形式エラーや重複ID、不正な結果・日付がある場合は出力前に止まる。YAMLやExcelの自動削除はしない。もとのMarkdownの変更を自動でYAMLに取り込む仕組みはないので、変更時はYAMLも確認する。初回移行用の `create_test_cases.py` はYAMLがすでに存在する場合は実行を拒否し、記録済みの結果を上書きしない。

### このCodex環境での出力

2026年12月31日の作業環境では、通常のPythonに `openpyxl` がなく、ネットワーク制限でインストールできなかった。今回の作業では、Codex環境に付属する `openpyxl` と、通常のPythonに入っているPyYAMLを一時的に組み合わせて出力した。下記のパスは環境や更新により変わるため、利用可能なバージョンは確認する。

```powershell
$env:PYTHONPATH = 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1221-1159-0_26.1221.1159.0_x64__3k8sg7r9htsxt\dependencies\python\Lib\site-packages'
python scripts/verification/export_test_cases.py
```

これは実行したPowerShell内だけの設定。通常の環境に両ライブラリをインストールできる場合は、上の標準のコマンドを使う。
