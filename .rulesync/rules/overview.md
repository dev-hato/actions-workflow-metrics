---
root: true
targets:
  - "*"
globs:
  - "**/*"
description: Guide for AI agents working in this repository
---

# Working on actions-workflow-metrics

Edit `.rulesync/rules/overview.md` and run `bun run fix` to regenerate the agent guides.
Keep `README.md` and `README.ja.md` in sync. The English description on line 5 matches `action.yml` with a final period added only in `README.md`.

## Runtime and output contracts

- Follow the development steps in `README.md`. Bun builds the action, but Node.js runs the bundles. Use `import.meta.url` and `fileURLToPath` for paths. Commit rebuilt `dist/` files and check that the changes match the source and dependencies.
- The detached server is local to the runner. Keep it on loopback and preserve the Host check and shutdown path. Do not add endpoints or accept mutations.
- Treat inputs, environment variables, step names and server responses as untrusted. Validate data with Zod (`z.output` or `z.input`). Escape Mermaid and Markdown separately. Pass subprocess arguments as arrays. Never expose secrets in logs, summaries or artifacts.
- Keep timestamps consistent across the JSON artifact and charts. Clamp clock skew once, retain known end times, and derive durations only where needed. In `src/post/renderer.ts`, `format*` builds fragments and `render*` assembles sections.
- Prefer `const` and explain unavoidable reassignment. Keep comments immediately above the code they explain. Pin external actions to full SHAs and minimize bundled dependencies. Add regression tests that fail before a security fix.

## Issues and pull requests

Before opening an issue or PR, search both lists, including closed items.

```sh
gh issue list --state all --search "<keywords>"
gh pr list --state all --search "<keywords>"
```

If a match exists, report it and ask before creating another.
Keep PR titles and descriptions current. Explain what a change adds, especially when a chart repeats data from logs or artifacts.

After review, preserve commit order with follow-up commits. Merge the base branch when needed. Avoid force pushes, squashes, amendments and rebases except when GitHub requires [Rebase stack](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-stacked-pull-requests#merge-requirements).
