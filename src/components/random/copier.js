/*
 * Every meme on the Random page is run off as a flyer: black toner on coloured
 * copier paper. The sheet was pulled about on the glass while the light went
 * past, so the lettering smears, the way it does when you do that by hand.
 *
 * `compose` lays out one flyer and returns the toner as a canvas, wider than the
 * page by `pad` on both sides, plus where the picture and the text go. How the
 * sheet moved is kept apart (`rows`), so the page can go on pulling at it.
 * `named` says the name can be read on the print, and need not be set again.
 */

const INK = '#12100e';

// Copier stock. Every one of them carries black text easily.
export const PAPERS = ['#ffe500', '#ff7ab8', '#ff8126', '#7cc7ff', '#b9a2ff', '#f1efe8', '#ff5a47', '#c5f04a'];

export const hash = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
};
function dice(seed) {
  let a = seed;
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    roll,
    between: (from, to) => from + (to - from) * roll(),
    pick: (list) => list[Math.floor(roll() * list.length)],
  };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const sheet = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
};

// ---- lettering -----------------------------------------------------------
export const FACES = {
  tall: 'Anton',
  wide: "'Dela Gothic One'",
  soft: 'Caprasimo',
  plain: 'RoutedGothic',
};
const probe = typeof document === 'undefined' ? null : sheet(4, 4).getContext('2d');

/** Splits a name into `count` lines of about the same width. */
function breakInto(text, count) {
  const words = text.split(/\s+/);
  const n = Math.min(count, words.length);
  if (n <= 1) return [words.join(' ')];
  let best = null;
  const walk = (from, left, lines) => {
    if (left === 1) {
      const all = [...lines, words.slice(from).join(' ')];
      const longest = Math.max(...all.map((line) => line.length));
      if (!best || longest < best.longest) best = {longest, all};
      return;
    }
    for (let to = from + 1; to <= words.length - left + 1; to++) walk(to, left - 1, [...lines, words.slice(from, to).join(' ')]);
  };
  if (words.length > 14) return [text];
  walk(0, n, []);
  return best.all;
}

/** Sets one line so its ink exactly fills a box. */
function fill(ink, text, face, x, y, w, h) {
  ink.save();
  ink.font = `200px ${face}`;
  ink.textBaseline = 'alphabetic';
  const m = ink.measureText(text);
  const left = m.actualBoundingBoxLeft;
  const wide = left + m.actualBoundingBoxRight || 1;
  const up = m.actualBoundingBoxAscent;
  const high = up + m.actualBoundingBoxDescent || 1;
  ink.translate(x, y);
  ink.scale(w / wide, h / high);
  ink.fillText(text, left, up);
  ink.restore();
}
/** Width over height of the ink of a line. */
function shapeOf(text, face) {
  probe.font = `200px ${face}`;
  const m = probe.measureText(text);
  return (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1);
}
/** Lines one under the other, each as wide as the box; heights follow the letters, then stretch to fit. */
function block(ink, lines, face, x, y, w, h, gap) {
  const heights = lines.map((line) => w / shapeOf(line, face));
  const room = h - gap * (lines.length - 1);
  const k = room / heights.reduce((a, b) => a + b, 0);
  let top = y;
  lines.forEach((line, i) => {
    fill(ink, line, face, x, top, w, heights[i] * k);
    top += heights[i] * k + gap;
  });
}
/** How many lines come closest to filling the box without much stretching. */
function linesFor(text, face, w, h, most = 6, stretch = 1.25) {
  let best = null;
  for (let n = 1; n <= most; n++) {
    const lines = breakInto(text, n);
    if (lines.length < n) break;
    const natural = lines.reduce((sum, line) => sum + w / shapeOf(line, face), 0);
    const off = Math.abs(Math.log(h / natural / stretch));
    if (!best || off < best.off) best = {off, lines};
  }
  return best.lines;
}

