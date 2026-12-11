# thruflo.com URL inventory (for static rebuild)

Generated 2026-12-10. Sources: Wayback CDX (all captures, `collapse=urlkey`, 446 distinct URLs for `thruflo.com/*`; the `www.thruflo.com/*` query returns the identical set because CDX folds `www.`), Wayback snapshots of key pages, live fetches of the Tumblr site, and the Tumblr v1 API dump (62 posts).

## 0. Conclusions

1. **All 62 API posts are in Wayback, and Wayback has no `/post/<id>` that is missing from the API.** No deleted or private Tumblr posts were found. (verified: script cross-check, `scripts/classify.py`)
2. **Before Tumblr, the domain ran three other sites** with different URL shapes. Those URLs have returned 404 since mid-2011. Most of their posts are **not** in the API dump. Only 3 were copied into Tumblr, in June 2011, with backdated IDs 6415706690, 6415771652 and 6415875710.
   - 2005–06: a static "ThruFlo" site (`/`, `/2005/`, `/2005/about/`, `/2005/gallery/`, `/thruflo.ico`). It held the Tavistock Festival / Portobello Collective pages.
   - 2009: a Jekyll-style blog on `www.thruflo.com`, "thruflo - common sense for cultural creatives" (`/YYYY/MM/DD/slug.html`, `/about.html`, `/archives.html`). Its feed was **`http://feeds2.feedburner.com/thruflo`**.
   - Late 2009 to May 2011: a Squarespace v5 "personal website" (`/legacy/…` blog, `/wrong-problems/` blog, `/london/` "Recommended London" blog, `/about-me`, `/storage/…`, `/universal/…`).
   - Tumblr from about June 2011 (first Tumblr captures are 2011-06-17). Tumblr post IDs go back to April 2010 because the tumblelog existed before the cname switch.
3. **Two Tumblr custom pages are gone and are not in the API**: `/about` and `/recommendations`. They returned 200 from 2011-06 to 2013-05 and 404 from 2013-08. Their text is in section (d).
4. **Feed history matters for subscribers.** `/rss` returned a 302 to **`http://feeds.feedburner.com/thruflo`** from 2011 to about early 2014. Today `https://feeds.feedburner.com/thruflo` returns content byte-identical to `https://thruflo.com/rss`. So FeedBurner still proxies or redirects to the Tumblr feed, and keeping `/rss` alive keeps FeedBurner subscribers working (inferred, high confidence). The guid moved from `http://` (2014 capture) to `https://` (today); when it changed is not established.
5. **Tumblr today:** `/post/<id>` and `/post/<id>/<any-slug>` both redirect to the canonical `/post/<id>/<slug>`, and so does `/post/<id>/<slug>/amp`. Tag pages work only in the space form (`%20` or `+`). **The hyphen and underscore tag URLs that Tumblr used in 2011–16 now 404.**

## (a) URL patterns → count → example → recommendation

"Count" is distinct URLs in the CDX. Status is as captured by Wayback. "Live" is what thruflo.com returns today.

