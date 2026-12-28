/*
 * 1976, painted in the colours of the first edition of The Selfish Gene:
 * airbrushed hills with black crests, and cells that divide.
 *
 * Everything here is a function of `state` (set by the scroll position) and
 * `time` (which only makes things breathe), so any moment can be drawn alone.
 */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const part = (t, a, b) => smooth(clamp((t - a) / (b - a)));

const INK = '#17170f';
export const LETTERS = "Caprasimo, 'Hiragino Sans GB', 'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', serif";

// light, body, shade, lettering
const PAINT = {
  coral: [[255, 160, 146], [226, 78, 86], [120, 24, 46], [255, 255, 255]],
  orchid: [[246, 178, 232], [190, 84, 170], [84, 24, 92], [255, 255, 255]],
  teal: [[128, 226, 208], [30, 150, 142], [8, 66, 78], [255, 255, 255]],
  sun: [[255, 246, 150], [240, 196, 40], [176, 98, 10], [23, 23, 15]],
  bone: [[255, 255, 250], [232, 230, 212], [150, 150, 120], [23, 23, 15]],
  tar: [[96, 96, 78], [32, 32, 22], [8, 8, 4], [216, 230, 84]],
  // What the last cell turns into: the page of the next scene.
  leaf: [[242, 252, 239], [231, 246, 226], [214, 238, 208], [60, 150, 44]],
};
const rgb = ([r, g, b]) => `rgb(${r | 0},${g | 0},${b | 0})`;
const blend = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : a.map((c, i) => c.map((v, k) => mix(v, b[i][k], t))));

/*
 * The family tree. A copy that comes out different passes the difference on,
 * so one slip early on is a whole district of the screen later. The slips are
 * what other languages made of the word.
 */
const SLIPS = {
  '10': ['mème', 'orchid'],
  '011': ['迷因', 'teal'],
  '0110': ['梗', 'sun'],
  '1101': ['ミーム', 'bone'],
  '00110': ['밈', 'tar'],
  '10011': ['mème?', 'sun'],
  '111100': ['мем', 'teal'],
  '000101': ['meem', 'bone'],
};
// The background of Origin.svelte, and how far below the middle its drawing of the
// word sits, in widths of the word: (36 / 142 - 0.41 / 2).
const PAGE = ['#f7fff5', '#d6eed0'];
const SINK = 36 / 142 - 0.205;

const GENERATIONS = 6;
const HOME = '001111'; // the cell the camera ends up in

function kin(path) {
  let word = 'meme';
  let paint = 'coral';
  for (let n = 1; n <= path.length; n++) {
    const slip = SLIPS[path.slice(0, n)];
    if (slip) [word, paint] = slip;
  }
  return {word, paint};
}

/** Where a cell sits, and how big it is, from the halvings that led to it. */
function place(path, view) {
  let {x, y, w, h} = {x: 0, y: 0, w: view.w, h: view.h};
  [...path].forEach((side, n) => {
    if (view.halvings[n] === 'x') {
      w /= 2;
      if (side === '1') x += w;
    } else {
      h /= 2;
      if (side === '1') y += h;
    }
  });
  const a = path ? Math.min(w * 0.485, h * 0.92) : view.first.a;
  const b = path ? Math.min(h * 0.47, w * 0.4) : view.first.b;
  return {x: path ? x + w / 2 : view.first.x, y: path ? y + h / 2 : view.first.y, a, b};
}

// From the middle of a cell down to the feet of the letters. The next scene picks
// "meme" up exactly where this one leaves it, so scripts/letter_morph.py knows it too.
const BASELINE = 0.3145;
const widths = new Map();
function wordWidth(ink, word) {
  if (!widths.has(word)) {
    ink.font = `100px ${LETTERS}`;
    widths.set(word, ink.measureText(word).width / 100);
  }
  return widths.get(word);
}
/** Call when the lettering has loaded. */
export const forgetWidths = () => widths.clear();

const sizeOf = (ink, word, a, b) => Math.min((a * 1.52) / wordWidth(ink, word), b * 1.12);

function write(ink, word, x, y, size, color, alpha = 1) {
  if (alpha <= 0.01 || size < 1) return;
  ink.globalAlpha = alpha;
  ink.font = `${/[^\u0000-\u024f]/.test(word) ? '900 ' : ''}${size}px ${LETTERS}`;
  ink.textAlign = 'center';
  ink.fillStyle = color;
  ink.fillText(word, x, y + size * BASELINE);
  ink.globalAlpha = 1;
}

