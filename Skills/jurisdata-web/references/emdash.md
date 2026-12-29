# EmDash in this repository

Read before writing or changing a query, a block, a collection, or a page. Collections, fields, taxonomies, blocks and routes are listed in [`docs/architecture.md`](../../../docs/architecture.md) §4-5. For behavior this file does not cover, read the official [building-emdash-site skill](https://github.com/emdash-cms/emdash/tree/main/skills/building-emdash-site) and [docs](https://docs.emdashcms.com), then confirm against the installed version in `node_modules/emdash/src`.

## Which EmDash feature owns what

| Need | Feature | Read in code with |
|---|---|---|
| Navigation links, order and labels | Menus | `getMenu("primary" \| "footer" \| "social")` |
| Site name, tagline, logo, favicon, SEO defaults | Settings | `resolveBlogSiteIdentity(await getSiteSettings())`, `EmDashHead` |
| Page sections an editor can reorder or rewrite | Blocks in `pages.layout` | `<PageBlocks blocks={...} />` |
| Short text repeated in the footer or a sidebar | Widget areas | `<WidgetArea name="footer" />` |
| Public name of a collection ("Blogs") | Collection label, set in Admin > Content Types | `(await getCollectionInfo("posts"))?.label`. The seed label for `posts` is "Posts", so set the live label before the code that shows it |
| Reusable snippet an editor inserts into an entry | Sections | inserted by the editor |
| Moved URL | Redirects | handled by EmDash middleware |
| Images | Media library | `<Image>` from `emdash/ui`, `CardImage` |

## API notes

Runtime fields are snake_case (`entry.data.featured_image`); built-in dates are camelCase (`publishedAt`). Sorting uses column names: `orderBy: { published_at: "desc" }`.

```ts
import {
  getEmDashCollection, getEmDashEntry, getTaxonomyTerms, getTermsForEntries,
  getTerm, search, getSiteSettings, getSeoMeta, decodeSlug, sanitizeHref,
} from "emdash";
import { PortableText, Blocks } from "emdash/ui";
```

- `getEmDashEntry("collection", slug)` → `{ entry, cacheHint, isPreview }`; missing entry is `null` (not an error). Call `if (Astro.cache?.enabled) Astro.cache.set(cacheHint)`. Missing/invalid dynamic route: `return Astro.rewrite("/404")`.
- `getEmDashCollection("collection", { orderBy, limit, where })` → `{ entries, cacheHint, error? }`. Filters: `where: { template: "guide" }`, `where: { skill_category: term.slug }`. Use limits (home uses small limits; indices use 100; posts use 100) and explicit `published_at`/`publishedAt` ordering.
- **Links vs IDs:** repository convention (and latest EmDash runtime behavior) is to build public detail links with wrapper `entry.id` (e.g. `post.id`, `item.id`, `review.id`, `product.id`; live renders slugs like `/posts/soat-exito-descuento`). Stable content ID for taxonomy joins, `content={{ collection, id: entry.data.id, slug }}`, and `getTermsForEntries` is `entry.data.id`. Do not invent new link rules; copy the neighboring route pattern (`post.id` in posts, `item.id` in monitoring, etc.).
- Taxonomies: `getTaxonomyTerms("skill_category", { includeCounts: true })` gives terms + `count` for category cards; `getTerm("skill_category", slug)` gives the current term for detail routes (404 when missing); `getTermsForEntries("news", ids, "sector")` returns `Map<entryId, terms[]>` keyed by `entry.data.id`. Legacy live product terms use `product_cat`; new design taxonomy is `product_category`.
- Search: `search(q, { collections: ["posts"], limit: 60 })` returns `{ items }` with `item.collection` and `item.id`; intersect with collection entries by `entry.data.id`. Search/filter forms are GET forms with URL params (`q`, `category`, `sector`, `range`) so state is shareable and reload-safe.
- Optional/other failures: wrap optional data with `.catch(backendFallback("operation name", safeFallback))` from `src/utils/backend.ts`; do not silently swallow errors in required content queries. `getSiteSettings()` is resolved through `resolveBlogSiteIdentity()` (`src/utils/site-identity.ts`), which supplies fallback title/tagline/logo.
- `getSeoMeta(entry, { siteTitle, siteUrl: Astro.url.origin, path })` supplies title/canonical/description; pass SEO values plus `content` context to `Base.astro` so EmDash head/edit hooks work. `Astro.locals.user` controls admin links; never treat theme/language/visual mode as authorization.
- PortableText: `<PortableText value={entry.data.content} />`; page blocks use `<PageBlocks blocks={...} />` or `<Blocks components={layoutBlockComponents} fallback={...} />`. Media helper `contentImageUrl(image, origin)` returns absolute `/_emdash/api/media/file/<storageKey>` for fallback metadata; page components use `CardImage`/EmDash media URLs. `sanitizeHref` for menu URLs; `decodeSlug` for dynamic params.

## Add a page

1. Create the route in `src/pages/`. Existing URLs stay as they are unless the owner approves a redirect.
2. Query on the server. For a dynamic slug: `const slug = decodeSlug(Astro.params.slug); if (!slug) return Astro.rewrite("/404");`, then fetch and rewrite to `/404` when the entry is missing.
3. Wrap it in `Base` with `getSeoMeta` values and the `content` reference, and reuse the header and breadcrumb pattern of a neighboring route.
4. For editable content, add a `pages` entry with a fixed slug and `template`. Register the template in `PAGE_TEMPLATE_ROUTES` in `src/pages/search.astro`.
5. For navigation, add a CMS menu item, and an icon rule in `navIconFor` (`src/utils/nav.ts`).

Done when the route returns 200 with content, shows `EmptyState` without content, returns 404 for an unknown slug, and renders without its optional image.

## Add a block type

1. Declare it under `blockTypes` in `seed/seed.json` and allow it in `pages.layout`.
2. Add the component in `src/components/blocks/` and register it in `registry.ts`.
3. Apply the schema to production before the code that reads it ([production.md](production.md)).

Done when an editor can add, reorder and remove the block in the admin and the page follows.

## Change a collection, field or taxonomy

1. `seed/seed.json` is the only schema source. Changes are additive: optional fields, new collections, new terms, new block versions.
2. Regenerate `emdash-env.d.ts` from the active schema and review the diff.
3. For a new collection, add its section and search entry in `src/config/sections.ts` and its URL in `hrefForResult` (`src/pages/search.astro`).
4. Apply to production through [production.md](production.md), schema before code.

Done when a fresh database and a copy of the production database both render the affected routes.

## Hide a section until its content is ready

1. Remove its items from the CMS menus. This alone takes it out of navigation without a deploy.
2. If its URLs must also stop responding, switch it off in the section registry, `src/config/sections.ts`. Entries, schema and components stay.
3. Update the required routes in `scripts/deploy-hetz1.sh` in the same PR. `tests/deploy-routes.test.mjs` fails until they match, because the deploy rolls back when a required route is not 200.
4. Remove links to it from CMS blocks, and unpublish its entries so they leave the sitemap.

To restore it, reverse the steps: publish entries, switch the section on, add the menu items.
