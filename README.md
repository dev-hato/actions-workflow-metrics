# actions-workflow-metrics

English | [日本語](README.ja.md)

A GitHub Actions for collecting system metrics during workflows and outputting Mermaid charts.

## Measure a job

Put the action first in each job you want to measure. The example counts tracked files.
Replace the last step with your build or tests. The action samples the runner, so other processes on that runner contribute to the measurements.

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

The action uses `github_token` (default `github.token`) to read job and step times.
Give it `actions: read` for private repositories. Checkout also needs `contents: read`.
Set `interval_seconds` to a positive integer. The default is 5 seconds.
A shorter interval helps capture brief steps.

## Read the results

The job summary contains Mermaid charts. The post step also uploads `workflow_metrics.json` in a `workflow_metrics_<timestamp>` artifact.
Use the [JSON schema in the source](src/post/lib.ts) to interpret the raw samples and step data.

- **Step Durations** shows completed steps on a Gantt chart. A step can have a duration but no samples if it finishes between measurements.
- **CPU Loads** shows system and user CPU percentages. [View the CPU chart](images/metrics_example_cpu.png).
- **Memory Usages** shows active and available memory. [View the memory chart](images/metrics_example_memory.png).

If the post step cannot list jobs, check that the token has `actions: read` permission.
If only the overall charts appear, check the runner name and step timestamps.
The action matches a running job by runner name. It groups samples by GitHub step times.
Only steps with both CPU and memory samples get their own charts.
[View the artifact example](images/artifact_example.png).

## Development

Use the versions in [.node-version](.node-version) and [.bun-version](.bun-version).
The action runs on the Node.js runtime declared in [action.yml](action.yml).

```sh
bun install --frozen-lockfile
bun test
bun run build
```

`bun run build` runs `bun run fix` (rulesync and Prettier), checks types and bundles the code. Commit the resulting changes in `dist/` with the source.
To check for secrets on commit, install [pre-commit](https://pre-commit.com/) and run `pre-commit install`.

[Startup](src/main/index.ts) launches a detached server on `127.0.0.1:7777`.
Keep that port free and run the action once per job.
[Post-processing](src/post/index.ts) reads samples, uploads the artifact and writes the summary.
It requests shutdown even if reporting fails.

[MIT License](LICENSE)
