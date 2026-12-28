"""Pair up the outlines of two alphabets, so one can turn into the other.

1976 ends on "meme" in Caprasimo; the next scene is the hand-drawn "MEME" that
folds into a helix. For each letter this writes the same number of points along
both outlines, matched part by part: shoulder to shoulder, foot to foot. The e
is slit at its right-hand side, where the eye opens into the upper gap of the E.

  src/components/animation/letters.json   {m: [[x, y, X, Y], ...], e: [...]}

in the coordinates of the 142 x 72 drawing, first letter of each kind. The
second m and e are the same, moved along.
"""

import json
import re
from pathlib import Path

import numpy as np
from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
font = TTFont(ROOT / "src/assets/fonts/Caprasimo.woff2")
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
UPM = font["head"].unitsPerEm
advance = {c: glyphs[cmap[ord(c)]].width for c in "me"}

# The canvas sets "meme" exactly as wide as this drawing, its baseline 0.3145 em
# below the middle (see BASELINE in replication.js).
SCALE = 142 / (2 * (advance["m"] + advance["e"]))
BASE = 36 + 0.3145 * UPM * SCALE


def cubic(p, n=24):
    t = np.linspace(0, 1, n + 1)[1:, None]
    a, b, c, d = map(np.array, p)
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t**2 * c + t**3 * d


def quad(p, n=16):
    t = np.linspace(0, 1, n + 1)[1:, None]
    a, b, c = map(np.array, p)
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t**2 * c


def glyph(char):
    pen = RecordingPen()
    glyphs[cmap[ord(char)]].draw(pen)
    rings, ring = [], []
    for op, pts in pen.value:
        if op == "moveTo":
            ring = [np.array(pts[0], float)]
        elif op == "lineTo":
            ring += [ring[-1] + (np.array(pts[0]) - ring[-1]) * t for t in np.linspace(0, 1, 9)[1:]]
        elif op == "qCurveTo":
            # Points between two off-curve ones are implied.
            off = [np.array(p, float) for p in pts[:-1]]
            ends = [(off[i] + off[i + 1]) / 2 for i in range(len(off) - 1)] + [np.array(pts[-1], float)]
            for o, e in zip(off, ends):
                ring += list(quad((ring[-1], o, e)))
        elif op == "curveTo":
            ring += list(cubic((ring[-1], *pts)))
        elif op == "closePath":
            rings.append(np.array(ring))
    return rings


def drawing(d):
    rings, ring, at = [], [], None
    for op, args in re.findall(r"([MCLHVZ])([^MCLHVZ]*)", d):
        n = [float(v) for v in re.findall(r"-?\d*\.?\d+", args)]
        if op == "M":
            at = np.array(n[:2])
            ring = [at]
        elif op == "C":
            for i in range(0, len(n), 6):
                ring += list(cubic((at, n[i : i + 2], n[i + 2 : i + 4], n[i + 4 : i + 6])))
                at = ring[-1]
        elif op in "LHV":
            for i in range(0, len(n), 2 if op == "L" else 1):
                to = np.array(n[i : i + 2]) if op == "L" else np.array([n[i], at[1]] if op == "H" else [at[0], n[i]])
                ring += [at + (to - at) * t for t in np.linspace(0, 1, 9)[1:]]
                at = to
        elif op == "Z":
            rings.append(np.array(ring))
    return rings


def clockwise(ring):  # on a screen, where y points down
    x, y = ring[:, 0], ring[:, 1]
    return ring if np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y) > 0 else ring[::-1]


def tidy(ring):
    keep = np.linalg.norm(ring - np.roll(ring, 1, axis=0), axis=1) > 1e-6
    return ring[keep]


def cut(ring, anchors):
    """The ring in pieces, from each anchor to the next (nearest point, in order)."""
    ring = tidy(ring)
    first = int(np.argmin(np.linalg.norm(ring - anchors[0], axis=1)))
    ring = np.vstack([np.roll(ring, -first, axis=0), ring[first]])
    at = [0]
    for a in anchors[1:]:
        rest = np.linalg.norm(ring[at[-1] + 1 :] - a, axis=1)
        # The first good match after the last anchor, not the best one anywhere.
        near = np.flatnonzero(rest < rest.min() + 0.05)[0]
        at.append(at[-1] + 1 + int(near))
    at.append(len(ring) - 1)
    return [ring[a : b + 1] for a, b in zip(at, at[1:])]


def spread(piece, n):
    step = np.r_[0, np.cumsum(np.linalg.norm(np.diff(piece, axis=0), axis=1))]
    at = np.linspace(0, step[-1], n + 1)[:-1]
    return np.c_[np.interp(at, step, piece[:, 0]), np.interp(at, step, piece[:, 1])], step[-1]


def match(old, new, pairs):
    """`pairs` holds the same spot on both outlines, going clockwise."""
    rows = []
    a = cut(clockwise(old), [np.array(p) for p, _ in pairs])
    b = cut(clockwise(new), [np.array(q) for _, q in pairs])
    for p, q in zip(a, b):
        longest = max(spread(p, 2)[1], spread(q, 2)[1])
        n = max(2, round(longest / 0.62))
        rows.append(np.c_[spread(p, n)[0], spread(q, n)[0]])
    return np.vstack(rows)


def placed(ring, left):
    return np.c_[ring[:, 0] * SCALE + left, BASE - ring[:, 1] * SCALE]


source = (ROOT / "src/components/animation/MemeToDNA.svelte").read_text(encoding="utf-8")
hand = {name: re.search(rf'class="{name}"\s+d="([^"]+)"', source) for name in ("path1", "path3")}
if hand["path1"]:
    (ROOT / "scripts/letters-by-hand.json").write_text(
        json.dumps({"M": hand["path1"].group(1), "E": hand["path3"].group(1)}, indent=1) + "\n"
    )
