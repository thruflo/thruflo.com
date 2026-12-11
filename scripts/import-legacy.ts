/**
 * import-legacy.ts — Tumblr v1 API XML → src/archive/<id>-<slug>.md + src/_data/redirects.json
 *
 * Run: deno run -A scripts/import-legacy.ts
 *
 * Deterministic and re-runnable: no clocks, no network, stable ordering. Each run deletes the
 * generated `src/archive/<digits>-*.md` files and rewrites them, and rewrites redirects.json.
 * Manual fixes (T1.3) must therefore live in this script (see OVERRIDES), not in the output.
 *
 * Inputs (read-only):
 *   legacy/tumblr-api/read-*.xml           source of truth (never edited)
 *   legacy/research/legacy-manifest.json   per-post title (title_rule already applied), slug check
 *   legacy/research/gists/<id>__<file>     gist contents to inline (post 13978467678)
 *   scripts/media-map.json (optional)      { "<old url>": "/media/legacy/<id>/<file>" | "LOST" }
 *
 * Body = Tumblr's rendered HTML verbatim (PLAN D6) + fix-ups (migration-spec §4):
 *   more-break normalisation, internal link rewrite, `&gt;` quote markers, gists, SlideShare,
 *   YouTube → youtube-nocookie + lazy, media map, `#actions` anchor assertion.
 *
 * markdown-it safety (bodies are rendered by markdown-it with html:true):
 *   markdown-it passes an HTML block through verbatim only if (a) its first line starts with a
 *   block-level tag (CommonMark HTML-block types 1, 2, 6) and (b) for type 6, the block contains no
 *   blank line (a blank line ends it; what follows is re-parsed as Markdown, and 4-space-indented
 *   lines become code blocks). So `toMarkdownSafe()`:
 *     1. splits the body into top-level HTML segments (a small tag-depth scanner);
 *     2. inside every segment removes blank lines outside <pre> (insignificant whitespace in HTML);
 *     3. inside <pre>, turns each whitespace-only line into character references (`&#32;`, `&#10;`)
 *        prefixed to the next line — the DOM text is byte-identical, but no line is blank;
 *     4. trims leading indentation of the segment, and wraps any segment whose first line is not a
 *        type-1/2/6 block start (e.g. bare text or an inline tag) in <div>…</div>;
 *     5. joins segments with exactly one blank line.
 *   Frontmatter sets `templateEngine: [md]` so Vento never sees legacy bodies (code may contain `{{`).
 */

const ROOT = new URL("..", import.meta.url).pathname;
const XML_FILES = ["legacy/tumblr-api/read-0-50.xml", "legacy/tumblr-api/read-50-100.xml"];
const MANIFEST = "legacy/research/legacy-manifest.json";
const GIST_DIR = "legacy/research/gists";
const MEDIA_MAP = "scripts/media-map.json";
const OUT_DIR = "src/archive";
const REDIRECTS = "src/_data/redirects.json";

// PLAN.md §4 redirect rows that are not derivable from the XML.
const OLD_SLUGS: Array<[string, string]> = [
  ["/post/707963070/launching-mint-com", "707963070"],
  ["/post/19444400150/knight-news-challenge-belive-at", "19444400150"],
  ["/post/7115413149/its-called-a-pull-strategy", "7115413149"],
];
const PRE_TUMBLR: Array<[string, string]> = [
  ["/2009/04/29/its-about-actualisation.html", "6415875710"],
  ["/legacy/2009/4/29/its-about-actualisation.html", "6415875710"],
  ["/2009/06/09/tav-describes-pecus.html", "6415771652"],
  ["/legacy/2009/6/9/tav-describes-pecus.html", "6415771652"],
  ["/2009/08/04/the-birth-of-networked-representation.html", "6415706690"],
  ["/legacy/2009/8/4/the-birth-of-networked-representation.html", "6415706690"],
];

const GIST_LANG: Record<string, string> = { py: "python", coffee: "coffeescript" };

// ---------------------------------------------------------------------------------------------
// XML parsing (the v1 API XML is flat and regular: no CDATA, children are text-only elements
// except <conversation><line/></conversation>; values are XML-entity-escaped HTML).

function decodeXml(s: string): string {
  return s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_, e: string) => {
    switch (e) {
      case "lt": return "<";
      case "gt": return ">";
      case "amp": return "&";
      case "quot": return '"';
      case "apos": return "'";
    }
    return String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  });
}