// ---- the picture, blown up until it is dots --------------------------------
/** The busiest part of a picture, leaving out the edges, as a box in its pixels. */
function interesting(image, ratio, share) {
  const n = 32;
  const small = sheet(n, n);
  const ink = small.getContext('2d', {willReadFrequently: true});
  ink.drawImage(image, 0, 0, n, n);
  const {data} = ink.getImageData(0, 0, n, n);
  const light = (x, y) => data[(y * n + x) * 4] * 0.3 + data[(y * n + x) * 4 + 1] * 0.6 + data[(y * n + x) * 4 + 2] * 0.1;
  let sum = 0;
  let cx = 0;
  let cy = 0;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const edge = Math.abs(light(x + 1, y) - light(x - 1, y)) + Math.abs(light(x, y + 1) - light(x, y - 1));
      const near = Math.exp(-(((x - n / 2) / (n * 0.3)) ** 2) - ((y - n * 0.42) / (n * 0.34)) ** 2);
      const weight = edge * edge * near;
      sum += weight;
      cx += weight * x;
      cy += weight * y;
    }
  }
  const W = image.naturalWidth;
  const H = image.naturalHeight;
  let w = W * share;
  let h = w / ratio;
  if (h > H * 0.96) {
    h = H * 0.96;
    w = h * ratio;
  }
  if (w > W) {
    w = W;
    h = w / ratio;
  }
  return {
    x: clamp(((sum ? cx / sum : n / 2) / n) * W - w / 2, 0, W - w),
    y: clamp(((sum ? cy / sum : n / 2) / n) * H - h / 2, 0, H - h),
    w,
    h,
  };
}

/** Prints a part of the picture with a coarse screen, dots at 45 degrees. */
function halftone(ink, image, x, y, w, h, {cell: size, share = 0.62, from}) {
  // Straight into the pixels of the sheet, which ignores its scale.
  const {a: scale, e: offset} = ink.getTransform();
  const X = Math.round(x * scale + offset);
  const Y = Math.round(y * scale);
  const W = Math.min(Math.round(w * scale), ink.canvas.width - X);
  const H = Math.min(Math.round(h * scale), ink.canvas.height - Y);
  const cell = size * scale;
  if (W < 2 || H < 2) return;
  const part = from ?? interesting(image, W / H, share);
  // Worked out at the size of the dots; more is lost in them anyway.
  const gw = Math.max(2, Math.ceil((W / cell) * 2));
  const gh = Math.max(2, Math.ceil((H / cell) * 2));
  const grid = sheet(gw, gh);
  const g = grid.getContext('2d', {willReadFrequently: true});
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, part.x, part.y, part.w, part.h, 0, 0, gw, gh);
  const {data} = g.getImageData(0, 0, gw, gh);
  const tone = new Float32Array(gw * gh);
  for (let i = 0; i < tone.length; i++) tone[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
  const order = Float32Array.from(tone).sort();
  const low = order[Math.floor(order.length * 0.03)];
  const high = Math.max(low + 0.15, order[Math.floor(order.length * 0.95)]);
  for (let i = 0; i < tone.length; i++) {
    const t = clamp((tone[i] - low) / (high - low));
    tone[i] = 0.02 + 0.96 * (t * t * (3 - 2 * t) * 0.6 + t * 0.4);
  }

  const print = ink.createImageData(W, H);
  const out = new Uint32Array(print.data.buffer);
  const turn = (Math.PI * 2) / cell / Math.SQRT2;
  const soft = 3.2 / cell;
  const black = (0x0e << 16) | (0x10 << 8) | 0x12;
  // The screen is two waves crossing; each only needs working out once.
  const wave = new Float32Array(W + H);
  for (let i = 0; i < W + H; i++) wave[i] = Math.cos(i * turn) * 0.25;
  const column = new Int32Array(W);
  const between = new Float32Array(W);
  for (let px = 0; px < W; px++) {
    const gx = Math.min(gw - 1.001, (px / W) * gw);
    column[px] = gx | 0;
    between[px] = gx - column[px];
  }
  for (let py = 0; py < H; py++) {
    const gy = Math.min(gh - 1.001, (py / H) * gh);
    const y0 = gy | 0;
    const fy = gy - y0;
    const y1 = Math.min(gh - 1, y0 + 1);
    const upper = y0 * gw;
    const lower = y1 * gw;
    for (let px = 0; px < W; px++) {
      const x = column[px];
      const fx = between[px];
      const t =
        (tone[upper + x] * (1 - fx) + tone[upper + x + 1] * fx) * (1 - fy) +
        (tone[lower + x] * (1 - fx) + tone[lower + x + 1] * fx) * fy;
      const dot = 0.5 + wave[px + py] + wave[px < py ? py - px : px - py];
      const a = (dot - t) / soft + 0.5;
      if (a > 0) out[py * W + px] = ((a >= 1 ? 255 : (a * 255) | 0) << 24) | black;
    }
  }
  ink.putImageData(print, X, Y);
}

