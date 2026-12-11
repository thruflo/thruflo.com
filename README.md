# thruflo.com

A static, dark-only blog by James Arthur. It holds new posts plus the 62-post Tumblr archive (2009–2014), and every old URL keeps working. The build output in `_site/` is plain files, so the site runs on any static host. Thin adapters add real 301s on Netlify, Cloudflare Pages and Railway (Caddy).

**Stack:** [Lume](https://lume.land) 3.2.5 on Deno 2.x, Vento layouts, TypeScript for data, feed, redirects and scripts. There's no UI framework and no client JS. The plan, decisions and build log are in `PLAN.md`.

## Quick start

Prerequisites: **Deno 2.x** (pinned to 2.6.10 in the deploy adapters) and **Caddy 2** (only needed for `serve` and `check`).

| Command | What it does |
|---|---|
| `deno task dev` | Dev server with live reload at http://localhost:3000/. **Drafts are visible** (`LUME_DRAFTS=true`). |
| `deno task build` | Production build into `_site/`. Drafts are excluded. |
| `deno task serve` | Serves the existing `_site/` with Caddy at http://localhost:8787, using the production config (`deploy/railway/Caddyfile`): real 301s, `/rss` content-type, 404 page. Run `build` first. |
| `deno task check` | URL-contract checker (`scripts/check.ts`). Phase A checks `_site/` statically: every PLAN.md §4 row, stubs, feed and GUIDs, internal links, banned hosts. Phase B starts a throwaway Caddy and checks status codes, `Location` headers and content-types. Exits non-zero on any failure. Run `build` first. |
| `deno task check --base https://thruflo.com` | Runs phase B only, against a deployed origin (production or a preview URL). |
| `deno task check --verbose` | Also prints pass/fail counts per category. |
| `deno task import` | Regenerates `src/archive/*.md` and `src/_data/redirects.json` from `legacy/tumblr-api/*.xml` (plus `scripts/media-map.json`). |
| `deno task media` | Downloads legacy images into `src/media/legacy/<id>/` and writes `scripts/media-map.json`. Needs network; idempotent; about 1 min because it retries the dead URLs. |

**When to re-run `import` / `media`:** almost never, because their output is committed. Re-run `import` after changing `scripts/import-legacy.ts`. Run `media` and then `import` only if the image map needs rebuilding.

- The import is deterministic. **Never hand-edit `src/archive/*.md`**, because the next import overwrites it. Per-post fixes go in the `OVERRIDES` table in `scripts/import-legacy.ts`. Each override asserts how many matches it expects, so the import fails loudly if a fix stops applying.
- Never edit `legacy/tumblr-api/*.xml`. It is the source of truth.

**Icons:** `src/favicon.svg`, `src/favicon.ico` and `src/og-default.png` are generated, not drawn. `scripts/gen-icons.py` turns the "thruflo" text into outlines from `src/fonts/inter-var.woff2`. To regenerate:

```sh
python3 -m venv /tmp/icons && /tmp/icons/bin/pip install fonttools brotli   # brotli: woff2 support
brew install librsvg                                                     # provides rsvg-convert
/tmp/icons/bin/python scripts/gen-icons.py . /tmp/icons/work             # args: <repo_root> <workdir>
```

## Writing a post

1. Create `src/posts/<slug>.md`:

   ```yaml
   ---
   title: The engines are coming
   date: 2026-12-10
   description: "One sentence for meta/OG tags."
   url: /the-engines-are-coming
   layout: layouts/post.vto
   draft: true          # visible in `deno task dev` only; remove to publish
   ---
   ```

2. Put images in `src/media/<slug>/` and reference them as `/media/<slug>/<file>`. `check` fails on any broken internal link.
3. The URL is `/<slug>`, with no trailing slash and no `.html`. **Reserved first segments:** `archive`, `about`, `rss`, `post`, `media`, `fonts`, `tagged`, `page`, `2009`, `legacy`, `404`. **The build fails** if a post uses one of these, or if its URL collides with another page.
4. Publishing: remove `draft: true`, then `deno task build && deno task check`. The post shows up on `/`, in `/rss` (latest 20, mixed with legacy posts) and in `/sitemap.xml`.

**`canonical` vs `url`:** write the clean `url:` in frontmatter. The build rewrites `url` to the output path (`<url>.html`) and keeps the clean URL in `canonical`. Layouts, listings, the feed and the sitemap must use `canonical`, never `url`. See the header of `_config.ts`.

## URLs & redirects

Canonical URLs have no trailing slash. Each one is served from `<path>.html` with a 200:

- `/`, `/archive`, `/about` and `/<slug>`.
- `/post/<id>/<slug>` for the 62 legacy posts.

Everything else that ever existed redirects with a 301 to its canonical:

- `/post/<id>`, `/post/<id>/<slug>/amp` and 3 old slugs.
- The 6 pre-Tumblr `/2009/…` and `/legacy/2009/…` `.html` paths.
- `/archive/<yyyy>/<m>` → `/archive#y<yyyy>-<mm>`.
- `/tagged/*` and `/page/*` → `/archive`. These are adapters only, with no stubs.

`/rss` (and its alias `/rss.xml`) is the single feed, served as `application/rss+xml`. Legacy items keep their exact Tumblr GUIDs. **There is one source of truth:** `src/_data/redirects.json`, generated by `deno task import`. From it, `src/redirects.page.ts` emits three things:

1. HTML stubs at each old path (meta refresh, `rel=canonical`, `noindex`).
2. `_site/_redirects` (Netlify/Cloudflare) and `_site/_headers`.
3. `_site/_caddy/redirects.caddy`, which the Caddyfile imports.

The full contract is in PLAN.md §4, and `deno task check` asserts all of it.

## Deploy

The build is always `deno task build`, and the output directory is always `_site`.

- **Netlify.** Leave *Base directory* empty and set *Package directory* to `deploy/netlify`. Alternatively, copy `deploy/netlify/netlify.toml` to the repo root and leave both fields empty. Don't set the base directory to `deploy/netlify`, or content edits won't trigger builds. The toml installs Deno, builds, and sets `REDIRECTS_FORCE=true`, which makes `_redirects` use `301!`. Without that, the stub files would shadow the 301 rules. www→apex is a forced rule in the toml, and is also automatic when the apex is the primary domain.
- **Cloudflare Pages.** Set the output directory to `_site`. **Don't** set `REDIRECTS_FORCE`: Cloudflare drops `301!` lines, and its plain `301` rules already beat matching files. Cloudflare's build image may not ship Deno, so install it in the build command: `curl -fsSL https://deno.land/install.sh | sh -s v2.6.10 && ~/.deno/bin/deno task build`. Alternatively, build in CI and upload `_site` with `wrangler pages deploy _site`. Do www→apex with a Cloudflare redirect rule.
- **Railway (or any container host).** Set the Dockerfile path to `deploy/railway/Dockerfile`. It's a multi-stage build: Deno builds `_site`, then Caddy serves it. Caddy listens on `$PORT`, which Railway injects (default 8080), and does no TLS itself. Redirects come from the map, and www→apex is in `deploy/railway/Caddyfile`. Local test: `docker build -f deploy/railway/Dockerfile .`
- **Any static host (GitHub Pages, S3, …).** Upload `_site`. The host **must serve `/x` from `x.html`** with a 200 and no redirect to `/x/`. Redirects then fall back to the meta-refresh stubs, which are not real 301s. `/tagged/*` and `/page/*` will 404, and `/rss` gets whatever content-type the host guesses.

## DNS cutover checklist

- [ ] Keep the Tumblr blog (and its custom domain setting) alive until the switch is done and verified. It is the fallback.
- [ ] Deploy to the chosen host, and run `deno task check --base <preview-url>` if a preview URL is reachable. Redirect targets are root-relative, so this works on a preview host.
- [ ] Lower the DNS TTL in advance, then switch the **apex and `www`** records to the new host. Remove the Tumblr records.
- [ ] Confirm HTTPS certificates are issued for both the apex and `www`.
- [ ] Run `deno task check --base https://thruflo.com`. It must exit 0.
- [ ] Check `www`→apex: `curl -sI https://www.thruflo.com/archive` should return a single 301 to `https://thruflo.com/archive`.
- [ ] Check the feed: `curl -sI https://thruflo.com/rss` should return 200 with `Content-Type: application/rss+xml`. The body should be valid RSS with ≤20 items.
- [ ] Check FeedBurner: `https://feeds.feedburner.com/thruflo` should still pull the new `/rss`. The legacy items' GUIDs must be unchanged (`https://thruflo.com/post/<id>`), so readers don't get re-flooded. Check one reader if you can.
- [ ] Spot-check old URLs in a browser:
  - one `/post/<id>/<slug>` (200, no redirect)
  - one bare `/post/<id>` (301)
  - one `/post/<id>/<slug>/amp` (301)
  - `/2009/04/29/its-about-actualisation.html` (301)
  - `/archive/2012/5` (301 → `/archive#y2012-05`)
  - an unknown path (404 page)
- [ ] Google Search Console: verify the `thruflo.com` property (DNS TXT record), resubmit `https://thruflo.com/sitemap.xml`, and use URL inspection on a couple of legacy URLs.
- [ ] Only then retire the Tumblr custom domain.

## Author TODOs

These are tracked in PLAN.md §8:

- `TODO(author)` copy: the archive intro note (`src/archive.vto`), the About page (`src/about.md`), the site description (`src/_data/site.ts`), the new post's `description`, the home page's empty-state line, and the legacy banner wording.
- The draft `src/posts/the-engines-are-coming.md` has editorial flags: Montgomery is in Wales, and there's an `X, Y, Z` placeholder. Publish it by removing `draft: true`.
- Legacy questions from T1.3 (`scripts/t1.3-resolutions.md`): originals for the 6 lost images, plus three link/embed calls.
- Pre-Tumblr content is out of scope for v1. It could be resurrected later from Wayback.
