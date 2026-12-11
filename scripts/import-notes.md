# import-legacy notes (T1.1 → T1.3)

Output is regenerated on every run of `scripts/import-legacy.ts`. Put T1.3 fixes in the script, not in `src/archive/*.md`, or they will be overwritten. Run it with `--notes` to list every scripted change per post.

## Scripted (done, worth a glance)
- 13978467678: 4 gists inlined as `<pre><code class="language-…">` + `p.gist-link`. Whitespace-only lines inside `<pre>` are emitted as `&#32;`/`&#10;` references, so markdown-it can't split the block. Decoded text is byte-identical to `legacy/research/gists/`.
- 711528353 (Video), 1058182569: the dead SlideShare Flash player is replaced by `p.note` plus a slideshare.net link. Frontmatter on 711528353: `video: {provider, url, playable: false}`.
- 56330542825, 7337411760: YouTube embeds use youtube-nocookie with `loading="lazy"`, wrapped in `div.video`.
- 56330542825, 10442291777: literal `&gt;` paragraphs are now `<blockquote>`.
- 628631749: the body is empty. Lines are in frontmatter `conversation: [{label, name, phrase}]`, and the layout must render them.
- Quote posts: the body has the `<blockquote>` and the source (`p.quote-source` or `div.quote-source`). Frontmatter `quote_source` duplicates the source as metadata, so the layout must not render it again.
- Link posts: the body is the description only. The layout must render the title as `<a href=link_url>`.

## Needs manual attention (T1.3) — resolved: see `scripts/t1.3-resolutions.md` and `OVERRIDES` in the script
- 921673055: the dead link `http://thruflo.com/wrong-problems/2009/10/25/espra-trustmap.html` is still in the body. Unlink it or keep it as plain text.
- 7115413149: 2 images are LOST and shown as `figure.lost`. The pull.jpg image had no alt text, so its caption shows the Amazon URL.
- 5665958762, 548437735, 546581363, 13978467678: 1 LOST image each, shown as `figure.lost` (alt text kept in the caption where there was one).
- 56330542825: nested `<figure>` inside `<figure><a>`. Not fixed.
- 10442291777: `<figure>` inside `<a>` inside `<p>`. Not fixed. Tags `00` and `00:/` are kept verbatim in frontmatter.
- 19444400150: the reblog is truncated. Frontmatter has `legacy.via`.
- 849034334: the derived title starts lowercase ("it’s hard…"). Kept as it is in the manifest.
- 6971464134: the `#comment-…` fragment was stripped (Disqus is gone). The link text still cites the comment.