/** A plump oval, a little squarer than an ellipse: half its height at x. */
const oval = (x) => (Math.abs(x) >= 1 ? 0 : (1 - Math.abs(x) ** 2.3) ** (1 / 2.3));

/*
 * The outline of one cell, or of its half of a pair that is pulling apart, as
 * points on the screen. `mate` is the other one, `axis` the direction they part
 * in, `own` how far that has got. Both reach for the point between them, so
 * together they are a peanut, then a thread, then two cells. A half runs from
 * where they meet, round the outside, and back.
 */
function outline(me, mate, axis, time, own = 0) {
  const [reach, girth] = axis === 'x' ? [me.a, me.b] : [me.b, me.a];
  let end = 1;
  let other = null;
  let thread = 0;
  let split = 0;
  if (mate) {
    const [mateReach, mateGirth] = axis === 'x' ? [mate.a, mate.b] : [mate.b, mate.a];
    const gap = Math.abs(mate[axis] - me[axis]);
    end = gap / (reach + mateReach);
    split = me[axis] + (Math.sign(mate[axis] - me[axis]) || me.side) * end * reach;
    other = {at: gap / reach, reach: mateReach / reach, girth: mateGirth / girth};
    // The same thickness seen from either side.
    const thin = Math.min(1, mateGirth / girth);
    thread = 0.34 * thin * (1 - part(end, 0.8, 1.2)) * (1 - part(own, 0.72, 0.94));
  }
  const apart = !mate || own > 0.95 || (end > 1 && thread < 0.012);
  const flip = mate ? Math.sign(mate[axis] - me[axis]) || me.side : 1;
  if (apart) end = 1;

  const near = apart ? 1 : clamp(end / 0.45);
  const height = (x) => {
    const h = oval(x);
    if (apart) return h;
    const o = oval((x - other.at) / other.reach) * other.girth;
    const both = (h ** 5 + o ** 5) ** (1 / 5) * mix(2 ** (-1 / 5), 1, near);
    return (both ** 3 + (thread * part(x, 0.1, 0.9)) ** 3) ** (1 / 3);
  };
  // Nothing wobbles where the two meet, or the halves would not line up.
  const wobble = (x, k) =>
    1 + 0.03 * Math.sin(x * 2.6 + me.seed + k + time * 0.0016) * (apart ? 1 : clamp((end - x) / 0.7));

  const steps = Math.round(clamp(reach / 5, 14, 64));
  const upper = [];
  const lower = [];
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    // Closer together at the round end.
    const x = apart ? -Math.cos(u * Math.PI) : -1 + (end + 1) * (1 - Math.cos((u * Math.PI) / 2));
    const h = height(x);
    const along = me[axis] + x * reach * flip;
    const [p, q] = [-h * girth * wobble(x, 0), h * girth * wobble(x, 2)];
    upper.push(axis === 'x' ? [along, me.y + p] : [me.x + p, along]);
    lower.unshift(axis === 'x' ? [along, me.y + q] : [me.x + q, along]);
  }
  return {points: [...upper, ...lower.slice(1)], apart, split};
}

function shape(...halves) {
  const path = new Path2D();
  halves.forEach((points, k) => (k ? [...points].reverse() : points).forEach(([x, y]) => path.lineTo(x, y)));
  path.closePath();
  return path;
}

