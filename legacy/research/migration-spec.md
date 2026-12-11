# Legacy Tumblr → static blog: migration spec

Source: `legacy/tumblr-api/read-0-50.xml`, `read-50-100.xml` (Tumblr v1 `/api/read`, 62 public posts, 2009-04-28 → 2014-04-09). Analysis date 2026-12-10.
Artefacts (all in `legacy/research/`):

| File | What |
|---|---|
| `legacy-manifest.json` | Per-post manifest (62 rows, sorted by date). Fields: id, type, format, date_gmt, date_local, unix_timestamp, slug, url, url_with_slug, title, title_rule, title_derived, tags, word_count, has_images/image_count, has_embeds/embed_kinds, gist_ids, has_code, has_more_break, internal_links, external_link_count, note_count, source_flags (bookmarklet/feed/reblog), html_problems, inline_styles, markdown_remnants, attention, link_url / quote_source_html / video_players |
| `legacy-manifest.csv` | Flat subset of the above |
| `legacy-media.json` | Every media ref (img/iframe/object/embed/script/data-orig-src) with post id, host, liveness status |
| `legacy-internal-links.json` | Every internal / same-site link found in post HTML |
| `gists/` | Content of the 4 gists embedded in post 13978467678 (fetched via GitHub API) |
| `analyse.py`, `mdrisk.py`, `dump.py` | Reproducible scripts (`python3 -I analyse.py` regenerates manifest/media/links). `dump/<id>.txt` = decoded fields per post for eyeballing |

---

## 1. Recommendation (conclusion first)

**Import the API's rendered HTML verbatim as the body of a `.md` file with YAML frontmatter, apply a small scripted set of fix-ups (URL rewrites, media localisation, more-break normalisation), and hand-fix 11 posts. Do not run an HTML→Markdown converter.**

Why (lowest fidelity risk):
1. **The HTML is already clean.** 60/62 posts were authored in Markdown, so the HTML uses only 21 tag types (`p a li img em blockquote code ul pre h2 h3 h4 figure script figcaption ol param strong iframe object embed br`). Nothing is gained visually by converting; everything renders identically as raw HTML.
2. **Conversion would lose or mangle things that matter here**: `id="actions"` target used by an in-page link (3441922573); `<figure>/<figcaption>` (5 figures, 1 nested); 2 iframes, 2 Flash objects, 4 gist `<script>`s; 6 inline `style=` attrs; `data-orig-src` pointers to full-res originals. turndown/pandoc either drop these or pass them through as raw HTML anyway, so you'd get mixed output with no fidelity gain and a new class of diff to verify.
3. **Raw HTML inside CommonMark `.md` is safe for this corpus** (checked by `mdrisk.py`): every block starts with a tag at column 0; no blank-line-separated bare text inside HTML blocks; all 4-space-indented lines (`    <figure …>`) sit inside an open HTML block; the only blank lines inside elements are within `<pre>` (CommonMark type-1 block, safe). Intraword underscores (`pyramid_assetgen`, `DB_SETTINGS`) are inside HTML blocks so are not parsed as emphasis.
4. **No language hints exist to preserve**: the 12 `<pre><code>` blocks (4 posts) have no class; there are no tables, no footnotes, no `<sup>`.

Constraints this places on the SSG:
- Render with raw HTML **enabled** and **unsanitised** (Hugo: `markup.goldmark.renderer.unsafe = true`; Astro `.md` is fine; Eleventy markdown-it `html: true`). **Not MDX** — `class=`, `style="…"`, `<br/>`, `<!-- -->`, `<param>` and `{` in code would break JSX parsing.
- Disable typographer/smartypants for legacy posts or accept that it is a no-op (text is already curly-quoted via entities/UTF-8).

Alternative (only if editable Markdown source is a goal): Tumblr API **v2** `GET /v2/blog/thruflo.com/posts?filter=raw` documents returning the *as-entered* Markdown for `format=markdown` posts. Not tested here (needs an API key). Caveat: Tumblr has re-processed at least 2 posts (2019-era `tumblr_inline_pk0rm…` image rehosting and `<figure class="tmblr-full" data-orig-*>` markup in 56330542825 and 10442291777), so "raw" may already be HTML for those. If pursued, gate every converted post with a render → normalised-DOM diff against the v1 HTML; fall back to HTML on any diff.