function parseAttrs(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of s.matchAll(/([\w:-]+)="([^"]*)"/g)) out[m[1]] = decodeXml(m[2]);
  return out;
}

interface Line { name: string; label: string; text: string }
interface RawPost {
  attrs: Record<string, string>;
  fields: Record<string, string>;
  tags: string[];
  lines: Line[];
}

function parseXml(xml: string): RawPost[] {
  const posts: RawPost[] = [];
  for (const pm of xml.matchAll(/<post\s([^>]*)>([\s\S]*?)<\/post>/g)) {
    const attrs = parseAttrs(pm[1]);
    // drop the nested <tumblelog …>…</tumblelog> (or self-closing) blocks
    const inner = pm[2].replace(/<tumblelog\b[^>]*\/>|<tumblelog\b[^>]*>[\s\S]*?<\/tumblelog>/g, "");
    const fields: Record<string, string> = {};
    const tags: string[] = [];
    const lines: Line[] = [];
    for (const lm of inner.matchAll(/<line\s([^>]*)>([\s\S]*?)<\/line>/g)) {
      const a = parseAttrs(lm[1]);
      lines.push({ name: a.name ?? "", label: a.label ?? "", text: decodeXml(lm[2]).replace(/\r/g, "").trim() });
    }
    const flat = inner.replace(/<conversation>[\s\S]*?<\/conversation>/g, "");
    for (const em of flat.matchAll(/<([a-z-]+)((?:\s[^>]*)?)>([\s\S]*?)<\/\1>/g)) {
      const [, name, , value] = em;
      if (name === "tag") tags.push(decodeXml(value));
      else if (name === "video-player") continue; // size variants of video-source; ignored
      else if (name in fields) throw new Error(`post ${attrs.id}: duplicate <${name}>`);
      else fields[name] = decodeXml(value);
    }
    posts.push({ attrs, fields, tags, lines });
  }
  return posts;
}

// ---------------------------------------------------------------------------------------------
// Helpers

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => escHtml(s).replace(/"/g, "&quot;");
const decodeAttr = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const q = (s: string) => JSON.stringify(s); // JSON strings are valid YAML double-quoted scalars

function getAttr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : undefined;
}
function setAttr(tag: string, name: string, value: string): string {
  if (getAttr(tag, name) !== undefined) {
    return tag.replace(new RegExp(`(\\s${name}=)"[^"]*"`), `$1"${value}"`);
  }
  return tag.replace(/\s*(\/?)>$/, ` ${name}="${value}"$1>`);
}
const dropDataOrig = (tag: string) => tag.replace(/\sdata-orig-[a-z-]+="[^"]*"/g, "");
const ensureAlt = (tag: string) => (getAttr(tag, "alt") === undefined ? setAttr(tag, "alt", "") : tag);

const warnings: string[] = [];
const notes: Map<string, string[]> = new Map();
function note(id: string, msg: string) {
  if (!notes.has(id)) notes.set(id, []);
  notes.get(id)!.push(msg);
}

// ---------------------------------------------------------------------------------------------
// Fix-ups

interface Ctx {
  id: string;
  canonical: Map<string, string>; // id → /post/<id>/<slug>
  preTumblr: Map<string, string>; // path → id
  media: Record<string, string> | null;
}

/** §4.1 more-break → `<!-- more -->` on its own line (blank lines around). */
function fixMore(html: string, ctx: Ctx): string {
  let n = 0;
  const out = html.replace(/(?:<p>\s*)?<!--\s*more\s*-->(?:\s*<\/p>)?/g, () => {
    n++;
    return "\n\n<!-- more -->\n\n";
  });
  if (n > 1) note(ctx.id, `${n} more-breaks`);
  return out;
}