| Pattern | CDX count | Years (status) | Example | Live today | Recommendation |
|---|---|---|---|---|---|
| `/post/<id>/<slug>` canonical | 62 IDs, 68 URLs (6 extra are old slugs, below) | 2011–2023 (200) | `/post/23226473852/websockets-varnish-nginx` | 200 | **Preserve as page** (`/post/<id>/<slug>/index.html`) |
| `/post/<id>` (no slug) | 26 captured; it is also the **RSS `<link>`/`<guid>` form for all posts** | 2011–2019 (301 → slug URL; one 200 in 2011) | `/post/23226473852` | redirects to canonical (verified via Tumblr pixel route `/post/:id/:summary`) | **Static redirect stub for all 62** (`/post/<id>/index.html` with meta-refresh plus canonical, or a host 301 rule) |
| `/post/<id>/<old-slug>` | 3 | 2011–2023 | `/post/707963070/launching-mint-com`, `/post/19444400150/knight-news-challenge-belive-at`, `/post/7115413149/its-called-a-pull-strategy` | wrong slug redirects to canonical | **Redirect stubs** for these 3 specifically. A generic `/post/<id>/*` catch-all is better if the host supports rewrites. |
| `/post/<id>/<slug>/amp` | 43 | 2018–2019 (200) | `/post/2929887684/catching-up/amp` | redirects to canonical | Host rule `/post/:id/:slug/amp` → canonical if cheap, else drop (AMP, low value) |
| `/post/<id>/<slug>/)` | 3 | 2019 (302) | `/post/548961569/not-disruptive-and-proud-of-it/)` | – | Drop (malformed external markdown link); a catch-all covers it |
| `/post/:id/:summary`, `?route=…`, `?og=1`, `?2ce7ad00` | 4 | 2015–2019 | `/post/:id/:summary` | – | Drop (Tumblr internals and query noise) |
| `/tagged/<tag>` | 97 URL forms of 62 distinct tags (API has 70 tags) | 2011–2022 | `/tagged/web_development` (2011), `/tagged/web-development` (2012–16), `/tagged/web+development` (2016–19), `/tagged/web%20development` (current) | `%20` and `+` work; **`-` and `_` 404** | Preserve the tag pages under one slug form. Add redirect stubs for the hyphen and underscore variants seen in CDX. They are already dead on Tumblr, so these are optional, low priority. `+` and `%20` paths need host rewrites (literal `+`, and a space in the path). |
| `/page/N` | 3 (`/page/1` 301 → `/`, `/page/2`, `/page/3`) | 2011–2016 | `/page/2` | `/page/1..5` live at 15 posts/page | Preserve `/page/2`–`/page/5` if the new site paginates, else redirect to `/archive` |
| `/archive` | 1 (+2 `?before_time=` variants) | 2011–2016 | `/archive` | 200 (client-rendered React) | **Preserve as page** |
| `/archive/<yyyy>/<m>` | 26 (exactly the 26 months that have posts) | 2011–2016 (200) | `/archive/2012/5` | 200 | Preserve (cheap to generate) or redirect stubs → `/archive#yyyy-mm` |
| `/rss` | 1 | 2011–2025 (302 to FeedBurner 2011–14, then 200 text/xml) | `/rss` | 200 RSS 2.0 | **Preserve exactly** (see c) |
| `/about`, `/recommendations` (Tumblr custom pages) | 2 | 2011-06 → 2013-05 (200), 404 from 2013-08 | `/about` | 404 | Not served for 13 years. Optionally recreate `/about` as a new page. Drop `/recommendations`. |
| `/mobile`, `/mobile/page/2` | 2 | 2012–2016 | `/mobile` | – | Drop (Tumblr legacy mobile view) |
| `/contributor/<id>` | 12 | May 2011 | `/contributor/7389079` | – | Drop. Captured alongside the Squarespace `/legacy` crawl, so probably Squarespace author pages (inferred). |
| Tumblr built-ins: `/random`, `/day`, `/analytics.html`, `/follow.html`, `/privacy/consent`, `/sticky-ad-iframe.html`, `/1` | 8 | 2013–2022 | `/random` | – | Drop |
| `/sitemap.xml`, `/sitemap1.xml` | 2 | 2022 | `/sitemap.xml` (index → `sitemap1.xml`) | 200 | Regenerate (new sitemap.xml); the `sitemap1.xml` name is optional |
| Tumblr assets `/fonts/…`, `/assets/scripts/tumblr/…` | 12 | 2019–2022 | – | – | Drop |
| Crawler probes: `/.well-known/*`, `/ads.txt`, `/atom.xml`, `/feed/`, `/feed.xml`, `/feeds/all.atom.xml`, `/index.xml` | 15 | 2025 (mostly 404) | `/feed.xml` | 404 | Drop. Optionally alias `/feed.xml` or `/atom.xml` → `/rss` (never served, so not needed) |
| `robots.txt` | 3 | 2005–2013 | – | – | Regenerate |
| **2005–06 static site**: `/`, `/2005/`, `/2005/about/`, `/2005/gallery/`, `/thruflo.ico` | 5 | 2005–2006 (200) | `/2005/` "Tavistock Festival" | 404 | Drop (dead for 20 years) |
| **2009 Jekyll (www)**: `/YYYY/MM/DD/slug.html` | 12 captured (+4 linked, never captured, see b) | 2009–2011 | `/2009/04/29/its-about-actualisation.html` | 404 | Redirect stubs for the **3 migrated posts** (cheap; one is linked from a Tumblr post body). Drop the rest, or resurrect from Wayback (see b). |
| 2009 Jekyll: `/about.html`, `/archives.html`, `/its-about-actualisation.html` | 3 | 2009 | – | 404 | Drop |
| 2009 Jekyll assets `www/css/*`, `www/images/*`, `www/temp/*.zip` | 15 | 2013–2020 (301/302 = www→apex) | `/images/actualisation_scale.png` | – | Drop |
| **Squarespace** `/legacy/…` (posts, `/legacy/tag/*`, `/legacy/trackback/*`, feeds `rss.xml`/`atom.xml`/`rdf.xml`/`rsd.xml`) | 42 | 2010–2011 | `/legacy/2009/6/9/tav-describes-pecus.html` | 404 | Redirect stubs for the 3 migrated posts; drop the rest |
| Squarespace `/wrong-problems/…`, `/london/`, `/about-me` | 4 | 2010 (one 404 in 2016) | `/wrong-problems/2009/10/25/espra-trustmap.html` | 404 | Drop. The espra-trustmap URL is linked from a Tumblr post body, so fix that link in content. |
| Squarespace assets `/storage/*`, `/universal/*`, `/display/*`, `/process/*`, `/favicon.ico` | 35 | 2011 | – | – | Drop (new favicon at `/favicon.ico`) |
| Host `www.thruflo.com` | – | 301 → apex since 2009-11 | `https://www.thruflo.com/` | 301 → `https://thruflo.com/` (verified post page served via www) | **Keep the www → apex 301** at DNS/host level |
| Other subdomains: `static.thruflo.com` (post images), `awraamba.thruflo.com` (2012 app), `gamu.thruflo.com` | 16 | 2012–2023 | `http://static.thruflo.com/dominatrix.jpg` | `static.` returns HTTP 520 | See (b): post images are at risk |