---

## 2. Counts

| | |
|---|---|
| Posts | 62: Regular 44, Link 9, Quote 7, Conversation 1, Video 1 |
| Format | markdown 60, html 2 (558783080, 546372782 — both feed-imported Link posts; difference is irrelevant to the HTML we receive) |
| Words (text content, all fields) | ~21.4k; largest 6415875710 (2.7k) |
| `<!-- more -->` breaks | 27 posts (26 bare, 1 wrapped as `<p><!-- more --></p>` in 56330542825) |
| Images | 44 `<img>` in 20 posts; 36 on Tumblr CDN, 8 on other hosts (7 dead) |
| Embeds | 5 posts: 2 YouTube iframes (live), 2 SlideShare Flash (dead), 1 post with 4 gists (live) |
| Code | 4 posts, 12 `<pre><code>` (no language classes) |
| Internal links | 12 to other posts/old site + 1 in-page anchor (§5) |
| Tags | 70 distinct; 28 posts untagged |
| Duplicate slugs / empty titles / private or draft flags | none / none (after title rule) / none in dump |

---

## 3. Frontmatter + body mapping

File naming: `content/posts/legacy/<id>-<slug>.md` (id prefix guarantees uniqueness and sorts nothing important; use date prefix instead if the SSG prefers).

Common frontmatter (all types):

```yaml
---
title: "…"                    # YAML-quote always: titles contain ':', '&', '#', apostrophes
date: 2014-04-09T13:51:02Z     # from unix-timestamp, UTC. (`date` attr is Europe/Dublin local)
slug: the-shift-to-post-purchase-manufacture
permalink: /post/82192044143/the-shift-to-post-purchase-manufacture   # exact Tumblr URL path
aliases: [/post/82192044143]   # Tumblr served /post/<id> too; emit a redirect
tumblr:
  id: "82192044143"            # string: ids up to 8.2e10 exceed int32
  type: regular                # regular|link|quote|chat|video
  format: markdown
  note_count: 0
  via: bookmarklet|feed|reblog # only if source_flags present
tags: ["…"]                    # verbatim Tumblr tags (see §6 for slugging issues)
legacy: true
title_derived: false           # true → template may hide the <h1> (quotes etc.)
---
```

Per type (field names are v1 XML element names; all `*-text/-body/-description/-source/-caption` values are entity-escaped HTML in the XML — ElementTree decodes one level, leaving HTML):