/** §4.2 internal links → root-relative canonical. */
function fixInternalLinks(html: string, ctx: Ctx): string {
  return html.replace(/(<a\b[^>]*?\shref=")([^"]*)(")/g, (all, pre: string, href: string, post: string) => {
    const m = href.match(
      /^(?:https?:\/\/(?:www\.)?(?:thruflo\.com|thruflo\.tumblr\.com|cl\.o\.se))?\/post\/(\d+)(?:\/[^"#?]*)?(?:\?[^#]*)?(#.*)?$/,
    );
    if (m) {
      const target = ctx.canonical.get(m[1]);
      if (!target) {
        warnings.push(`${ctx.id}: internal link to unknown post ${href}`);
        return all;
      }
      const frag = m[2] && !m[2].startsWith("#comment-") ? m[2] : "";
      return pre + target + frag + post;
    }
    const p = href.match(/^https?:\/\/(?:www\.)?thruflo\.com(\/[^"#?]*\.html)$/);
    if (p && ctx.preTumblr.has(p[1])) return pre + ctx.canonical.get(ctx.preTumblr.get(p[1])!)! + post;
    if (/^https?:\/\/(?:www\.)?(?:thruflo\.com|thruflo\.tumblr\.com|cl\.o\.se)(\/|$)/.test(href)) {
      note(ctx.id, `unresolved same-site link left as-is: ${href}`);
    }
    return all;
  });
}

/** §4.6 literal `&gt;` quote markers (Markdown blockquote that Tumblr failed to render). */
function fixGtQuotes(html: string, ctx: Ctx): string {
  return html.replace(/<p>&gt;\s*([\s\S]*?)<\/p>/g, (_, inner: string) => {
    note(ctx.id, "literal `&gt;` paragraph converted to <blockquote>");
    return `<blockquote><p>${inner}</p></blockquote>`;
  });
}

/** §4.5 gist <script> → static <pre><code> + link. */
async function fixGists(html: string, ctx: Ctx): Promise<string> {
  const re = /<script\s+src="https?:\/\/gist\.github\.com\/(\d+)\.js"\s*><\/script>/g;
  const ids = [...html.matchAll(re)].map((m) => m[1]);
  if (!ids.length) return html;
  const files = [...Deno.readDirSync(`${ROOT}${GIST_DIR}`)].map((e) => e.name).sort();
  const code = new Map<string, { file: string; lang: string; text: string }>();
  for (const gid of ids) {
    const f = files.find((n) => n.startsWith(`${gid}__`));
    if (!f) throw new Error(`${ctx.id}: gist ${gid} not found in ${GIST_DIR}`);
    const file = f.slice(gid.length + 2);
    const ext = file.split(".").pop()!;
    const text = (await Deno.readTextFile(`${ROOT}${GIST_DIR}/${f}`)).replace(/\r\n?/g, "\n").replace(/\n+$/, "");
    code.set(gid, { file, lang: GIST_LANG[ext] ?? ext, text });
  }
  note(ctx.id, `inlined ${ids.length} gists (${ids.join(", ")})`);
  return html.replace(re, (_, gid: string) => {
    const g = code.get(gid)!;
    const url = `https://gist.github.com/thruflo/${gid}`;
    return `\n\n<pre><code class="language-${g.lang}">${escHtml(g.text)}</code></pre>\n\n` +
      `<p class="gist-link"><a href="${url}">View gist: ${escHtml(g.file)}</a></p>\n\n`;
  });
}

/** Dead SlideShare Flash <object> → `<p class="note">` with a link (D9). */
function slideshareNote(objectHtml: string, context: string, ctx: Ctx): string {
  const st = decodeAttr(objectHtml).match(/stripped_title=([\w-]+)/);
  if (!st) throw new Error(`${ctx.id}: SlideShare object without stripped_title`);
  const link = context.match(new RegExp(`https?://(?:www\\.)?slideshare\\.net/([\\w-]+)/${st[1]}\\b`));
  if (!link) throw new Error(`${ctx.id}: no slideshare.net link for ${st[1]}`);
  const url = `https://www.slideshare.net/${link[1]}/${st[1]}`;
  note(ctx.id, `dead SlideShare Flash embed replaced with link note → ${url}`);
  return `<p class="note">This post embedded a SlideShare presentation using a Flash player that no longer works. ` +
    `<a href="${url}">View the presentation on SlideShare</a>.</p>`;
}

function fixSlideshare(html: string, ctx: Ctx, context: string): string {
  return html.replace(
    /(?:<p>\s*)?<object\b[\s\S]*?<\/object>(?:\s*<\/p>)?/g,
    (obj: string) => /slidesharecdn\.com/.test(obj) ? "\n\n" + slideshareNote(obj, context, ctx) + "\n\n" : obj,
  );
}

/** §4.4 YouTube → https youtube-nocookie, loading=lazy, title, no frameborder, wrapped in <div class="video">. */
function fixYouTube(html: string, ctx: Ctx): string {
  return html.replace(/(?:<p>\s*)?(<iframe\b[^>]*>)\s*<\/iframe>(?:\s*<\/p>)?/g, (all, open: string) => {
    const src = getAttr(open, "src");
    const m = src?.match(/^(?:https?:)?\/\/(?:www\.)?youtube\.com\/embed\/([\w-]+)(.*)$/);
    if (!m) {
      warnings.push(`${ctx.id}: unexpected iframe ${src}`);
      return all;
    }
    let tag = setAttr(open, "src", `https://www.youtube-nocookie.com/embed/${m[1]}${m[2]}`);
    tag = setAttr(tag, "loading", "lazy");
    // a11y: iframes need an accessible name (YouTube's own default); frameborder is obsolete (CSS sets border: 0).
    if (getAttr(tag, "title") === undefined) tag = setAttr(tag, "title", "YouTube video player");
    tag = tag.replace(/\sframeborder="[^"]*"/, "");
    note(ctx.id, `YouTube ${m[1]} → youtube-nocookie, lazy`);
    return `\n\n<div class="video">${tag}</iframe></div>\n\n`;
  });
}

/** Media map: <img src>/data-orig-src and <a href> → local paths; LOST → placeholder. */
function fixMedia(html: string, ctx: Ctx): string {
  const map = ctx.media;
  if (!map) return html;
  const look = (u: string | undefined) => (u === undefined ? undefined : map[u] ?? map[decodeAttr(u)]);
  const LOST_MARK = "\u0000LOST\u0000";

  // 1. figures: data-orig-src on <figure> applies to the next <img>; drop data-orig-* attrs.
  let pendingOrig: string | undefined;
  html = html.replace(/<(figure|img)\b[^>]*>/g, (tag: string, name: string) => {
    if (name === "figure") {
      const o = getAttr(tag, "data-orig-src");
      if (o !== undefined) pendingOrig = o;
      return dropDataOrig(tag);
    }
    const candidates = [getAttr(tag, "data-orig-src"), pendingOrig, getAttr(tag, "src")];
    pendingOrig = undefined;
    const src = getAttr(tag, "src");
    const local = candidates.map(look).find((v) => v && v !== "LOST");
    // PLAN §6 a11y: images with no alt attribute get alt="" (existing alt text kept verbatim).
    if (local) return ensureAlt(dropDataOrig(setAttr(tag, "src", local)));
    if (look(src) === "LOST") {
      const alt = decodeAttr(getAttr(tag, "alt") ?? "");
      note(ctx.id, `LOST image ${src}${alt ? ` (alt "${alt}")` : ""} → placeholder`);
      return `${LOST_MARK}${escAttr(alt)}${LOST_MARK}`;
    }
    warnings.push(`${ctx.id}: image not in media map: ${src}`);
    return tag;
  });

  // 2. <a href> to media (full-size links): local → rewrite; LOST → point at the wrapped
  //    image's local copy if there is one, else unwrap.
  html = html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (all, attrs: string, inner: string) => {
    const href = getAttr(`<a${attrs}>`, "href");
    const v = look(href);
    if (!v) return all;
    if (v !== "LOST") return `<a${attrs.replace(/\shref="[^"]*"/, ` href="${v}"`)}>${inner}</a>`;
    const img = inner.match(/<img\b[^>]*\ssrc="(\/media\/[^"]*)"/);
    if (img) {
      note(ctx.id, `dead full-size link ${href} → local image copy ${img[1]}`);
      return `<a${attrs.replace(/\shref="[^"]*"/, ` href="${img[1]}"`)}>${inner}</a>`;
    }
    note(ctx.id, `dead media link ${href} unwrapped`);
    return inner;
  });

  // 3. LOST placeholders: a <p> holding only the (optionally linked) image becomes a figure;
  //    anything else gets an inline span (a <figure> is not allowed inside <p>).
  const placeholder = (alt: string, href?: string) => {
    const label = alt || (href ? escHtml(decodeAttr(href)) : "");
    const cap = href ? `Image lost: <a href="${href}">${label}</a>` : alt ? `Image lost: ${alt}` : "Image lost";
    return cap;
  };
  const L = LOST_MARK.replace(/\u0000/g, "\\u0000");
  html = html.replace(
    new RegExp(`<p>\\s*(?:<a\\b[^>]*\\shref="([^"]*)"[^>]*>\\s*)?${L}([^\\u0000]*)${L}\\s*(?:</a>\\s*)?</p>`, "g"),
    (_, href: string | undefined, alt: string) =>
      `<figure class="lost"><figcaption>${placeholder(alt, href)}</figcaption></figure>`,
  );
  html = html.replace(new RegExp(`(?:<a\\b[^>]*\\shref="([^"]*)"[^>]*>\\s*)?${L}([^\\u0000]*)${L}(\\s*</a>)?`, "g"),
    (_, href: string | undefined, alt: string, close: string | undefined) => {
      note(ctx.id, "LOST image inline (not alone in a <p>) → <span class=\"lost\">; check layout");
      const inner = `<span class="lost">${placeholder(alt, href)}</span>`;
      return href && !close ? inner : inner; // when linked, the link is moved into the caption
    });
  return html;
}

// ---------------------------------------------------------------------------------------------
// OVERRIDES — per-post manual fix-ups (T1.3, migration-spec §8). Run after the generic fix-ups,
// on HTML (before toMarkdownSafe). Each edit asserts its exact match count, so a change in the
// source or in an earlier fix-up fails the import loudly instead of silently skipping the fix.
// Resolutions and author questions: scripts/t1.3-resolutions.md.

function edit(html: string, ctx: Ctx, re: RegExp, to: string | ((...m: string[]) => string), expect: number, why: string): string {
  const n = [...html.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))].length;
  if (n !== expect) throw new Error(`${ctx.id}: override "${why}" matched ${n}×, expected ${expect}`);
  note(ctx.id, `T1.3: ${why}${expect > 1 ? ` (×${expect})` : ""}`);
  // deno-lint-ignore no-explicit-any
  return html.replace(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"), to as any);
}

const OVERRIDES: Record<string, (html: string, ctx: Ctx) => string> = {
  // Nested <figure> inside <figure><a>: drop the inner Tumblr wrapper, link only the image and
  // move the <figcaption> out of the <a> so it is a direct child of the figure.
  "56330542825": (h, ctx) =>
    edit(
      h,
      ctx,
      /<figure><a href="([^"]*)">\s*<figure class="tmblr-full">(<img [^>]*>)<\/figure>(<figcaption>[\s\S]*?<\/figcaption>)<\/a>\s*<\/figure>/,
      (_, href, img, cap) => `<figure><a href="${href}">${img}</a>${cap}</figure>`,
      3,
      "un-nested <figure> inside <figure><a>",
    ),
  // <figure> inside <a> inside <p>: turn inside out → <figure><a><img></a></figure>.
  "10442291777": (h, ctx) =>
    edit(
      h,
      ctx,
      /<p><a href="([^"]*)">\s*<figure class="tmblr-full">(<img [^>]*>)<\/figure><\/a><\/p>/,
      (_, href, img) => `<figure class="tmblr-full"><a href="${href}">${img}</a></figure>`,
      1,
      "<p><a><figure> → <figure><a>",
    ),
  // Lost pull.jpg had no alt text, so the placeholder caption showed the raw Amazon URL as its
  // label. Keep the link; label it by host instead (no new descriptive copy).
  "7115413149": (h, ctx) =>
    edit(
      h,
      ctx,
      /<figcaption>Image lost: <a href="(http:\/\/www\.amazon\.com\/Power-Pull-Smartly-Things-Motion\/dp\/0465019358)">http:\/\/www\.amazon\.com\/[^<]*<\/a><\/figcaption>/,
      (_, href) => `<figcaption>Image lost (it linked to <a href="${href}">amazon.com</a>)</figcaption>`,
      1,
      "lost pull.jpg caption labelled by host, not raw URL",
    ),
  // Link to the pre-Tumblr Squarespace post (thruflo.com/wrong-problems/…): on this domain it would
  // be a self-inflicted 404, and Wayback has no capture of the page. Unlink; keep the word.
  "921673055": (h, ctx) =>
    edit(
      h,
      ctx,
      /<a href="http:\/\/thruflo\.com\/wrong-problems\/2009\/10\/25\/espra-trustmap\.html">(vapourware)<\/a>/,
      (_, text) => text,
      1,
      "dead /wrong-problems/ link unlinked (text kept)",
    ),
  // Reblog was truncated by Tumblr ("Twitter is a…"). Keep the excerpt verbatim; add a note
  // pointing at the Wayback capture of the full source entry (verified 200, 2016-11-06).
  "19444400150": (h, ctx) =>
    edit(
      h,
      ctx,
      /(<p>Twitter is a&hellip;<\/p><\/blockquote>)/,
      (_, bq) =>
        `${bq}\n\n<p class="note">The reblogged entry above was cut short in the original post. ` +
        `<a href="https://web.archive.org/web/20161106205019/http://newschallenge1.tumblr.com/post/19403476217/beliveat">` +
        `Read the full entry on the Internet Archive</a>.</p>`,
      1,
      "truncated reblog: note + Wayback link to full entry",
    ),
};