Full per-URL bucket listing: `legacy/research/cdx/buckets.txt`.

### Recommended static redirect set (minimum)
- 62 × `/post/<id>` → `/post/<id>/<slug>`.
- 3 × old slugs → canonical: `/post/707963070/launching-mint-com`, `/post/19444400150/knight-news-challenge-belive-at`, `/post/7115413149/its-called-a-pull-strategy`.
- Pre-Tumblr URLs of the 3 migrated posts (optional, cheap):
  - `/2009/04/29/its-about-actualisation.html` and `/legacy/2009/4/29/its-about-actualisation.html` → `/post/6415875710/its-about-actualisation`
  - `/2009/06/09/tav-describes-pecus.html` and `/legacy/2009/6/9/tav-describes-pecus.html` → `/post/6415771652/tav-describes-pecus-html`
  - `/2009/08/04/the-birth-of-networked-representation.html` and `/legacy/2009/8/4/the-birth-of-networked-representation.html` → `/post/6415706690/the-birth-of-networked-representation-html`
- Host level: `www.` → apex 301. If the host supports it, also add `/post/:id/*` → canonical and `/post/:id/:slug/amp` → canonical.

## (b) URLs not covered by the 62 API posts

**Tumblr era (same site, not in the API):**
- `/about`: Tumblr custom page, 2011–2013. Two versions (2011, 2013), text in (d).
- `/recommendations`: Tumblr custom page, 2011–2013, text in (d).
- `/archive`, `/archive/YYYY/M`, `/page/N`, `/tagged/*`, `/rss`: generated index pages. They are derivable from the API.
- 8 API tags never captured in Wayback (`agency`, `coding`, `crowdsourcing`, `digital`, `honesty`, `incentivisation`, `london`, `permission marketing`). They need generating anyway.
- Junk tags in the API: `00` and `00:/` (`/tagged/00` 200, `/tagged/00%3A%2F` 404). Consider cleaning them up.

