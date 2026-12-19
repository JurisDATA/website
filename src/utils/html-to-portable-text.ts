/**
 * HTML to Portable Text converter for WordPress migration.
 * Handles classic WordPress HTML content, Elementor shortcodes,
 * and Gutenberg block markup.
 */

// Regex to strip shortcodes but preserve inner content
const SHORTCODE_RE = /\[/?[a-z_]+(?:\s[^\]]*)?\]/gi;
const ELEMENTOR_SHORTCODE_RE = /\[elementor-template[^\]]*\]/gi;
const GUTENBERG_COMMENT_RE = /<!--\s*\/?wp:[a-z/-]+(?:\s[^>]*)?\s*-->/gi;

// Block-level HTML tags we care about
export type PortableTextBlockStyle =
  | "normal"
  | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  | "blockquote"
  | "code";

export interface PortableTextSpan {
  _type: "span";
  text: string;
  _key: string;
  marks?: string[];
}

export interface PortableTextLink {
  _type: "link";
  href: string;
  _key: string;
  children: PortableTextSpan[];
}

export type PortableTextChild = PortableTextSpan | PortableTextLink;

export interface PortableTextBlock {
  _type: "block";
  _key: string;
  style: PortableTextBlockStyle;
  children: PortableTextChild[];
  listItem?: "bullet" | "number";
  level?: number;
}

export interface PortableTextImage {
  _type: "image";
  _key: string;
  src: string;
  alt?: string;
}

export type PortableTextNode = PortableTextBlock | PortableTextImage;

let keyCounter = 0;
function nextKey(): string {
  return `k${keyCounter++}`;
}

/**
 * Clean HTML content from WordPress:
 * - Strip Elementor shortcodes
 * - Strip Gutenberg HTML comments
 * - Strip other shortcodes
 * - Normalize whitespace
 */
export function cleanWordPressHtml(html: string): string {
  return html
    .replace(ELEMENTOR_SHORTCODE_RE, "")
    .replace(GUTENBERG_COMMENT_RE, "")
    .replace(SHORTCODE_RE, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\t+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Parse inline HTML content into Portable Text children.
 * Handles <strong>, <b>, <em>, <i>, <a>, <br>
 */
function parseInline(
  html: string,
  baseMarks: string[] = []
): PortableTextChild[] {
  if (!html) return [];

  const children: PortableTextChild[] = [];
  const tagRe = /<(\/?)(\w+)([^>]*)>/g;
  let lastIndex = 0;
  const stack: { tag: string; marks: string[]; href?: string }[] = [];

  // Add base marks for nested context
  if (baseMarks.length > 0) {
    stack.push({ tag: "base", marks: [...baseMarks] });
  }

  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html)) !== null) {
    // Text before this tag
    if (match.index > lastIndex) {
      const text = html.slice(lastIndex, match.index).replace(/\s+/g, " ").trim();
      if (text) {
        const currentMarks = stack.flatMap((s) => s.marks);
        children.push({
          _type: "span",
          text,
          _key: nextKey(),
          ...(currentMarks.length > 0 ? { marks: currentMarks } : {}),
        });
      }
    }

    const [, isClosing, tag, attrs] = match;
    const tagLower = tag.toLowerCase();

    if (!isClosing) {
      // Opening tag
      if (tagLower === "br") {
        // <br> produces a space
        children.push({
          _type: "span",
          text: " ",
          _key: nextKey(),
        });
      } else if (["strong", "b"].includes(tagLower)) {
      } else if (tagLower === "a") {
        const hrefMatch = attrs.match(/href=["']([^"']*)["']/);
        const href = hrefMatch ? hrefMatch[1] : "#";
        stack.push({ tag: "a", marks: [], href, _startIdx: children.length });
      } else if (["u", "ins"].includes(tagLower)) {
        stack.push({ tag: tagLower, marks: ["underline"] });
      } else if (["s", "strike", "del"].includes(tagLower)) {
        stack.push({ tag: tagLower, marks: ["strike-through"] });
      } else if (["sup"].includes(tagLower)) {
        stack.push({ tag: tagLower, marks: ["superscript"] });
      } else if (["sub"].includes(tagLower)) {
        stack.push({ tag: tagLower, marks: ["subscript"] });
      } else if (["code"].includes(tagLower)) {
        stack.push({ tag: tagLower, marks: ["code"] });
      } else {
        // Unknown tag - add to stack but ignore marks
        stack.push({ tag: tagLower, marks: [] });
      }
    } else {
      // Closing tag - pop from stack if it matches
      if (stack.length > (baseMarks.length > 0 ? 1 : 0)) {
        const last = stack[stack.length - 1];
        if (last.tag === tagLower) {
          const popped = stack.pop();
          // If it was a link, wrap accumulated children since link opened
          if (popped?.href) {
            // The link's children are all text spans added since it opened
            // We track this by capturing children from where the link was pushed
            const startIdx = (popped as any)._startIdx ?? 0;
            const linkChildren = children.splice(startIdx) as PortableTextSpan[];
            if (linkChildren.length > 0) {
              children.push({
                _type: "link",
                href: popped.href,
                _key: nextKey(),
                children: linkChildren,
              });
            }
          }
        }
      }
    }

    lastIndex = match.index + match[0].length;
  }

  // Remaining text
  if (lastIndex < html.length) {
    const text = html.slice(lastIndex).replace(/\s+/g, " ").trim();
    if (text) {
      const currentMarks = stack.flatMap((s) => s.marks);
      children.push({
        _type: "span",
        text,
        _key: nextKey(),
        ...(currentMarks.length > 0 ? { marks: currentMarks } : {}),
      });
    }
  }

  return children;
}

