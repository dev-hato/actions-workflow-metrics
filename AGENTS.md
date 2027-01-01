# Guide for Working in This Repository

Edit `.rulesync/rules/` and then run `bun run fix`.
Do not edit the files that rulesync generates from it.

## Issues and Pull Requests

- Before creating an issue or PR, check that a similar one does not already exist.
  - Search both issues and PRs, including closed ones.
  - Search issues with `gh issue list --state all --search "<keywords>"`.
  - Search PRs with `gh pr list --state all --search "<keywords>"`.
  - If you find a similar one, do not create a new one.
    Report it and ask how to proceed.
- Keep the PR title and description in sync with the actual changes.
  When the implementation changes during review, update the description too.
  This includes changes to the output format and new artifact fields.
- When this action shows data that GitHub Actions already shows, present it in a more useful way.
  Do not just repeat the default display.
  For example, step durations are shown as a Mermaid Gantt chart instead of a plain list.
  The chart shows how steps line up over time, which the job logs do not.
- After following the item above, the change may still look unnecessary for this action.
  In that case, also explain the background.
  For example, the job logs already show step durations.
  They were added here because they were needed in the artifact data.
  State such reasons so reviewers do not need to ask.
  Write them in the PR description, in code comments, or both, depending on the case.
  Use code comments when the reason helps future readers of the code.
- Do not force push to a PR that has received a review.
  A force push breaks the order between review comments and commits.
  Reviewers can then no longer follow the changes.
  - Add fixes as new commits and push them normally.
    Do not squash, amend, or rebase existing commits.
  - To bring in changes from the base branch, merge the base branch into the PR branch.
    Do not rebase the PR branch onto it.
  - The one exception is a rebase that GitHub itself requires.
    For example, GitHub requires `Rebase stack` before merging a stacked PR whose history has diverged.
    See [GitHub's merge requirements](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-stacked-pull-requests#merge-requirements).

<!-- markdownlint-disable-file MD025 -->

# Code Style

- **Critical**: `dist/` directory must be committed. All dependencies are bundled into dist files.
- **Node.js compatibility**: Bun builds the bundles, but Node.js runs them.
  Use `dirname(fileURLToPath(import.meta.url))` instead of Bun's `import.meta.dir`.
- **Zod types**: Use `z.output<typeof schema>` (or `z.input`) for inferred types.
  Do not use `z.TypeOf`, which is deprecated in Zod v4.
- **Comment placement**: Put a comment directly above the line or block it explains.
  When code moves, move its comment with it.
- **No round-trip calculations**: If a value is already known (e.g. an end timestamp), pass it directly.
  Do not derive it again from other fields.
  For example, do not compute `start + duration` after computing `duration = end - start`.
  Keep derived fields such as durations only when consumers need them (e.g. in the artifact).
- **Consistent clamping and validation**: Apply the same clamping or validation to every related value.
  This keeps them consistent (e.g. for clock skew or non-finite timestamps).
  For example, clamp the end time to be no earlier than the start time.
  Use the same clamped timestamps for the JSON artifact and charts when computing durations.
- **Renderer method roles**: In `src/post/renderer.ts`, `format*` methods build fragments.
  `render*` methods assemble sections by calling `format*` methods inside template literals.
  Keep each method to one of these roles; split a method that does both.
- **Prefer `const`**: In TypeScript and JavaScript, declare variables with `const`.
  Choose a style that does not need reassignment.
  - To pick a value based on a condition, use a ternary operator.
    A function that returns the value also works.
  - Build new arrays and objects with methods such as `map`, `filter`, and `reduce`, or with spread syntax.
  - Use `let` only when reassignment truly cannot be avoided, and write the reason in a comment.

# README.md and README.ja.md

**Important**: When updating either readme file, the other must be updated accordingly.
Keep both files synchronized with the same content in the appropriate language.

**Important**: README.md's description (line 5) must match action.yml's `description` field.
When updating one, update the other accordingly. Note that action.yml's description should not have a trailing period.

# Security

**Important**: Always consider security and attack resistance when implementing or reviewing changes.
This action runs inside other repositories' workflows.
A weakness here can affect every user of the action.

- Treat all external input as untrusted.
  This includes action inputs, environment variables, step names, and responses from the metrics server.
  Validate them (e.g. with the Zod schema) before use.
  Escape step names separately for Mermaid and Markdown.
- Bind the metrics server to loopback and check the `Host` header to prevent DNS rebinding.
  Keep `/finish` available so the post action can shut down the server.
  Do not add endpoints or accept data that changes behavior.
- Never log or write secrets (e.g. `GITHUB_TOKEN`) to the job summary, artifacts, or console output.
- Avoid shell command construction from input. When spawning processes, pass arguments as arrays, never as interpolated strings.
- Keep dependencies minimal, since all dependencies are bundled into `dist/`.
- When reviewing, check `dist/` changes for unexpected code that does not correspond to `src/` changes.
- When fixing a security issue, always write a test that confirms the issue no longer reproduces.
  - Use the input an attacker would send, and check that it is escaped or rejected after the fix.
  - Confirm the test fails against the code before the fix, so it actually detects the issue.
