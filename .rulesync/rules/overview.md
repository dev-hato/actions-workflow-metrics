---
root: true
targets:
  - "*"
globs:
  - "**/*"
description: Guide for AI agents working in this repository
---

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
