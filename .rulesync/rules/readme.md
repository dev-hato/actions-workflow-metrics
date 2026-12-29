---
root: false
targets:
  - "*"
globs:
  - "README.md"
  - "README.ja.md"
  - "action.yml"
description: Rules for keeping the readme files and action.yml in sync
---

# Documentation

This project maintains bilingual documentation:

- **README.md** - English documentation
- **README.ja.md** - Japanese documentation

**Important**: When updating either readme file, the other must be updated accordingly.
Keep both files synchronized with the same content in the appropriate language.

**Important**: README.md's description (line 5) must match action.yml's `description` field.
When updating one, update the other accordingly. Note that action.yml's description should not have a trailing period.
