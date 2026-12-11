/**
 * /sitemap.xml — canonical, absolute URLs for real HTML pages only.
 *
 * Custom page (not Lume's sitemap plugin) because the plugin would emit the
 * `.html` output paths; we use `canonical` (see `_config.ts`).
 *
 * Included: every page whose output is HTML (`<path>.html` or `/`).
 * Excluded: redirect stubs (`layouts/redirect.vto` or a `to` field), the 404
 * page, drafts, and non-HTML outputs (feeds, this file, `_redirects`, ...).
 *
 * lastmod: posts use their own date; other pages (home, archive, about) use
 * the newest post date, which keeps the build deterministic (their own `date`
 * would fall back to file timestamps).
 */
export const url = "/sitemap.xml";

const POST_LAYOUTS = new Set(["layouts/post.vto", "layouts/legacy-post.vto"]);

const ymd = (d: unknown): string | undefined =>
  d instanceof Date && !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : undefined;

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export default function ({ search }: Lume.Data): string {
  const pages = search.pages().filter((p) => {
    const u = p.url;
    if (typeof u !== "string" || typeof p.canonical !== "string") return false;
    if (!(u === "/" || u.endsWith(".html"))) return false;
    if (p.layout === "layouts/redirect.vto" || p.to !== undefined) return false;
    if (p.draft) return false;
    if (u === "/404.html" || p.canonical === "/404" || p.canonical === "/404.html") return false;
    return true;
  });

  const isPost = (p: Lume.Data) => POST_LAYOUTS.has(String(p.layout));
  const posts = pages.filter(isPost)
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
  const others = pages.filter((p) => !isPost(p))
    .sort((a, b) =>
      a.canonical === "/" ? -1 : b.canonical === "/" ? 1 : a.canonical.localeCompare(b.canonical)
    );
  const newest = ymd(posts[0]?.date);

  const entry = (loc: string, lastmod?: string) =>
    `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n` +
    (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : "") +
    `  </url>`;

  const origin = "https://thruflo.com";
  const body = [
    ...others.map((p) => entry(origin + p.canonical, newest)),
    ...posts.map((p) => entry(origin + p.canonical, ymd(p.date))),
  ].join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}