// ---- what a tired machine does to black -------------------------------------
let worn;
function wear() {
  if (worn) return worn;
  const n = 512;
  const [holes, specks] = [sheet(n, n), sheet(n, n)];
  const {roll} = dice(7);
  // Slow patches, so big blacks come out uneven.
  const lumps = Array.from({length: 10}, () => [roll() * n, roll() * n, 60 + roll() * 110]);
  const thin = (x, y) =>
    lumps.reduce((sum, [a, b, r]) => {
      const dx = Math.min(Math.abs(x - a), n - Math.abs(x - a));
      const dy = Math.min(Math.abs(y - b), n - Math.abs(y - b));
      return sum + Math.exp(-(dx * dx + dy * dy) / (r * r));
    }, 0);
  const a = holes.getContext('2d');
  for (let i = 0; i < 9000; i++) {
    const x = roll() * n;
    const y = roll() * n;
    if (roll() > thin(x, y) * 0.42) continue;
    a.globalAlpha = 0.35 + roll() * 0.65;
    const r = roll() < 0.94 ? 0.5 + roll() * 0.9 : 1.4 + roll() * 1.5;
    a.fillRect(x, y, r, r);
  }
  const b = specks.getContext('2d');
  b.fillStyle = INK;
  for (let i = 0; i < 210; i++) {
    b.globalAlpha = 0.3 + roll() * 0.6;
    const r = roll() < 0.92 ? 0.5 + roll() * 0.7 : 1.2 + roll();
    b.fillRect(roll() * n, roll() * n, r, r);
  }
  worn = {holes, specks};
  return worn;
}

/** How black the sheet is at a given height, 0 at the top and 1 at the bottom. */
function coverage(base) {
  const n = 120;
  const small = sheet(40, n);
  const ink = small.getContext('2d', {willReadFrequently: true});
  ink.drawImage(base, 0, 0, 40, n);
  const {data} = ink.getImageData(0, 0, 40, n);
  const row = (y) => {
    let sum = 0;
    for (let x = 0; x < 40; x++) sum += data[(y * 40 + x) * 4 + 3];
    return sum;
  };
  return (at) => {
    const y = Math.round(at * (n - 1));
    return Math.min(row(y), row(clamp(y - 3, 0, n - 1)), row(clamp(y + 3, 0, n - 1)));
  };
}

// ---- how the sheet moved ---------------------------------------------------
/**
 * For every strip of the flyer: which row of the original the light saw, and how
 * far the paper had been pulled sideways by then. Where the paper is dragged
 * along with the light the same row is seen again and again, and it runs.
 */