| Type (n) | title | type-specific frontmatter | body |
|---|---|---|---|
| Regular (44) | `regular-title` (plain text, no entities; all 44 present) | — | `regular-body` HTML verbatim |
| Link (9) | `link-text`; if missing (1: 580921109) derive from `link-description` | `link: <link-url>`; `via:` reblog/feed URL if present | `link-description` HTML. Template renders title as `<a href=link>`. |
| Quote (7) | **Derived**: plain text of `quote-text`, first sentence (split at `. ! ? :`), trailing punctuation stripped, ≤80 chars at word boundary + `…`. Mirrors how Tumblr derived these slugs. | `source_url:` first href in `quote-source` (optional) | `<blockquote>` + `quote-text` (wrap in `<p>` if not already — 5/7 are bare text) + `quote-source` HTML after it (1–3 `<p>`s; 18489148914's "source" is actually 3 paragraphs of commentary — keep as body, not attribution) |
| Conversation (1) | `conversation-title` ("Ford's horse") | — | Build from `<conversation><line name label>`: `<dl class="chat"><dt>tav</dt><dd>…</dd>…</dl>` or `<p><strong>tav:</strong> …</p>` per line. HTML-escape line text (it is plain text, not HTML). |
| Video (1) | Derived from `video-caption` ("Why Accountants Don’t Run Startups") | `video_provider: slideshare`, `video_url: https://www.slideshare.net/sblank/greycroft-why-accountants-dont-run-startups` | Replacement for dead player (see §4) + `video-caption` HTML. Ignore the 3 `video-player` size variants; `video-source` holds the original 425×355 embed. |

Derived titles produced by the rule (check/override by hand): 551659934 "Hanging around, messing around and geeking out"; 570802209 "What your fiercest rival does badly, do incredibly well"; 580921109 "Source code in progress on Business Development with Version Control"; 627805550 "Within 6 hours deserts receive more energy from the sun than humankind…"; 711528353 "Why Accountants Don’t Run Startups"; 849034334 "it’s hard to do a really good job on anything you don’t think about in the…" (consider capitalising); 977827914 "Companies should stick to one of three types of activities"; 1042249248 "I can hear the cries of developers around the world as I write this"; 18489148914 "Whoever takes the decisions bears the risk".

---

## 4. Scripted fix-ups (apply to every post, in this order)

1. **More-break**: replace `<p><!-- more --></p>` and `<!-- more -->` with the SSG's separator on its own line with blank lines around it (Hugo needs exactly `<!--more-->`).
2. **Internal URL rewrite** (§5): `http://cl.o.se/post/…` and `http(s)://(www.)thruflo.com/post/…` → root-relative `/post/…`; old 2009 `.html` URL → its `/post/` URL; strip `#comment-…` fragments.
3. **Media localisation**: download every image in `legacy-media.json` + the image-file hrefs listed below to `/media/legacy/<post-id>/<basename>`; rewrite `src`/`href`. Tumblr CDN needs `Accept: image/*` (a browser-style Accept returns an HTML "Tumblr: Image" wrapper). For 56330542825 prefer the S3 `data-orig-src` originals (verified live, e.g. 1335×683 vs Tumblr's 540px), then drop `data-orig-*` attrs.
4. **Protocol**: `//www.youtube.com/embed/…` and `http://www.youtube.com/embed/…` → `https://www.youtube-nocookie.com/embed/…` (both videos verified live via oEmbed: Mlt6kaNjoeI "Alastair Parvin: Architecture for the people by the people" (TED); OoJHP-zQAuA "Hugh Grant on hacking").
5. **Gists** (13978467678): replace each `<script src="https://gist.github.com/<id>.js">` with `<pre><code class="language-python|coffeescript">` of the saved file in `gists/` (HTML-escaped) plus a "View on GitHub" link. Avoids `document.write` embeds; all 4 gists are owned by `thruflo` and are live today.
6. **Quote/link literal `&gt;`**: `<p>&gt; “…”</p>` → `<blockquote><p>“…”</p></blockquote>` (2 occurrences: 56330542825, 10442291777). Original Markdown blockquote failed to render on Tumblr.
7. Leave entities, curly quotes, `class="tmblr-full"`, `style=` and `<br/>` as-is (harmless); optionally strip `tmblr-full` classes and the `background-color: white` style.

---

## 5. Internal cross-links that must keep working

Found in post HTML (`legacy-internal-links.json`):

| From post | href | Action |
|---|---|---|
| 7488021523 talk-format | `/post/7115413149/pull-strategy` | keep |
| 7115413149 pull-strategy | `/post/6971464134/web-strategy-authority` | keep |
| 6971464134 web-strategy-authority | `/post/997940379#comment-70785432` | Disqus comment anchor is dead → `/post/997940379/why-ad-agencies-are-no-longer-in-charge` (manual: the link text cites Lucy Kimbell's comment, which is not migrated) |
| 3701380098 how-to-write-a-proposal | `/post/1058182569/how-made-by-many-work` | keep |
| 1380001158 a-new-kind-of-business | `/post/921673055/in-the-beginning` | keep |
| 1019549579 a-groovy-kind-of-love | `http://cl.o.se/post/997940379/why-ad-agencies-are-no-longer-in-charge` | rewrite to `/post/…` |
| 772868825 value-development | `http://cl.o.se/post/711528353/why-accountants-dont-run-startups` | rewrite |
| 753796803 gaining-execution-intelligence | `http://cl.o.se/post/753796803/…` (self-link wrapping its image) | rewrite (or unwrap) |
| 580921109 (Link) | `http://cl.o.se/post/561413499/business-development-with-version-control` | rewrite |
| 580897800 stable-states | `http://cl.o.se/post/573571142/a-simple-agency` | rewrite |
| 6415771652 tav-describes-pecus-html | `http://www.thruflo.com/2009/04/29/its-about-actualisation.html` | rewrite → `/post/6415875710/its-about-actualisation` |
| 921673055 in-the-beginning | `http://thruflo.com/wrong-problems/2009/10/25/espra-trustmap.html` | **dead**: post not in corpus; Wayback availability API has no capture → unlink or keep as plain text (manual) |
| 3441922573 using-the-web-in-a-repressive-regime | `#actions` | keep; target `<h3 id="actions">` survives only because body stays HTML |

`cl.o.se` was the blog's 2010 domain; all 5 targets exist in the corpus.

No body links to `/tagged/…`, `/archive`, `/page/N`, `/rss` or `/search`. Routes to serve anyway (inbound links / old feeds), in priority order:
1. `/post/<id>/<slug>` — canonical, required (62).
2. `/post/<id>` and `/post/<id>/` — Tumblr served these; redirect to canonical (62).
3. Optional: `/tagged/<tag>` (Tumblr used `/tagged/business-design` and `/tagged/business%20design`), `/archive`, `/rss` → new feed.
4. Optional: pre-Tumblr URLs for the 3 imported 2009 posts, confirmed in Wayback CDX: `/2009/04/29/its-about-actualisation.html`, `/2009/06/09/tav-describes-pecus.html`, `/2009/08/04/the-birth-of-networked-representation.html` → redirect to their `/post/` URLs. (Tumblr itself did not serve these.)

---

## 6. Media inventory

### 6a. Tumblr CDN (36 `<img>` in 13 posts) — download and self-host
All `64.media.tumblr.com`; sampled 3 URL styles (legacy `tumblr_<key>.png`, `tumblr_inline_…_540.png`, hashed `/s540x810/…png`) — all live. Full list with post ids in `legacy-media.json` (filter `host == 64.media.tumblr.com`). Posts: 753796803, 772868825 (2), 921673055, 926966187 (4), 997940379 (5), 1052432141, 1075891283 (4), 1380001158 (2), 3441922573 (5), 3701380098 (2), 10241524277 (3), 10442291777 (2), 56330542825 (4, use S3 originals instead). Optional: for legacy `tumblr_<key>.ext` try the `_1280` suffix for larger renditions.

### 6b. Non-Tumblr media (liveness checked 2026-12-10)

| Post | Ref | URL | Status → action |
|---|---|---|---|
| 56330542825 | figure/img `data-orig-src` ×3 | `s3-eu-west-1.amazonaws.com/thruflo-random-stuff/{Screen+shot+2013-07-24+at+12.40.42.png, OpenDesk.cc+-+Community+Wall.png, opendesk_spokecreator_grab.jpg}` | **live** (author's bucket) → download full-res, use instead of Tumblr _540 |
| 56330542825 | `data-orig-src` | `http://editorial.designtaxi.com/news-glasses210612/1.jpg` | dead (404) → use Tumblr copy |
| 56330542825 | iframe | `//www.youtube.com/embed/Mlt6kaNjoeI` | live → https |
| 7337411760 | iframe | `http://www.youtube.com/embed/OoJHP-zQAuA` | live → https |
| 13978467678 | script ×4 | `gist.github.com/{1402495,1451887,1452726,1452557}.js` | live → inline from `gists/` |
| 13978467678 | img | `https://img.skitch.com/20111209-8kn183yexginknj3egx45yhmr8.png` | **lost** (skitch → Evernote; no Wayback capture) |
| 548437735 | img | `http://img.skitch.com/20100425-f6xx5nmn5uq2r9u6igm4udxqna.jpg` (alt "Ignore the real world excerpt") | **lost** |
| 1075891283 | a href | `http://img.skitch.com/20100905-q5dtdqgg9hdqpcckwc8cnitqey.jpg` ×2 | dead; the `<img>` inside is the Tumblr copy → point href at self-hosted copy |
| 7115413149 | img ×2 | `http://thruflo.largeblue.net/lcl.png` (alt "London Creative Labs"), `…/pull.jpg` (Amazon "Power of Pull" cover) | **lost** (DNS gone; host CDX shows no image captures) — ask author for originals, else substitute/remove |
| 5665958762 | img | `http://thruflo.largeblue.net/orlando-taxi1.png` (lead image, no alt) | **lost** — same |
| 15455625970 | img | `http://static.thruflo.com/dominatrix.jpg` | host dead (520) → recover `web.archive.org/web/20160809084653im_/http://static.thruflo.com/dominatrix.jpg` (22 KB, 6 captures) |
| 10241524277 | a href ×3 | `http://static.thruflo.com/hub%20westminster/IMAG054{5,6,7}.jpg` (full-size; `<img>`s are Tumblr copies) | dead; only IMAG0545 archived (1.5 MB, 20131211024206) → link to self-hosted Tumblr copy, or Wayback full-size for 0545 |
| 16353208336 | img | `http://i.imm.io/f7nx.png` | dead → recover `web.archive.org/web/20141224202624im_/http://i.imm.io/f7nx.png` |
| 546581363 | img | `http://traffic.alexa.com/graph?…u=swoopo.com` (alt "Alexa graph showing Swoopo usage falling") | dead, dynamic, not archived → replace with alt-text note |
| 711528353 (Video) | object/embed | `static.slidesharecdn.com/swf/ssplayer2.swf?doc=greycroftaccountantsdontrunstartups-…` | Flash: dead → link card to `slideshare.net/sblank/greycroft-why-accountants-dont-run-startups` (page is behind a bot challenge; whether a modern SlideShare iframe exists is **unverified** — check in a browser) |
| 1058182569 | object/embed | `static.slidesharecdn.com/swf/ssplayer2.swf?doc=mxmpresentationshesays-…` | same; post already links `slideshare.net/madebymany/made-by-many-presentation-at-she-says-london` |

Not media but noted: `wiki.espians.com/Image:Toman_ecology.png` (6415771652) is a wiki page link, not an embedded image. Tumblelog avatar URLs excluded.

---

## 7. Oddities

1. **2009 posts with Tumblr ids from 2011.** 6415875710, 6415771652, 6415706690 have ids that sit between 5665958762 (2011-05-20) and 6751601810 (2011-06-21), i.e. they were **created on Tumblr in June 2011 and back-dated**. Evidence: (a) dates are exactly local midnight Europe/Dublin (`date` 00:00:00, `date-gmt` 23:00 BST) — date-only back-fill; (b) Wayback CDX shows the originals on a 2009 static blog at `www.thruflo.com/2009/MM/DD/<slug>.html` with matching dates (04/29, 06/09, 08/04); (c) post 6415771652 still links to the old `…/its-about-actualisation.html` URL; (d) their bodies use literal UTF-8 curly quotes/em-dashes (1 stray `&rsquo;` in total) rather than the `&rsquo;` entities typical of Tumblr-rendered Markdown, i.e. pasted HTML. The `-html` slug suffix is Tumblr's auto-slug of the pasted `….html` URL/title. Only **2** slugs end `-html` (6415706690, 6415771652); 6415875710's slug is `its-about-actualisation` (evidently hand-corrected). Keep slugs exactly as-is — they are the live URLs. Ids are therefore **not** chronological; sort by `unix_timestamp` only.
2. **Old domains**: `cl.o.se` (2010 Tumblr domain, 5 links) and the pre-Tumblr `thruflo.com/wrong-problems/…` blog (1 dead link).
3. **Imported/automated posts**: 5 Link posts via Tumblr feed import (`feed-item`, `from-feed-id`): 546372782, 548619546, 549206613, 550726188, 558783080; 4 via bookmarklet: 548961569, 570802209, 580921109, 627805550. 558783080's description ends in "…" (feed excerpt) and its `link-url` carries `utm_*` params; 548961569 and 570802209 link through dead `feedproxy.google.com`; 707963070 links via `bit.ly`. Optional: resolve to final URLs.
4. **Reblog**: 19444400150 reblogged from `newschallenge1.tumblr.com` (trail root also newschallenge1); body cites `newschallenge.tumblr.com` and is truncated ("Twitter is a…"). Keep as a Link post with `via:` frontmatter.
5. **Tags**: 10442291777 has tags `00` and `00:/` — both slugify to `00` (collision) and `:/` is unsafe in a path. Mixed case `London Creative Labs`. 13 multi-word tags with spaces. Decide a slug rule (lowercase, spaces→`-`, strip non-`[a-z0-9-]`) and merge `00:/`→`00`.
6. **Markup defects**: nested `<figure>` inside `<figure><a>` (56330542825); `<figure>` inside `<a>` inside `<p>` (10442291777); `<object>`/`<iframe>` inside `<p>` (1058182569, 7337411760); stray `<p><br/>` (3441922573); literal `&gt;` quote markers (2). Browsers tolerate all of these; fix only the first two and the `&gt;` cases.
7. **Flags**: no `private`, `draft`, `state` or `queued` attributes. Note the unauthenticated v1 API only returns public posts, so the dump cannot prove there were no drafts/private posts.
8. `format="html"` on 2 feed-imported Link posts is cosmetic — they render the same.
9. Note counts are trivial (max 27, 6415875710); no comments are in the dump (Disqus was used: see `#comment-70785432`).

---

## 8. Posts needing manual attention

Requires judgement (11):

| Post | Issue |
|---|---|
| 56330542825 inside-the-distributed-manufacturing-repl | nested figures, `&gt;` quote, more-break in `<p>`, swap 4 images to S3 originals |
| 10442291777 wikihouse | `&gt;` quote, figure-in-a-in-p, `00`/`00:/` tags |
| 13978467678 filter-by-proximity | inline 4 gists (language per file: 3 Python, 1 CoffeeScript); lost skitch UI screenshot |
| 711528353 why-accountants-dont-run-startups (Video) | dead Flash player → replacement |
| 1058182569 how-made-by-many-work | body is just a dead Flash embed + link |
| 7115413149 pull-strategy | 2 lost images |
| 5665958762 customers-point-of-view | lost lead image |
| 548437735 political-reality | lost skitch image |
| 546581363 crowdswooping | lost Alexa chart |
| 921673055 in-the-beginning | dead link to unmigrated 2009 post |
| 19444400150 knight-news-challenge-beliveat | truncated reblog content |

Scripted but worth a glance (8): 16353208336 and 15455625970 (Wayback image restore), 10241524277 and 1075891283 (repoint dead image hrefs), 6415771652 and 6971464134 (link rewrites), 580921109 (derived title), 3441922573 (`#actions` anchor must survive).

## 9. Verification plan
- Build site; for each of 62 posts assert `/post/<id>/<slug>` returns 200 and `/post/<id>` redirects to it.
- Normalised-DOM diff of each rendered body vs the v1 HTML (after the §4 fix-ups applied to both) — expect zero diffs except intended ones.
- Crawl rendered legacy pages: no `<img>`/`<iframe>`/`<script>` pointing off-site except YouTube; no links to `cl.o.se`.

## Confidence / caveats
- Verified: all counts, field contents, link and media extraction (scripts), liveness of hosts listed as live/dead above (single fetch each, 2026-12-10), Wayback results (availability API + CDX).
- Sampled, not exhaustive: Tumblr CDN liveness (3 of 36).
- Inferred: June-2011 back-fill explanation (strong circumstantial evidence); SlideShare modern-embed availability; v2 `filter=raw` behaviour; "no Wayback capture" for skitch/alexa relies on the availability API, which can miss captures — re-check via CDX before declaring lost.
