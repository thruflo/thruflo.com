// URL contract / feed / link checker (PLAN.md §4, §5, T5.1).
//
//   deno task check                         phase A (static, _site/) + phase B (local Caddy preview)
//   deno task check --base https://thruflo.com   phase B only, against a live origin
//   --verbose                               also print pass/fail counts per category
//
// Expectations are derived from the contract (legacy manifest + the fixed
// lists in §4), not from whatever the build happens to emit; redirects.json
// is diffed against that contract too. Exit code is non-zero on any failure.

import { DOMParser } from "lume/deps/dom.ts";
import { extract } from "lume/deps/front_matter.ts";

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const SITE = `${ROOT}/_site`;
const ORIGIN = "https://thruflo.com";
const CADDYFILE = `${ROOT}/deploy/railway/Caddyfile`;
const MAX_SHOWN = 30;

// ---------------------------------------------------------------- results

type Result = { cat: string; ok: boolean; msg: string };
const results: Result[] = [];
function assert(cat: string, ok: boolean, msg: string): boolean {
  results.push({ cat, ok, msg });
  return ok;
}

// ---------------------------------------------------------------- helpers

function readText(path: string): string | null {
  try {
    return Deno.readTextFileSync(path);
  } catch {
    return null;
  }
}
function isFile(path: string): boolean {
  try {
    return Deno.statSync(path).isFile;
  } catch {
    return false;
  }
}
function walk(dir: string, out: string[] = []): string[] {
  for (const e of Deno.readDirSync(dir)) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory) walk(p, out);
    else if (e.isFile) out.push(p);
  }
  return out;
}
const rel = (p: string) => p.slice(SITE.length + 1);

