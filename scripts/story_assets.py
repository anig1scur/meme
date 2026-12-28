"""Pictures and numbers for the later chapters of the home page.

  src/assets/story/genome.webp    every template as a small square, oldest first
  src/assets/story/genome.json    the year of each square + the collection's totals
  src/assets/story/wall.webp      the templates of the busiest three years, wide
  src/assets/story/rick-*.webp    the same frame, saved as a worse JPEG every time
  src/assets/story/clip-*.webp    the clips of the 2015 feed

Run again after changing public/meme_details.json:  python3 scripts/story_assets.py
"""

import io
import json
from collections import Counter
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "public/top/images"
OUT = ROOT / "src/assets/story"
OUT.mkdir(exist_ok=True)

# Counted like the rest, but not something to put on the front page at any size:
# drawn as a plain dark square in the strand and left out of the wall.
BLANK = {"kill-yourself.jpg"}

# ---- the genome ----------------------------------------------------------
TILE, COLS = 72, 20
memes = {}
for meme in json.loads((ROOT / "public/meme_details.json").read_text(encoding="utf-8")):
    memes.setdefault(meme["image"], meme)  # some templates are listed twice

dated = sorted((m for m in memes.values() if m["year"].isdigit()), key=lambda m: int(m["year"]))
undated = [m for m in memes.values() if not m["year"].isdigit()]
ordered = dated + undated

sheet = Image.new("RGB", (COLS * TILE, -(-len(ordered) // COLS) * TILE))
for i, meme in enumerate(ordered):
    if meme["image"] in BLANK:
        tile = Image.new("RGB", (TILE, TILE), "#1d2a17")
    else:
        tile = ImageOps.fit(Image.open(IMAGES / meme["image"]).convert("RGB"), (TILE, TILE), Image.LANCZOS)
    sheet.paste(tile, (i % COLS * TILE, i // COLS * TILE))
sheet.save(OUT / "genome.webp", quality=62, method=6)

per_year = Counter(int(m["year"]) for m in dated)
span = {y: sum(per_year[y + k] for k in range(3)) for y in range(min(per_year), max(per_year) - 1)}
peak = max(span, key=span.get)
busy = [m for m in dated if peak <= int(m["year"]) <= peak + 2 and m["image"] not in BLANK]
(OUT / "genome.json").write_text(
    json.dumps(
        {
            "tile": TILE,
            "cols": COLS,
            "total": len(ordered),
            "peak": {"from": peak, "to": peak + 2, "count": span[peak], "tiles": len(busy)},
            "years": [int(m["year"]) if m["year"].isdigit() else 0 for m in ordered],
        },
        separators=(",", ":"),
    )
    + "\n"
)

# ---- the wall ------------------------------------------------------------
WIDE, HIGH, ACROSS = 240, 135, 10
wall = Image.new("RGB", (ACROSS * WIDE, -(-len(busy) // ACROSS) * HIGH))
for i, meme in enumerate(busy):
    picture = Image.open(IMAGES / meme["image"]).convert("RGB")
    wall.paste(ImageOps.fit(picture, (WIDE, HIGH), Image.LANCZOS), (i % ACROSS * WIDE, i // ACROSS * HIGH))
wall.save(OUT / "wall.webp", quality=58, method=6)

# ---- generation loss -----------------------------------------------------
frame = Image.open(ROOT / "src/assets/imgs/rick_roll_poster.webp").convert("RGB")
frame = ImageOps.fit(frame, (540, 720), Image.LANCZOS, centering=(0.5, 0.35))
for generation, (quality, shrink) in enumerate([(88, 1), (24, 0.62), (9, 0.4), (4, 0.3)]):
    if generation:
        small = frame.resize((round(540 * shrink), round(720 * shrink)), Image.BILINEAR)
        small = ImageEnhance.Color(ImageEnhance.Contrast(small).enhance(1.14)).enhance(1.22)
        buffer = io.BytesIO()
        small.save(buffer, "JPEG", quality=quality, subsampling=2)
        frame = Image.open(buffer).convert("RGB").resize((540, 720), Image.BILINEAR)
    frame.save(OUT / f"rick-{generation}.webp", quality=80, method=6)

# ---- the feed ------------------------------------------------------------
for name in ["cgi-monkeys-dancing", "knife-cat", "thumbs-up-crying-cat", "surprised-pikachu"]:
    clip = Image.open(IMAGES / f"{name}.jpg").convert("RGB")
    clip.save(OUT / f"clip-{name}.webp", quality=78, method=6)
    clip.resize((16, 9), Image.LANCZOS).save(OUT / f"glow-{name}.webp", quality=70)

for name in [
    "futurama-fry-not-sure-if",
    "confession-bear",
    "grumpy-cat",
    "doge",
    "y-u-no-guy",
    "brace-yourselves-winter-is-coming",
]:
    Image.open(IMAGES / f"{name}.jpg").convert("RGB").save(OUT / f"macro-{name}.webp", quality=80, method=6)

print(len(ordered), "templates; busiest three years", peak, "to", peak + 2, "with", span[peak])
