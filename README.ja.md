# actions-workflow-metrics

<!-- textlint-disable ja-technical-writing/ja-no-mixed-period -->

[English](README.md) | 日本語

<!-- textlint-enable ja-technical-writing/ja-no-mixed-period -->

GitHub ActionsのジョブでCPU負荷とメモリ使用量を計測し、Mermaidのグラフを出力します。

## ジョブを計測する

計測したいジョブの最初のステップで、このアクションを1回だけ実行します。
[計測サーバー](src/main/index.ts)が使う`127.0.0.1:7777`を空けておいてください。
終了処理では出力に失敗しても、別プロセスで動く計測サーバーに停止を要求します。
計測対象はランナー全体なので、同じランナーで動く他のプロセスの負荷も含みます。

[ワークフローの実行例](README.md#measure-a-job)では、2秒間隔で計測します。
最後のステップをビルドやテストに置き換えてください。

ジョブとステップの時刻を取得するために、`github_token`（既定値は`github.token`）を使います。
非公開リポジトリでは`actions: read`を付与してください。チェックアウトには`contents: read`も必要です。
計測間隔は`interval_seconds`に正の整数で指定します。既定値は5秒です。
短いステップを調べるときは間隔を短くします。

## 結果を読み取る

[終了処理](src/post/index.ts)でジョブのサマリーにMermaidのグラフを表示します。
`workflow_metrics.json`は[`workflow_metrics_<タイムスタンプ>`という名前のアーティファクト](images/artifact_example.png)に保存します。
計測値とステップ別のデータ構造は[スキーマ定義](src/post/lib.ts)で確認できます。

- **Step Durations** は、完了したステップの実行時間をガントチャートで示す。計測の合間に完了したステップには、所要時間だけが表示される場合がある。
- [**CPU Loads**](images/metrics_example_cpu.png)は、システムとユーザーのCPU使用率を示す。
- [**Memory Usages**](images/metrics_example_memory.png)は、使用中のメモリと利用可能なメモリの量を示す。

ジョブの一覧を取得できない場合は、トークンに`actions: read`の権限があるか確認してください。
全体のグラフしか表示されない場合は、実行中のジョブのランナー名が`RUNNER_NAME`と一致するか確認してください。
ステップ別のグラフは、実行中にCPUとメモリの両方を計測できたステップに表示します。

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

[MITライセンス](LICENSE)
