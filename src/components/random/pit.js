/*
 * The capsules behind the glass: circles that fall, bump and roll. It runs only
 * while something moves; a pile at rest costs nothing.
 */
import {bake, shine, COLORS} from './capsule.js';

const STEP = 1 / 240;
const GRAVITY = 2600;

export function createPit(canvas, {tiles, columns, tile: size}) {
  const paper = canvas.getContext('2d');
  let sheet = null;
  let gloss;
  let balls = [];
  let w = 0;
  let h = 0;
  let r = 30;
  let ratio = 1;
  let frame = 0;
  let last = 0;
  let calm = 0;
  let still = 0;
  let stirring = 0;
  let turn = 1;
  let finger = null;

  const someTile = () => {
    const n = Math.floor(Math.random() * tiles);
    return {
      x: (n % columns) * size,
      y: Math.floor(n / columns) * size,
      size,
      lean: (Math.random() - 0.5) * 0.5,
    };
  };
  const ball = (x, y, color = Math.floor(Math.random() * COLORS.length)) => {
    const one = {x, y, px: x, py: y, vx: 0, vy: 0, angle: (Math.random() - 0.5) * 2, spin: 0, color, tile: someTile()};
    one.skin = bake(r * 2 * ratio, one.color, sheet, one.tile);
    return one;
  };

  /** Fits the pile to its window. `radius` and `fill` (share of the window) are up to the layout. */
  function resize(width, height, radius, fill, {settle = false} = {}) {
    if (!width || !height) return;
    if (Math.abs(width - w) < 1 && Math.abs(height - h) < 1 && radius === r) return;
    w = width;
    h = height;
    r = radius;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gloss = shine(r * 2 * ratio);
    const count = Math.max(6, Math.round((w * h * fill * 0.82) / (Math.PI * r * r)));
    const across = Math.max(1, Math.floor(w / (r * 2.05)));
    balls = Array.from({length: count}, (_, i) => {
      const row = Math.floor(i / across);
      const x = r + ((i % across) + 0.5) * ((w - r * 2) / across) + (Math.random() - 0.5) * r * 0.6;
      return ball(x + (row % 2 ? r * 0.7 : 0), -r - row * r * 2.1 - Math.random() * r);
    });
    if (settle) for (let i = 0; i < 700; i++) step();
    wake();
  }

  function step() {
    for (const one of balls) {
      one.vy += GRAVITY * STEP;
      if (stirring > 0) {
        // The drum under the pile turns, and everything above goes round with it.
        const dx = (one.x - w / 2) / w;
        const dy = (one.y - h) / Math.min(h, w * 1.4);
        one.vx += turn * -dy * 9000 * STEP * stirring;
        one.vy += (turn * dx * 9000 - 5200 * Math.exp(dy * 2.2)) * STEP * stirring;
      }
      const speed = Math.hypot(one.vx, one.vy);
      if (speed > 1500) {
        one.vx *= 1500 / speed;
        one.vy *= 1500 / speed;
      }
      one.px = one.x;
      one.py = one.y;
      one.x += one.vx * STEP;
      one.y += one.vy * STEP;
    }
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const gap = dx * dx + dy * dy;
          if (gap >= 4 * r * r || gap === 0) continue;
          const d = Math.sqrt(gap);
          const push = ((2 * r - d) / d) * 0.5;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
        if (finger) {
          const dx = a.x - finger.x;
          const dy = a.y - finger.y;
          const d = Math.hypot(dx, dy) || 1;
          const reach = r * 1.9;
          if (d < reach) {
            a.x += (dx / d) * (reach - d) * 0.3;
            a.y += (dy / d) * (reach - d) * 0.3;
          }
        }
        // The walls lean in a little, or a column could stand against one for ever.
        const side = r + Math.max(0, h - r - a.y) * 0.04;
        if (a.x < side) a.x = side;
        if (a.x > w - side) a.x = w - side;
        if (a.y > h - r) a.y = h - r;
      }
    }
    // The air gets thicker the longer nobody touches the pile, so it comes to rest.
    still = stirring || finger ? 0 : still + STEP;
    const drag = still < 1.6 ? 0.9985 : Math.max(0.9, 0.9985 - (still - 1.6) * 0.05);
    let fastest = 0;
    for (const one of balls) {
      one.vx = ((one.x - one.px) / STEP) * drag;
      one.vy = ((one.y - one.py) / STEP) * drag;
      if (one.y > h - r - 0.5) one.vx *= 0.992;
      const speed = Math.hypot(one.vx, one.vy);
      one.spin += (one.vx / r - one.spin) * 0.05;
      if (Math.abs(one.spin) > 0.02) one.angle += one.spin * STEP;
      fastest = Math.max(fastest, speed);
    }
    return fastest;
  }

  function paint() {
    paper.setTransform(1, 0, 0, 1, 0, 0);
    paper.clearRect(0, 0, canvas.width, canvas.height);
    const half = r * ratio;
    for (const one of balls) {
      if (one.y < -r * 1.2) continue;
      const cos = Math.cos(one.angle);
      const sin = Math.sin(one.angle);
      const x = one.x * ratio;
      const y = one.y * ratio;
      paper.setTransform(cos, sin, -sin, cos, x, y);
      paper.drawImage(one.skin, -half, -half);
      paper.setTransform(1, 0, 0, 1, x, y);
      paper.drawImage(gloss, -half, -half);
    }
  }

  function loop(now) {
    const passed = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    let fastest = 0;
    for (let t = 0; t < passed; t += STEP) fastest = step();
    paint();
    calm = fastest < 16 && !stirring && !finger ? calm + 1 : 0;
    frame = calm > 24 || still > 6 ? 0 : requestAnimationFrame(loop);
  }
  function wake() {
    calm = 0;
    still = 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  return {
    resize,
    /** Pictures for the capsules, once they are here. */
    dress(image) {
      sheet = image;
      for (const one of balls) one.skin = bake(r * 2 * ratio, one.color, sheet, one.tile);
      paint();
    },
    stir(on) {
      if (on) turn = -turn;
      stirring = on ? 1 : 0;
      wake();
    },
    /** Takes out a capsule of this colour, the nearest to a point; a new one drops in at the top. */
    take(color, x, y) {
      const near = (list) => list.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
      const same = balls.filter((one) => one.color === color && one.y > 0);
      const one = near(same.length ? same : balls);
      balls = balls.filter((other) => other !== one);
      balls.push(ball(r + Math.random() * (w - 2 * r), -r * 3));
      wake();
      return {x: one.x, y: Math.max(r, one.y), r, angle: one.angle};
    },
    poke(point) {
      finger = point;
      if (point) wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
