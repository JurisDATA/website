---
name: jurisdata-web
description: JurisDATA website standards and workflow (Astro + EmDash). Use for any change to the site's pages, text, navigation, design, components, content model or deployment, and before opening a PR that touches it.
---

# JurisDATA website

The site is an Astro application that renders content from the EmDash CMS. Most requests are content changes that need no code. The first job is to put the change in the layer that owns it.

## 1. Find the layer

| The request is about | Layer | Where | Needs a PR |
|---|---|---|---|
| Text, images or links of a post, page, FAQ or guide | Content | EmDash admin | No |
| Which links appear in the menu or footer, their name or order | Content | Admin > Menus | No |
| Home hero, calls to action, section text | Content | The page entry's `layout` blocks | No |
| Site name, tagline, logo, favicon | Content | Admin > Settings | No |
| Renaming a section ("Intelligence" to "Blogs") | Content and code | Its menu item in the admin; page titles that still have the name typed in `src/pages/` switch to `getCollectionInfo()` | Yes, for the page titles |
| A color, spacing or component style | Theme | `src/styles/theme.css` | Yes |
| A new kind of section, page or behavior | Code | `src/components/`, `src/pages/` | Yes |
| A new field or content type | Schema | `seed/seed.json`, then production | Yes, plus owner approval |

If a content change seems to need code, the page is missing a CMS connection. Add the connection, then make the change in the CMS.

Live content belongs to the owner. Prepare a content change as a draft, show it, and publish after the owner approves. Editing `seed/seed.json` changes new installations only, never the live site.

## 2. Rules

CI runs `node scripts/check-standards.mjs` on every PR.

| Rule | Check |
|---|---|
| Colors are tokens: `var(--color-*)` | `raw-color` |
| Shell links come from EmDash menus | `shell-route` |
| Menu labels render exactly as the CMS returns them | `menu-label-logic` |
| CMS blocks render exactly as the CMS returns them | `cms-copy-in-code` |
| Email and WhatsApp links are content | `contact-in-code` |
| Media is hosted in EmDash, fonts load through Astro | `remote-asset` |
| Images use `<Image>` or `CardImage` | `raw-img` |
| Links go to real destinations | `placeholder-link` |
| Styles live in classes | `inline-style`, `important` |
| Code adds no type errors or suppressions | `types`, `type-suppression` |
| Text is readable, and risk colors are distinguishable, in both modes | `tests/theme-tokens.test.mjs` |
| Routes the deploy requires stay available | `tests/deploy-routes.test.mjs` |

Reviewers check what CI cannot:

- **Section names come from the CMS.** Read a collection's public name with `getCollectionInfo()` so a rename is one edit in the admin.
- **Everything shown is true.** Metrics, legal claims, prices, team facts and system status come from the owner or the CMS. A feature without a backend shows an honest empty state or is left out.
- **Access is decided on the server.** `/daily-brief` stays private and out of menus, search and the sitemap.
- **Interface text is in Spanish**, with `lang="es"`.

`standards/baseline.json` records exceptions that existed before the rules. When a check fails, change the code. After removing an exception, run `node scripts/check-standards.mjs --lower` to lock in the improvement. Raising a number is an owner decision, made in its own PR.

## 3. Make a change

1. **Agree on the issue.** Find it, or propose one with `.github/ISSUE_TEMPLATE/implementation-task.md`. Done when the owner has approved it; implementation may start earlier, the PR may not. Silence is not approval.
2. **Branch from current `main`**, with one purpose per branch. If it depends on an open PR, wait for that PR to merge.
3. **Read the reference for the layer:**
   - queries, pages, blocks, schema, hiding a section: [references/emdash.md](references/emdash.md)
   - anything visual: [references/design.md](references/design.md)
   - production writes, deploys, incidents: [references/production.md](references/production.md)
   - system overview, routes and collections: [`docs/architecture.md`](../../docs/architecture.md)
   - a page redesign: `design/IMPLEMENTATION.md` and `design/pages/<slug>/DESIGN.md`
4. **Build it.** Done when the reference's own "done when" conditions hold.
5. **Verify.** Use the Node version in `.nvmrc`; Astro refuses older ones. Done when all of these pass:
   ```bash
   node scripts/check-standards.mjs
   npm test
   npm run build
   node scripts/check-standards.mjs --types
   git diff --check
   ```
6. **Open the PR** with `Closes #N` and evidence for every checked box. Update the reference in the same PR when the change makes it wrong. Done when CI is green, conversations are resolved and a reviewer has approved. Files in `.github/CODEOWNERS` need the owner's review.

Merging to `main` publishes to https://jurisdata.me within minutes. When a change needs a production schema or content update, that update has a named owner and an agreed order before the merge.

## 4. Related skills

- Blog and guide writing: `Skills/redaccion-editorial-jurisdata/SKILL.md`
- Cover images: `Skills/imagenes-editoriales-jurisdata/SKILL.md`
- Private daily brief: `Skills/resumen-diario-noticias/SKILL.md` and `daily-brief/README.md`
- Reviewing a PR: `Skills/judge/SKILL.md` and `Skills/revision-pr-jurisdata/SKILL.md`
