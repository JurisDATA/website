<!-- Every PR must link an issue. Replace the number below; CI fails if no closing issue reference is found. -->

## Linked issue

Closes #

## Summary

-

## Layer

<!-- Skills/jurisdata-web/SKILL.md §1. Text, menu and settings changes belong in the EmDash admin, not in a PR. -->

- [ ] Theme
- [ ] Code
- [ ] Schema (needs owner approval and a production step before merge)
- [ ] Docs or skills only

## Verification

- [ ] `node scripts/check-standards.mjs`, `npm test` and `npm run build` pass.
- [ ] `node scripts/check-standards.mjs --types` reports no new type errors.
- [ ] `git diff --check` passes.
- [ ] Visual changes: before/after screenshots in light and dark, at 320px and desktop; keyboard and reduced motion checked.
- [ ] Production content or schema this depends on: none, or listed here with who applies it and when.