**Pre-Tumblr posts with content NOT in the API.** Wayback is the only source. "Captured" means at least one 200 capture exists.
- Jekyll 2009 (www), captured: `/2009/03/27/drilling-the-api-fields.html`, `/2009/03/29/making-progress-part-1.html`, `/2009/04/13/sparking-on-scale.html`, `/2009/05/30/how-social-media-unlocks-value.html`, `/2009/06/22/the-missing-business-model.html`, `/2009/06/28/trustmetrics-on-appengine.html`, `/2009/08/04/taxing-resources.html`, `/2009/08/19/contiguous-persistence.html`.
- Jekyll 2009, linked from `archives.html` but **never captured**: `/2009/03/23/workflow-doesnt-work.html`, `/2009/03/17/sync-or-swim.html`, `/2009/03/10/latest-contacts.html`, `/2009/03/08/hello-world.html`.
- Squarespace `/legacy/` (most were reposts of the Jekyll posts), captured: `narrative-time-management` (2009/6/12), `scalable-trust-metrics-in-the-google-appengine-data-store` (2009/6/28), `solving-the-wrong-problems` (2009/6/30), `self-optimised-criticality` (2009/7/17), `how-social-media-unlocks-value`, `taxing-resources`, `contiguous-persistence`. Linked but not captured: `/legacy/2009/3/29/making-progress-part-1-staying-alive.html`.
- Squarespace `/wrong-problems/2009/10/25/espra-trustmap.html`: only a 404 capture (2016); the 2010 index has an excerpt. **It is linked from a Tumblr post body** (`http://thruflo.com/wrong-problems/…`), so that link is already broken.
- Squarespace `/london/` "Recommended London": about 10 venue posts (`/london/freud.html`, `/london/monmouth-coffee-company.html`, `/london/greedy-budda.html`, `/london/recommend/<id>`, …). Only the index page was captured.
- 2005–06 site: `/2005/`, `/2005/about/`, `/2005/gallery/`, and root (2006: a short "ThruFlo came from India…" note plus a reading list).

The 3 posts that did migrate (backdated in Tumblr): its-about-actualisation → 6415875710; tav-describes-pecus → 6415771652; the-birth-of-networked-representation → 6415706690. Two post bodies still link to old forms: `http://www.thruflo.com/2009/04/29/its-about-actualisation.html` and the espra-trustmap URL. Rewrite these links in the content, or add redirect stubs.

**Assets referenced by API post bodies whose hosts are dead or at risk:**
- `http://static.thruflo.com/dominatrix.jpg`, `…/hub%20westminster/IMAG0545.jpg`, `IMAG0546.jpg`, `IMAG0547.jpg`. The live host returns HTTP 520. Wayback has `dominatrix.jpg` and `IMAG0545.jpg` only.
- `http://thruflo.largeblue.net/orlando-taxi1.png`, `pull.jpg`, `lcl.png`. The DNS name no longer resolves and Wayback has none of them. **Lost unless the user has local copies.**
- 56 `*.media.tumblr.com` URLs (inline images plus avatars). Download them before leaving Tumblr.

## (c) RSS spec

**Current (live `https://thruflo.com/rss`, saved at `live/rss.xml`)**
- Autodiscovery on every HTML page: `<link rel="alternate" type="application/rss+xml" title="RSS" href="https://thruflo.com/rss" />`. There is no Atom feed and no other alternate feed. The page also has `<link rel="canonical">` (home: `https://thruflo.com`; post: full slug URL).
- The response is served as `text/xml`: RSS 2.0, `<rss xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0">`. The `dc:` namespace is declared but unused.
- Channel elements, in this order:
  - `<description>Thruflo is a venture studio and consultancy based in Istria.</description>`
  - `<title>Thruflo d.o.o</title>`
  - `<generator>Tumblr (3.0; @thruflo)</generator>`
  - `<link>https://thruflo.com/</link>`
  - No `<atom:link rel="self">`, no `lastBuildDate`, no `language`, no image.
