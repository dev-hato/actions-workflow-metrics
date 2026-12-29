---
root: false
targets:
  - "*"
globs:
  - "src/**/*"
  - "dist/**/*"
  - "scripts/**/*"
description: Conventions for writing and building code
---

# Code Style

## Build Process

**Critical**: `dist/` directory must be committed. All dependencies are bundled into dist files.

## Implementation Notes

- **Node.js compatibility**: Uses `import.meta.url` with `dirname(fileURLToPath())`.
  Avoids Bun-specific `import.meta.dir`.

## Coding Conventions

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
  Then compute the duration from the clamped values.
- **Renderer method roles**: In `src/post/renderer.ts`, `format*` methods build fragments.
  Examples are `formatLegends` and `formatTimes`.
  `render*` methods assemble sections by calling `format*` methods inside template literals.
  Examples are `renderChart` and `renderSection`.
  Keep each method to one of these roles; split a method that does both.
- **Prefer `const`**: In TypeScript and JavaScript, declare variables with `const`.
  Choose a style that does not need reassignment.
  - To pick a value based on a condition, use a ternary operator.
    A function that returns the value also works.
  - Build new arrays and objects with methods such as `map`, `filter`, and `reduce`, or with spread syntax.
  - Use `let` only when reassignment truly cannot be avoided, and write the reason in a comment.
