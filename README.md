# thruflo.com

James Arthur's blog: new posts plus the 2009–2014 Tumblr archive.

Static site built with [Lume](https://lume.land) on Deno.

## Develop

```sh
deno task dev      # http://localhost:3000, drafts visible
deno task build    # production build into _site/
deno task check    # verify URLs, redirects, feed and links in _site/
```

`deno task check --base <url>` runs the same checks against a deployed site.

## Write a post

Add `src/posts/<slug>.md`:

```yaml
---
title: My post
date: 2026-12-10
description: One sentence for search and share cards.
layout: layouts/post.vto
draft: true   # remove to publish
---
```

It's published at `/posts/YYYY/MM/<slug>`. Put images in `src/media/<slug>/`.

## Deploy

Any static host that supports clean URLs and `_redirects`. Build command `deno task build`, output directory `_site`.
