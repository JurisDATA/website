# Content model and schema-evolution runbook

This document converts the design specs into an additive EmDash content model. It is a **local/fresh-seed implementation plan**, not permission to modify a deployed database.

Authoritative EmDash references:

- [Seed files](https://docs.emdashcms.com/themes/seed-files/)
- [Querying content](https://docs.emdashcms.com/guides/querying-content/)
- [Taxonomies](https://docs.emdashcms.com/guides/taxonomies/)
- [Blocks](https://docs.emdashcms.com/guides/blocks/)
- [Evolve a deployed site's schema](https://docs.emdashcms.com/deployment/schema-evolution/)

## 1. Non-negotiable schema rules

- `seed/seed.json` initializes fresh databases; deploying it does **not** evolve an existing database.
- Use additive changes only in this redesign: new optional fields, new collections, new taxonomies/terms, and new menus.
- Do not remove or rename existing fields, collections, taxonomies, relations, menus, or widget areas.
- Do not run `emdash schema`, content imports, or other writes against staging/production without explicit owner approval.
- Rehearse any proposed deployed-schema change on a disposable copy, take a backup before destructive work, and export the resulting live model back into the repo.
- This repo selects `seed/seed.json` through `package.json#emdash.seed`. Keep that as the single authoritative seed; do not add a competing `.emdash/seed.json` unless the owner deliberately changes seed discovery.
- `emdash-env.d.ts` is generated. Regenerate it from the active schema and review the diff; never hand-edit it.
- Add `search`/`seo` support only where routes need it, and mark scalar fields as `indexed` when they are regularly filtered or sorted.

## 2. Current model

The current seed contains:

- `posts`: title, featured image, PortableText content, excerpt; drafts/revisions/search/SEO and comments;
- `pages`: title and PortableText content; drafts/revisions/search;
- `products`: title, featured image, content, excerpt, price, sale price, currency;
- `category` and `tag` taxonomies for posts;
- one `primary` menu and `sidebar`/`footer` widget areas;
- empty `content.pages` and `content.posts` sample arrays.

`emdash-env.d.ts` is stale: it declares `pages` and `posts` but not `products`. Regeneration is part of Phase 0/3, not a manual typing workaround.

## 3. Proposed additive model

### 3.1 `pages` — fixed marketing/legal/documentation pages and guides

Retain `title` and `content`. Add:

| Field | Type | Required | Purpose |
|---|---|---:|---|
| `excerpt` | `text` | No | Cards, summaries, and metadata fallbacks |
| `template` | `select` | No; default `default` | `default`, `home`, `legaton`, `terms`, `privacy`, `transparency`, `api_docs`, `about`, `guide` |
| `guide_category` | `select` | No | `skills`, `integrations`, `prompt-engineering`, `legal`; used only by guide entries |
| `layout` | `blocks` | No | Ordered, editable landing-page sections for custom templates |

Add `seo` to the collection's supports so fixed routes can use editor-managed SEO values.

Use these fixed entry slugs for clean routes:

- `home` → `/`
- `legaton` → `/legaton`
- `terms` → `/terms`
- `privacy` → `/privacy`
- `transparency` → `/transparency`
- `api-docs` → `/api-docs`
- `about` → `/about`

Guides are `pages` entries with `template="guide"`; `/guides` renders them as anchored sections. Do not create a guide collection or dead guide-detail links in this pass.

#### Recommended versioned block types for `pages.layout`

Keep the initial set small and map every allowed `_type` with `defineBlockComponents`:

1. `hero` — heading, PortableText body, optional image, primary/secondary CTA label and URL.
2. `rich_text` — PortableText body.
3. `cta` — heading, PortableText body, link label and URL.
4. `metric_grid` — heading plus a repeater of label/value/note items.
5. `terminal_panel` — title and PortableText/code content.
6. `chart` — title, description, chart type (`heatmap`, `radar`, `bar`) and a repeater of label/value items.

Use stable `_key`, `_type`, and `_version` values in seeded blocks. Follow the versioning rules in the Blocks guide: compatible optional additions can amend the active version; breaking changes need a new retained version and renderer support for old and new values.

Do not put references, nested blocks, or unsupported field types inside block definitions. Do not make the blocks field required, searchable, or indexed.

### 3.2 `posts` — Intelligence only

Retain the existing collection, comments, bylines, category/tag assignments, and `/posts` URLs.

Add one optional field:

| Field | Type | Purpose |
|---|---|---|
| `risk_level` | `select` | Optional `low`, `medium`, `high`, `critical` briefing metadata; leave unset when unknown |

Use existing `publishedAt`, bylines, excerpt, featured image, terms, and PortableText for the remaining metadata. Related Intelligence can be a small same-category query; do not add a self-relation unless editors explicitly need curated relations.

### 3.3 `products` — Marketplace

Retain the existing `/products/[slug]` route and current price/sale-price/currency fields. Add only optional fields needed by the design:

| Field | Type | Purpose |
|---|---|---|
| `version` | `string` | Protocol/template version |
| `jurisdiction` | `string` | Applicable jurisdiction |
| `complexity` | `select` | `introductory`, `intermediate`, `advanced` |
| `word_count` | `integer` | Document metadata |
| `file_formats` | `multiSelect` | Available formats: `pdf`, `docx`, `txt`, `md`; leave unset when unknown |
| `popularity` | `integer`, indexed | Real editorial/popularity ordering for Popular Protocols |
| `preview_content` | `portableText` | Sanitized public preview; distinct from full content |

Add `search` and `seo` support if missing. Add a new `product_category` taxonomy for `products`, with owner-approved terms such as Corporate, Litigation, IP, and Compliance. Do not reuse the blog category taxonomy unless the owner wants a shared classification.

Use the existing `price` and `currency` for display. A separate Legaton token-cost field or payment flow is **not** approved by the design handoff and must not be invented.

### 3.4 `skills` + `skill_category` — Skills index and category detail

Create one new collection, not separate category and skill collections:

| Field | Type | Required | Purpose |
|---|---:|---|---|
| `title` | `string` | Yes | Skill name; searchable |
| `excerpt` | `text` | No | Card summary |
| `content` | `portableText` | No | Detail-panel documentation; searchable |
| `featured_image` | `image` | No | Optional skill media |
| `version` | `string` | No | Skill version |
| `complexity` | `select` | No | `introductory`, `intermediate`, `advanced` |
| `duration_minutes` | `integer`, indexed | No | Real estimated duration |
| `status` | `select`, indexed | No | `available`, `beta`, `awaiting_unlock` |

Support drafts, revisions, search, and SEO as appropriate.

Create a hierarchical `skill_category` taxonomy for `skills`. Taxonomy terms provide the category slug, label, description, hierarchy, and real usage counts:

- `/skills` uses `getTaxonomyTerms("skill_category")` and term counts for category cards.
- `/skills/[slug]` uses `getTerm()` and `getEmDashCollection("skills", { where: { skill_category: slug } })`.

This avoids a relation/query mismatch and avoids N+1 category-count queries. Individual skill detail panels remain on the category route; no separate skill-detail collection/route is required.

### 3.5 `news` + `sector` — Monitoring

Create a `news` collection with:

- required searchable `title`;
- optional `excerpt`, `featured_image`, and searchable PortableText `content`;
- optional `risk_level` select (`low`, `medium`, `high`, `critical`);
- drafts/revisions/search/SEO support.

Create a `sector` taxonomy for `news`, with owner-approved sectors. Use `publishedAt` for date filtering and ordering. Related news can use the same sector.

### 3.6 `cinema_reviews` — Cine

Create a `cinema_reviews` collection with:

- required searchable `title`;
- required `movie_title` string;
- optional `release_year` integer;
- optional `excerpt`, `featured_image`, and searchable PortableText `content`;
- optional `privacy_score` integer with owner-approved range/validation;
- optional `ai_rights_index` integer with owner-approved range/validation;
- drafts/revisions/search/SEO support.

Poster/media assets must be licensed and stored locally or in EmDash media. Related reviews can be a small latest-entry query. Do not derive “humanity survival probability” or other unsupported metrics from thin air; leave those widgets absent until real fields/data are approved.

### 3.7 `faqs` — FAQ

Create a `faqs` collection with:

- required searchable `question` string;
- required searchable `answer` PortableText;
- required indexed `category` select: `billing`, `technical`, `legal`, `security`;
- drafts/revisions/search support.

Use EmDash search for text queries and collection filters for category-only browsing. Verify combined query/category behavior rather than loading the entire collection into browser JavaScript.

## 4. Menus, settings, and widgets

### Menus

Update the fresh seed with CMS-managed menus and keep production menu changes as an explicit admin/migration task:

- `primary`: Home, Legaton, Skills, Intelligence (`/posts`), Monitoring, Cine, Marketplace, Guides.
- `footer`: Terms, Privacy, API Docs, Guides, FAQ, About, Transparency, Fun.
- `social`: add only real owner-supplied social URLs; omit the menu if none exist.

`Base.astro` should consume these with `getMenu()` rather than duplicating the structures as permanent template constants or filtering routes/labels. Every route renders the shared CMS footer; there is no per-page footer exception.

### Settings and media

- Keep site title, tagline, logo, favicon, social links, and SEO defaults in EmDash settings/media.
- Use the existing site-identity helper and `Image` component for media values.
- Update fresh-seed defaults to the approved Spanish brand copy, but do not overwrite production settings during deployment.
- The horizontal JurisDATA logo and any poster/team images need owner-approved local assets. Do not hotlink the remote URLs embedded in Stitch exports.

### Widget areas

Do not delete the existing `sidebar` or `footer` widget areas in this design pass. Render them only where the new shell explicitly supports them; removing production widgets requires a separate content/schema decision.

## 5. Fresh-seed sample content

Add a small, representative Spanish sample set for local design verification:

- fixed pages listed above, including structured Home blocks;
- several Intelligence posts with categories/tags and optional risk levels;
- skill categories and skills with different statuses/complexities;
- monitoring items in multiple sectors/dates;
- cinema reviews with and without optional scores/images;
- marketplace products with categories, popularity, prices, and metadata;
- FAQs in every category;
- guide pages in multiple guide categories.

Sample entries must be easy to omit in the setup wizard. Every route also needs a genuinely empty state; do not use samples to hide missing empty-state handling.

## 6. Deployed-schema runbook — owner approval required

When the owner is ready to evolve an existing environment:

1. **Approve the exact additive model** and record the target environment. Take the required backup.
2. **Rehearse on a disposable copy.** Apply additive schema changes first through Admin or authenticated `emdash schema` commands. Inspect existing objects first; the commands are not automatically idempotent.
3. **Deploy renderer code second** for additive changes, so old code is not reading fields before they exist. For any future removal, reverse that order: stop using the field first, then remove it after approval/backup.
4. **Regenerate types** from the active schema and review `emdash-env.d.ts` plus any reference types.
5. **Verify Admin forms and public routes** with existing content, new content, drafts/previews, missing media, and empty collections.
6. **Export the live model back into the repo** and synchronize the single authoritative `seed/seed.json`, so disaster recovery/fresh previews do not bootstrap the old blog model.
7. **Repeat only with explicit production approval.** This design agent must not perform that final step autonomously.

No destructive field/collection/taxonomy/relation removal is part of this redesign.