/** Airbrush: dark towards the edge, a soft light at the top left. */
function shade(ink, path, cells, fill, line, faint = 1) {
  ink.fillStyle = fill;
  ink.fill(path);

  ink.save();
  ink.clip(path);
  const {b, paint} = cells[0].b > (cells[1]?.b ?? 0) ? cells[0] : cells[1];
  ink.lineJoin = 'round';
  ink.strokeStyle = rgb(paint[2]);
  // Many thin coats where it is large enough to see them, few where it is not.
  const coats = b > 90 ? 18 : b > 45 ? 9 : 4;
  ink.save();
  // Shifted against the light, so the shadow gathers at the lower right.
  ink.translate(-b * 0.1, -b * 0.13);
  ink.globalAlpha = (1 - 0.46 ** (1 / coats)) * faint;
  for (let i = 1; i <= coats; i++) {
    ink.lineWidth = b * 1.1 * (i / coats);
    ink.stroke(path);
  }
  ink.restore();
  for (const it of cells) {
    ink.save();
    ink.translate(it.x - it.a * 0.36, it.y - it.b * 0.44);
    ink.scale(it.a * 0.62, it.b * 0.62);
    const glow = ink.createRadialGradient(0, 0, 0, 0, 0, 1);
    const [r, g, bl] = it.paint[0].map(Math.round);
    const strength = cells.length > 1 ? mix(0.6, 1, it.own ?? 1) : 1;
    glow.addColorStop(0, `rgba(${r},${g},${bl},${0.95 * strength})`);
    glow.addColorStop(0.35, `rgba(${r},${g},${bl},${0.6 * strength})`);
    glow.addColorStop(1, `rgba(${r},${g},${bl},0)`);
    ink.fillStyle = glow;
    ink.fillRect(-1, -1, 2, 2);
    ink.restore();
  }
  ink.restore();

  ink.lineWidth = line;
  ink.lineJoin = 'round';
  ink.strokeStyle = INK;
  ink.stroke(path);
}

function single(ink, me, paint, time, line, faint) {
  shade(ink, shape(outline(me, null, 'x', time).points), [{...me, paint}], rgb(paint[1]), line, faint);
}

/** Returns where the two still meet, or null once they have come apart. */
function pair(ink, one, two, axis, time, line, own) {
  const a = outline(one, two, axis, time, own);
  const b = outline(two, one, axis, time, own);
  if (a.apart || b.apart) {
    single(ink, one, one.paint, time, line);
    single(ink, two, two.paint, time, line);
    return null;
  }
  let fill = rgb(one.paint[1]);
  if (rgb(two.paint[1]) !== fill) {
    const soft = (axis === 'x' ? one.a : one.b) * 0.22;
    fill =
      axis === 'x'
        ? ink.createLinearGradient(a.split - soft, 0, a.split + soft, 0)
        : ink.createLinearGradient(0, a.split - soft, 0, a.split + soft);
    fill.addColorStop(0, rgb(one.paint[1]));
    fill.addColorStop(1, rgb(two.paint[1]));
  }
  shade(ink, shape(a.points, b.points), [one, two], fill, line);
  return a.split;
}

// ---- the hills -----------------------------------------------------------
// height of the crest, swell, wavelength, colours from the crest down
const HILLS = [
  {at: -0.3, swell: 0.03, wave: 1.1, from: '#3f9d5c', to: '#dfe95f', far: 1.0, phase: 0.4},
  {at: 0.52, swell: 0.045, wave: 1.25, from: '#c9dd4e', to: '#1f7a45', far: 0.42, phase: 1.2},
  {at: 0.64, swell: 0.035, wave: 0.9, from: '#4fd0c0', to: '#0d6f7c', far: 0.3, phase: 2.9},
  {at: 0.74, swell: 0.05, wave: 1.5, from: '#d9e65a', to: '#2a8f4d', far: 0.3, phase: 4.4},
  {at: 0.88, swell: 0.04, wave: 1.05, from: '#5cc274', to: '#0c4a34', far: 0.25, phase: 0.2},
];

function hills(ink, view, rise, time) {
  const {w, h, full} = view;
  HILLS.forEach((hill, n) => {
    const up = part(rise, n * 0.13, n * 0.13 + 0.48);
    if (up <= 0) return;
    // They swell past their place and settle, like something poured.
    const over = Math.sin(up * Math.PI) * 0.05;
    const crest = (x) =>
      (mix(1.25, hill.at, up) - over) * h +
      Math.sin((x / w) * Math.PI * 2 * hill.wave + hill.phase + time * 0.00022 * (n % 2 ? 1 : -1)) * hill.swell * h +
      Math.sin((x / w) * Math.PI * 5.2 + hill.phase * 3) * hill.swell * h * 0.28 * (1 + (1 - up) * 3);
    const top = (mix(1.25, hill.at, up) - over) * h;

    const trace = (lift) => {
      ink.beginPath();
      ink.moveTo(-4, full + 4);
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * (w + 8) - 4;
        ink.lineTo(x, crest(x) - (lift ? lift * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.19 + n))) : 0));
      }
      ink.lineTo(w + 4, full + 4);
      ink.closePath();
    };
    trace(view.unit * 1.25);
    ink.fillStyle = INK;
    ink.fill();
    trace(0);
    const shade = ink.createLinearGradient(0, n ? top : 0, 0, n ? top + hill.far * h : h * 0.62);
    shade.addColorStop(0, hill.from);
    shade.addColorStop(1, hill.to);
    ink.fillStyle = shade;
    ink.fill();
  });
}