function pull(rng, H, step, {zone, drag, sway}) {
  const n = Math.ceil(H / step);
  const from = Math.round(zone[0] * n);
  const to = Math.round(zone[1] * n);
  const speed = new Float32Array(n).fill(1);
  const held = new Uint8Array(n);
  for (const {at, size, slow} of drag) {
    const c = from + (to - from) * at;
    const half = ((to - from) * size) / 2;
    for (let i = from; i < to; i++) {
      const d = Math.abs(i - c) / half;
      if (d >= 1.25) continue;
      speed[i] = slow + (1 - slow) * clamp((d - 0.85) / 0.4) ** 2;
      held[i] = 1;
    }
  }
  // Between the drags it hurries, so what lies outside the zone stays where it was put.
  let still = 0;
  let free = 0;
  for (let i = from; i < to; i++) held[i] ? (still += speed[i]) : (free += 1);
  const hurry = free ? (to - from - still) / free : 1;
  const rows = new Float32Array(n + 1);
  const shift = new Float32Array(n);
  const waves = Array.from({length: 3}, (_, k) => [rng.between(0.6, 1.6) * (k + 1), rng.roll() * 7, 1 / (k + 1)]);
  let seen = 0;
  for (let i = 0; i < n; i++) {
    rows[i] = Math.min(H, seen * step);
    seen += i >= from && i < to && !held[i] ? hurry : speed[i];
    const edge = n * 0.05;
    const inside = clamp((i - from) / edge) * clamp((to - i) / edge);
    shift[i] = waves.reduce((sum, [f, p, a]) => sum + Math.sin((i / n) * Math.PI * 2 * f + p) * a, 0) * sway * inside;
  }
  rows[n] = H;
  return {rows, shift, step};
}

// ---- six ways to lay out a flyer -------------------------------------------
/*
 * Sizes are in pixels of the page (`w` x `h`). A layout draws with `ink`, whose
 * origin is the corner of the page, and says where the picture and the text go.
 * Upright, the text follows under the flyer, so there it says nothing about it.
 */
