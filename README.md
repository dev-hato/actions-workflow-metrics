# actions-workflow-metrics

English | [日本語](README.ja.md)

A GitHub Actions for collecting system metrics during workflows and outputting Mermaid charts.

## Measure a job

Run the action once, as the first step of each job you want to measure.
Keep `127.0.0.1:7777` free for the [metrics server](src/main/index.ts).
Measurements include other processes on the runner.

Replace the last step with your build or tests.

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
Give it `actions: read` for private repositories.
Set `interval_seconds` to a positive integer. The default is 5 seconds.
A shorter interval helps capture brief steps.

## Read the results

The [post step](src/post/index.ts) writes Mermaid charts to the job summary.
It uploads `workflow_metrics.json` in a `workflow_metrics_<timestamp>` artifact.
See the [schema](src/post/lib.ts) for raw samples and step data.

- **Step Durations** shows completed steps on a Gantt chart. A step can have a duration but no samples if it finishes between measurements.
- **CPU Loads** shows system and user CPU percentages.\
  ![CPU Loads](images/metrics_example_cpu.png)
- **Memory Usages** shows active and available memory.\
  ![Memory Usages](images/metrics_example_memory.png)

A step gets its own charts only if both CPU and memory samples fall within its time range.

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

[MIT License](LICENSE)
