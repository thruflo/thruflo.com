/**
 * RSS 2.0 feed: one feed, latest 20 posts, legacy + new
 * mixed, full rendered HTML in <description>. Emitted twice with identical
 * content: `/rss` (extensionless, canonical) and `/rss.xml` (alias).
 *
 * HOW WE GET THE RENDERED BODY HTML — `renderOrder = 1`:
 * Lume renders pages in groups by `renderOrder`. Every group-0 page (all
 * posts) is fully rendered first, and its body HTML (before the layout,
 * which Lume applies at the very end) is stored in `page.data.children`.
 * This generator is in group 1, so by the time it runs `search.pages()`
 * returns posts whose `children` is the real output of the site's own
 * markdown-it pipeline (same options/plugins as the pages themselves),
 * with no layout chrome. Alternatives rejected: re-rendering markdown here
 * duplicates the pipeline and can drift; a `site.process()` hook would need
 * `_config.ts` changes and string-patching of a placeholder page.
 *
 * Drafts: follow the rest of the site. Lume drops `draft: true` pages unless
 * LUME_DRAFTS=true (set by `deno task dev`), so the dev feed shows drafts and
 * the production build (`deno task build`) never does.
 *
 * `.page.ts` urls are not rewritten by the `_config.ts` preprocessor, so
 * `url: "/rss"` emits the extensionless file `_site/rss`.
 */
import site from "./_data/site.ts";

export const renderOrder = 1;

const LIMIT = 20;
const ORIGIN = site.origin.replace(/\/$/, "");

function xmlEscape(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Wrap in CDATA; a literal `]]>` is split across two CDATA sections. */
function cdata(s: string): string {
  return `<![CDATA[${s.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

/** Root-relative href/src (not protocol-relative `//`) -> absolute. */
function absolutize(html: string): string {
  return html.replace(
    /\b(href|src)=(["'])\/(?!\/)/gi,
    (_m, attr, q) => `${attr}=${q}${ORIGIN}/`,
  );
}

// deno-lint-ignore no-explicit-any
type Post = Record<string, any>;

function isPost(p: Post): boolean {
  if (p.draft === true && Deno.env.get("LUME_DRAFTS") !== "true") return false;
  if (p.legacy?.id) return true;
  const path: string = p.page?.src?.path ?? "";
  return path.startsWith("/posts/");
}

/** Header image (frontmatter `image`) as a leading <figure>, so feed readers show it. */
function headerImage(p: Post): string {
  if (!p.image) return "";
  const dims = p.image_width ? ` width="${p.image_width}" height="${p.image_height}"` : "";
  const cap = p.image_caption ? `<figcaption>${xmlEscape(String(p.image_caption))}</figcaption>` : "";
  return `<figure><img src="${xmlEscape(String(p.image))}" alt="${xmlEscape(String(p.image_alt ?? ""))}"${dims}>${cap}</figure>\n`;
}

function item(p: Post): string {
  const link = ORIGIN + p.canonical;
  const guid = p.legacy?.id
    // Byte-identical to Tumblr's GUID, no isPermaLink attribute.
    ? `<guid>${ORIGIN}/post/${p.legacy.id}</guid>`
    : `<guid isPermaLink="true">${xmlEscape(link)}</guid>`;
  const body = absolutize(headerImage(p) + String(p.children ?? ""));
  const tags: string[] = Array.isArray(p.tags) ? p.tags : [];
  return [
    "<item>",
    `<title>${xmlEscape(String(p.title ?? ""))}</title>`,
    `<link>${xmlEscape(link)}</link>`,
    guid,
    `<pubDate>${new Date(p.date).toUTCString()}</pubDate>`,
    ...tags.map((t) => `<category>${xmlEscape(String(t))}</category>`),
    `<description>${cdata(body)}</description>`,
    "</item>",
  ].join("\n");
}

// deno-lint-ignore no-explicit-any
export default function* ({ search }: any) {
  const posts = (search.pages() as Post[])
    .filter(isPost)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, LIMIT);

  const lastBuild = posts[0]
    ? `<lastBuildDate>${new Date(posts[0].date).toUTCString()}</lastBuildDate>\n`
    : "";

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${xmlEscape(site.title)}</title>
<link>${ORIGIN}/</link>
<description>${xmlEscape(site.description)}</description>
<atom:link href="${ORIGIN}/rss" rel="self" type="application/rss+xml"/>
${lastBuild}${posts.map(item).join("\n")}
</channel>
</rss>
`;

  yield { url: "/rss", content: xml };
  yield { url: "/rss.xml", content: xml };
}
