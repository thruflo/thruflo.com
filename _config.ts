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

// Static assets, copied as-is.
site.copy("styles");
site.copy("fonts");
site.ignore("fonts/README.md");
site.copy("media");
site.copy("favicon.ico");
site.copy("og-default.png");
site.copy("robots.txt");

export default site;
