# actions-workflow-metrics

<!-- textlint-disable ja-technical-writing/ja-no-mixed-period -->

[English](README.md) | 日本語

<!-- textlint-enable ja-technical-writing/ja-no-mixed-period -->

GitHub ActionsのジョブでCPU負荷とメモリ使用量を計測し、Mermaidのグラフを出力します。

## ジョブを計測する

計測したいジョブごとに、最初のステップでこのアクションを実行します。
次の例ではGitの追跡ファイル数を数えています。最後のステップをビルドやテストに置き換えてください。
計測対象はランナー全体なので、同じランナーで動く他のプロセスの負荷も含みます。

```yaml
on: [push]

jobs:
  measure:
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
    steps:
      - uses: dev-hato/actions-workflow-metrics@0e05ebe1f031840e40f354e7305ba28b6af63e1a # v0.1.0
        with:
          interval_seconds: "2"
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: git ls-files | wc -l
```

ジョブとステップの時刻を取得するために、`github_token`（既定値は`github.token`）を使います。
非公開リポジトリでは`actions: read`を付与してください。チェックアウトには`contents: read`も必要です。
計測間隔は`interval_seconds`に正の整数で指定します。既定値は5秒です。
短いステップを調べるときは間隔を短くします。

## 結果を読み取る

ジョブのサマリーにMermaidのグラフが表示されます。
終了処理で`workflow_metrics_<タイムスタンプ>`という名前のアーティファクトに`workflow_metrics.json`を保存します。
計測値とステップ別のデータ構造は[スキーマ定義](src/post/lib.ts)で確認できます。

- **Step Durations** は、完了したステップの実行時間をガントチャートで示す。計測の合間に完了したステップには、所要時間だけが表示される場合がある。
- **CPU Loads** は、システムとユーザーのCPU使用率を示す。[CPUのグラフ例](images/metrics_example_cpu.png)を参照。
- **Memory Usages** は、使用中のメモリと利用可能なメモリの量を示す。[メモリのグラフ例](images/metrics_example_memory.png)を参照。

全体のグラフしか表示されない場合は、トークンの権限とランナー名を確認してください。
ランナー名で実行中のジョブを特定し、GitHubが返すステップの時刻で計測値を振り分けます。
CPUとメモリの両方に計測値があるステップだけに個別のグラフを表示します。
[アーティファクトの例](images/artifact_example.png)も参照してください。

## 開発

[.node-version](.node-version)と[.bun-version](.bun-version)で指定したバージョンを用意します。
アクションの実行環境は[action.yml](action.yml)で指定したNode.jsです。

```sh
bun install --frozen-lockfile
bun test
bun run build
```

`bun run build`は`bun run fix`（rulesyncとPrettier）、型チェック、バンドルの生成を順に実行します。
`dist/`の変更はソースと一緒にコミットします。
コミット時に秘密情報を検査するには、[pre-commit](https://pre-commit.com/)を導入して`pre-commit install`を実行します。

[起動処理](src/main/index.ts)は別プロセスで`127.0.0.1:7777`にサーバーを立てます。
このポートを空けて、ジョブごとに1回だけアクションを実行します。
[終了処理](src/post/index.ts)は計測値を取得し、アーティファクトを保存してサマリーを書き込みます。出力に失敗してもサーバーに停止を要求します。

[MITライセンス](LICENSE)