const LAYOUTS = [
  // The name as a wall of type, as high as the page.
  function wall({ink, w, h, m, tall, name, image, ratio, rng, cell}) {
    const face = rng.pick([FACES.tall, FACES.tall, FACES.wide]);
    const text = name.toUpperCase();
    if (tall) {
      const pw = w * 0.74;
      const ph = Math.min(pw / ratio, h * 0.42);
      const th = h - ph * 0.72 - m * 2;
      block(ink, linesFor(text, face, w - m * 2, th, 6), face, m, m, w - m * 2, th, m * 0.55);
      return {photo: {x: w - ph * ratio, y: h - ph - m * 1.4, w: ph * ratio}, zone: [0, th / h], drag: 1};
    }
    const tw = w * 0.57;
    halftone(ink, image, w * 0.66, -4, w * 0.36, h * 0.46, {cell: cell * 1.5, share: 0.4});
    block(ink, linesFor(text, face, tw, h - m * 2, 6), face, m, m, tw, h - m * 2, m * 0.5);
    const pw = Math.min(w * 0.36, h * 0.44 * ratio);
    return {
      photo: {x: w * 0.62, y: h * 0.17, w: pw},
      text: {x: w * 0.62, y: h * 0.17 + pw / ratio + m * 1.1, w: w * 0.38 - m * 1.5, columns: 1},
      zone: [0.02, 0.98],
      drag: 2,
    };
  },

  // The picture blown up past recognition, the name cut out of black strips.
  function strips({ink, knock, w, h, m, tall, name, image, ratio, rng, cell}) {
    const face = rng.pick([FACES.wide, FACES.tall]);
    const strip = (lines, x, bottom, wide, high) => {
      const inset = high * 0.16;
      let y = bottom - lines.length * (high + m * 0.3);
      for (const line of lines) {
        const lw = Math.min(wide, (high - inset * 2) * shapeOf(line, face) * (face === FACES.tall ? 1.25 : 1) + inset * 2.4);
        ink.fillRect(x, y, lw, high);
        fill(knock, line, face, x + inset * 1.2, y + inset, lw - inset * 2.4, high - inset * 2);
        y += high + m * 0.3;
      }
    };
    if (tall) {
      halftone(ink, image, -w * 0.12, -4, w * 1.24, h * 0.72, {cell: cell * 1.35, share: 0.46});
      const lines = breakInto(name, name.length > 34 ? 4 : name.length > 15 ? 3 : name.length > 8 ? 2 : 1);
      strip(lines, 0, h - m, w - m, Math.min(h * 0.1, (h * 0.34) / lines.length));
      const ph = Math.min((w * 0.72) / ratio, h * 0.36);
      return {named: true, photo: {x: w - ph * ratio - m, y: h * 0.62 - ph, w: ph * ratio}, zone: [0, 0.55], drag: 1};
    }
    halftone(ink, image, w * 0.33, -4, w * 0.8, h + 8, {cell: cell * 1.9, share: 0.52});
    const lines = breakInto(name, name.length > 30 ? 3 : name.length > 12 ? 2 : 1);
    strip(lines, w * 0.33, h - m * 1.6, w * 0.67, Math.min(h * 0.17, (h * 0.5) / lines.length));
    const pw = Math.min(w * 0.31, h * 0.42 * ratio);
    return {
      named: true,
      photo: {x: m, y: m, w: pw},
      text: {x: m, y: m * 2.1 + pw / ratio, w: w * 0.33 - m * 2.4, columns: 1},
      zone: [0, 0.6],
      drag: 2,
    };
  },

  // The year it was born, as big as it goes.
  function year({ink, w, h, m, tall, name, year, ratio, rng}) {
    const known = /^\d{4}$/.test(year);
    const digits = known ? year : '????';
    const face = rng.pick([FACES.tall, FACES.soft]);
    if (tall) {
      fill(ink, digits.slice(0, 2), face, m, m, w - m * 2, h * 0.36);
      fill(ink, digits.slice(2), face, m, m * 1.6 + h * 0.36, w - m * 2, h * 0.36);
      const lines = breakInto(name, name.length > 26 ? 3 : name.length > 12 ? 2 : 1);
      const size = Math.min(h * 0.055, ...lines.map((line) => (w - m * 2) / shapeOf(line, FACES.wide)));
      lines.forEach((line, i) => fill(ink, line, FACES.wide, m, h - m - (lines.length - i) * size * 1.28, size * shapeOf(line, FACES.wide), size));
      const ph = Math.min((w * 0.66) / ratio, h * 0.34);
      return {named: true, photo: {x: w * 0.5 - (ph * ratio) / 2, y: h * 0.39 - ph / 2, w: ph * ratio}, zone: [0, 0.76], drag: 2};
    }
    fill(ink, digits, face, m, m, w - m * 2, h * 0.64);
    const lines = breakInto(name, name.length > 18 ? 2 : 1);
    const size = Math.min(h * 0.085, ...lines.map((line) => (w * 0.42) / shapeOf(line, FACES.wide)));
    lines.forEach((line, i) => fill(ink, line, FACES.wide, m, h * 0.64 + m * 2.4 + i * size * 1.3, size * shapeOf(line, FACES.wide), size));
    const pw = Math.min(w * 0.34, h * 0.5 * ratio);
    return {
      named: true,
      photo: {x: w * 0.4 - pw / 2 + w * 0.03, y: h * 0.32 - pw / ratio / 2 + m, w: pw},
      text: {x: w * 0.5, y: h * 0.64 + m * 2.3, w: w * 0.5 - m * 1.5, columns: 2},
      zone: [0, 0.68],
      drag: 2,
    };
  },

  // The name up the side, letters as tall as the page is wide allows.
  function spine({ink, w, h, m, tall, name, image, ratio, rng, cell}) {
    const face = rng.pick([FACES.soft, FACES.tall]);
    const text = face === FACES.tall ? name.toUpperCase() : name;
    const up = (lines, x, wide) => {
      ink.save();
      ink.translate(x, h - m);
      ink.rotate(-Math.PI / 2);
      block(ink, lines, face, 0, 0, h - m * 2, wide, m * 0.5);
      ink.restore();
    };
    if (tall) {
      const tw = w * 0.33;
      up(linesFor(text, face, h - m * 2, tw, 3, 1.3), m, tw);
      halftone(ink, image, w * 0.42, -4, w * 0.72, h * 0.5, {cell: cell * 1.3, share: 0.42});
      const pw = Math.min(w * 0.62, h * 0.44 * ratio);
      return {photo: {x: w - pw - m, y: h * 0.5 - Math.min(h * 0.1, pw / ratio / 3), w: pw}, zone: [0, 1], drag: 2};
    }
    const tw = w * 0.36;
    up(linesFor(text, face, h - m * 2, tw, 4, 1.4), m, tw);
    halftone(ink, image, w * 0.4, h * 0.44, w * 0.23, h * 0.6, {cell: cell * 1.5, share: 0.3});
    const pw = Math.min(w * 0.5, h * 0.54 * ratio);
    return {
      photo: {x: w - pw - m, y: m, w: pw},
      text: {x: w * 0.655, y: m * 2 + pw / ratio, w: w * 0.345 - m * 1.4, columns: 1},
      zone: [0.02, 0.98],
      drag: 3,
    };
  },

  // A copy of the copy of the copy.
  function echo({ink, w, h, m, tall, name, ratio, rng}) {
    const face = rng.pick([FACES.wide, FACES.tall]);
    const text = name.toUpperCase();
    const across = w - m * 2;
    const lines = breakInto(text, tall ? (text.length > 26 ? 3 : text.length > 9 ? 2 : 1) : text.length > 26 ? 2 : 1);
    const natural = lines.reduce((sum, line) => sum + across / shapeOf(line, face), 0) + m * 0.4 * (lines.length - 1);
    const first = clamp(natural, h * (tall ? 0.1 : 0.14), h * (tall ? 0.3 : 0.34));
    let y = m;
    for (let high = first, n = 0; y < h && n < 20; n++, high *= 0.8) {
      const size = Math.max(high, h * 0.045);
      block(ink, lines, face, m, y, across, size, m * 0.35 * (size / first));
      y += size + m * 0.55;
    }
    if (tall) {
      const ph = Math.min((w * 0.8) / ratio, h * 0.4);
      return {photo: {x: w - ph * ratio - m * 1.6, y: h * 0.93 - ph, w: ph * ratio}, zone: [0.05, 1], drag: 3};
    }
    const pw = Math.min(w * 0.4, h * 0.56 * ratio);
    const slip = {x: w * 0.52, y: h * 0.42, w: w * 0.6, h: h * 0.7};
    return {
      slip,
      photo: {x: w * 0.52 - pw - m, y: h - pw / ratio - m * 1.6, w: pw},
      text: {x: slip.x + m, y: slip.y + m, w: w * 0.48 - m * 2.4, columns: 2},
      zone: [0, 1],
      drag: 2,
    };
  },

  // Set crooked, running off both sides.
  function crooked({ink, w, h, m, tall, name, image, ratio, rng, cell}) {
    const face = rng.pick([FACES.tall, FACES.wide]);
    const text = name.toUpperCase();
    const lean = tall ? -0.2 : -0.13;
    if (tall) {
      halftone(ink, image, -w * 0.12, h * 0.6, w * 1.24, h * 0.42, {cell: cell * 1.35, share: 0.5});
      ink.save();
      ink.translate(-w * 0.02, h * 0.19);
      ink.rotate(lean);
      block(ink, linesFor(text, face, w * 0.92, h * 0.43, 5), face, 0, 0, w * 0.92, h * 0.43, m * 0.5);
      ink.restore();
      const ph = Math.min((w * 0.78) / ratio, h * 0.36);
      return {photo: {x: m, y: h - ph - m * 0.8, w: ph * ratio}, zone: [0, 0.62], drag: 1};
    }
    halftone(ink, image, -w * 0.1, h * 0.6, w * 0.62, h * 0.5, {cell: cell * 1.6, share: 0.4});
    ink.save();
    ink.translate(-w * 0.015, h * 0.2);
    ink.rotate(lean);
    block(ink, linesFor(text, face, w * 0.6, h * 0.62, 5), face, 0, 0, w * 0.6, h * 0.62, m * 0.5);
    ink.restore();
    const pw = Math.min(w * 0.34, h * 0.46 * ratio);
    return {
      photo: {x: w - pw - m, y: m, w: pw},
      text: {x: w * 0.655, y: m * 2 + pw / ratio, w: w * 0.345 - m * 1.4, columns: 1},
      zone: [0, 0.9],
      drag: 2,
    };
  },
];
export const LAYOUT_COUNT = LAYOUTS.length;

