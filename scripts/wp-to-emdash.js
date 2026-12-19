#!/usr/bin/env node

/**
 * WordPress to EmDash Migration Script
 *
 * Connects to the WordPress MariaDB directly, extracts content,
 * transforms HTML to Portable Text, and outputs EmDash-compatible
 * content for import via seed.json or CLI.
 *
 * Usage:
 *   node scripts/wp-to-emdash.js [options]
 *
 * Options:
 *   --output <file>    Output file for seed patch JSON (default: stdout)
 *   --format <format>  Output format: "seed" (default) or "cli"
 *   --limit <n>        Limit number of posts to process
 *   --db-host <host>   MariaDB host (default: from env or localhost)
 *   --db-user <user>   DB user (default: from env or wpuser)
 *   --db-pass <pass>   DB password
 *   --db-name <name>   Database name (default: wordpress)
 *   --prefix <prefix>  WordPress table prefix (default: wp96_)
 */

import mysql from "mysql2/promise";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { htmlToPortableText, sanitizeSlug, wpDateToIso } from "../src/utils/html-to-portable-text.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseArgs() {
  const args = {};
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const val = process.argv[i + 1];
      if (val && !val.startsWith("--")) {
        args[key] = val;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

async function main() {
  const args = parseArgs();
  const outputFile = args.output as string | undefined;
  const format = (args.format as string) || "seed";
  const limit = args.limit ? parseInt(args.limit as string, 10) : 0;

  // DB connection
  const dbConfig = {
    host: (args["db-host"] as string) || process.env.WORDPRESS_DB_HOST || "mariadb",
    user: (args["db-user"] as string) || process.env.WORDPRESS_DB_USER || "wpuser",
    password: (args["db-pass"] as string) || process.env.WORDPRESS_DB_PASSWORD || "",
    database: (args["db-name"] as string) || process.env.WORDPRESS_DB_NAME || "wordpress",
  };

  const prefix = (args.prefix as string) || process.env.WORDPRESS_TABLE_PREFIX || "wp96_";

  console.error(`Connecting to ${dbConfig.host}...`);

  const conn = await mysql.createConnection(dbConfig);

  // ── Fetch categories ──
  const [categories] = await conn.execute(`
    SELECT t.term_id, t.name, t.slug, tt.parent
    FROM \`${prefix}terms\` t
    JOIN \`${prefix}term_taxonomy\` tt ON t.term_id = tt.term_id
    WHERE tt.taxonomy = 'category'
  `);
  console.error(`Found ${(categories as any[]).length} categories`);

  // ── Fetch tags ──
  const [tags] = await conn.execute(`
    SELECT t.term_id, t.name, t.slug
    FROM \`${prefix}terms\` t
    JOIN \`${prefix}term_taxonomy\` tt ON t.term_id = tt.term_id
    WHERE tt.taxonomy = 'post_tag'
  `);
  console.error(`Found ${(tags as any[]).length} tags`);

  // ── Fetch posts and pages ──
  let postsQuery = `
    SELECT p.ID, p.post_title, p.post_name, p.post_content, p.post_excerpt,
           p.post_date, p.post_modified, p.post_status, p.post_type,
           p.post_author, p.guid
    FROM \`${prefix}posts\` p
    WHERE p.post_type IN ('post', 'page')
      AND p.post_status IN ('publish', 'draft')
    ORDER BY p.post_date ASC
  `;
  if (limit > 0) postsQuery += ` LIMIT ${limit}`;

  const [posts] = await conn.execute(postsQuery);
  console.error(`Found ${(posts as any[]).length} posts/pages`);

  // ── Fetch featured images (postmeta) ──
  const [featuredImages] = await conn.execute(`
    SELECT post_id, meta_value
    FROM \`${prefix}postmeta\`
    WHERE meta_key = '_thumbnail_id'
  `);
  const featuredMap: Record<number, string> = {};
  for (const row of featuredImages as any[]) {
    featuredMap[row.post_id] = row.meta_value;
  }

  // ── Fetch attachments/media ──
  const [attachments] = await conn.execute(`
    SELECT p.ID, p.post_title, p.post_mime_type, p.guid, p.post_name
    FROM \`${prefix}posts\` p
    WHERE p.post_type = 'attachment'
      AND p.post_status = 'inherit'
  `);
  console.error(`Found ${(attachments as any[]).length} media attachments`);

  // ── Fetch term relationships ──
  const [termRelations] = await conn.execute(`
    SELECT object_id, term_taxonomy_id
    FROM \`${prefix}term_relationships\`
  `);
  const termRelMap: Record<number, number[]> = {};
  for (const row of termRelations as any[]) {
    if (!termRelMap[row.object_id]) termRelMap[row.object_id] = [];
    termRelMap[row.object_id].push(row.term_taxonomy_id);
  }

  // ── Build term lookup ──
  const termTaxMap: Record<number, { taxonomy: string; parent: number }> = {};
  const [termTax] = await conn.execute(`
    SELECT term_taxonomy_id, term_id, taxonomy, parent
    FROM \`${prefix}term_taxonomy\`
  `);
  for (const row of termTax as any[]) {
    termTaxMap[row.term_taxonomy_id] = {
      taxonomy: row.taxonomy,
      parent: row.parent,
    };
  }

  const termLookup: Record<number, any> = {};
  for (const cat of categories as any[]) termLookup[cat.term_id] = cat;
  for (const tag of tags as any[]) termLookup[tag.term_id] = tag;

  // ── Build output ──
  const seedOutput: any = {
    version: "1",
    collections: [],
    taxonomies: [],
    content: {
      posts: [],
      pages: [],
    },
  };

  // Categories → EmDash category terms
  if ((categories as any[]).length > 0) {
    seedOutput.taxonomies.push({
      name: "category",
      terms: (categories as any[]).map((cat: any) => ({
        slug: cat.slug,
        label: cat.name,
        ...(cat.parent > 0 ? { parent: (categories as any[]).find((c: any) => c.term_id === cat.parent)?.slug || undefined } : {}),
      })),
    });
  }

  // Tags → EmDash tag terms
  if ((tags as any[]).length > 0) {
    seedOutput.taxonomies.push({
      name: "tag",
      terms: (tags as any[]).map((tag: any) => ({
        slug: tag.slug,
        label: tag.name,
      })),
    });
  }

  // Process posts and pages
  for (const post of posts as any[]) {
    const isPost = post.post_type === "post";
    const slug = sanitizeSlug(post.post_name || `post-${post.ID}`);

    // Get terms for this post
    const postTerms = termRelMap[post.ID] || [];
    const postCategories: string[] = [];
    const postTags: string[] = [];

    for (const ttId of postTerms) {
      const tax = termTaxMap[ttId];
      if (!tax) continue;
      const term = termLookup[tax.term_id];
      if (!term) continue;
      if (tax.taxonomy === "category") postCategories.push(term.slug);
      if (tax.taxonomy === "post_tag") postTags.push(term.slug);
    }

    // Convert HTML content to Portable Text
    let content = null;
    try {
      const blocks = htmlToPortableText(post.post_content || "");
      content = blocks.length > 0 ? blocks : null;
    } catch (e) {
      console.error(`Error converting post ${post.ID} (${post.post_title}):`, e);
      content = null;
    }

    // Build EmDash entry
    const entry: any = {
      id: slug,
      slug,
      status: post.post_status === "publish" ? "published" : "draft",
      data: {
        title: post.post_title || "Untitled",
        ...(content ? { content } : {}),
        ...(post.post_excerpt ? { excerpt: post.post_excerpt } : {}),
      },
    };

    // Dates
    const publishedAt = wpDateToIso(post.post_date);
    if (publishedAt) entry.data.publishedAt = publishedAt;

    // Featured image
    if (featuredMap[post.ID]) {
      const attachmentId = featuredMap[post.ID];
      const attachment = (attachments as any[]).find(
        (a: any) => String(a.ID) === attachmentId
      );
      if (attachment) {
        entry.data.featured_image = {
          src: attachment.guid,
          alt: attachment.post_title || "",
        };
      }
    }

    // Terms
    const terms: Record<string, string[]> = {};
    if (postCategories.length > 0) terms.category = postCategories;
    if (postTags.length > 0) terms.tag = postTags;
    if (Object.keys(terms).length > 0) entry.data.terms = terms;

    // Add to appropriate collection
    if (isPost) {
      seedOutput.content.posts.push(entry);
    } else {
      seedOutput.content.pages.push(entry);
    }
  }

  // ── Media entries ──
  seedOutput.media = (attachments as any[]).map((att: any) => ({
    filename: att.guid.split("/").pop() || att.post_name,
    url: att.guid,
    mimeType: att.post_mime_type,
    title: att.post_title || "",
    alt: att.post_title || "",
  }));

  // ── Output ──
  const output = JSON.stringify(seedOutput, null, 2);

  if (outputFile) {
    writeFileSync(outputFile, output, "utf-8");
    console.error(`\nWritten to ${outputFile}`);
    console.error(`  Posts: ${seedOutput.content.posts.length}`);
    console.error(`  Pages: ${seedOutput.content.pages.length}`);
    console.error(`  Media: ${seedOutput.media.length}`);
    console.error(`  Categories: ${(categories as any[]).length}`);
    console.error(`  Tags: ${(tags as any[]).length}`);
  } else {
    process.stdout.write(output);
  }

  await conn.end();
}



main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