/** File a URL path would be served from (Caddy try_files order), or null. */
function resolvePath(path: string): string | null {
  let p: string;
  try {
    p = decodeURIComponent(path);
  } catch {
    p = path;
  }
  for (const c of [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`]) {
    if (c !== "/" && isFile(`${SITE}${c}`)) return `${SITE}${c}`;
  }
  return null;
}

/** Path where the HTML stub for a redirect source must live. */
function stubFile(from: string): string {
  return `${SITE}${from.endsWith(".html") ? from : `${from}.html`}`;
}

/** Normalise a URL/path to an absolute URL string on ORIGIN. */
function abs(u: string, base = ORIGIN): string {
  return new URL(u, base + "/").href;
}

function canonicalOf(html: string): string | null {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc?.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null;
}
function titleOf(html: string): string | null {
  return html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim() ?? null;
}

// ---------------------------------------------------------------- contract

type Manifest = { id: string | number; slug: string; url_with_slug: string; date_gmt: string }[];
const manifest: Manifest = JSON.parse(
  Deno.readTextFileSync(`${ROOT}/legacy/research/legacy-manifest.json`),
);
const canonicals = new Map<string, string>(); // id -> /post/<id>/<slug>
for (const p of manifest) {
  canonicals.set(String(p.id), new URL(p.url_with_slug).pathname);
}

type Redirect = { from: string; to: string; status?: number };
const expected: Redirect[] = [];
for (const [id, c] of canonicals) {
  expected.push({ from: `/post/${id}`, to: c });
  expected.push({ from: `${c}/amp`, to: c });
}
const oldSlugs: [string, string][] = [
  ["/post/707963070/launching-mint-com", "707963070"],
  ["/post/19444400150/knight-news-challenge-belive-at", "19444400150"],
  ["/post/7115413149/its-called-a-pull-strategy", "7115413149"],
  ["/2009/04/29/its-about-actualisation.html", "6415875710"],
  ["/legacy/2009/4/29/its-about-actualisation.html", "6415875710"],
  ["/2009/06/09/tav-describes-pecus.html", "6415771652"],
  ["/legacy/2009/6/9/tav-describes-pecus.html", "6415771652"],
  ["/2009/08/04/the-birth-of-networked-representation.html", "6415706690"],
  ["/legacy/2009/8/4/the-birth-of-networked-representation.html", "6415706690"],
];
for (const [from, id] of oldSlugs) expected.push({ from, to: canonicals.get(id) ?? `?missing-id-${id}` });
const months = [...new Set(manifest.map((p) => p.date_gmt.slice(0, 7)))].sort();
for (const ym of months) {
  const [y, m] = ym.split("-");
  expected.push({ from: `/archive/${y}/${Number(m)}`, to: `/archive#y${y}-${m}` });
}
const monthAnchors = months.map((ym) => `y${ym}`);

// New (non-draft) posts in src/posts.
const newPosts: { file: string; path: string }[] = [];
for (const e of Deno.readDirSync(`${ROOT}/src/posts`)) {
  if (!e.isFile || !e.name.endsWith(".md")) continue;
  const raw = Deno.readTextFileSync(`${ROOT}/src/posts/${e.name}`);
  // deno-lint-ignore no-explicit-any
  const attrs = (raw.startsWith("---") ? extract(raw).attrs : {}) as any;
  if (attrs.draft === true) continue;
  const path = typeof attrs.url === "string"
    ? attrs.url.replace(/\.html$/, "")
    : `/${e.name.replace(/\.md$/, "")}`;
  newPosts.push({ file: e.name, path });
}

// ---------------------------------------------------------------- phase A

function phaseA() {
  if (!assert("site", isFile(`${SITE}/index.html`), "_site/index.html missing (run `deno task build`)")) return;

  // redirects.json vs contract
  const map: Redirect[] = JSON.parse(readText(`${ROOT}/src/_data/redirects.json`) ?? "[]");
  const byFrom = new Map(map.map((r) => [r.from, r]));
  for (const e of expected) {
    const r = byFrom.get(e.from);
    assert("redirects.json", !!r && r.to === e.to && (r.status ?? 301) === 301,
      `${e.from} -> expected ${e.to} 301, got ${r ? `${r.to} ${r.status}` : "missing"}`);
  }
  const expFroms = new Set(expected.map((e) => e.from));
  for (const r of map) assert("redirects.json", expFroms.has(r.from), `unexpected entry ${r.from} -> ${r.to}`);
  assert("redirects.json", map.length === expected.length, `${map.length} entries, contract has ${expected.length}`);

  // canonical legacy posts
  for (const c of canonicals.values()) {
    const html = readText(`${SITE}${c}.html`);
    if (!assert("canonical-file", html !== null, `${c}.html missing`)) continue;
    const can = canonicalOf(html!);
    assert("canonical-tag", can === `${ORIGIN}${c}`, `${c}: canonical ${can}`);
  }

  // redirect stubs at exact paths
  const stubFiles = new Set<string>();
  for (const e of expected) {
    const f = stubFile(e.from);
    stubFiles.add(f);
    const html = readText(f);
    if (!assert("stub-file", html !== null, `${rel(f)} missing (stub for ${e.from})`)) continue;
    const want = abs(e.to);
    const doc = new DOMParser().parseFromString(html!, "text/html");
    const meta = [...(doc?.querySelectorAll("meta") ?? [])]
      .map((m) => m as unknown as Element)
      .find((m) => (m.getAttribute("http-equiv") ?? "").toLowerCase() === "refresh");
    const refresh = meta?.getAttribute("content")?.match(/^\s*\d+\s*;\s*url=(.+)$/i)?.[1].trim();
    const can = canonicalOf(html!);
    assert("stub-target", !!refresh && abs(refresh) === want && !!can && abs(can) === want,
      `${rel(f)}: refresh=${refresh} canonical=${can}, want ${want}`);
  }

  // archive
  const archive = readText(`${SITE}/archive.html`);
  if (assert("archive", archive !== null, "archive.html missing")) {
    const doc = new DOMParser().parseFromString(archive!, "text/html")!;
    for (const a of monthAnchors) assert("archive-anchor", !!doc.getElementById(a), `archive.html: no id="${a}"`);
    const hrefs = new Set(
      [...doc.querySelectorAll("a[href]")].map((a) => new URL((a as unknown as Element).getAttribute("href")!, ORIGIN).pathname),
    );
    const missing = [...canonicals.values()].filter((c) => !hrefs.has(c));
    assert("archive-list", missing.length === 0, `archive.html lists ${62 - missing.length}/62 posts; missing e.g. ${missing.slice(0, 3).join(" ")}`);
  }

  // required pages / files
  for (const f of ["index.html", "about.html", "404.html", "archive.html", "sitemap.xml", "robots.txt", "favicon.ico", "rss", "rss.xml"]) {
    assert("required-file", isFile(`${SITE}/${f}`), `${f} missing`);
  }
  const index = readText(`${SITE}/index.html`) ?? "";
  assert("index", /href=["'](https:\/\/thruflo\.com)?\/archive["'#]/.test(index), "index.html: no link to /archive");

  // new posts
  for (const p of newPosts) {
    const html = readText(`${SITE}${p.path}.html`);
    if (!assert("new-post", html !== null, `${p.file}: ${p.path}.html missing`)) continue;
    assert("new-post", canonicalOf(html!) === `${ORIGIN}${p.path}`, `${p.path}: canonical ${canonicalOf(html!)}`);
    assert("index", index.includes(`href="${p.path}"`) || index.includes(`href="${ORIGIN}${p.path}"`), `index.html: no link to ${p.path}`);
  }

  checkFeed();
  checkAdapters();
  checkSitemap();
  checkHtml(stubFiles);
  checkBanned();
}

function xmlWellFormed(path: string): string | null {
  try {
    const r = new Deno.Command("xmllint", { args: ["--noout", path], stderr: "piped", stdout: "null" }).outputSync();
    return r.success ? null : new TextDecoder().decode(r.stderr).split("\n")[0];
  } catch {
    return "xmllint not on PATH; cannot validate well-formedness";
  }
}

function items(xml: string): string[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
}

function checkFeed() {
  const rss = readText(`${SITE}/rss`);
  const rssXml = readText(`${SITE}/rss.xml`);
  if (rss === null) return;
  for (const f of ["rss", "rss.xml"]) {
    if (isFile(`${SITE}/${f}`)) {
      const err = xmlWellFormed(`${SITE}/${f}`);
      assert("feed", err === null, `${f}: not well-formed: ${err}`);
    }
  }
  assert("feed", rss === rssXml, "rss.xml is not byte-identical to rss");
  assert("feed", /<rss[^>]+version="2\.0"/.test(rss), "rss: no <rss version=\"2.0\">");
  assert("feed", /<atom:link[^>]*href="https:\/\/thruflo\.com\/rss"[^>]*rel="self"|<atom:link[^>]*rel="self"[^>]*href="https:\/\/thruflo\.com\/rss"/.test(rss),
    "rss: no atom:link rel=self href=https://thruflo.com/rss");
  const its = items(rss);
  assert("feed", its.length > 0 && its.length <= 20, `rss: ${its.length} items (want 1..20)`);
  for (const it of its) {
    const link = it.match(/<link>([^<]*)<\/link>/)?.[1] ?? "?";
    for (const el of ["title", "link", "guid", "pubDate", "description"]) {
      assert("feed", new RegExp(`<${el}[\\s>]`).test(it), `rss item ${link}: no <${el}>`);
    }
    const id = link.match(/^https:\/\/thruflo\.com\/post\/(\d+)\//)?.[1];
    const guid = it.match(/<guid[^>]*>[\s\S]*?<\/guid>/)?.[0];
    if (id) {
      assert("feed-guid", guid === `<guid>https://thruflo.com/post/${id}</guid>`, `legacy item ${id}: ${guid}`);
    } else {
      assert("feed-guid", guid === `<guid isPermaLink="true">${link}</guid>`, `new item ${link}: ${guid}`);
    }
  }
  // GUID byte-match vs the live Tumblr feed
  const live = readText(`${ROOT}/legacy/research/live/rss.xml`) ?? "";
  const ours = new Map<string, string>();
  for (const it of its) {
    const id = it.match(/<link>https:\/\/thruflo\.com\/post\/(\d+)/)?.[1];
    if (id) ours.set(id, it.match(/<guid[^>]*>[\s\S]*?<\/guid>/)?.[0] ?? "");
  }
  let overlap = 0;
  for (const it of items(live)) {
    const id = it.match(/<link>https:\/\/thruflo\.com\/post\/(\d+)/)?.[1];
    if (!id || !ours.has(id)) continue;
    overlap++;
    const want = it.match(/<guid[^>]*>[\s\S]*?<\/guid>/)?.[0];
    assert("feed-guid-live", ours.get(id) === want, `item ${id}: ours ${ours.get(id)} vs live ${want}`);
  }
  assert("feed-guid-live", overlap > 0, "no overlapping items with live rss.xml");
}

function checkAdapters() {
  const red = readText(`${SITE}/_redirects`);
  if (assert("_redirects", red !== null, "_site/_redirects missing")) {
    const rules = new Map<string, string[]>();
    for (const line of red!.split("\n")) {
      const t = line.trim().split(/\s+/);
      if (!t[0] || t[0].startsWith("#")) continue;
      rules.set(t[0], t.slice(1));
    }
    const ok = (from: string, to: string) => {
      const r = rules.get(from);
      return !!r && r[0] === to && (r[1] === undefined || r[1] === "301");
    };
    for (const e of expected) assert("_redirects", ok(e.from, e.to), `${e.from} -> ${e.to} 301: got ${rules.get(e.from)?.join(" ") ?? "missing"}`);
    for (const s of ["/tagged/*", "/page/*"]) assert("_redirects", ok(s, "/archive"), `${s} -> /archive 301: got ${rules.get(s)?.join(" ") ?? "missing"}`);
  }
  const hdr = readText(`${SITE}/_headers`);
  if (assert("_headers", hdr !== null, "_site/_headers missing")) {
    const block = hdr!.match(/^\/rss[ \t]*\n((?:[ \t]+.*\n?)*)/m)?.[1] ?? "";
    assert("_headers", /content-type:\s*(application\/rss\+xml|text\/xml)/i.test(block), "_headers: /rss has no RSS Content-Type");
  }
}

function checkSitemap() {
  const sm = readText(`${SITE}/sitemap.xml`);
  if (sm === null) return;
  const err = xmlWellFormed(`${SITE}/sitemap.xml`);
  assert("sitemap", err === null, `sitemap.xml not well-formed: ${err}`);
  const locs = [...sm.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  for (const c of canonicals.values()) assert("sitemap", locs.includes(`${ORIGIN}${c}`), `sitemap.xml: missing ${c}`);
  for (const l of locs) {
    const u = new URL(l);
    assert("sitemap", u.origin === ORIGIN && !u.pathname.endsWith(".html") && resolvePath(u.pathname) !== null,
      `sitemap.xml: bad loc ${l}`);
  }
}

function checkHtml(stubFiles: Set<string>) {
  const archive = readText(`${SITE}/archive.html`);
  const archiveIds = new Set<string>();
  if (archive) for (const m of archive.matchAll(/\sid=["']([^"']+)["']/g)) archiveIds.add(m[1]);

  const broken = new Map<string, string[]>(); // target -> sources
  const files = walk(SITE).filter((f) => f.endsWith(".html"));
  for (const f of files) {
    const html = Deno.readTextFileSync(f);
    const isStub = stubFiles.has(f) || /http-equiv=["']?refresh/i.test(html);
    const doc = new DOMParser().parseFromString(html, "text/html");
    if (!doc) continue;
    if (!isStub) {
      const found = [...doc.querySelectorAll("link")].some((el) => {
        const e = el as unknown as Element;
        const rels = (e.getAttribute("rel") ?? "").toLowerCase().split(/\s+/);
        const href = e.getAttribute("href");
        return rels.includes("alternate") && e.getAttribute("type") === "application/rss+xml" &&
          (href === "/rss" || href === `${ORIGIN}/rss`);
      });
      assert("rss-autodiscovery", found, `${rel(f)}: no <link rel=alternate type=application/rss+xml href=/rss>`);
    }
    const pageUrl = `${ORIGIN}/${rel(f).replace(/(index)?\.html$/, "")}`;
    const refs: string[] = [];
    for (const el of doc.querySelectorAll("[href],[src],[srcset],[poster]")) {
      const e = el as unknown as Element;
      for (const a of ["href", "src", "poster"]) {
        const v = e.getAttribute(a);
        if (v) refs.push(v);
      }
      const ss = e.getAttribute("srcset");
      if (ss) for (const part of ss.split(",")) refs.push(part.trim().split(/\s+/)[0]);
    }
    for (const raw of refs) {
      const r = raw.trim();
      if (!r || r.startsWith("#") || /^(mailto|tel|data|javascript):/i.test(r)) continue;
      let u: URL;
      try {
        u = new URL(r, pageUrl);
      } catch {
        continue;
      }
      if (u.origin !== ORIGIN) continue;
      const target = resolvePath(u.pathname);
      let bad = target === null;
      if (!bad && target === `${SITE}/archive.html` && u.hash) bad = !archiveIds.has(decodeURIComponent(u.hash.slice(1)));
      if (bad) {
        const key = u.pathname + u.hash;
        (broken.get(key) ?? broken.set(key, []).get(key)!).push(rel(f));
      }
    }
  }
  for (const [t, srcs] of broken) {
    assert("internal-link", false, `${t} (from ${srcs[0]}${srcs.length > 1 ? ` +${srcs.length - 1}` : ""})`);
  }
  assert("internal-link", true, `${files.length} HTML files scanned`);
}

function checkBanned() {
  const hosts = ["media.tumblr.com", "static.thruflo.com", "thruflo.largeblue.net", "cl.o.se", "thruflo.tumblr.com"];
  const files = [
    ...(isFile(`${SITE}/rss`) ? [`${SITE}/rss`] : []),
    ...walk(`${SITE}/post`).filter((f) => f.endsWith(".html")),
    ...walk(`${ROOT}/src/archive`).filter((f) => f.endsWith(".md")),
  ];
  let hits = 0;
  for (const f of files) {
    const s = Deno.readTextFileSync(f);
    const name = f.slice(ROOT.length + 1);
    for (const h of hosts) {
      if (s.includes(h)) {
        hits++;
        assert("banned-host", false, `${name}: ${h}`);
      }
    }
    if (/<script[^>]*gist/i.test(s)) {
      hits++;
      assert("banned-host", false, `${name}: <script …gist…>`);
    }
  }
  if (!hits) assert("banned-host", true, `${files.length} files clean`);
}

// ---------------------------------------------------------------- phase B

async function pool<T>(xs: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < xs.length) await fn(xs[i++]);
  }));
}

async function get(base: string, path: string) {
  const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const body = await res.text();
  return { status: res.status, location: res.headers.get("location"), type: res.headers.get("content-type") ?? "", body };
}

async function phaseB(base: string, local: boolean) {
  const cat = (c: string) => `live:${c}`;
  const tryGet = async (c: string, path: string) => {
    try {
      return await get(base, path);
    } catch (e) {
      assert(cat(c), false, `${path}: fetch error ${(e as Error).message}`);
      return null;
    }
  };

  await pool([...canonicals.values(), ...newPosts.map((p) => p.path)], 16, async (c) => {
    const r = await tryGet("canonical", c);
    if (!r) return;
    if (!assert(cat("canonical"), r.status === 200 && /text\/html/.test(r.type), `${c}: ${r.status} ${r.location ?? ""} ${r.type}`)) return;
    const can = canonicalOf(r.body);
    assert(cat("canonical-tag"), can === `${ORIGIN}${c}`, `${c}: canonical ${can}`);
  });

  const redirects: Redirect[] = [
    ...expected,
    { from: "/tagged/foo", to: "/archive" },
    { from: "/page/2", to: "/archive" },
  ];
  await pool(redirects, 16, async (e) => {
    const r = await tryGet("redirect", e.from);
    if (!r) return;
    const loc = r.location ? abs(r.location, base) : null;
    assert(cat("redirect"), (r.status === 301 || r.status === 308) && loc === abs(e.to, base),
      `${e.from}: ${r.status} Location ${r.location}, want 301 ${e.to}`);
  });

  for (const p of ["/rss", "/rss.xml"]) {
    const r = await tryGet("rss", p);
    if (r) {
      assert(cat("rss"), r.status === 200 && /^(application\/rss\+xml|text\/xml)/.test(r.type), `${p}: ${r.status} ${r.type}`);
    }
  }
  for (const p of ["/", "/archive", "/about", "/sitemap.xml", "/robots.txt", "/favicon.ico"]) {
    const r = await tryGet("page", p);
    if (r) assert(cat("page"), r.status === 200, `${p}: ${r.status} ${r.location ?? ""}`);
  }

  const r = await tryGet("404", "/no-such-page-check-ts");
  const page404 = readText(`${SITE}/404.html`);
  if (r) {
    const sameBody = local ? r.body === page404 : page404 !== null && titleOf(r.body) === titleOf(page404);
    assert(cat("404"), r.status === 404 && sameBody, `unknown path: ${r.status}, 404 page body ${sameBody ? "ok" : "mismatch"}`);
  }
}

function freePort(): number {
  const l = Deno.listen({ hostname: "127.0.0.1", port: 0 });
  const port = (l.addr as Deno.NetAddr).port;
  l.close();
  return port;
}

async function withCaddy(fn: (base: string) => Promise<void>) {
  let caddy: Deno.ChildProcess;
  const port = freePort();
  try {
    caddy = new Deno.Command("caddy", {
      args: ["run", "--config", CADDYFILE, "--adapter", "caddyfile"],
      cwd: ROOT,
      env: { SITE_ROOT: SITE, PORT: String(port) },
      stdout: "null",
      stderr: "piped",
    }).spawn();
  } catch (e) {
    assert("live:caddy", false, `caddy not runnable (${(e as Error).message}); phase B skipped`);
    return;
  }
  let log = "";
  let exited = false;
  const drain = (async () => {
    const dec = new TextDecoder();
    for await (const chunk of caddy.stderr) log = (log + dec.decode(chunk)).slice(-4000);
  })();
  const status = caddy.status.then((s) => {
    exited = true;
    return s;
  });
  const kill = () => {
    try {
      caddy.kill("SIGTERM");
    } catch { /* already gone */ }
  };
  Deno.addSignalListener("SIGINT", kill);
  try {
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 100 && !exited && !ready; i++) {
      try {
        const r = await fetch(`${base}/`, { redirect: "manual", signal: AbortSignal.timeout(1000) });
        await r.body?.cancel();
        ready = true;
      } catch {
        await new Promise((res) => setTimeout(res, 100));
      }
    }
    const lastErr = log.split("\n").filter((l) => /error/i.test(l)).pop() ?? log.split("\n").filter(Boolean).pop() ?? "";
    if (!assert("live:caddy", ready, `caddy did not become ready on :${port}${exited ? " (exited)" : ""}: ${lastErr.slice(0, 300)}`)) return;
    await fn(base);
  } finally {
    kill();
    const t = setTimeout(() => {
      try {
        caddy.kill("SIGKILL");
      } catch { /* gone */ }
    }, 3000);
    await status;
    clearTimeout(t);
    await drain.catch(() => {});
    Deno.removeSignalListener("SIGINT", kill);
  }
}

// ---------------------------------------------------------------- main

const baseIdx = Deno.args.indexOf("--base");
const remote = baseIdx >= 0 ? Deno.args[baseIdx + 1]?.replace(/\/$/, "") : null;

if (remote) {
  await phaseB(remote, false);
} else {
  phaseA();
  await withCaddy((base) => phaseB(base, true));
}

const failed = results.filter((r) => !r.ok);
if (Deno.args.includes("--verbose")) {
  const t = new Map<string, [number, number]>();
  for (const r of results) {
    const v = t.get(r.cat) ?? [0, 0];
    v[r.ok ? 0 : 1]++;
    t.set(r.cat, v);
  }
  for (const [c, [p, f]] of t) console.log(`  ${c}: ${p} passed, ${f} failed`);
}
for (const r of failed.slice(0, MAX_SHOWN)) console.log(`FAIL [${r.cat}] ${r.msg}`);
if (failed.length > MAX_SHOWN) console.log(`… ${failed.length - MAX_SHOWN} more failures`);
if (failed.length) {
  const byCat = new Map<string, number>();
  for (const r of failed) byCat.set(r.cat, (byCat.get(r.cat) ?? 0) + 1);
  console.log("failures by category: " + [...byCat].map(([c, n]) => `${c}=${n}`).join(", "));
}
console.log(`check: ${results.length - failed.length} passed, ${failed.length} failed${remote ? ` (live: ${remote})` : ""}`);
Deno.exit(failed.length ? 1 : 0);