export function compose(meme, image, {w, h, dpr, tall, layout, paper}) {
  const rng = dice(hash(meme.image) + layout * 977);
  const pad = Math.round(w * 0.14);
  const m = Math.max(12, Math.min(w, h) * 0.028);
  const base = sheet((w + pad * 2) * dpr, h * dpr);
  const ink = base.getContext('2d');
  const cut = sheet(base.width, base.height);
  const knock = cut.getContext('2d');
  for (const one of [ink, knock]) one.setTransform(dpr, 0, 0, dpr, pad * dpr, 0);
  ink.fillStyle = INK;

  const tools = {
    ink,
    knock,
    w,
    h,
    m,
    tall,
    rng,
    image,
    name: meme.name.replace(/[^\u0020-\u007e\u2019\u201c\u201d\u2026é]/g, ''),
    year: meme.year,
    ratio: image.naturalWidth / image.naturalHeight,
    cell: Math.max(4.5, Math.min(w, h) * 0.0092),
  };
  const plan = LAYOUTS[layout]({...tools});

  ink.save();
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.globalCompositeOperation = 'destination-out';
  ink.drawImage(cut, 0, 0);
  const {holes, specks} = wear();
  ink.scale(dpr, dpr);
  ink.fillStyle = ink.createPattern(holes, 'repeat');
  ink.fillRect(0, 0, w + pad * 2, h);
  ink.globalCompositeOperation = 'source-over';
  ink.fillStyle = ink.createPattern(specks, 'repeat');
  ink.fillRect(0, 0, w + pad * 2, h);
  ink.restore();

  const inked = coverage(base);
  const [top, bottom] = plan.zone;
  const drag = Array.from({length: plan.drag}, (_, i) => {
    // Of a few places, the one with the most to smear: never the gap between two words.
    const tries = Array.from({length: 7}, () => (i + rng.between(0.16, 0.84)) / plan.drag);
    const at = tries.reduce((a, b) => (inked(top + (bottom - top) * b) > inked(top + (bottom - top) * a) ? b : a));
    return {at, size: rng.between(0.09, 0.2) * (plan.drag > 2 ? 0.8 : 1), slow: rng.between(0.02, 0.1)};
  });
  const moved = pull(rng, h, 2, {zone: plan.zone, drag, sway: w * (tall ? 0.018 : 0.012)});
  return {meme, base, pad, w, h, dpr, tall, paper, m, photo: plan.photo, text: plan.text, slip: plan.slip, named: plan.named, ...moved};
}