// ---------------------------------------------------------------------------------------------
// markdown-it safety (see header)

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const BLOCK6 = new Set(
  ("address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt " +
    "fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link " +
    "main menu menuitem nav noframes ol optgroup option p param search section source summary table tbody td tfoot th " +
    "thead title tr track ul").split(" "),
);
const TOKEN =
  /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)(?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;

function splitTopLevel(html: string): string[] {
  const segs: string[] = [];
  const stack: string[] = [];
  let start = 0, last = 0;
  TOKEN.lastIndex = 0;
  for (let m; (m = TOKEN.exec(html));) {
    const between = html.slice(last, m.index);
    if (stack.length === 0 && between.includes("\n") && /^\s*$/.test(between)) {
      segs.push(html.slice(start, last));
      start = m.index;
    }
    const tok = m[0];
    const name = m[1]?.toLowerCase();
    if (name && !tok.startsWith("<!--")) {
      if (tok.startsWith("</")) {
        const i = stack.lastIndexOf(name);
        if (i >= 0) stack.length = i;
      } else if (!VOID.has(name) && !tok.endsWith("/>")) {
        if (name === "p" && stack[stack.length - 1] === "p") stack.pop();
        stack.push(name);
      }
    }
    last = m.index + tok.length;
  }
  segs.push(html.slice(start));
  return segs.map((s) => s.trim()).filter((s) => s.length);
}

const encWs = (s: string) => s.replace(/ /g, "&#32;").replace(/\t/g, "&#9;");

function noBlankLines(seg: string): string {
  const parts = seg.split(/(<pre\b[\s\S]*?<\/pre>)/);
  return parts.map((p, i) => {
    if (i % 2 === 0) return p.replace(/\n[ \t]*(?:\n[ \t]*)+\n/g, "\n").replace(/\n[ \t]*\n/g, "\n");
    const lines = p.split("\n");
    const out = [lines[0]];
    let carry = "";
    for (let j = 1; j < lines.length; j++) {
      if (j < lines.length - 1 && /^[ \t]*$/.test(lines[j])) carry += encWs(lines[j]) + "&#10;";
      else {
        out.push(carry + lines[j]);
        carry = "";
      }
    }
    return out.join("\n");
  }).join("");
}

function isBlockStart(seg: string): boolean {
  if (/^<(pre|script|style|textarea)(\s|>|$)/i.test(seg)) return true; // type 1
  if (seg.startsWith("<!--")) return true; // type 2
  const m = seg.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)(\s|\/?>|$)/);
  return !!m && BLOCK6.has(m[1].toLowerCase()); // type 6
}