- Items: **20**, the 20 most recent posts of all types (Regular, Link, Quote). Newest is 82192044143 (2014-04-09); oldest is 7115413149 (2011-07-01).
- Item children: `title`, `description`, `link`, `guid`, `pubDate`, and 0..n `category`. No `author`, `dc:creator` or `enclosure`.
  - `<link>https://thruflo.com/post/<id></link>`: **no slug**.
  - `<guid>https://thruflo.com/post/<id></guid>`: **no `isPermaLink` attribute**, so it defaults to true. Same string as `<link>`.
  - `<description>`: **full post HTML**, entity-escaped (not CDATA). It includes iframes and relative links such as `/post/6971464134/web-strategy-authority`.
  - `<pubDate>`: RFC 822 in blog-local time `Europe/Dublin`, with a DST-aware offset (`+0100` in summer, `+0000` in winter), e.g. `Wed, 09 Apr 2014 14:51:02 +0100`.
  - `<category>`: one per tag, raw tag text with spaces and case kept (e.g. `London Creative Labs`).
  - Quote posts take the quote text as their title, e.g. `"Whoever takes the decisions bears the risk."`.

**History (to keep guids stable for existing readers):**
- 2009 Jekyll: `http://feeds2.feedburner.com/thruflo`. Squarespace 2010–11: `/legacy/rss.xml`, `/legacy/atom.xml`, `/legacy/rdf.xml`.
- 2011 to about 2014-02: `/rss` returned a 302 to `http://feeds.feedburner.com/thruflo`. The FeedBurner version:
  - channel title "James Arthur's personal blog."
  - `atom10:link rel=self` → feedburner, plus a PubSubHubbub hub
  - `guid isPermaLink="false"` `http://thruflo.com/post/<id>`
  - links via `feedproxy.google.com/~r/thruflo/…`
- 2014–2019 native Tumblr: guid and link were `http://thruflo.com/post/<id>`, channel title "James Arthur's personal blog.", description "Hi, I'm James Arthur, aka @thruflo…".
- Now: `https://…`. The 2014-05 capture used http; when the scheme changed is unknown, and the 2015–2019 captures were not checked.
- **Today `https://feeds.feedburner.com/thruflo` returns content byte-identical to `/rss`** (60,589 bytes). FeedBurner subscribers therefore depend on `thruflo.com/rss` staying valid.

**Recommendation:**
- Serve the RSS 2.0 feed at `/rss` with `Content-Type` `application/rss+xml` or `text/xml`.
- Make guids exactly `https://thruflo.com/post/<id>`, so existing readers don't see duplicates.
- `<link>` can stay `/post/<id>` (now a redirect stub) or move to the slug URL.
- Adding `atom:link rel=self` is harmless.
- Keep 20 items with full content, or all 62.

## (d) Static pages found, with text

**Live Tumblr (today).**
- Nav links: `RSS` (`/rss`), `Archive` (`/archive`), `Likes` (`https://www.tumblr.com/liked/by/thruflo`, external).
- Header: "Thruflo d.o.o → / Thruflo is a venture studio and consultancy based in Istria." and a link to `twitter.com/thruflo`.
- Footer: "Theme: Linear by Peter Vidani". Pagination "1 of 5" (15 posts/page).
- **There are no static pages today**: `/about` and `/recommendations` both 404.
- Raw text: `live/home.txt`, `live/post-23226473852.txt`, `live/page5.txt`.