hand = json.loads((ROOT / "scripts/letters-by-hand.json").read_text())


def g(x, y, left=0):
    return (x * SCALE + left, BASE - y * SCALE)


# ---- m ---------------------------------------------------------------------
M = drawing(hand["M"])[0]
m = placed(glyph("m")[0], 0)
pairs_m = [
    (g(49, 832), (5.54, 23.38)),  # the nub at the top left
    (g(502, 1056), (9.76, 21.86)),  # left shoulder
    (g(586, 860), (13.6, 24.2)),  # first valley, which irons out
    (g(943, 1056), (15.6, 30.9)),
    (g(1203, 843), (18.16, 42.13)),  # second valley: the bottom of the V
    (g(1578, 1056), (33.62, 21.86)),  # right shoulder
    (g(1855, 717), (34.9, 25.0)),
    (g(1936, 91), (32.9, 48.07)),  # right foot
    (g(1839, 0), (30.13, 49.0)),
    (g(1428, 0), (28.22, 48.32)),
    (g(1341, 91), (27.65, 46.2)),
    (g(1326, 746), (30.0, 27.23)),  # under the right arch
    (g(1220, 273), (22.54, 39.5)),
    (g(1288, 91), (20.99, 45.3)),  # the middle foot becomes the tip of the V
    (g(1201, 0), (19.55, 46.2)),
    (g(793, 0), (16.6, 46.25)),
    (g(707, 91), (15.59, 45.41)),
    (g(775, 264), (13.97, 40.94)),
    (g(691, 746), (10.94, 27.23)),  # under the left arch
]
rest_m = [((586, 273), None), ((654, 91), None), ((568, 0), None), ((157, 0), None), ((60, 91), None), ((141, 279), None)]
# The left stem of the M, read off its own outline: inner edge down, foot, outer edge up.
ring = tidy(clockwise(M))
stem = ring[(ring[:, 0] < 12.5) & (ring[:, 1] > 30)]
inner = stem[np.argsort(stem[:, 1])]
foot = [
    tuple(max((p for p in stem if abs(p[1] - 41) < 1.2), key=lambda p: p[0])),
    tuple(max((p for p in stem if p[1] > 46.5), key=lambda p: p[0])),
    tuple(max((p for p in stem if p[1] > 48.7), key=lambda p: p[0])),
    (5.5, 48.8),
    (3.96, 46.16),
    (4.5, 39.94),
]
pairs_m += [(g(*p), q) for (p, _), q in zip(rest_m, foot)]
rows_m = match(m, M, pairs_m)

# ---- e ---------------------------------------------------------------------
strokes = unary_union([Polygon(r).buffer(0) for r in drawing(hand["E"])])
if strokes.geom_type != "Polygon":
    strokes = strokes.buffer(0.15).buffer(-0.15)
E = np.array(Polygon(strokes.exterior).segmentize(0.25).exterior.coords)[:-1]
print("E is one outline of", len(E), "points,", len(strokes.interiors), "holes closed")

outer, eye = glyph("e")
left = advance["m"] * SCALE
outer, eye = tidy(clockwise(placed(outer, left))), tidy(clockwise(placed(eye, left))[::-1])
# Slit from the right-hand wall of the eye to the outside, along the bar.
gate, wall = np.array(g(1047, 645, left)), np.array(g(605, 645, left))
a = int(np.argmin(np.linalg.norm(outer - gate, axis=1)))
b = int(np.argmin(np.linalg.norm(eye - wall, axis=1)))
line = lambda p, q: np.array([p + (q - p) * t for t in np.linspace(0, 1, 25)])
outer, eye = np.roll(outer, -a, axis=0), np.roll(eye, -b, axis=0)
# clockwise round the outside and back to the gate, in along the bar, round the eye, out again
e = np.vstack([outer, outer[:1], line(outer[0], eye[0])[1:], eye[1:], eye[:1], line(eye[0], outer[0])[1:-1]])
pairs_e = [(g(*p, left), q) for p, q in [
    ((1047, 645), (61.1, 34.4)),  # lower lip of the slit: the end of the middle arm
    ((994, 526), (61.0, 36.1)),
    ((856, 480), (59.2, 37.7)),
    ((453, 480), (54.4, 37.4)),  # under the bar
    ((535, 335), (53.4, 45.3)),  # the inside corner at the bottom
    ((986, 401), (64.5, 44.4)),  # the tail lifts into the bottom arm
    ((1041, 334), (64.8, 45.8)),
    ((886, 61), (62.9, 48.4)),
    ((572, -29), (57.0, 48.7)),
    ((295, 36), (51.6, 48.9)),
    ((107, 218), (48.9, 46.4)),
    ((40, 495), (50.0, 36.0)),  # the belly straightens into the stem
    ((105, 791), (51.6, 25.6)),
    ((200, 920), (50.5, 23.4)),
    ((417, 1035), (53.6, 22.0)),
    ((589, 1056), (56.4, 23.4)),
    ((982, 878), (66.4, 22.1)),  # the top of the bowl becomes the top arm
    ((1047, 645), (65.4, 26.2)),  # upper lip of the slit
    ((605, 645), (60.0, 26.9)),
    ((525, 847), (55.9, 26.4)),  # the eye opens
    ((435, 634), (54.8, 34.8)),
    ((539, 612), (56.6, 34.95)),
    ((605, 645), (58.0, 35.0)),
]]
rows_e = match(e, E, pairs_e)
out = {"m": np.round(rows_m, 2).tolist(), "e": np.round(rows_e, 2).tolist()}
target = ROOT / "src/components/animation/letters.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(len(rows_m), "+", len(rows_e), "points,", target.stat().st_size, "bytes")
