# Design agent verification checklist

Use this as the final evidence checklist. Mark an item complete only after observing the result and recording it in the implementation PR.

## 1. Baseline to compare against

The merged EmDash 1.8 baseline has:

- `npm ci`: successful;
- `npm run build`: successful;
- `npm run typecheck`: **64 errors / 0 warnings / 7 hints** across 42 files on this handoff branch (the additional files are the Stitch `tailwind.config.js` references):
  - 46 in `scripts/wp-to-emdash.js`;
  - 19 in `src/utils/html-to-portable-text.ts`;
  - 6 in `src/pages/products/[slug].astro`.

Run from the repo root:

```bash
npm ci
npm run build
npm run typecheck
```

The agent must:

- fix type errors in files touched by the redesign;
- regenerate `emdash-env.d.ts` after schema changes rather than editing it manually;
- compare final errors with this baseline and report exact remaining errors;
- never claim `npm run typecheck` passes unless the command actually exits successfully;
- avoid unrelated migration-tool rewrites unless the owner adds them to the issue.

Also run:

```bash
git diff --check
```

## 2. Fresh setup and existing-schema verification

Test both paths; they are different EmDash workflows.

### Fresh database

- Start with a disposable empty local database.
- Complete `/_emdash/admin/setup` with sample content included.
- Repeat with sample content omitted.
- Confirm the seed creates every collection, field, taxonomy, menu, block type, and fixed page expected by the routes.
- Confirm generated types match the active schema.

### Existing database copy

- Use a disposable copy of an already initialized database, not a fresh seed.
- Confirm the current site still builds/renders before schema work.
- Rehearse only the approved additive schema changes.
- Confirm old content remains intact and new optional fields default safely.
- Confirm templates work before and after the additive change in the documented order.
- Export/synchronize the resulting model to the single authoritative seed after owner-approved live evolution.

Never run these writes against staging/production without explicit owner approval.

## 3. Route-by-route manual matrix

For **every row** in [`ROUTE-MATRIX.md`](ROUTE-MATRIX.md), verify:

- [ ] The canonical URL renders with seeded sample content.
- [ ] It renders with a newly created Admin entry, not only seed data.
- [ ] It renders an intentional empty state when its collection has no published entries.
- [ ] Optional images, excerpts, scores, risk levels, and metadata can be absent without breakage.
- [ ] Invalid dynamic slugs render/rewrite to `/404`.
- [ ] Draft entries are not publicly visible; valid preview behavior still works where supported.
- [ ] Links use the canonical route and `entry.id` where required.
- [ ] Admin edits to content, settings, menus, media, and SEO appear on the public route.
- [ ] Search/filter state is represented in the URL and survives reload/share/back-navigation where applicable.
- [ ] Desktop and mobile layouts match the spec and have no horizontal overflow at 320px width.
- [ ] The route has one `<main>`, one primary `<h1>`, correct `lang`, and no nested main landmarks.

Record the result per route in the PR; do not replace this with a single “all pages work” claim.

## 4. Global shell and navigation

- [ ] Dark is the initial visual default when no preference cookie exists.
- [ ] Light, dark, and system choices work and persist as intended.
- [ ] Switching themes never exposes private data; authorization is server-side.
- [ ] Sidebar expanded and collapsed states are keyboard operable.
- [ ] Collapsed navigation remains a thin rail with compact CMS labels and accessible names; it does not disappear.
- [ ] All primary destinations remain reachable at mobile widths.
- [ ] The horizontal logo comes from approved site settings/media and has suitable alt text.
- [ ] Primary/footer/social menus come from EmDash menus; no real destination is `href="#"`.
- [ ] Footer contains the approved links and renders on every route, including Legaton.
- [ ] Existing EmDash search, admin link, preview/edit hooks, and body/head contributions still work.
- [ ] A skip link and visible focus indicators are present.
- [ ] `/category/[slug]`, `/tag/[slug]`, `/pages/[slug]`, `/search`, `/404`, and `/rss.xml` do not regress.

## 5. Accessibility and contrast

### Required checks