function toMarkdownSafe(html: string, ctx: Ctx): string {
  html = html.replace(/\r\n?/g, "\n");
  return splitTopLevel(html).map((seg) => {
    seg = noBlankLines(seg);
    if (!isBlockStart(seg)) {
      note(ctx.id, `top-level segment not starting with a block tag wrapped in <div>: ${q(seg.slice(0, 60))}`);
      seg = `<div>\n${seg}\n</div>`;
    }
    return seg;
  }).join("\n\n");
}

// ---------------------------------------------------------------------------------------------
// Per-type body + frontmatter

interface Out { id: string; slug: string; date: string; fm: string[]; body: string }

async function buildPost(p: RawPost, man: Record<string, any>, ctx: Ctx): Promise<Out> {
  const a = p.attrs, f = p.fields;
  const id = a.id, slug = a.slug;
  const type = a.type.toLowerCase();
  const dm = a["date-gmt"].match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) GMT$/);
  if (!dm) throw new Error(`${id}: bad date-gmt ${a["date-gmt"]}`);
  const date = `${dm[1]}T${dm[2]}Z`;
  if (Date.parse(date) / 1000 !== Number(a["unix-timestamp"])) throw new Error(`${id}: date/unix mismatch`);
  if (man.slug !== slug) throw new Error(`${id}: slug mismatch vs manifest`);

  const fm: string[] = [];
  const extra: string[] = [];
  let body = "";
  switch (type) {
    case "regular":
      body = f["regular-body"] ?? "";
      break;
    case "link":
      body = f["link-description"] ?? "";
      extra.push(`link_url: ${q(f["link-url"])}`);
      break;
    case "quote": {
      const qt = f["quote-text"].trim();
      const src = (f["quote-source"] ?? "").trim();
      body = `<blockquote>\n${/^<p[\s>]/.test(qt) ? qt : `<p>${qt}</p>`}\n</blockquote>`;
      if (src) {
        body += /^<p[\s>]/.test(src) ? `\n\n<div class="quote-source">\n${src}\n</div>` : `\n\n<p class="quote-source">${src}</p>`;
        extra.push(`quote_source: ${q(src)}`);
      }
      break;
    }
    case "conversation":
      // Rendered by the layout as dl.chat (orchestrator decision); body stays empty.
      extra.push("conversation:");
      for (const l of p.lines) extra.push(`  - label: ${q(l.label)}`, `    name: ${q(l.name)}`, `    phrase: ${q(l.text)}`);
      break;
    case "video": {
      const caption = f["video-caption"] ?? "";
      const note_ = slideshareNote(f["video-source"], caption, ctx);
      const url = note_.match(/href="([^"]+)"/)![1];
      extra.push("video:", `  provider: "slideshare"`, `  url: ${q(url)}`, `  playable: false`);
      body = `${note_}\n\n${caption}`;
      break;
    }
    default:
      throw new Error(`${id}: unknown type ${type}`);
  }

  // fix-ups, in migration-spec §4 order (media after link rewrite so <a href> maps apply)
  body = fixMore(body, ctx);
  body = fixInternalLinks(body, ctx);
  body = fixMedia(body, ctx);
  body = fixYouTube(body, ctx);
  body = await fixGists(body, ctx);
  body = fixSlideshare(body, ctx, body);
  body = fixGtQuotes(body, ctx);
  if (OVERRIDES[id]) body = OVERRIDES[id](body, ctx);
  if (/href="#actions"/.test(body) && !/\sid="actions"/.test(body)) throw new Error(`${id}: #actions target missing`);
  if (/<script\b/i.test(body)) throw new Error(`${id}: <script> left in body`);
  body = toMarkdownSafe(body, ctx);

  const legacy = [
    "legacy:",
    `  id: ${q(id)}`,
    `  type: ${q(type)}`,
    `  slug: ${q(slug)}`,
    `  format: ${q(a.format)}`,
    `  title_derived: ${man.title_derived ? "true" : "false"}`,
  ];
  if (a["reblogged-from-url"]) legacy.push(`  via: ${q(a["reblogged-from-url"])}`);

  fm.push(
    `title: ${q(man.title)}`,
    `date: ${date}`,
    `url: /post/${id}/${slug}`,
    `layout: layouts/legacy-post.vto`,
    `templateEngine: [md]`,
    ...legacy,
    `tags: [${p.tags.map(q).join(", ")}]`,
    ...extra,
  );
  return { id, slug, date, fm, body };
}

