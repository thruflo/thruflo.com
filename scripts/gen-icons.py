"""Generate favicon.svg, favicon.ico, og-default.png from src/fonts/inter-var.woff2.

Text is converted to SVG outlines (no runtime font dependency), rasterised with rsvg-convert.
Usage: venv/bin/python gen_icons.py <repo_root> <workdir>
"""
import struct, subprocess, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root, work = Path(sys.argv[1]), Path(sys.argv[2])
work.mkdir(parents=True, exist_ok=True)
src = root / "src"

BG, TEXT, TEXT2, ACCENT = "#1b1b1f", "#dfdfd6", "#98989f", "#a8b1ff"


def load(wght):
    f = TTFont(src / "fonts/inter-var.woff2")
    axes = {a.axisTag: a for a in f["fvar"].axes}
    loc = {"wght": wght}
    if "opsz" in axes:
        loc["opsz"] = axes["opsz"].maxValue  # display optical size
    return instancer.instantiateVariableFont(f, loc)


def text_path(font, text, size, x, y, tracking=0.0):
    """SVG path d for `text` with baseline at (x, y), font-size `size` px. Returns (d, width)."""
    upm = font["head"].unitsPerEm
    s = size / upm
    cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    pen = SVGPathPen(gs)
    cx = 0.0
    for ch in text:
        g = cmap[ord(ch)]
        tp = TransformPen(pen, (s, 0, 0, -s, x + cx, y))
        gs[g].draw(tp)
        cx += hmtx[g][0] * s + tracking * size
    return pen.getCommands(), cx - tracking * size


def ink_bounds(font, text, size):
    from fontTools.pens.boundsPen import BoundsPen
    upm = font["head"].unitsPerEm
    s = size / upm
    cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    bp = BoundsPen(gs)
    cx = 0.0
    for ch in text:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(bp, (s, 0, 0, -s, cx, 0)))
        cx += hmtx[g][0] * s
    return bp.bounds  # xmin, ymin, xmax, ymax (y down)


bold = load(700)
semi = load(600)
reg = load(400)

# ---- favicon: lowercase "t" in accent on a rounded dark square (64-unit viewBox)
size = 64
fs = 60
xmin, ymin, xmax, ymax = ink_bounds(bold, "t", fs)
tx = (size - (xmax - xmin)) / 2 - xmin
ty = (size - (ymax - ymin)) / 2 - ymin
d, _ = text_path(bold, "t", fs, tx, ty)
fav_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="{BG}"/><path fill="{ACCENT}" d="{d}"/></svg>
"""
(src / "favicon.svg").write_text(fav_svg)
(work / "favicon.svg").write_text(fav_svg)

pngs = []
for px in (16, 32, 48):
    out = work / f"fav-{px}.png"
    subprocess.run(["rsvg-convert", "-w", str(px), "-h", str(px), "-o", str(out), str(work / "favicon.svg")], check=True)
    pngs.append((px, out.read_bytes()))

# ICO container with embedded PNGs (supported by all current browsers)
hdr = struct.pack("<HHH", 0, 1, len(pngs))
off = 6 + 16 * len(pngs)
dirs, blobs = b"", b""
for px, data in pngs:
    dirs += struct.pack("<BBBBHHII", px % 256, px % 256, 0, 0, 1, 32, len(data), off + len(blobs))
    blobs += data
(src / "favicon.ico").write_bytes(hdr + dirs + blobs)

# ---- og-default: 1200x630, wordmark left-aligned on optical centre, accent rule, domain
W, H = 1200, 630
fs = 168
xmin, ymin, xmax, ymax = ink_bounds(bold, "thruflo", fs)
wx = 120 - xmin
wy = H / 2 - (ymin + ymax) / 2 - 20  # visually centre the wordmark slightly above middle
d_word, _ = text_path(bold, "thruflo", fs, wx, wy, tracking=-0.02)
d_dom, _ = text_path(reg, "thruflo.com", 30, 124, H - 96)
rule_y = wy + 56
og_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<rect width="{W}" height="{H}" fill="{BG}"/>
<path fill="{TEXT}" d="{d_word}"/>
<rect x="124" y="{rule_y:.1f}" width="96" height="6" rx="3" fill="{ACCENT}"/>
<path fill="{TEXT2}" d="{d_dom}"/>
</svg>
"""
(work / "og-default.svg").write_text(og_svg)
subprocess.run(["rsvg-convert", "-w", str(W), "-h", str(H), "-o", str(src / "og-default.png"), str(work / "og-default.svg")], check=True)
print("ok")
