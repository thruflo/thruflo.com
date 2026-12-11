#!/usr/bin/env -S deno run -A
/**
 * fetch-legacy-media.ts — T1.2 (PLAN.md §7, D9).
 *
 * Downloads every legacy image referenced by the Tumblr archive into
 * `src/media/legacy/<post-id>/<file>` and writes `scripts/media-map.json`:
 *
 *   { "<old URL exactly as it appears in a body>": "/media/legacy/<id>/<file>" | "LOST" }
 *
 * Inputs (read-only):
 *   legacy/research/legacy-media.json   every media ref, with post id
 *   legacy/tumblr-api/*.xml              raw bodies (used only to pair an
 *                                        <img src> with its data-orig-src and
 *                                        with a wrapping <a href> to an image)
 *
 * Per image the candidates are tried in order: data-orig-src (full-size
 * original), src, then the Wayback raw capture (`/web/2id_/<url>`) of each.
 * A wrapping `<a href="…jpg">` is fetched the same way; if dead it maps to
 * the local copy of the image it wraps.
 *
 * Re-runnable: files already on disk (and valid images) are not refetched.
 * Polite: sequential, generic User-Agent, retries with backoff.
 *
 * Usage: deno run -A scripts/fetch-legacy-media.ts
 */

const ROOT = new URL("..", import.meta.url).pathname;
const MEDIA_JSON = `${ROOT}legacy/research/legacy-media.json`;
const XML_DIR = `${ROOT}legacy/tumblr-api`;
const OUT_DIR = `${ROOT}src/media/legacy`;
const MAP_PATH = `${ROOT}scripts/media-map.json`;
const PUBLIC_PREFIX = "/media/legacy";

const USER_AGENT = "Mozilla/5.0 (compatible; static-site-archiver/1.0)";
const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3;
const PAUSE_MS = 300; // between requests

type MediaRef = {
  post_id: string;
  tag: string;
  attr: string;
  url: string;
  host: string;
  status: string;
};

type Unit = {
  postId: string;
  /** URLs to try directly, in preference order. */
  candidates: string[];
  /** Every URL variant that should map to this unit's file. */
  keys: Set<string>;
  /** Fallback unit whose file this one maps to if all fetches fail. */
  fallback?: Unit;
  result?: string; // public path or "LOST"
  via?: "cache" | "direct" | "wayback" | "fallback" | "lost";
};

// ---------------------------------------------------------------- helpers

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Undo one level of XML/HTML entity escaping (enough for attribute values). */
function unescapeOnce(s: string): string {
  return s
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function htmlEscapeAmp(s: string): string {
  return s.replaceAll("&", "&amp;");
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp)$/i;

function sniff(bytes: Uint8Array): string | null {
  const b = bytes;
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return "gif";
  if (
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) return "webp";
  return null;
}

/** Deterministic, filesystem- and URL-safe basename for a source URL. */
function fileNameFor(url: string): string {
  const abs = url.startsWith("//") ? `https:${url}` : url;
  let last = new URL(abs).pathname.split("/").pop() || "image";
  try {
    last = decodeURIComponent(last.replaceAll("+", " "));
  } catch { /* keep raw */ }
  let name = last
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/-?\.-?/g, ".")
    .replace(/^[-.]+|-+$/g, "");
  if (!name) name = "image";
  return name;
}

async function exists(path: string): Promise<boolean> {
  try {
    const st = await Deno.stat(path);
    return st.isFile && st.size > 0;
  } catch {
    return false;
  }
}

async function isValidImageFile(path: string): Promise<boolean> {
  if (!(await exists(path))) return false;
  const f = await Deno.open(path);
  try {
    const buf = new Uint8Array(16);
    const n = await f.read(buf);
    return n !== null && sniff(buf.subarray(0, n)) !== null;
  } finally {
    f.close();
  }
}

let lastRequest = 0;

/**
 * GET an image. Returns bytes if the response is a real image, else null.
 * Retries network errors, 429 and 5xx with exponential backoff.
 */
