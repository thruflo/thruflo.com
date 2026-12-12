/**
 * Redirects (D7, D8) — one source of truth: `src/_data/redirects.json`
 * (`{ from, to, status }[]`, written by `scripts/import-legacy.ts`).
 *
 * Deploy target: Railway Websites, which compiles `_redirects` and `_headers`
 * into the release as-is. Any host that reads those two files (Netlify,
 * Cloudflare Pages) works the same way.
 *
 * Emits:
 * 1. An HTML stub per entry (`layouts/redirect.vto`, `to:`) at the exact path:
 *    extensionless `from` -> `<from>.html` (served at `<from>` by clean-URL
 *    hosts); a `from` already ending `.html` is used verbatim. `.page.ts` urls
 *    are not rewritten by the `_config.ts` preprocessor, so the `.html` is
 *    added here. The stubs are the host-agnostic fallback (D7): a meta
 *    refresh + canonical if a host serves the file instead of the rule.
 * 2. `/_redirects`: `from to 301` per entry, plus the D8 splats. Plain `301`
 *    only: Cloudflare Pages' parser does `Number(status)` and drops `301!`.
 *    (Netlify won't shadow an existing file without `!`, so there the stubs
 *    answer; the stubs still land on the right URL.)
 * 3. `/_headers`: feed content-type, long cache for fonts and media.
 */
interface Redirect {
  from: string;
  to: string;
  status: number;
}

/** D8: host-level splats only (no stubs). */
const SPLATS: Redirect[] = [
  { from: "/tagged/*", to: "/archive", status: 301 },
  { from: "/page/*", to: "/archive", status: 301 },
];

const HEADERS = `/rss
  Content-Type: application/rss+xml; charset=utf-8
/rss.xml
  Content-Type: application/rss+xml; charset=utf-8
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/media/*
  Cache-Control: public, max-age=31536000, immutable
`;

const stubUrl = (from: string) => from.endsWith(".html") ? from : `${from}.html`;

export default function* ({ redirects }: { redirects: Redirect[] }) {
  if (!Array.isArray(redirects) || redirects.length === 0) {
    throw new Error("redirects: src/_data/redirects.json is missing or empty");
  }
  const seen = new Set<string>();
  for (const r of redirects) {
    if (!r.from.startsWith("/") || !r.to.startsWith("/")) {
      throw new Error(`redirects: paths must be absolute: ${r.from} -> ${r.to}`);
    }
    if (r.status !== 301) throw new Error(`redirects: unsupported status ${r.status} for ${r.from}`);
    if (seen.has(r.from)) throw new Error(`redirects: duplicate from ${r.from}`);
    seen.add(r.from);
  }

  for (const r of redirects) {
    yield { url: stubUrl(r.from), layout: "layouts/redirect.vto", to: r.to };
  }

  const all = [...redirects, ...SPLATS];
  yield {
    url: "/_redirects",
    content: all.map((r) => `${r.from} ${r.to} ${r.status}`).join("\n") + "\n",
  };
  yield { url: "/_headers", content: HEADERS };
}
