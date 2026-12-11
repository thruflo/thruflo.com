# Self-hosted fonts

All files are SIL Open Font License 1.1 (see `LICENSE-*.txt`). Latin subset, variable woff2, from Fontsource (`@fontsource-variable/*@5.3.1`, fetched 2026-12-10). `unicode-range` in `site.css` matches Fontsource's `latin` subset.

| File | Axes | Bytes | Source | sha256 |
|---|---|---|---|---|
| `inter-var.woff2` (preload) | wght 100–900, opsz 14–32 | 72920 | https://cdn.jsdelivr.net/npm/@fontsource-variable/inter@5.3.1/files/inter-latin-opsz-normal.woff2 | `2c295d99e26dcf357d4d01bcf270fd6924b600c9a13dd8c363ef114f4c6976fa` |
| `inter-var-italic.woff2` | wght 100–900 | 51832 | https://cdn.jsdelivr.net/npm/@fontsource-variable/inter@5.3.1/files/inter-latin-wght-italic.woff2 | `7291b5970da2237441273c03b424a504b70b18f09791473fab99687dcc314720` |
| `jetbrains-mono-var.woff2` | wght 100–800 | 40404 | https://cdn.jsdelivr.net/npm/@fontsource-variable/jetbrains-mono@5.3.1/files/jetbrains-mono-latin-wght-normal.woff2 | `18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e` |
| `LICENSE-Inter.txt` | | 4380 | https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt | `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a` |
| `LICENSE-JetBrainsMono.txt` | | 4399 | https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/OFL.txt | `a76abf002c49097d146e86740a3105a5d00450b1592e820a1109a8c5680cd697` |

Notes:
- Only `inter-var.woff2` should be preloaded (`<link rel="preload" href="/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin>`). Italic and mono load on demand.
- The upright Inter file carries the `opsz` axis so `font-optical-sizing: auto` works; the italic has `wght` only.
- `↗` (U+2197) is not in the latin subset; it falls back to the system font (rendered with U+FE0E text presentation).
- Verify: `shasum -a 256 src/fonts/*` against the table above.
- This README should not be published: ignore it in `_config.ts` (`site.ignore("fonts/README.md")`).