async function fetchImage(url: string): Promise<Uint8Array | null> {
  const abs = url.startsWith("//") ? `https:${url}` : url;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const wait = lastRequest + PAUSE_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    try {
      const res = await fetch(abs, {
        headers: {
          "User-Agent": USER_AGENT,
          // Tumblr CDN returns an HTML wrapper page for browser-style Accept.
          "Accept": "image/*",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 429 || res.status >= 500) {
        await res.body?.cancel();
        console.log(`    ${res.status} (attempt ${attempt}) ${abs}`);
        if (attempt < MAX_ATTEMPTS) await sleep(1000 * 2 ** attempt);
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel();
        console.log(`    ${res.status} ${abs}`);
        return null;
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      const ctype = res.headers.get("content-type") ?? "";
      const kind = sniff(bytes);
      if (!kind) {
        console.log(`    not an image (content-type "${ctype}", ${bytes.length} B) ${abs}`);
        return null;
      }
      if (ctype && !/^image\/|^application\/octet-stream|^binary\//i.test(ctype)) {
        console.log(`    note: magic=${kind} but content-type "${ctype}" ${abs}`);
      }
      return bytes;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`    error (attempt ${attempt}) ${abs}: ${msg.split("\n")[0]}`);
      // DNS failures will not fix themselves; don't hammer.
      if (/dns|lookup|name or service|nodename/i.test(msg)) return null;
      if (attempt < MAX_ATTEMPTS) await sleep(1000 * 2 ** attempt);
    }
  }
  return null;
}

/**
 * Wayback raw-capture URLs to try for `url`, best first. Uses the CDX API to
 * find captures that were HTTP 200 with an image mimetype (newest first):
 * the bare `/web/2id_/` shortcut resolves to the closest capture, which may
 * be a recorded 404/520 error page. Falls back to that shortcut.
 */
async function waybackUrls(url: string): Promise<string[]> {
  const abs = url.startsWith("//") ? `http:${url}` : url;
  const out: string[] = [];
  const cdx = "https://web.archive.org/cdx/search/cdx?output=json" +
    "&fl=timestamp,original&filter=statuscode:200&filter=mimetype:image/.*" +
    `&url=${encodeURIComponent(abs)}`;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const wait = lastRequest + PAUSE_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    try {
      const res = await fetch(cdx, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 429 || res.status >= 500) {
        await res.body?.cancel();
        if (attempt < MAX_ATTEMPTS) await sleep(1000 * 2 ** attempt);
        continue;
      }
      const text = res.ok ? (await res.text()).trim() : "";
      if (!res.ok) await res.body?.cancel();
      const rows: string[][] = text ? JSON.parse(text) : [];
      for (const [ts, original] of rows.slice(1).reverse().slice(0, 3)) {
        out.push(`https://web.archive.org/web/${ts}id_/${original}`);
      }
      console.log(`    CDX: ${Math.max(rows.length - 1, 0)} image capture(s) for ${abs}`);
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`    CDX error (attempt ${attempt}): ${msg.split("\n")[0]}`);
      if (attempt < MAX_ATTEMPTS) await sleep(1000 * 2 ** attempt);
    }
  }
  out.push(`https://web.archive.org/web/2id_/${abs}`);
  return out;
}

// ---------------------------------------------------------------- planning

const refs: MediaRef[] = JSON.parse(await Deno.readTextFile(MEDIA_JSON));
const imageRefs = refs.filter((r) =>
  (r.tag === "img" || r.tag === "figure") &&
  (r.attr === "src" || r.attr === "data-orig-src")
);
const postOf = new Map<string, string>();
for (const r of imageRefs) postOf.set(r.url, r.post_id);

// Raw bodies, unescaped once from XML -> the HTML as it appears in a post body.
let html = "";
for await (const e of Deno.readDir(XML_DIR)) {
  if (e.isFile && e.name.endsWith(".xml")) {
    html += unescapeOnce(await Deno.readTextFile(`${XML_DIR}/${e.name}`)) + "\n";
  }
}

const attr = (tag: string, name: string): string | undefined => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? unescapeOnce(m[1]) : undefined;
};

// src -> data-orig-src (from <img> tags)
const origOf = new Map<string, string>();
for (const m of html.matchAll(/<img\b[^>]*>/g)) {
  const src = attr(m[0], "src");
  const orig = attr(m[0], "data-orig-src");
  if (src && orig) origOf.set(src, orig);
}
// <a href="image-file"><img src="…"> pairs
const hrefOf = new Map<string, string>(); // img src -> href
for (const m of html.matchAll(/<a\b[^>]*>\s*(<img\b[^>]*>)/g)) {
  const href = attr(m[0].slice(0, m[0].indexOf(">") + 1), "href");
  const src = attr(m[1], "src");
  if (!href || !src || href === src) continue;
  const path = (() => {
    try {
      return new URL(href).pathname;
    } catch {
      return "";
    }
  })();
  if (IMAGE_EXT.test(path)) hrefOf.set(src, href);
}

const units: Unit[] = [];
const unitByUrl = new Map<string, Unit>();

function addKeys(u: Unit, url: string) {
  u.keys.add(url);
  const esc = htmlEscapeAmp(url);
  if (esc !== url) u.keys.add(esc); // variant as written in body HTML
  unitByUrl.set(url, u);
}

