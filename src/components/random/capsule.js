/*
 * What a capsule looks like, for the ones in the machine (canvas) as well as
 * the one that opens in front of you (Capsule.svelte). Radius 100, middle at 0,0.
 */
export const TOP = 'M-100 6A100 100 0 0 1 100 6A100 26 0 0 1 -100 6Z';
export const BOTTOM = 'M-100 6A100 26 0 0 0 100 6A100 100 0 0 1 -100 6Z';
export const INK = '#17170f';

// light, body, shade of the plastic; ink is what its leaflet is printed in
export const COLORS = [
  {light: '#ffa092', body: '#e24e56', shade: '#8d1f36', ink: '#b51f31'},
  {light: '#ffe978', body: '#f3bd1d', shade: '#b8710b', ink: '#a34700'},
  {light: '#80e2d0', body: '#1e968e', shade: '#0a4a55', ink: '#0a6163'},
  {light: '#f6b2e8', body: '#be54aa', shade: '#5b1c64', ink: '#8a2579'},
  {light: '#9db8ff', body: '#3f63e6', shade: '#1a2b8f', ink: '#2339a8'},
];

/** The same meme always comes in the same colour. */
export function colorOf(name) {
  let sum = 7;
  for (const letter of name) sum = (sum * 31 + letter.codePointAt(0)) >>> 0;
  return sum % COLORS.length;
}

const top = typeof Path2D === 'undefined' ? null : new Path2D(TOP);
const bottom = typeof Path2D === 'undefined' ? null : new Path2D(BOTTOM);

function blank(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(size);
  const ink = canvas.getContext('2d');
  ink.translate(size / 2, size / 2);
  ink.scale(size / 212, size / 212);
  return [canvas, ink];
}

/** One capsule with a picture in it; `tile` is a square cut out of `sheet`. */
export function bake(size, color, sheet, tile) {
  const [canvas, ink] = blank(size);
  const {light, body, shade} = COLORS[color];

  ink.fillStyle = 'rgb(255 255 255 / 0.72)';
  ink.fill(top);
  ink.save();
  ink.beginPath();
  ink.arc(0, 0, 97, 0, 7);
  ink.clip();
  ink.rotate(tile.lean);
  ink.fillStyle = '#fff';
  ink.fillRect(-60, -72, 120, 122);
  if (sheet) ink.drawImage(sheet, tile.x, tile.y, tile.size, tile.size, -53, -65, 106, 106);
  ink.restore();

  const plastic = ink.createRadialGradient(-30, 30, 10, 0, 10, 105);
  plastic.addColorStop(0, light);
  plastic.addColorStop(0.45, body);
  plastic.addColorStop(1, shade);
  ink.fillStyle = plastic;
  ink.fill(bottom);

  ink.strokeStyle = INK;
  ink.lineWidth = 7;
  ink.stroke(bottom);
  ink.stroke(top);
  return canvas;
}

/** The light stays where it is while a capsule rolls, so it goes on last. */
export function shine(size) {
  const [canvas, ink] = blank(size);
  ink.strokeStyle = 'rgb(255 255 255 / 0.9)';
  ink.lineCap = 'round';
  ink.lineWidth = 13;
  ink.beginPath();
  ink.arc(0, 0, 74, Math.PI * 1.08, Math.PI * 1.36);
  ink.stroke();
  ink.beginPath();
  ink.arc(0, 0, 74, Math.PI * 1.46, Math.PI * 1.48);
  ink.stroke();
  return canvas;
}
