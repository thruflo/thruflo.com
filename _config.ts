/**
 * Lume config for thruflo.com.
 *
 * URL CONVENTION (D3: canonical URLs have no trailing slash and no `.html`):
 * - Content frontmatter uses extensionless urls, e.g. `url: /post/<id>/<slug>`
 *   or `url: /the-engines-are-coming`.
 * - A preprocessor (below) rewrites those to `url: <path>.html` so the build
 *   emits `_site/<path>.html` (served at `/<path>` by every host / Caddy).
 * - The clean URL is kept in the page variable **`canonical`**. In layouts,
 *   listings, feed and sitemap ALWAYS use `canonical` (e.g. `{{ canonical }}`,
 *   `{{ post.canonical }}`), never `url` (which is the output path).
 *   For absolute URLs: `{{ canonical |> url(true) }}`.
 * - Only `.md` and `.vto` sources whose url has no extension (and isn't `/`)
 *   are rewritten. Everything else (`rss.page.ts` -> `/rss`, `404.html`,
 *   `_redirects`, redirect stubs, sitemap.xml) is untouched; for those,
 *   `canonical` equals `url`.
 */
import lume from "lume/mod.ts";

// Legacy fidelity (D6): raw HTML passes through, no smart quotes, no autolinks.
const markdown = {
  options: {
    html: true,
    typographer: false,
    linkify: false,
  },
};

const site = lume(
  {
    src: "./src",
    dest: "./_site",
    location: new URL("https://thruflo.com"),
    // D3: emit `<path>.html` (no directory indexes, no trailing slashes).
    prettyUrls: false,
  },
  { markdown },
);

// Extensionless url -> `<url>.html` output; clean url kept in `canonical`.
const REWRITE_SRC_EXTS = new Set([".md", ".vto"]);
site.preprocess((pages) => {
  for (const page of pages) {
    const url = page.data.url;
    if (typeof url !== "string") continue;
    const last = url.slice(url.lastIndexOf("/") + 1);
    if (REWRITE_SRC_EXTS.has(page.src.ext) && last !== "" && !last.includes(".")) {
      page.data.canonical = url;
      page.data.url = `${url}.html`;
    } else {
      page.data.canonical ??= url;
    }
  }
});

// D2: new posts (src/posts/**) live at `/<slug>`. Fail the build if one
// collides with another page's URL or claims a reserved first segment.
// Runs after the rewrite above, so `canonical` is the clean URL everywhere.
const RESERVED = new Set([
  "archive", "about", "rss", "post", "media", "fonts", "tagged", "page",
  "2009", "legacy", "404",
]);
const urlKey = (u: string) => u.replace(/(\/index)?\.html$/, "").replace(/\/$/, "") || "/";
site.preprocess((_pages, allPages) => {
  const keys = (p: typeof allPages[number]) =>
    new Set([p.data.canonical, p.data.url].filter((u) => typeof u === "string").map(urlKey));
  const owners = new Map<string, Set<string>>();
  for (const p of allPages) {
    for (const k of keys(p)) owners.set(k, (owners.get(k) ?? new Set()).add(p.src.path));
  }
  const errors: string[] = [];
  for (const p of allPages) {
    if (!p.src.path.startsWith("/posts/")) continue;
    for (const k of keys(p)) {
      const first = k.split("/")[1] ?? "";
      if (RESERVED.has(first)) errors.push(`${p.src.path}: url ${k} uses reserved segment "${first}"`);
      const who = owners.get(k)!;
      if (who.size > 1) errors.push(`${p.src.path}: url ${k} collides with ${[...who].join(", ")}`);
    }
  }
  if (errors.length) throw new Error(`D2 URL collision:\n  ${[...new Set(errors)].join("\n  ")}`);
});

// Static assets, copied as-is.
site.copy("styles");
site.copy("fonts");
site.ignore("fonts/README.md");
site.copy("media");
site.copy("favicon.ico");
site.copy("favicon.svg");
site.copy("og-default.png");
site.copy("robots.txt");

export default site;
