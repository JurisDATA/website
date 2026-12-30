---
name: Implementation task
about: Track a scoped website feature, redesign, integration, or fix with context, constraints, and acceptance criteria.
title: ""
labels: ""
assignees: ""
---

<!--
Guidance: Write in English (repo default) unless the owner requests Spanish.
New issues enter the Website project Backlog by default; project automation moves
them to In progress when a PR is linked (update manually when work starts earlier)
unless the owner directs otherwise. Implementation may start once the issue exists,
but open a PR only after the owner approves the issue; link it with `Closes #N`.
Use direct, concrete language; no filler or restating linked docs.
Match length to scope: 2-4 sentences for small fixes; full sections for
multi-file or cross-cutting work. Name exact files, commands, constraints,
and observable acceptance criteria; list owner decisions separately.
-->

**Read first:** `Skills/jurisdata-web/SKILL.md` and `AGENTS.md`, plus any relevant `design/` specs and linked issues/PRs.

## Context

<!-- What exists today? What is missing or broken? Link related issues, PRs, Miro/Stitch references, or design docs. -->

## Goal

<!-- One or two sentences: what outcome is needed and why? -->

## Scope / requirements

-

## Constraints / non-goals

- Production schema/content writes require explicit owner approval, a backup, and a disposable-copy rehearsal.
- Do not touch nginx, DNS, WordPress, MariaDB, or secrets.
- No fake data, placeholder `href="#"` links, remote hotlinked assets, or client-side content fetching for page data.
-

## Files / areas

-

## Acceptance criteria

- [ ]
- [ ] `npm run build` passes.
- [ ] `git diff --check` passes.
- [ ] `node scripts/check-standards.mjs` and `node scripts/check-standards.mjs --types` pass.
- [ ] `npm test` passes (when tests exist or are added).
- [ ] UI changes verified at 320px and desktop, including keyboard/focus, reduced motion, and light/dark contrast.
- [ ] Invalid slugs, empty states, and private-route behavior remain correct where applicable.

## Owner inputs / open questions

-