// Image units: one per distinct <img src> (data-orig-src folded in).
for (const r of imageRefs) {
  if (r.attr !== "src") continue; // handled via pairing
  if (unitByUrl.has(r.url)) continue;
  const orig = origOf.get(r.url);
  const u: Unit = {
    postId: r.post_id,
    candidates: orig ? [orig, r.url] : [r.url],
    keys: new Set(),
  };
  addKeys(u, r.url);
  if (orig) addKeys(u, orig);
  units.push(u);
}
// Any data-orig-src not paired with an <img src> (defensive).
for (const r of imageRefs) {
  if (r.attr === "data-orig-src" && !unitByUrl.has(r.url)) {
    const u: Unit = { postId: r.post_id, candidates: [r.url], keys: new Set() };
    addKeys(u, r.url);
    units.push(u);
  }
}
// Href units: full-size image files linked around an <img>.
for (const [src, href] of [...hrefOf].sort()) {
  const inner = unitByUrl.get(src);
  if (!inner || unitByUrl.has(href)) continue;
  const u: Unit = {
    postId: inner.postId,
    candidates: [href],
    keys: new Set(),
    fallback: inner,
  };
  addKeys(u, href);
  units.push(u);
}

// Deterministic file names per candidate, unique within each post dir.
const nameFor = new Map<string, string>(); // `${postId} ${url}` -> file name
{
  const used = new Map<string, Set<string>>();
  for (const u of units) {
    const taken = used.get(u.postId) ?? new Set<string>();
    used.set(u.postId, taken);
    for (const c of u.candidates) {
      let name = fileNameFor(c);
      if (taken.has(name)) {
        const dot = name.lastIndexOf(".");
        const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
        let i = 2;
        while (taken.has(`${stem}-${i}${ext}`)) i++;
        name = `${stem}-${i}${ext}`;
      }
      taken.add(name);
      nameFor.set(`${u.postId} ${c}`, name);
    }
  }
}

// ---------------------------------------------------------------- fetching

async function resolve(u: Unit): Promise<void> {
  const dir = `${OUT_DIR}/${u.postId}`;
  const pub = (name: string) => `${PUBLIC_PREFIX}/${u.postId}/${name}`;

  // Already downloaded (any candidate, in preference order)?
  for (const c of u.candidates) {
    const name = nameFor.get(`${u.postId} ${c}`)!;
    if (await isValidImageFile(`${dir}/${name}`)) {
      u.result = pub(name);
      u.via = "cache";
      return;
    }
  }

  const save = async (cand: string, bytes: Uint8Array, via: "direct" | "wayback") => {
    const name = nameFor.get(`${u.postId} ${cand}`)!;
    await Deno.mkdir(dir, { recursive: true });
    const tmp = `${dir}/.${name}.part`;
    await Deno.writeFile(tmp, bytes);
    await Deno.rename(tmp, `${dir}/${name}`);
    u.result = pub(name);
    u.via = via;
    console.log(`  saved ${u.result} (${bytes.length} B, ${via})`);
  };

  for (const c of u.candidates) {
    console.log(`  try direct: ${c}`);
    const bytes = await fetchImage(c);
    if (bytes) return await save(c, bytes, "direct");
  }
  for (const c of u.candidates) {
    for (const wb of await waybackUrls(c)) {
      console.log(`  try wayback: ${wb}`);
      const bytes = await fetchImage(wb);
      if (bytes) return await save(c, bytes, "wayback");
    }
  }

  if (u.fallback?.result && u.fallback.result !== "LOST") {
    u.result = u.fallback.result;
    u.via = "fallback";
    console.log(`  -> fallback to wrapped image ${u.result}`);
    return;
  }
  u.result = "LOST";
  u.via = "lost";
}

console.log(`${units.length} images to resolve (${imageRefs.length} img/figure refs in legacy-media.json)`);
// Image units first so href fallbacks can see their results.
for (const u of units) {
  console.log(`[${u.postId}] ${u.candidates[0]}`);
  await resolve(u);
}

// ---------------------------------------------------------------- output

const map: Record<string, string> = {};
for (const u of units) for (const k of u.keys) map[k] = u.result!;
const sorted = Object.fromEntries(
  Object.keys(map).sort().map((k) => [k, map[k]]),
);
await Deno.writeTextFile(MAP_PATH, JSON.stringify(sorted, null, 2) + "\n");

const count = (v: Unit["via"]) => units.filter((u) => u.via === v).length;
const lost = units.filter((u) => u.result === "LOST");
console.log("\n=== summary ===");
console.log(`images expected:        ${units.length}`);
console.log(`  already on disk:      ${count("cache")}`);
console.log(`  downloaded (direct):  ${count("direct")}`);
console.log(`  downloaded (wayback): ${count("wayback")}`);
console.log(`  href -> wrapped img:  ${count("fallback")}`);
console.log(`  LOST:                 ${lost.length}`);
for (const u of lost) console.log(`    LOST [${u.postId}] ${u.candidates.join(" | ")}`);
console.log(`map keys:               ${Object.keys(sorted).length} -> ${MAP_PATH.replace(ROOT, "")}`);