/**
 * Puts the toner on the page. Down to `scanned` it is the flyer; from there on
 * the light has only seen this one row yet, so the row runs to the bottom.
 */
export function lay(ink, flyer, scanned = Infinity, pulled = null) {
  const {base, pad, dpr, rows, shift, step} = flyer;
  const n = shift.length;
  const wide = base.width;
  const stop = Math.min(n, Math.ceil(scanned / step));
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.clearRect(0, 0, ink.canvas.width, ink.canvas.height);
  const moveOf = (i) => Math.round((shift[i] + (pulled ? pulled[i] : 0) - pad) * dpr);
  for (let i = 0; i < stop; ) {
    // Strips that moved alike go down in one piece.
    const move = moveOf(i);
    const pace = rows[i + 1] - rows[i];
    let end = i + 1;
    while (end < stop && moveOf(end) === move && Math.abs(rows[end + 1] - rows[end] - pace) < 0.02) end++;
    const from = Math.min(rows[i] * dpr, base.height - 0.5);
    const high = Math.max(0.5, Math.min(rows[end] * dpr, base.height) - from);
    const top = Math.round(i * step * dpr);
    ink.drawImage(base, 0, from, wide, high, move, top, wide, Math.round(end * step * dpr) - top);
    i = end;
  }
  if (stop < n) {
    const i = Math.max(0, stop - 1);
    ink.drawImage(base, 0, Math.min(rows[i] * dpr, base.height - 1), wide, 1, moveOf(i), stop * step * dpr, wide, ink.canvas.height - stop * step * dpr);
  }  // Text pasted over the print gets clean paper under it.
  if (flyer.slip) {
    const {x, y, w: a, h: b} = flyer.slip;
    ink.clearRect(x * dpr, y * dpr, a * dpr, b * dpr);
  }
}
