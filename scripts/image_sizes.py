"""Record the pixel size of every template image, so the gallery can reserve
its space before the image has loaded.

public/top/images/*  ->  src/assets/meme_sizes.json
"""

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sizes = {p.name: list(Image.open(p).size) for p in sorted((ROOT / "public/top/images").iterdir()) if p.is_file()}
out = ROOT / "src/assets/meme_sizes.json"
out.write_text(json.dumps(sizes, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(len(sizes), "images,", out.stat().st_size // 1024, "KB")