**`/about`, Tumblr custom page, final version (Wayback 2013-05-28)**, raw at `wayback/2013-tumblr-about.md`:
> I'm a software developer and entrepreneur building [FabHub](http://www.fabhub.io/), a web platform that's reinventing industrial design for the digital age.
> I'm also a founder member of the [Future Manufacturing Forum](http://www.futuremfg.org/) and [Hub Westminster](http://hubwestminster.net/), a "super studio for the new economy" in the heart of London, and am a trustee of [London Creative Labs](http://londoncreativelabs.com/), a charity that helps young people create their own jobs. Prior to my release, I worked for six years as Digital Media Director of [Large Blue](http://www.largeblue.com/) and co-founded [green.tv](http://www.green.tv/).
> Sniff further on [Twitter](http://twitter.com/thruflo), [LinkedIn](http://uk.linkedin.com/in/thruflo) and [Github](http://github.com/thruflo).

**`/about`, 2011 version**, raw at `wayback/2011-tumblr-about.md`. Summary: "geek generalist with a background in marketing and communications".
- Six years as Digital Media Director at Large Blue; co-founder of green.tv; trustee of London Creative Labs.
- Represented UK creative industries in China for IVCA/UKTI; collaborates with Tav and the Espians.
- UK/US citizen based in London; contact links and an email address.

**`/recommendations` (2011–2013)**, raw at `wayback/2011-tumblr-recommendations.md`. Three testimonials:
- Marco Forgione, CEO, IVCA
- Martin Atkin, Media Director, WWF International
- Edmund Read, Senior Manager, Skype

**Pre-Tumblr static pages (Wayback only):**
- `/about-me` (Squarespace 2010): "I am a generalist, working in digital media and living in London…", plus a green.tv VC anecdote. Raw: `wayback/2010-about-me.md`.
- `/` (Squarespace 2010): "Welcome to my new personal website!", introducing the legacy blog, Solving the Wrong Problems, and Recommended London. Raw: `wayback/2010-root.md`.
- `www/` (Jekyll 2009): "Welcome to a blog for that rare group: cultural creatives with common sense…", with the FeedBurner link. Raw: `wayback/2009-www-root.md`; post list at `wayback/2009-www-archives.md`.
- `/` (2006): "ThruFlo came from India…", plus a reading list. Raw: `wayback/2006-root.md`. `/2005/` is the Tavistock Festival (Portobello Collective) page; only its metadata survived.

## Old non-canonical forms on live Tumblr (task 3)

| Requested | Result | Evidence |
|---|---|---|
| `/post/23226473852` | Redirect → `/post/23226473852/websockets-varnish-nginx` | The fetch returned the canonical page. Tumblr's tracking pixel records route `/post/:id/:summary` with the canonical slug URL. Wayback shows 301 for 25 of 26 no-slug captures. |
| `/post/23226473852/some-wrong-slug` | Redirect → canonical | Same pixel evidence. Wayback also has a 2023 capture: 302 for `/post/7115413149/its-called-a-pull-strategy`. |
| `/post/…/amp` | Redirect → canonical | Pixel evidence |
| `www.thruflo.com/post/…` | Serves the canonical page via the apex | Same evidence |
| `/tagged/web+development`, `/tagged/web%20development` | 200 (no redirect; canonical = `%20` form) | The pixel logs the requested URL |
| `/tagged/web-development`, `/tagged/web_development` | **404** | Fetch error 404 |
| `/about`, `/recommendations`, `/2009/06/28/trustmetrics-on-appengine.html` | 404 | Fetch error 404 |
| `/archive/2012/5`, `/page/5` | 200 | – |

Caveat: the fetch tool follows redirects and does not expose status codes. Live redirect status codes (301 vs 302) are therefore inferred from Wayback, not observed today.

## Artefacts
- Raw CDX: `cdx/cdx-thruflo.json` (all paths), `cdx/cdx-www.json` (identical), `cdx/cdx-domain.json` (includes subdomains), `cdx/cdx-root-digests.json` (homepage change history), `cdx/cdx-rss.json`, `cdx/cdx-about.json`, `cdx/cdx-recommendations.json`, `cdx/cdx-largeblue.json`. Bucketed listing: `cdx/buckets.txt`.
- Live fetches: `live/` (home, archive, post, no-slug, wrong-slug, amp, www, page5, tagged variants, `rss.xml`, `feedburner-thruflo.xml`, `sitemap.xml`, plus text extracts).
- Wayback page extracts: `wayback/`.
- API id → slug map: `api-posts.json`. Scripts: `scripts/classify.py`, `scripts/buckets.py`.

(All paths are relative to `legacy/research/`.)
