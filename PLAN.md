# thruflo.com rebuild — plan & status

**STATUS: DONE (2026-12-10).** All §7 tasks ticked; `deno task build && deno task check` → `check: 1602 passed, 0 failed`. Remaining items are author decisions in §8. Nothing pushed; work is on branch `rebuild`.

Single source of truth for the rebuild. The `/loop` reads this file, does the next unchecked task, verifies it, ticks it, appends to the Status log, and commits. Restartable at any point.

## 0. Conclusion (what we're building)

A static, dark-only, typography-first blog at thruflo.com, built with **Lume 3 (Deno, TypeScript, Vento templates)**:

- **Home (`/`)** lists new posts. **Archive (`/archive`)** lists the 62 Tumblr posts from 2009–2014 behind a short note saying what they are.
- **Every old URL keeps working.** `/post/<id>/<slug>` serves the page with a 200 and no trailing slash. `/post/<id>`, old slugs, `/amp`, pre-Tumblr URLs and `/archive/<yyyy>/<m>` all redirect.
- **One RSS feed at `/rss`** holds the latest 20 posts, old and new mixed. Legacy items keep their exact Tumblr GUIDs, so existing subscribers (including the FeedBurner proxy) don't get re-flooded.
- Code blocks with an explicit `language-*` class get build-time highlight.js spans (a small processor in `_config.ts`, not Lume's `code_highlight` plugin, which rewrote 225/280 files).
- The build output is **plain static files**. Deploy target is **Railway Websites** (free static hosting; reads `_redirects` and `_headers` as-is). Any host that reads those files (Netlify, Cloudflare Pages) also works. No Docker or Caddy. The site never depends on a host.

## 1. Decisions (locked unless the user says otherwise)

| # | Decision | Rationale |
|---|---|---|
| D1 | **Lume 3 on Deno** (user-approved 2026-12-10; verify latest 3.x at bootstrap). Vento for layouts, TypeScript for data, feed, redirects and scripts. No UI framework, zero client JS except a tiny optional script. | The user asked for "achingly cool, new, totally minimalist, proper programming language, elegant templates, good docs". Lume fits all of that: TS-native, no `node_modules`, one `deno.json`, docs at lume.land, LTS-tracked. Deno 2.6.10 is already installed. Fallback if Lume blocks: Astro. |
| D2 | New post URLs are `/<slug>`. Build **fails** on a collision with pages or reserved paths (`archive`, `about`, `rss`, `post`, `media`, `fonts`, `tagged`, `page`, `2009`, `legacy`, `404`). | User choice. |
| D3 | **Canonical URLs have no trailing slash.** Emit `<path>.html` files (Lume `prettyUrls: false` + explicit `url`). `/post/<id>/<slug>` maps to `post/<id>/<slug>.html`. | Tumblr URLs have no slash. Netlify, Cloudflare Pages, GitHub Pages and Caddy (`try_files`) serve `/x` from `x.html` with a 200. Directory-index output would 301 to `/x/` on most hosts. |
| D4 | RSS: **one feed at `/rss`, latest 20, old and new mixed**, full HTML in `<description>`. Legacy `<guid>` is exactly `https://thruflo.com/post/<id>` with no `isPermaLink` attribute, matching today's Tumblr feed. | User choice. Keeps GUID dedupe for existing readers. |
| D5 | **Dark only. Sans body.** Inter (self-hosted variable woff2) for body and UI, a mono for code. VitePress-dark-inspired palette. No theme toggle. | User choice. |
| D6 | **Legacy bodies are imported as Tumblr's rendered HTML, verbatim**, inside `.md` files with YAML frontmatter, plus scripted fix-ups. No HTML→Markdown conversion. Markdown renderer runs with `html: true`, unsanitised, typographer off for legacy. **Not MDX.** | See `legacy/research/migration-spec.md` §1: lowest fidelity risk, and the corpus is already clean. |
| D7 | Redirects are **static HTML stubs** (meta refresh 0, `rel=canonical`, `noindex`, visible link) generated from one redirect map. The same map also emits real 301s in `_redirects` (Netlify/CF) and the Caddyfile. | Works on any static host. Real 301s where the host supports them. |
| D8 | **No tag pages.** Tags stay in frontmatter only. `/tagged/*` and `/page/*` → `/archive` (host-level splat in adapters only, no stubs). | KISS. Hyphen and underscore tag URLs are already 404 on Tumblr today. |
| D9 | All legacy media is **self-hosted** under `/media/legacy/<post-id>/`, preferring `data-orig-src` full-size originals. Lost images get a visible "image lost" figure. Gists are inlined as static `<pre><code>` with a link to the gist. Dead SlideShare Flash embeds become a link plus a note. YouTube uses `youtube-nocookie`, lazy. | Tumblr CDN may disappear after cutover. No third-party JS on archive pages. |
| D10 | Identity defaults: site title **thruflo**, author **James Arthur (@thruflo)**. The archive note and About page are **placeholder copy marked `TODO(author)`**. The loop must not invent biography or opinions. | The user writes the voice. |
| D11 | Git: if the repo has no commits, make the initial commit on `main` (PLAN.md + `legacy/`), then do all work on branch `rebuild`. **Commit after each completed task. Never push.** | Restartability; the user controls publishing. |

## 2. Hard rules (non-negotiable; check every iteration)

1. **Never modify, move or delete** `/Users/thruflo/Documents/Fathom/The engines are coming.md`. Copy it with `cp` only. Record its `shasum -a 256` before and after the copy and confirm they're identical. The user is still editing it, so copy the *current* version at task time and log the hash.
2. Never edit `legacy/tumblr-api/*.xml`, the source of truth. Import must be a deterministic, re-runnable script.
3. Every URL in §4 must pass `deno task check` before a task that touches routing or content is ticked.
4. Evidence before ticking. Log the command and its result in the Status log. If something can't be done (network blocked, lost asset), log it as **BLOCKED** with the reason and move to the next independent task. Don't fake it.
5. No secrets, analytics or third-party runtime scripts unless the user adds them.

## 3. Repo layout (target)

```
PLAN.md                      this file
README.md                    dev, build, deploy, DNS cutover checklist
deno.json                    tasks: dev, build, serve, check, import, media
_config.ts                   Lume config (prettyUrls:false, markdown html:true, plugins)
scripts/
  import-legacy.ts           XML → src/archive/*.md + src/_data/redirects.json
  fetch-legacy-media.ts      downloads media → src/media/legacy/<id>/
  check.ts                   URL contract, feed, links, stubs (exit≠0 on failure)
src/
  _includes/layouts/         base.vto, post.vto, legacy-post.vto, page.vto, redirect.vto
  _includes/partials/        header, footer, post-list, head-meta (OG/Twitter)
  _data/site.ts              title, author, origin https://thruflo.com
  _data/redirects.json       generated: [{from, to, status}]
  styles/site.css            all CSS (tokens + prose), no framework
  fonts/                     Inter var woff2 (+ mono) with OFL licences
  posts/the-engines-are-coming.md
  archive/<id>-<slug>.md     62 legacy posts (generated, committed)
  media/legacy/<id>/…        legacy images (committed)
  index.vto  archive.vto  about.md  404.vto  rss.page.ts  redirects.page.ts  sitemap / robots
deploy/
  netlify/ (netlify.toml)    _redirects and _headers are emitted into _site by the build
  railway/ Dockerfile + Caddyfile
legacy/
  tumblr-api/                raw v1 API XML (62 posts), source of truth
  research/                  audit artefacts (see §9)
```

## 4. URL contract (the check script asserts all of this against `_site/` + a Caddy preview)

| URL | Expect |
|---|---|
| `/post/<id>/<slug>` × 62 (from `legacy-manifest.json` `url_with_slug`) | 200 HTML, no redirect, `<link rel=canonical>` = itself |
| `/post/<id>` × 62 | stub → canonical (Caddy/Netlify: 301) |
| `/post/<id>/<slug>/amp` × 62 | → canonical |
| old slugs: `/post/707963070/launching-mint-com`, `/post/19444400150/knight-news-challenge-belive-at`, `/post/7115413149/its-called-a-pull-strategy` | → canonical |
| pre-Tumblr: `/2009/04/29/its-about-actualisation.html`, `/legacy/2009/4/29/its-about-actualisation.html` → 6415875710; `/2009/06/09/tav-describes-pecus.html`, `/legacy/2009/6/9/tav-describes-pecus.html` → 6415771652; `/2009/08/04/the-birth-of-networked-representation.html`, `/legacy/2009/8/4/the-birth-of-networked-representation.html` → 6415706690 | → canonical (stub at the exact `.html` path) |
| `/archive` | 200, lists all 62 grouped by year, with the intro note |
| `/archive/<yyyy>/<m>` × 26 months that have posts | → `/archive#y<yyyy>-<mm>` (anchor ids exist) |
| `/rss` | 200, valid RSS 2.0, ≤20 items, `Content-Type: application/rss+xml` (or `text/xml`) on Caddy and Netlify adapters. `rss.xml` emitted as an alias file |
| `/` | 200, lists new posts + link to archive. `<link rel=alternate type=application/rss+xml href=/rss>` on every page |
| `/<new-slug>` | 200 |
| `/about` | 200 |
| `/sitemap.xml`, `/robots.txt`, `/favicon.ico` | 200 |
| `/tagged/*`, `/page/*` | → `/archive` (adapters only) |
| `www.thruflo.com/*` | → apex (DNS/host; documented in README) |
| unknown path | 404 page |

Also asserted: no internal link in `_site` points at a missing file. No legacy body references `*.media.tumblr.com`, `static.thruflo.com`, `thruflo.largeblue.net`, `cl.o.se` or `thruflo.tumblr.com`. No `<script src=…gist…>` remains.

## 5. Feed spec (`/rss`)

- RSS 2.0, `xmlns:atom` with `<atom:link rel="self" href="https://thruflo.com/rss">`. Channel title/description/link come from `site.ts` (new identity, not "Thruflo d.o.o").
- Items: all posts (new + legacy, non-draft) sorted by date desc, first 20. `<title>`, `<link>` = canonical absolute URL, `<description>` = full rendered HTML with absolute URLs for images and links, `<pubDate>` RFC 822, `<category>` per tag.
- GUID: legacy → `<guid>https://thruflo.com/post/<id></guid>` (exact string, no attribute). New → `<guid isPermaLink="true">https://thruflo.com/<slug></guid>`.
- Check: compare legacy GUIDs in our feed against `legacy/research/live/rss.xml` (Tumblr's current feed). Every overlapping post must have a byte-identical GUID.

## 6. Design spec (dark-only reading)

Tokens (start here; tune by eye in the browser and log changes):

- **Colour** (VitePress-dark lineage): bg `#1b1b1f`; surface `#202127`; code-bg `#161618`; text `#dfdfd6` (~13:1 on bg, so no pure white); text-2 `#98989f` (meta, captions; ≥4.5:1); divider `#2e2e32`; accent `#a8b1ff` (links), hover `#c8cdff`. `color-scheme: dark`. Text selection uses accent at low alpha.
- **Type**: Inter var, self-hosted, latin subset, `font-display: swap`, preload the regular face. `font-optical-sizing: auto`. Body weight 400, headings 600, `-webkit-font-smoothing: antialiased`. Mono: JetBrains Mono or `ui-monospace` stack.
- **Scale & rhythm**: root `font-size: clamp(1.0625rem, 0.95rem + 0.35vw, 1.1875rem)` (17→19px). Body `line-height: 1.7`. Measure `max-width: 66ch` for prose. Paragraph spacing `1.25em`. Headings `line-height: 1.25`, `letter-spacing: -0.011em`, `text-wrap: balance`. h2 `1.5em`, margin `2.25em 0 0.6em`; h3 `1.2em`, margin `1.8em 0 0.5em`. Paragraphs `text-wrap: pretty`, `hyphens: manual`, left-aligned (never justified). `hanging-punctuation: first`.
- **Elements**:
  - Links: accent, underline `1px`, `text-underline-offset: 0.2em`, decoration at ~40% alpha, full on hover. Visible `:focus-visible` ring.
  - Blockquote: `2px` left rule in divider/accent-soft, `padding-left: 1.25em`, text-2-ish colour, margin `1.75em 0`, not italic.
  - Lists: `padding-left: 1.4em`, `li + li` margin `0.4em`, nested lists tight.
  - Figure: margin `2.25em 0`; img `max-width: 100%; height: auto; border-radius: 6px`. Figcaption `0.875em`, text-2, margin-top `0.75em`. Allow `figure.wide` / `pre` to break out to `min(80ch, 100vw - 2rem)`.
  - Code: inline `0.875em`, surface bg, `padding: .15em .35em`, radius 4px. Pre: code-bg, `padding: 1em 1.25em`, `font-size: .85em`, `line-height: 1.6`, `overflow-x: auto`, `tab-size: 2`. Syntax highlight with a muted dark theme, build-time only.
  - `hr`: thin divider, `3em` margin. Tables: collapsed, 0.9em, row dividers. Footnotes: 0.875em, text-2.
  - Video/iframe: `aspect-ratio: 16/9; width: 100%`.
- **Chrome**: header is one line: `thruflo` wordmark left, nav right (Writing · Archive · About · RSS), small, text-2. Footer has one muted line. Post header: title (h1 ~2.1em, 650 weight), date (tabular-nums, text-2), reading time optional.
- **Listings** (home and archive): one line per post: date (`YYYY-MM-DD`, tabular, text-2) + title. Archive is grouped by year with `id="y2012-05"`-style month anchors. Link posts get a `↗` marker. No excerpts, no images, no pagination.
- **Legacy post page**: a muted banner above the title: "Archived post from <Month YYYY>, originally published on my old Tumblr. Preserved as written; links may have rotted." (copy is `TODO(author)`). Type-specific bodies: Link = title links out ↗ plus description; Quote = large blockquote + source; Conversation = speaker-labelled lines; Video = embed + caption.
- **Head/meta**: `<title>`, description, canonical, OG and Twitter card tags (title, description, url, `og:type=article`, default `og:image` = simple site card in `src/og-default.png`), RSS autodiscovery, theme-color `#1b1b1f`. Per-post OG images are out of scope (see §8 ideas).
- **Accessibility**: landmarks, skip link, `lang="en"`, alt text kept from legacy (empty → `alt=""`), reduced-motion respected (there's no motion anyway).
- **Perf budget**: no JS needed to read. CSS < 15 KB. Fonts ≤ 2 files preloaded.

## 7. Tasks (burn down in order; tick with evidence in the Status log)

### M0 — Bootstrap
- [x] **T0.1** Git per D11. Add `.gitignore` (`_site/`, `.DS_Store`, `deno.lock`? keep the lock, so *don't* ignore it).
- [x] **T0.2** Scaffold Lume 3 minimally (no theme): `deno.json` tasks `dev` (lume -s), `build`, `serve` (Caddy preview of `_site` using `deploy/railway/Caddyfile`), `check`, `import`, `media`. `_config.ts`: `prettyUrls: false`, `location: https://thruflo.com`, markdown-it `html: true`. Verify current Lume version and plugin APIs on lume.land before writing config. **Verify:** `deno task build` succeeds; `_site/index.html` exists.

### M1 — Legacy import
- [x] **T1.1** `scripts/import-legacy.ts` (Deno; deterministic; re-runnable; overwrites `src/archive/` and `src/_data/redirects.json`). Parse both XML files (entity-decoded). For each post write `src/archive/<id>-<slug>.md` with frontmatter: `title` (per `title_rule` in manifest), `date` (date-gmt ISO), `url: /post/<id>/<slug>`, `layout: layouts/legacy-post.vto`, `legacy: {id, type, slug, format}`, `tags`, plus type fields (`link_url`, `quote_source`, `conversation`, `video`). Body is verbatim HTML with fix-ups from `migration-spec.md`: rewrite internal links (thruflo.com / thruflo.tumblr.com / cl.o.se → root-relative canonical), normalise `<!-- more -->`, inline the 4 gists from `legacy/research/gists/`, replace dead SlideShare objects, swap the YouTube embed to nocookie, fix the in-page `#actions` anchor. Emit the redirect map for every §4 redirect row. **Verify:** 62 files; the manifest's id set equals the file id set; spot-render 3 posts of different types.
- [x] **T1.2** `scripts/fetch-legacy-media.ts`: from `legacy-media.json`, download every live image (prefer `data-orig-src`) to `src/media/legacy/<id>/<basename>`. Try Wayback (`web.archive.org/web/2id_/<url>`) for the dead ones (2 are known recoverable: posts 16353208336, 15455625970). Write a `media-map.json` (old URL → local path | `LOST`). Import consumes it: local `src`, or a `<figure class="lost">` placeholder. **Verify:** count downloaded vs expected logged; zero remote image refs in `src/archive`. *If network fetches are blocked by the permission classifier, log BLOCKED, ask the user to allow it, and continue with other tasks.*
- [x] **T1.3** Manual-attention posts (11, listed in `migration-spec.md` §8). Resolve each and log the resolution per post: 56330542825, 10442291777, 13978467678, 711528353, 1058182569, 7115413149, 5665958762, 548437735, 546581363, 921673055, 19444400150. Where a call needs the author (e.g. a truncated reblog), apply the least-destructive fix and add it to §8 Open questions.

### M2 — Design & layouts
- [x] **T2.1** Fonts (Inter var + mono, OFL, self-hosted) and `styles/site.css` implementing §6 tokens and prose styles.
- [x] **T2.2** Layouts: `base`, `post`, `legacy-post` (per-type bodies + banner), `page`, `redirect` (stub template). Partials for header, footer, head-meta, post-list.
- [x] **T2.3** Pages: `/` (new posts + archive link), `/archive` (intro note `TODO(author)` → year groups with month anchors), `/about` (placeholder `TODO(author)`), `404`. **Verify:** visual check of home, archive, one legacy post of each type, the new post and about. Use a screenshot tool if available, otherwise log that this check was done by reading the HTML only. Typographic QA checklist: measure, rhythm, figure/blockquote/code spacing, long URLs wrap (`overflow-wrap: anywhere` in prose), no horizontal scroll at 360px.

### M3 — New content
- [x] **T3.1** Copy the draft per Hard rule 1 into `src/posts/the-engines-are-coming.md`. Add frontmatter: `title: The engines are coming`, `date: <today>`, `draft: true`, `description: TODO(author)`. The body is the copied text **unchanged** (no copy edits). Drafts are visible in `dev` only. **Verify:** source hash unchanged; body diff vs source is empty.

### M4 — Feed, redirects, SEO plumbing
- [x] **T4.1** `rss.page.ts` per §5 → `_site/rss` (extensionless) + `_site/rss.xml`. Validate XML well-formedness, then compare GUIDs vs `legacy/research/live/rss.xml`.
- [x] **T4.2** `redirects.page.ts`: from `redirects.json` emit HTML stubs at exact paths (`post/<id>.html`, `post/<id>/<slug>/amp.html`, old-slug `.html`, the 6 pre-Tumblr `.html` paths verbatim, `archive/<yyyy>/<m>.html`). Also emit `_redirects` (Netlify/CF, 301s, plus `/tagged/*` and `/page/*` splats) and `_headers` (`/rss` content-type, long cache for `/fonts/*` and `/media/*`).
- [x] **T4.3** `sitemap.xml` (canonical URLs only, no stubs), `robots.txt`, favicon, `og-default.png`.

### M5 — Verification
- [x] **T5.1** `scripts/check.ts`: assert every §4 row against `_site` (file existence and stub targets) **and** against a running Caddy preview (status codes, no-redirect 200s for canonical URLs, `/rss` content-type). Also check internal links and the banned-hosts grep. Exit non-zero on any failure. **Verify:** `deno task build && deno task check` is green; paste the summary line into the Status log.
- [x] **T5.2** Spot-validate HTML (e.g. `deno run npm:html-validate` on a sample) and feed (well-formed XML + required elements). Fix issues.

### M6 — Deploy-readiness (agnostic)
- [x] **T6.1** `deploy/railway/Dockerfile` (multi-stage: Deno build → Caddy serve `_site`) + `Caddyfile` (`try_files {path} {path}.html {path}/index.html`, redirects from the map, `/rss` header, 404 handling, www→apex). `deploy/netlify/netlify.toml` (build cmd with Deno, publish `_site`). **Verify:** `docker build` if Docker is available, else `caddy run` locally against `_site` (that's already what `check` uses).
- [x] **T6.2** `README.md`: dev/build/check commands, how to write a post (frontmatter, drafts, images in `src/media/<slug>/`), deploy on Netlify, Railway or any static host, and a **DNS cutover checklist**: keep the Tumblr blog alive until cutover; after the DNS switch run `check` against production; confirm `/rss` and the FeedBurner URL; www→apex; Search Console sitemap resubmit.
- [x] **T6.3** Final pass: re-run the full check, update §0 if reality diverged, list remaining `TODO(author)` items in §8, and mark the plan **DONE**.

## 8. Open questions / author TODOs (loop appends; user resolves)

- Archive intro note copy, About page copy, site description, new post `description` (all `TODO(author)`).
- Editorial flag on the draft (not changed by the loop): Montgomery (Trefaldwyn) is in Powys, **Wales**. The draft calls it "the first English town". There is also a placeholder `X, Y, Z` in the funding paragraph.
- Pre-Tumblr content (2009 blog, Squarespace `/legacy/`, `/wrong-problems/`, `/london/`): most posts survive only in Wayback (`legacy/research/url-inventory.md` §b). Out of scope for v1. Resurrect later?
- Old `/about` and `/recommendations` text recovered in `legacy/research/wayback/`. Not republished.
- T1.3 author questions (detail: `scripts/t1.3-resolutions.md`): (a) originals of the 6 LOST images (posts 13978467678, 7115413149 ×2, 5665958762, 548437735, 546581363)? (b) 921673055: relink "vapourware" to the Wayback copy of the 2010 index page (dead `/wrong-problems/` link removed)? (c) 19444400150 (truncated excerpt): inline the full Wayback text instead of the linking note; is the note wording OK? (d) 711528353, 1058182569: embed SlideShare's modern iframe (third-party code) instead of link + note?
- `TODO(author)` markers outside the archive: `src/_data/site.ts` (site description, also shown as the RSS channel description), `src/index.vto` (empty-state line), `src/archive.vto` (intro note), `src/about.md`, `src/_includes/layouts/legacy-post.vto` (banner copy), `src/posts/the-engines-are-coming.md` (`description`; still `draft: true` — flip to publish).
- Alt text: 19 html-validate errors remain, all image-only links with empty `alt` in 8 legacy posts. Needs author-written alt text (add via import OVERRIDES).
- Not verified until the first Railway Websites deploy (run `deno task check --base <railway-url>`): Railpack runs `deno task build` (else set the build command; output dir `_site`); Railway serves `/x` from `x.html` (critical for the 62 legacy URLs); `_redirects` 301s win over stub files at the same path (stubs are the meta-refresh fallback either way).
- Minor: 3 inlined gists differ from `legacy/research/gists/` in trailing whitespace only (T5.2 finding; T1.1 reported byte-match). Harmless; tidy if wanted.
- Ideas (post-v1): per-post OG images, `/feed.xml` alias, privacy-friendly analytics.

## 9. Research artefacts (read on demand; don't load wholesale)

- `legacy/research/migration-spec.md`: import approach, per-type field mapping, fix-ups, media, the 11 manual posts (§8 of that file).
- `legacy/research/url-inventory.md`: every historical URL pattern, redirect set, feed history, recovered page text.
- `legacy/research/legacy-manifest.json|csv`: per-post facts (id, slug, title rule, tags, media, embeds, attention).
- `legacy/research/legacy-media.json`, `legacy-internal-links.json`, `gists/`.
- `legacy/research/live/rss.xml`: today's Tumblr feed (GUID reference). `live/feedburner-thruflo.xml`, `live/sitemap.xml`.
- `legacy/research/wayback/`: recovered pre-Tumblr and old-page text. `cdx/`: raw Wayback listing + buckets.
- Scripts `analyse.py`, `mdrisk.py`, `dump.py`, `scripts/` are reference only (`python3 -I`).

## 10. Orchestration protocol (main session = orchestrator)

- **Main session orchestrates; it doesn't implement.** It reads PLAN.md, dispatches tasks, integrates results, ticks tasks and updates the log. It never reads large files, dumps or build output itself.
- **Budget:** a hard cap of 200k tokens per agent, main session included. Before the cap, write status and next steps to the Status log, commit, and stop.
- **Sub-agents:** always `model: "opus"`. Use `general-purpose` for any agent that writes files. Spawn independent tasks in parallel in one message. Rely on completion notifications; never poll or read agent transcripts.
- **Small units:** one task (or sub-task) per agent. For a large task, the agent acts as an orchestrator itself and delegates sub-units under the same rules.
- **Briefs are self-contained:** goal, the PLAN.md sections and research files to read (paths, not contents), scope limits, verification required, and the hard rules in §2. **Copy this protocol section into every brief** so token rules propagate down the hierarchy.
- **Return contract:** a result of ≤200 words: what changed (file paths), the verification command and its result, and blockers or open questions. Details go into files, not into the reply.
- **Token hygiene for every agent:** read only what's needed (grep or targeted line ranges, never whole large files); keep command output short (`| tail`, `-q`, counts); no re-deriving facts already in PLAN.md or the research.

## 11. Status log (append-only, newest last)

- 2026-12-10 — Planning session. Fetched the Tumblr v1 API (62 posts) into `legacy/tumblr-api/`. Sub-agent audits: content migration (`migration-spec.md`) and URL/feed history (`url-inventory.md`), copied to `legacy/research/`. Decisions D1–D11 recorded. Toolchain present: deno 2.6.10, caddy, node. Draft source sha256 at planning time: `1dcc10d9…b21302` (still being edited by the author, so re-hash at T3.1). Next: T0.1.
- 2026-12-10 — T0.1 done (orchestrator). Initial commit `6c1e0a6` on `main` (PLAN.md, legacy/, .gitignore: `_site/`, `.DS_Store`; deno.lock kept). Work continues on branch `rebuild`. Evidence: `git log --oneline` → 1 commit; `git branch` → rebuild.
- 2026-12-10 — T3.1 done. Draft copied (cp) to `src/posts/the-engines-are-coming.md` with frontmatter (title, date 2026-12-10, draft:true, description TODO(author), url /the-engines-are-coming, layout layouts/post.vto). Source sha256 before = after = `7f2cfc6e4eb3b23e292c36f6cb8d55be49ba3150f24bf7296d264c8319e516d3`. `tail -n +9 target | diff - source` → exit 0 (orchestrator re-verified). Source had no frontmatter/H1; leading blank line and no trailing newline preserved.
- 2026-12-10 — T0.2 done. Lume **v3.2.5** (deno.land/x; lume.land install docs now lean Node/npm, Deno setup still works). `deno.json` tasks dev/build/serve/check/import/media; `_config.ts` (prettyUrls:false, markdown html:true, typographer/linkify off, site.copy for styles/fonts/media/statics); `deploy/railway/Caddyfile` (SITE_ROOT/PORT env, default `_site` :8787); stub `scripts/check.ts`; `src/_data/site.ts`; placeholder `src/index.vto`. **Convention:** frontmatter `url:` is extensionless; a `site.preprocess` rewrites `url` → `<url>.html` (output path, keeps `search.pages()` working) and stores the clean URL in `page.data.canonical`. Layouts/feed/sitemap must use `canonical`, never `url`. Lume's sitemap plugin would emit `.html` URLs → sitemap must be a custom page. Evidence: `deno task build` → `_site/index.html`; throwaway `/post/1/x` → `_site/post/1/x.html` with canonical `/post/1/x`; `caddy validate` → Valid; live Caddy `/rss` → `application/rss+xml`, `/post/1/slug` 200 from `.html`, unknown → 404 page.
- 2026-12-10 — T2.1 done. Fonts (Fontsource `@fontsource-variable/{inter,jetbrains-mono}@5.3.1`, latin): `inter-var.woff2` 72.9 KB (preload only this), `inter-var-italic.woff2`, `jetbrains-mono-var.woff2`; OFL licences + `src/fonts/README.md` (sources, sha256). `src/styles/site.css` 12,945 B (<15,360), postcss parse OK. Contrast on bg: text 12.81, text-2 5.99, accent 8.50, code comments 4.56. Class list documented at top of CSS (`.wrap`, `.site-header`, `.wordmark`, `.site-nav`, `.prose`, `.post-header`, `.legacy-banner`, `.post-list`, `.year-group`, `figure.lost`, `.note`, `.gist-link`, `dl.chat`, `.video`, …). Follow-ups: `site.ignore("fonts/README.md")`; `↗` not in latin subset (system fallback); 360px check pending T2.3.
- 2026-12-10 — T1.2 done. `scripts/fetch-legacy-media.ts` → 39 images in `src/media/legacy/` (4.3 MB; 36 direct incl. 3 S3 originals for 56330542825, 3 via Wayback CDX lookup since bare `web/2id_/` 404'd/520'd: 16353208336, 15455625970, 10241524277 full-size). **LOST: 6** (13978467678, 7115413149 ×2, 5665958762, 548437735, 546581363). `scripts/media-map.json` 53 sorted keys. Idempotent (3rd run: no downloads, no diffs). Re-runs retry 9 dead URLs (~1 min).
- 2026-12-10 — T1.1 done. `scripts/import-legacy.ts` → 62 `src/archive/*.md` (44 regular, 9 link, 7 quote, 1 conversation, 1 video) + `src/_data/redirects.json` (159 × 301: 62 `/post/<id>`, 62 amp, 3 old slugs, 6 pre-Tumblr, 26 months). Deterministic (3 runs, same combined sha256 `8d27bb3e…`); manifest id set == file id set. Banned hosts / `<script` / `<object` / `data-orig` in src/archive: 0 (orchestrator re-grepped: 0 files). markdown-it html:true: every token html_block, output == source modulo whitespace; 4 gists byte-match. Legacy files set `templateEngine: [md]`; quote bodies include source; conversation as `{label,name,phrase}`; CSS classes `figure.lost`, `p.note`, `p.gist-link`, `div.video`. T1.3 items in `scripts/import-notes.md`.
- 2026-12-10 — T2.2 done. `src/_includes/layouts/{base,post,legacy-post,page,redirect}.vto`, `partials/{head-meta,header,footer,post-list}.vto`; `_config.ts` + `site.ignore("fonts/README.md")`. Conventions: post-list `{{ include "partials/post-list.vto" { posts, monthAnchors } }}` (needs date/canonical/title; `monthAnchors` → `id=yYYYY-MM` on first entry per month); dates UTC YYYY-MM-DD (no date plugin); pages use `layouts/page.vto` + title; redirect stubs `layout: layouts/redirect.vto`, `to:`; `.page.ts` stubs must set `.html` in their own url (preprocessor only rewrites .md/.vto). Evidence: `deno task build` green, 62/62 legacy pages have banner; drafts build: engines post canonical + og:url `https://thruflo.com/the-engines-are-coming`, single font preload, RSS link. Checked conversation, all 7 quotes, link, video (no photo type in corpus).
- 2026-12-10 — T4.3 done. `src/sitemap.page.ts` (canonical absolute URLs; skips stubs/404/drafts/non-HTML; lastmod = post date, static pages = newest post date for reproducibility), `src/robots.txt`, `src/favicon.{ico,svg}`, `src/og-default.png` (1200×630, 14 KB), icon links in head-meta; `site.copy("favicon.svg")`. Images generated by `scripts/gen-icons.py` (fontTools outlines from inter-var.woff2 → rsvg-convert; ICO hand-built). Evidence: `xmllint --noout` OK, 65 URLs, no `.html` in `<loc>`; `file` → ICO / PNG 1200x630.
- 2026-12-10 — T4.1 done. `src/rss.page.ts` → `_site/rss` + `_site/rss.xml` (byte-identical). `renderOrder = 1`, reads rendered bodies via `page.data.children`; root-relative URLs absolutised; drafts excluded even with LUME_DRAFTS. Evidence: `xmllint --noout` OK; 20 items with all required elements; legacy GUIDs vs `legacy/research/live/rss.xml`: 20 overlap, **0 mismatches**; new-post GUID form verified on a throwaway copy (`isPermaLink="true"`).
- 2026-12-10 — T4.2 done. `src/redirects.page.ts` (validates map; fails build on bad/duplicate/non-301) emits 159 stubs (layouts/redirect.vto), `_redirects` (161 lines incl. `/tagged/*`, `/page/*`), `_headers` (rss content-type, immutable cache fonts/media), `_caddy/redirects.caddy` (161 `redir`). Caddyfile imports `{$CADDY_REDIRECTS:../../_site/_caddy/redirects.caddy}`; `_redirects`/`_headers`/`_caddy/*` 404 on Caddy; `/rss.xml` also rss content-type. Evidence: `caddy validate` OK; live preview 159/159 → 301 exact target, tagged/page → /archive, 62 canonical + /archive 200 no redirect, /rss `application/rss+xml`; with 301s off, `/post/<id>` serves stub (not dir). **Risk:** on Netlify, stub files may shadow plain 301 rules (meta-refresh instead of 301) — resolve in T6.1.
- 2026-12-10 — T1.3 done. Per-id `OVERRIDES` in `scripts/import-legacy.ts` (each asserts its expected match count; fails import otherwise). New fixes: 56330542825 (un-nested 3 figures), 10442291777 (`<p><a><figure>` → `<figure><a>`), 7115413149 (lost-image caption no longer raw Amazon URL), 921673055 (dead own-domain `/wrong-problems/` link removed, word kept; no Wayback capture), 19444400150 (excerpt verbatim + note linking a verified Wayback copy). Other 6 confirmed handled by T1.1/T1.2. Resolutions: `scripts/t1.3-resolutions.md`; author questions added to §8. Evidence: two `deno task import` runs → same src/archive hash `10577391…`; `deno task build` green; banned hosts 0; fixes grepped in all 11 built pages. Note: migration-spec `00:/` tag doesn't exist in source (only `00`).
- 2026-12-10 — T2.3 done. `src/index.vto` (new posts newest first + archive link; empty state "No new posts yet." TODO(author)), `src/archive.vto` (intro TODO(author); `section.year-group#yYYYY` + month anchors), `src/about.md` (TODO(author)), `src/404.vto`. D2 collision check in `_config.ts` (fails build on reserved first segment or duplicate URL; tested `/archive`, `/rss`, `/post/1/x`, `/index`, dup → fail; `/about-me` → pass). CSS (13,096 B): footer width fix, year-group gap, `--breakout` 80ch→50rem. Evidence: 62 unique archive links; 26/26 month anchors present; **visual check by headless-Chrome screenshots** at 1280 and 360px (home, archive, about, 404, draft post, legacy regular/link/quote/conversation/video, gist, YouTube); `scrollWidth ≤ viewport` on all. Gap: build-time syntax highlighting not wired yet (§6) → T5.2.
- 2026-12-10 — T5.1 done. `scripts/check.ts`: expected redirects derived from the contract (manifest + §4 lists + 26 months from date_gmt), then compared with redirects.json. Phase A = every §4 row on `_site` (canonicals, stubs + targets, anchors, feed + GUIDs, autodiscovery, `_redirects`/`_headers`, internal links, banned hosts). Phase B = live Caddy on free port (statuses, Locations, no-redirect 200s, content-types, 404), always stopped. `--base <url>` = live-only against a deployed site; `--verbose`. Evidence: `deno task build && deno task check` → **`check: 1602 passed, 0 failed`**, exit 0; fault injection caught 12 classes of breakage; Caddy emits fragment `Location: /archive#y2009-04`. Final orchestrator re-run pending after T5.2/T6.1.
- 2026-12-10 — T6.1 done (docker build **not run**: Docker daemon stopped; used the allowed fallback). `deploy/railway/Dockerfile` (deno 2.6.10 build → caddy:2; SITE_ROOT/CADDY_REDIRECTS/PORT absolute), `.dockerignore`, `deploy/netlify/netlify.toml` (installs Deno, `REDIRECTS_FORCE=true`), Caddyfile www→apex 301. Redirect decision: Cloudflare Pages follows `_redirects` regardless of matching assets and rejects `301!` → default plain `301`; Netlify won't shadow existing files → `REDIRECTS_FORCE` emits `301!` (161 rules); stubs remain D7 fallback. Netlify: leave Base directory empty, set Package directory `deploy/netlify` (or copy toml to root). Evidence: build + `caddy validate` OK; simulated Netlify build (fake HOME) → `_redirects` 161 × `301!`; local Caddy with container env: 200s, 301s (post id/amp/pre-Tumblr/tagged), rss content-type, www → `https://thruflo.com/…` one hop, 404, `_redirects` hidden. Untested: real Netlify, real container.
- 2026-12-10 — T6.2 done. `README.md`: intro/stack, quick start (task table, when to re-run import/media, OVERRIDES rule, icon regen), writing a post, URLs & redirects, deploy (Netlify, Cloudflare Pages, Railway, any static host), 10-item DNS cutover checklist (FeedBurner `https://feeds.feedburner.com/thruflo`), author TODOs. Evidence: all 6 `deno task` names exist; every backticked repo path `test -e` OK; build green; `deno task dev` serves `http://localhost:3000/`. Unconfirmed: Deno availability in Cloudflare Pages build image; icon deps inferred (script not re-run).
- 2026-12-10 — T5.2 done. Build-time highlighting via a small processor in `_config.ts` (highlight.js 11.11.1, explicit `language-*` only; Lume `code_highlight` rejected: re-serialised 225/280 files). 4 gist blocks highlighted (442 spans); 12 unlabelled legacy blocks plain; text of all 16 `<pre>` unchanged. `.htmlvalidate.json` (recommended minus 4 legacy-style rules). Sample of 15 pages: 64 → 3 errors; all 225 pages: 19 errors, all empty-alt image links in 8 legacy posts (author TODO). Fixes: `<!DOCTYPE html>` in base/redirect layouts; import adds `alt=""` to 4 alt-less images, YouTube iframes get `title`, drop `frameborder`. Feed re-validated (xmllint OK, 20 items, 20/20 GUIDs match).
- 2026-12-10 — T6.3 done (orchestrator). `rm -rf _site && deno task build` → 280 files; `deno task check` → **`check: 1602 passed, 0 failed`**, exit 0; no Caddy left running. `deno task import` re-run → no drift vs T5.2 output. Draft source sha256 still `7f2cfc6e…516d3`, body diff empty. §0 updated (highlighting, Netlify `301!`); §8 updated with TODO(author) locations, alt-text, unverified infra. **Plan DONE.**
- 2026-12-12 — Post-DONE fixes (user report). (1) Dev server: `/archive` 301'd to `/archive/` (404) because the `archive/` dir of month stubs shadowed `archive.html` in Lume's server (Caddy was fine). Fix: dev-only `site.options.server.middlewares` entry in `_config.ts` mirroring Caddy `try_files {path}.html`. (2) RSS omitted the draft post in dev: feed now honours `LUME_DRAFTS` like the rest of the site; production build still excludes drafts. Evidence: dev `/archive` 200 (62 links), `/archive/2009/4`, `/post/<id>`, canonical post 200, `/nope` 404; dev `/rss` includes `<guid isPermaLink="true">https://thruflo.com/the-engines-are-coming</guid>`; prod `rm -rf _site && deno task build && deno task check` → `check: 1602 passed, 0 failed`, draft absent from `_site/rss`.
- 2026-12-12 — Deploy target changed to **Railway Websites** (user; launched 2026-12-10: free static CDN hosting, Railpack build with output-dir setting, honours `_redirects`/`_headers`, ≤2,048 routing rules). Removed `deploy/` (Dockerfile, Caddyfile, netlify.toml), `.dockerignore`, `deno task serve`, `_caddy/redirects.caddy` and `REDIRECTS_FORCE`/`301!`. `scripts/check.ts`: default = static checks on `_site`; `--base <url>` = live checks against a deployed site (no local server). README deploy + cutover sections rewritten for Railway. Evidence: `rm -rf _site && deno task build` → 279 files; `deno task check` → **`check: 1307 passed, 0 failed`** (drop from 1602 = removed local-Caddy assertions); `_redirects` 161 plain `301`; caddy/docker grep outside PLAN.md/legacy → 0.