// ---- the scene -----------------------------------------------------------
export function measure(width, height, full) {
  const upright = height >= width;
  const unit = upright ? Math.min(width * 0.0256, height * 0.0135) : Math.min(width * 0.01, height * 0.0165);
  return {
    w: width,
    h: height,
    full,
    upright,
    unit,
    halvings: upright ? 'yyxyxy' : 'xyxyxy',
    first: {
      x: width / 2,
      y: height * (upright ? 0.53 : 0.56),
      a: unit * (upright ? 14.5 : 21),
      b: unit * (upright ? 8.6 : 12.5),
    },
  };
}

const EXAMPLES = [
  {word: 'tunes', paint: 'teal', wide: [0.8, 0.24], tall: [0.79, 0.37], a: 6.4, b: 3.6},
  {word: 'catchphrases', paint: 'orchid', wide: [0.84, 0.72], tall: [0.3, 0.7], a: 9.6, b: 4},
  {word: 'ways of making pots', paint: 'sun', wide: [0.15, 0.82], tall: [0.62, 0.81], a: 13, b: 4.2},
];

export function draw(ink, view, state, time) {
  const {w, h, full, unit, first} = view;
  ink.clearRect(0, 0, w, full);
  hills(ink, view, state.rise, time);
  if (state.born <= 0) return;

  const line = unit * 0.34;
  const bob = Math.sin(time * 0.0011) * unit * 0.35;

  // Things that are copied from brain to brain, bobbing about.
  EXAMPLES.forEach((example, i) => {
    const size = part(state.examples, i * 0.22, i * 0.22 + 0.5) * (1 - part(state.gone, i * 0.15, i * 0.15 + 0.6));
    if (size <= 0) return;
    const [x, y] = view.upright ? example.tall : example.wide;
    const k = view.upright ? 0.82 : 1;
    const me = {
      x: x * w,
      y: y * h + Math.sin(time * 0.0013 + i * 2) * unit * 0.5,
      a: example.a * unit * size * k,
      b: example.b * unit * size * k,
      seed: i * 5,
    };
    const paint = PAINT[example.paint];
    single(ink, me, paint, time, line);
    write(ink, example.word, me.x, me.y, sizeOf(ink, example.word, me.a * 1.08, me.b), rgb(paint[3]));
  });

  if (state.generation <= 0) {
    // One long cell that divides unevenly: "mi" leaves by the left.
    const own = part(state.cut, 0, 0.62);
    const away = part(state.cut, 0.55, 1);
    const whole = {x: first.x, a: Math.min(first.a * 1.36, w * 0.47), b: first.b};
    const before = sizeOf(ink, 'mimeme', whole.a, whole.b);
    const after = sizeOf(ink, 'meme', first.a, first.b);
    const size = mix(before, after, own);
    const mi = wordWidth(ink, 'mi') * before;
    const meme = wordWidth(ink, 'meme') * before;
    const small = {a: first.a * 0.44, b: first.b * 0.56};
    const y = first.y + (1 - state.born) * h * 0.5 + bob;
    // Side by side in the middle of the screen, then the small one drifts off.
    const main = {
      x: mix(whole.x, whole.x + small.a, own) - small.a * away,
      y,
      a: mix(whole.a, first.a, own),
      b: first.b,
      seed: 1,
      side: -1,
      paint: PAINT.coral,
      own,
    };
    const bud = {
      x: mix(whole.x, whole.x - first.a, own) - away * w * 0.62,
      y: y + away * away * h * 0.3,
      a: mix(whole.a, small.a, own),
      b: mix(whole.b, small.b, own),
      seed: 1 + own * 2,
      side: 1,
      paint: PAINT.coral,
      own,
    };
    pair(ink, bud, main, 'x', time, line, own);
    const white = rgb(PAINT.coral[3]);
    write(ink, 'mi', mix(whole.x - meme / 2, whole.x - first.a, own) - away * w * 0.62, bud.y, mix(before, small.b * 0.95, own), white);
    write(ink, 'meme', mix(whole.x + mi / 2, whole.x + small.a, own) - small.a * away, y, size, white);
    return;
  }

  // The camera goes into one cell at the end.
  const dive = state.dive;
  const target = place(HOME, view);
  const wordNow = sizeOf(ink, 'meme', target.a, target.b) * wordWidth(ink, 'meme');
  const wordThen = view.upright ? Math.min(w * 0.84, h * 0.75) : Math.min(w * 0.54, h * 0.9, 960);
  const zoom = (wordThen / wordNow) ** dive;
  const camera = () => {
    if (dive <= 0) return;
    const k = zoom === 1 ? 0 : (1 - 1 / zoom) / (1 - wordNow / wordThen);
    const fx = mix(w / 2, target.x, k);
    const fy = mix(h / 2, target.y, k);
    ink.translate(w / 2, h / 2 + wordThen * SINK * dive);
    ink.scale(zoom, zoom);
    ink.translate(-fx, -fy);
  };
  ink.save();
  camera();

  const n = Math.min(GENERATIONS - 1, Math.floor(state.generation));
  const t = state.generation - n;
  let last = null;
  for (let i = 0; i < 2 ** n; i++) {
    const path = n ? i.toString(2).padStart(n, '0') : '';
    const parent = place(path, view);
    const born = kin(path);
    // Not everybody at once.
    const late = ((i * 7 + 3) % 8) / 8;
    const own = smooth(clamp(t * 1.4 - late * 0.4));
    const axis = view.halvings[n];
    const [one, two] = ['0', '1'].map((side) => {
      const child = path + side;
      const goal = place(child, view);
      const {word, paint} = kin(child);
      const change = word === born.word ? 1 : part(own, 0.42, 0.66);
      return {
        word,
        from: born.word,
        change,
        paint: blend(PAINT[born.paint], PAINT[paint], change),
        home: child === HOME,
        x: mix(parent.x, goal.x, own),
        y: mix(parent.y, goal.y, own) + (n < 2 ? bob * (1 - own) : 0),
        a: mix(parent.a, goal.a, own),
        b: mix(parent.b, goal.b, own),
        seed: mix(i * 3, i * 3 + side * 1.7, own),
        side: side === '1' ? -1 : 1,
        own,
      };
    });
    const edge = line * clamp(one.a / (unit * 9), 0.35, 1);
    if (dive > 0) {
      // Everybody is grown up by now. The one the camera is after comes last.
      for (const me of [one, two]) {
        if (me.home) last = {me, edge};
        else {
          single(ink, me, me.paint, time, edge);
          label(me, null, axis);
        }
      }
      continue;
    }
    const split = pair(ink, one, two, axis, time, edge, own);
    label(one, split, axis, -1);
    label(two, split, axis, 1);
  }

  // Each half keeps its half of the word, so the copy grows out of the seam.
  function label(me, split, axis, side) {
    const letters = rgb(me.paint[3]);
    if (split !== null) {
      ink.save();
      ink.beginPath();
      if (axis === 'x') ink.rect(side < 0 ? split - w * 2 : split, -h, w * 2, h * 4);
      else ink.rect(-w, side < 0 ? split - h * 2 : split, w * 4, h * 2);
      ink.clip();
    }
    if (me.change < 1) write(ink, me.from, me.x, me.y, sizeOf(ink, me.from, me.a, me.b), letters, 1 - me.change);
    write(ink, me.word, me.x, me.y, sizeOf(ink, me.word, me.a, me.b), letters, me.change);
    if (split !== null) ink.restore();
  }

  if (last) {
    const {me, edge} = last;
    const swell = part(dive, 0.05, 0.62);
    me.paint = blend(me.paint, PAINT.leaf, part(dive, 0.6, 0.95));
    const big = {...me, a: mix(me.a, (w / zoom) * 1.1, swell), b: mix(me.b, (full / zoom) * 1.1, swell)};
    single(ink, big, me.paint, time, edge, 1 - part(dive, 0.5, 0.85));
    // The inside of the cell settles into the page of the next scene.
    const settled = part(dive, 0.7, 1);
    if (settled > 0) {
      ink.restore();
      const page = ink.createLinearGradient(0, 0, 0, full);
      PAGE.forEach((color, i) => page.addColorStop(i, color));
      ink.globalAlpha = settled;
      ink.fillStyle = page;
      ink.fillRect(0, 0, w, full);
      ink.globalAlpha = 1;
      ink.save();
      camera();
    }
    label(me, null, 'x');
  }
  ink.restore();
}
