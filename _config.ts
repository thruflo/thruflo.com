/**
 * Lume config for thruflo.com.
 *
 * URL convention: canonical URLs have no trailing slash and no `.html`.
 * - Content frontmatter uses extensionless urls, e.g. `url: /post/<id>/<slug>`
 *   (legacy). New posts don't set `url`: it's derived (see below).
 * - A preprocessor (below) rewrites those to `url: <path>.html` so the build
 *   emits `_site/<path>.html` (served at `/<path>` by clean-URL static hosts).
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
import hljs from "lume/deps/highlight.ts";

// Legacy fidelity: raw HTML passes through, no smart quotes, no autolinks.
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
    // Emit `<path>.html` (no directory indexes, no trailing slashes).
    prettyUrls: false,
  },
  { markdown },
);

// New posts (src/posts/<slug>.md) live at `/posts/YYYY/MM/<slug>`, from
// the frontmatter `date` (UTC) and the file name. Any frontmatter `url` is
// overwritten. Runs before the `.html` rewrite below.
site.preprocess((pages) => {
  for (const page of pages) {
    if (!page.src.path.startsWith("/posts/") || page.src.ext !== ".md") continue;
    const date = page.data.date;
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      throw new Error(`${page.src.path}: posts need a valid frontmatter date`);
    }
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const slug = page.src.path.slice(page.src.path.lastIndexOf("/") + 1);
    page.data.url = `/posts/${yyyy}/${mm}/${slug}`;
  }
});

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

// Post header images + share metadata. Frontmatter on src/posts/**:
//   image: /media/<slug>/<file>.jpg   (optional; under src/, JPEG or PNG)
//   image_alt: "..."                  (required when image is set)
//   image_caption: "..."              (optional, Markdown-free plain text)
// Sets `image_width`/`image_height` (read from the file header) for <img>
// width/height (no layout shift) and og:image:width/height. Fails the build on
// a missing file, missing alt, or (published posts only) a TODO description.
function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // PNG: signature, then IHDR width/height at 16/20.
  if (bytes.length > 24 && v.getUint32(0) === 0x89504e47) {
    return { width: v.getUint32(16), height: v.getUint32(20) };
  }
  // JPEG: walk segments to the first SOFn (C0–CF, except C4 DHT, C8 JPG, CC DAC).
  if (bytes.length > 4 && v.getUint16(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1];
      if (marker === 0xff) { i++; continue; } // fill byte
      const len = v.getUint16(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: v.getUint16(i + 7), height: v.getUint16(i + 5) };
      }
      i += 2 + len;
    }
  }
  return null;
}
site.preprocess((pages) => {
  const errors: string[] = [];
  for (const page of pages) {
    if (!page.src.path.startsWith("/posts/")) continue;
    const d = page.data;
    const where = `${page.src.path}${page.src.ext}`;
    if (!d.draft && (!d.description || /TODO/.test(String(d.description)))) {
      errors.push(`${where}: published post needs a real \`description\` (meta/OG)`);
    }
    if (!d.image) continue;
    const img = String(d.image);
    if (!img.startsWith("/")) { errors.push(`${where}: image must be a root path, got ${img}`); continue; }
    if (!d.image_alt) errors.push(`${where}: image set but image_alt missing`);
    let bytes: Uint8Array;
    try { bytes = Deno.readFileSync(site.src(img)); } catch {
      errors.push(`${where}: image ${img} not found under src/`);
      continue;
    }
    const size = imageSize(bytes);
    if (!size) { errors.push(`${where}: image ${img} is not a readable JPEG/PNG`); continue; }
    d.image_width = size.width;
    d.image_height = size.height;
  }
  if (errors.length) throw new Error(`Post metadata:\n  ${errors.join("\n  ")}`);
});

// Build-time syntax highlighting: highlight.js (the version Lume's
// code_highlight plugin pins) emits `hljs-*` spans styled in site.css. No
// client JS, no theme download.
// - Only `<pre><code class="language-x">` blocks are highlighted. Auto-detection
//   on unlabelled legacy blocks (configs, prose snippets) guesses wrong, so
//   those stay plain.
// - String-level, not Lume's code_highlight plugin: that plugin touches
//   `page.document` on every HTML page, which re-serialises all 280 pages
//   through the DOM (entities, attribute and void-tag syntax change). This only
//   rewrites the bytes inside matching blocks. Text content is unchanged.
const CODE_BLOCK = /<pre><code class="([^"]*\blanguage-([\w-]+)[^"]*)">([\s\S]*?)<\/code><\/pre>/g;
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decodeCode = (s: string, where: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    const hex = /^#x/i.test(e);
    if (e[0] === "#") return String.fromCodePoint(parseInt(e.slice(hex ? 2 : 1), hex ? 16 : 10));
    if (e in NAMED) return NAMED[e];
    throw new Error(`highlight: unsupported entity ${m} in code block (${where})`);
  });
site.process([".html"], (pages) => {
  for (const page of pages) {
    const html = page.text;
    if (!html.includes("language-")) continue;
    page.text = html.replace(CODE_BLOCK, (all, cls: string, lang: string, body: string) => {
      if (body.includes("<")) return all; // already marked up; leave alone
      if (!hljs.getLanguage(lang)) {
        console.warn(`highlight: unknown language "${lang}" in ${page.outputPath}`);
        return all;
      }
      const code = decodeCode(body, page.outputPath);
      const out = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      return `<pre><code class="hljs ${cls}">${out}</code></pre>`;
    });
  }
});

// Dates: `{{ date |> humanDate("long") }}` -> "10 December 2026" (en-GB, UTC).
const humanDateFormats = new Map<string, Intl.DateTimeFormat>();
site.filter("humanDate", (d: unknown, style: "full" | "long" | "medium" | "short" = "long") => {
  const date = new Date(d as string);
  if (isNaN(date.getTime())) throw new Error(`humanDate: invalid date ${d}`);
  let fmt = humanDateFormats.get(style);
  if (!fmt) humanDateFormats.set(style, fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: style, timeZone: "UTC" }));
  return fmt.format(date);
});

// HTML escape for text and double-quoted attributes: `{{ x |> esc }}`.
// Unlike Vento's `escape`, leaves `'` alone — `&apos;` is valid HTML5 but some
// link-preview scrapers show it raw (OG/Twitter descriptions).
const escMap: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
site.filter("esc", (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => escMap[c]));

// Static assets, copied as-is.
site.copy("styles");
site.copy("fonts");
site.ignore("fonts/README.md");
site.copy("media");
site.copy("favicon.ico");
site.copy("apple-touch-icon.png");
site.copy("og-default.png");
site.copy("robots.txt");

// Dev server (`deno task dev`) only: serve `<path>.html` for extensionless `<path>`, like
// clean-URL static hosts. Without this, `/archive` hits the `archive/` directory of
// month redirect stubs and Lume's server 301s it to `/archive/` (a 404).
// Same for `/post/<id>` (stub file vs `post/<id>/` directory).
// Also `<path>/` -> `<path>.html` when no `<path>/index.html` exists: browsers (Safari
// especially) cache the old 301 `/archive` -> `/archive/`, which would otherwise 404.
site.options.server.middlewares.push(async (req, next) => {
  const url = new URL(req.url);
  const path = decodeURIComponent(url.pathname).replace(/(.)\/$/, "$1");
  if ((req.method === "GET" || req.method === "HEAD") &&
    path !== "/" && !/\.[a-z0-9]+$/i.test(path)) {
    const isFile = async (f: string) => { try { return (await Deno.stat(site.dest(f))).isFile; } catch { return false; } };
    if (url.pathname.endsWith("/") && await isFile(`${path}/index.html`)) return next(req);
    if (await isFile(`${path}.html`)) {
      url.pathname = `${path}.html`;
      return next(new Request(url, req));
    }
  }
  return next(req);
});

export default site;