/**
 * Convert HTML content string to Portable Text blocks array.
 */
export function htmlToPortableText(html: string): PortableTextNode[] {
  keyCounter = 0;
  const cleaned = cleanWordPressHtml(html);
  const blocks: PortableTextNode[] = [];

  // Split by block-level HTML tags
  const blockRe = /<(h[1-6]|p|blockquote|pre|ul|ol|div)(\s[^>]*)?>[\s\S]*?<\/\1>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(cleaned)) !== null) {
    // Any text before this block
    if (match.index > lastIndex) {
      const text = cleaned.slice(lastIndex, match.index).trim();
      if (text) {
        blocks.push({
          _type: "block",
          _key: nextKey(),
          style: "normal",
          children: parseInline(text),
        });
      }
    }

    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    let innerContent: string;

    if (tagName === "pre") {
      innerContent = fullTag.replace(/<\/?pre[^>]*>/gi, "").trim();
      blocks.push({
        _type: "block",
        _key: nextKey(),
        style: "code",
        children: [{ _type: "span", text: innerContent, _key: nextKey() }],
      });
    } else if (tagName === "blockquote") {
      innerContent = fullTag
        .replace(/<\/?blockquote[^>]*>/gi, "")
        .replace(/<p[^>]*>|<\/p>/gi, "")
        .trim();
      blocks.push({
        _type: "block",
        _key: nextKey(),
        style: "blockquote",
        children: parseInline(innerContent),
      });
    } else if (tagName === "ul" || tagName === "ol") {
      // List items
      const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      while ((liMatch = liRe.exec(fullTag)) !== null) {
        const liContent = liMatch[1].trim();
        blocks.push({
          _type: "block",
          _key: nextKey(),
          style: "normal",
          listItem: tagName === "ol" ? "number" : "bullet",
          level: 1,
          children: parseInline(liContent),
        });
      }
    } else if (tagName === "div") {
      // Extract inner block-level elements recursively
      innerContent = fullTag.replace(/<\/?div[^>]*>/gi, "").trim();
      const innerBlocks = htmlToPortableText(innerContent);
      blocks.push(...innerBlocks);
    } else {
      // h1-h6, p
      innerContent = fullTag
        .replace(new RegExp(`</?${tagName}[^>]*>`, "gi"), "")
        .trim();

      // Check for images inside
      const imgRe = /<img[^>]+>/gi;
      let imgMatch: RegExpExecArray | null;
      let imgLastIndex = 0;

      while ((imgMatch = imgRe.exec(innerContent)) !== null) {
        // Text before image
        if (imgMatch.index > imgLastIndex) {
          const text = innerContent.slice(imgLastIndex, imgMatch.index).trim();
          if (text) {
            blocks.push({
              _type: "block",
              _key: nextKey(),
              style: tagName === "p" ? "normal" : (tagName as PortableTextBlockStyle),
              children: parseInline(text),
            });
          }
        }

        const imgTag = imgMatch[0];
        const srcMatch = imgTag.match(/src=["']([^"']*)["']/);
        const altMatch = imgTag.match(/alt=["']([^"']*)["']/);
        blocks.push({
          _type: "image",
          _key: nextKey(),
          src: srcMatch ? srcMatch[1] : "",
          alt: altMatch ? altMatch[1] : undefined,
        });

        imgLastIndex = imgMatch.index + imgMatch[0].length;
      }

      // Remaining text after images
      const remaining = innerContent.slice(imgLastIndex).trim();
      if (remaining) {
        blocks.push({
          _type: "block",
          _key: nextKey(),
          style:
            tagName === "p"
              ? "normal"
              : (tagName as PortableTextBlockStyle),
          children: parseInline(remaining),
        });
      } else if (!imgMatch) {
        // No images, just a text block
        blocks.push({
          _type: "block",
          _key: nextKey(),
          style:
            tagName === "p"
              ? "normal"
              : (tagName as PortableTextBlockStyle),
          children: parseInline(innerContent),
        });
      }
    }

    lastIndex = match.index + match[0].length;
  }

  // Remaining text after last block
  if (lastIndex < cleaned.length) {
    const text = cleaned.slice(lastIndex).trim();
    if (text) {
      blocks.push({
        _type: "block",
        _key: nextKey(),
        style: "normal",
        children: parseInline(text),
      });
    }
  }

  return blocks;
}

/**
 * Sanitize WordPress slug for use as EmDash entry ID.
 */
export function sanitizeSlug(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/--+/g, "-")
    .replace(/^-|-$/g, "")
    || `post-${Date.now()}`;
}

/**
 * Convert WordPress date string to ISO date.
 */
export function wpDateToIso(wpDate: string): string | null {
  if (!wpDate || wpDate === "0000-00-00 00:00:00") return null;
  return new Date(wpDate).toISOString();
}