// ---------------------------------------------------------------------------------------------

async function main() {
  const posts: RawPost[] = [];
  for (const f of XML_FILES) posts.push(...parseXml(await Deno.readTextFile(`${ROOT}${f}`)));
  const manifest: Record<string, any>[] = JSON.parse(await Deno.readTextFile(`${ROOT}${MANIFEST}`));
  const byId = new Map(manifest.map((m) => [String(m.id), m]));
  const ids = posts.map((p) => p.attrs.id);
  if (new Set(ids).size !== ids.length) throw new Error("duplicate post ids in XML");
  if (ids.length !== manifest.length || ids.some((i) => !byId.has(i))) {
    throw new Error(`XML ids (${ids.length}) != manifest ids (${manifest.length})`);
  }
  for (const k of Object.keys(OVERRIDES)) if (!byId.has(k)) throw new Error(`OVERRIDES: unknown post id ${k}`);

  let media: Record<string, string> | null = null;
  try {
    media = JSON.parse(await Deno.readTextFile(`${ROOT}${MEDIA_MAP}`));
  } catch (e) {
    if (!(e instanceof Deno.errors.NotFound)) throw e;
    console.warn(`WARNING: ${MEDIA_MAP} not found; image URLs left unchanged (re-run after fetch-legacy-media).`);
  }

  const canonical = new Map(posts.map((p) => [p.attrs.id, `/post/${p.attrs.id}/${p.attrs.slug}`]));
  const preTumblr = new Map(PRE_TUMBLR);

  // sort by unix timestamp (ids are not chronological), id as tiebreak
  posts.sort((x, y) => Number(x.attrs["unix-timestamp"]) - Number(y.attrs["unix-timestamp"]) || x.attrs.id.localeCompare(y.attrs.id));

  const outs: Out[] = [];
  for (const p of posts) {
    outs.push(await buildPost(p, byId.get(p.attrs.id)!, { id: p.attrs.id, canonical, preTumblr, media }));
  }

  // write posts
  const outDir = `${ROOT}${OUT_DIR}`;
  await Deno.mkdir(outDir, { recursive: true });
  for (const e of Deno.readDirSync(outDir)) {
    if (e.isFile && /^\d+-.*\.md$/.test(e.name)) await Deno.remove(`${outDir}/${e.name}`);
  }
  for (const o of outs) {
    const text = `---\n${o.fm.join("\n")}\n---\n\n${o.body}${o.body ? "\n" : ""}`;
    await Deno.writeTextFile(`${outDir}/${o.id}-${o.slug}.md`, text);
  }

  // redirects (PLAN §4); /tagged/* and /page/* splats are adapter-only
  type R = { from: string; to: string; status: 301 };
  const r: R[] = [];
  const add = (from: string, to: string) => r.push({ from, to, status: 301 });
  for (const o of outs) add(`/post/${o.id}`, canonical.get(o.id)!);
  for (const o of outs) add(`${canonical.get(o.id)}/amp`, canonical.get(o.id)!);
  for (const [from, id] of OLD_SLUGS) add(from, canonical.get(id)!);
  for (const [from, id] of PRE_TUMBLR) add(from, canonical.get(id)!);
  const months = [...new Set(outs.map((o) => o.date.slice(0, 7)))].sort();
  // Tumblr's /archive/<y>/<m> used the blog timezone (Europe/Dublin); assert it gives the same months.
  const localMonths = [...new Set(posts.map((p) => {
    const d = new Date(Number(p.attrs["unix-timestamp"]) * 1000);
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Dublin", year: "numeric", month: "2-digit" }).format(d);
  }))].sort();
  if (months.join() !== localMonths.join()) warnings.push(`archive months differ GMT vs Europe/Dublin: ${months} / ${localMonths}`);
  for (const ym of months) {
    const [y, m] = ym.split("-");
    add(`/archive/${y}/${Number(m)}`, `/archive#y${y}-${m}`);
  }
  if (new Set(r.map((x) => x.from)).size !== r.length) throw new Error("duplicate redirect sources");
  await Deno.mkdir(`${ROOT}src/_data`, { recursive: true });
  await Deno.writeTextFile(`${ROOT}${REDIRECTS}`, JSON.stringify(r, null, 2) + "\n");

  for (const w of warnings) console.warn(`WARNING: ${w}`);
  console.log(`import-legacy: ${outs.length} posts → ${OUT_DIR}/, ${r.length} redirects (${months.length} archive months) → ${REDIRECTS}`);
  console.log(`media map: ${media ? `${Object.keys(media).length} entries` : "absent"}; notes for ${notes.size} posts`);
  if (Deno.args.includes("--notes")) {
    for (const [id, ns] of [...notes].sort((a, b) => a[0].localeCompare(b[0]))) {
      for (const n of [...new Set(ns)]) console.log(`  ${id}: ${n}`);
    }
  }
}

await main();
