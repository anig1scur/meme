"""Bake the white sticker outline into the intro cut-outs.

src/assets/imgs/intro/*.png  ->  src/assets/imgs/figures/*.webp

The outline used to be four stacked CSS drop-shadows per figure, which is far
too expensive to repaint while scrolling on a phone. Run this again after
adding a cut-out to intro/:  python3 scripts/outline_figures.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parent.parent / "src/assets/imgs"
OUT = ROOT / "figures"
MIN_HEIGHT = 340
OUTLINE = 0.022  # of the figure's height

OUT.mkdir(exist_ok=True)
for path in sorted((ROOT / "intro").glob("*.png")):
    im = Image.open(path).convert("RGBA")
    im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
    if im.height < MIN_HEIGHT:
        scale = MIN_HEIGHT / im.height
        im = im.resize((round(im.width * scale), MIN_HEIGHT), Image.LANCZOS)

    r = max(3, round(im.height * OUTLINE))
    # No padding at the bottom: the figures stand on the lower edge of the screen.
    canvas = Image.new("RGBA", (im.width + 2 * r + 2, im.height + r + 1))
    canvas.alpha_composite(im, (r + 1, r + 1))

    alpha = np.asarray(canvas.getchannel("A"))
    halo = np.clip(r + 0.5 - distance_transform_edt(alpha < 110), 0, 1)
    sticker = Image.new("RGBA", canvas.size, (255, 255, 255, 0))
    mask = Image.fromarray((halo * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.6))
    sticker.putalpha(mask)
    sticker.alpha_composite(canvas)

    target = OUT / f"{int(path.stem):02d}.webp"
    sticker.save(target, quality=82, method=6)
    print(target.name, sticker.size, f"{target.stat().st_size // 1024} KB")