- [ ] Normal text contrast is at least **4.5:1**; large text and meaningful graphical objects are at least **3:1**.
- [ ] Every image has appropriate alt text; decorative images/icons are hidden from assistive technology.
- [ ] Every input/select/textarea has a persistent label or accessible name.
- [ ] Buttons have an intentional `type`; icon-only buttons have accessible names.
- [ ] Accordions expose expanded/collapsed state and work with Enter/Space.
- [ ] Tabs support arrow-key navigation and correct ARIA relationships, or use simpler native controls.
- [ ] Charts/maps have text equivalents and do not convey meaning by color alone.
- [ ] Animations, terminal streams, glitch/VHS effects, scanning effects, and Snake respect `prefers-reduced-motion`.
- [ ] Snake supports keyboard and touch, pause/restart, and does not trap focus.
- [ ] Public/private classification is conveyed with text as well as color.

### Planner-measured issues in the supplied `design/brand/theme.css`

These are measurements of the proposed semantic colors, not a request to change the core brand palette blindly:

| Combination | Ratio | Required correction |
|---|---:|---|
| Light muted `#6d6a8f` on light surface `#e4e4f2` | 4.06:1 | Darken the semantic muted color for normal text; `#625f82` on that surface measures about 4.79:1 and is a candidate to verify. |
| Light brand `#0e8f74` on light background `#f1f2f4` | 3.61:1 | Do not use it for normal-sized text/meaningful icons; `#0b7761` on that background measures about 4.90:1 and is a candidate. |
| White on light brand `#0e8f74` | 4.04:1 | Darken the button background for normal text; white on `#0b7761` measures about 5.49:1 and is a candidate. |
| Purple `#5a42a3` on dark blue `#1c1b40` | 2.14:1 | Do not use this pair for text or meaningful icons; use lilac/approved lighter semantic accents instead. |
| Teal `#34dca2` on light gray `#f1f2f4` | 1.57:1 | Do not use this pair for text or meaningful icons; reserve bright teal for dark backgrounds/decorative accents and use a darker teal in light mode. |

The following supplied combinations already pass normal-text AA in the planner's calculation and should be preserved where practical: dark text/background (14.64:1), dark secondary/background (8.06:1), dark muted/background (5.81:1), light text/background (14.64:1), and light secondary/background (8.24:1).

Recheck actual rendered foreground/background pairs, including surfaces, hover/focus/disabled states, and opacity-composited colors.

## 6. Interaction honesty and security

- [ ] No Tailwind CDN, remote font stylesheet, Material Symbols font, or Stitch demo script is shipped.
- [ ] Icons are local inline SVG/components; images are local or EmDash-managed with usage rights.
- [ ] No remote signed/demo asset URL is copied into production templates.
- [ ] No fake terminal stream, audit log, compliance score, chat answer, stock state, payment result, or global leaderboard is presented as real.
- [ ] Placeholder `CYBER-CORE`/`LEGATONAI` branding, older mockup copy, demo metrics, and inconsistent mockup navigation shells were not copied over the final JurisDATA rules.
- [ ] Legaton chat, acquisition/checkout, PDF download, human-counsel contact, and live telemetry either use real approved integrations or are explicitly omitted/owner-blocked.
- [ ] API documentation contains no real credentials; examples use placeholders.
- [ ] Legal, privacy, team, impact, endpoint, and classification claims have owner-approved sources.
- [ ] URLs from CMS fields are sanitized with the appropriate EmDash helper; PortableText/HTML rendering follows EmDash safety guidance.
- [ ] No secrets, tokens, cookies, private keys, or signed URLs appear in the diff.

## 7. Final delivery evidence

The implementation PR must include:

- [ ] `npm run build` result;
- [ ] `npm run typecheck` result and exact baseline comparison;
- [ ] `git diff --check` result;
- [ ] the completed 21-route matrix;
- [ ] fresh-setup results with and without samples;
- [ ] existing-schema rehearsal result, or a clear note that deployed migration is still owner-blocked;
- [ ] responsive/keyboard/contrast/reduced-motion evidence;
- [ ] remaining visual deltas after comparison with the local Miro PNG mockups, or confirmation that none remain;
- [ ] every owner-blocked integration or content decision, linked to the implementation issue;
- [ ] confirmation that no production data, schema, secrets, or deployment configuration was changed.
