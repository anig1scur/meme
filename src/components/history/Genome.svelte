<script>
  import {onMount} from 'svelte';
  import gsap from 'gsap';
  import {navigate} from 'svelte-routing';
  import sheetUrl from '$assets/story/genome.webp';
  import genome from '$assets/story/genome.json';

  export let active = false;

  const base = import.meta.env.BASE_URL;
  const {tile, cols, total, years} = genome;
  const rungs = Math.ceil(total / 2);
  const age = new Date().getFullYear() - 1976;

  // The rung on which each year begins, for the ruler beside the strand.
  const marks = [];
  years.forEach((year, i) => {
    if (year && year !== years[i - 1]) marks.push({year, rung: i / 2, count: years.filter((y) => y === year).length});
  });

  let canvas;
  let words;
  let sheet;
  let camera = {rung: 0, zoom: 0};

  const TURN = 0.34; // radians from one rung to the next
  const mix = (a, b, t) => a + (b - a) * t;

  /*
   * Every template is one base of a double helix, two to a rung, oldest at the
   * top. `camera.rung` is the rung in the middle of the screen; `camera.zoom`
   * goes from close up (0) to the whole strand (1).
   */
  function draw(time = 0) {
    if (!canvas || !sheet) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    const ink = canvas.getContext('2d');
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, width, height);

    const upright = height > width;
    const z = camera.zoom;
    const near = Math.min(width * 0.17, height * 0.105, 104);
    const size = near * Math.pow(0.36, z);
    const radius = mix(Math.min(width * (upright ? 0.29 : 0.31), height * 0.27), Math.min(width * 0.2, height * 0.13), z);
    const gap = size * 0.56;
    const cx = upright ? width / 2 : mix(width * 0.5, width * 0.74, z);
    const cy = height * (upright ? mix(0.5, 0.26, z) : 0.5);
    const spin = time * 0.00022;

    const reach = Math.ceil(height / gap / 2) + 2;
    const first = Math.max(0, Math.floor(camera.rung) - reach);
    const final = Math.min(rungs - 1, Math.ceil(camera.rung) + reach);

    const bases = [];
    ink.lineWidth = Math.max(1, size * 0.045);
    ink.strokeStyle = '#17170f';
    ink.beginPath();
    for (let r = first; r <= final; r++) {
      const angle = r * TURN + spin;
      const y = cy + (r - camera.rung) * gap;
      const x = Math.sin(angle) * radius;
      ink.moveTo(cx - x, y);
      ink.lineTo(cx + x, y);
      const depth = Math.cos(angle);
      bases.push({i: r * 2, x: cx + x, y, depth});
      if (r * 2 + 1 < total) bases.push({i: r * 2 + 1, x: cx - x, y, depth: -depth});
    }
    ink.stroke();

    bases.sort((a, b) => a.depth - b.depth);
    for (const {i, x, y, depth} of bases) {
      const side = size * (0.78 + depth * 0.22);
      ink.globalAlpha = 0.62 + (depth + 1) * 0.19;
      ink.fillStyle = '#fff';
      const edge = side * 0.05;
      ink.fillRect(x - side / 2 - edge, y - side / 2 - edge, side + edge * 2, side + edge * 2);
      ink.drawImage(
        sheet,
        (i % cols) * tile,
        Math.floor(i / cols) * tile,
        tile,
        tile,
        x - side / 2,
        y - side / 2,
        side,
        side,
      );
    }
    ink.globalAlpha = 1;

    // The ruler. Early years are a tile apart, 2012 takes most of a screen.
    const fade = Math.max(0, 1 - z * 2.4);
    if (!fade) return;
    const edge = upright ? 9 : cx - radius - size * 1.25;
    const type = Math.max(14, Math.min(size * 0.34, 30));
    ink.globalAlpha = fade;
    ink.fillStyle = '#17170f';
    ink.textBaseline = 'middle';
    ink.textAlign = upright ? 'left' : 'right';
    let free = -Infinity;
    for (const mark of marks) {
      const y = cy + (mark.rung - camera.rung) * gap;
      if (y < -40 || y > height + 40) continue;
      // Several sparse years share a rung: name the first, skip what collides.
      if (y - free < type * 1.5) continue;
      free = y;
      const label = upright ? String(mark.year) : `${mark.year}  ${mark.count > 1 ? `×${mark.count}` : ''}`.trim();
      ink.font = `${type}px Caprasimo, 'Cooper Black', serif`;
      ink.fillText(label, edge, y);
      if (!upright) ink.fillRect(edge + 10, y - 0.75, size * 0.5, 1.5);
    }
    ink.globalAlpha = 1;
  }

  let frame;
  const calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(time) {
    draw(calm ? 0 : time);
    frame = active ? requestAnimationFrame(loop) : undefined;
  }
  $: if (active && sheet && !frame) frame = requestAnimationFrame(loop);

  onMount(() => {
    const image = new Image();
    image.onload = () => {
      sheet = image;
      draw();
    };
    image.src = sheetUrl;
    return () => cancelAnimationFrame(frame);
  });

  export function build() {
    camera = {rung: 0, zoom: 0};
    const dated = years.filter(Boolean).length;
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    const update = () => draw(calm ? 0 : performance.now());
    tl.to(camera, {rung: Math.ceil(dated / 2) - 1, duration: 2.1, ease: 'sine.inOut', onUpdate: update}, 0);
    tl.to(camera, {zoom: 1, rung: rungs / 2, duration: 0.7, ease: 'power1.inOut', onUpdate: update}, 2.15);
    tl.fromTo(words, {opacity: 0, y: 50}, {opacity: 1, y: 0, duration: 0.3, ease: 'power1.out'}, 2.6);
    tl.to({}, {duration: 0.35});
    return tl;
  }

  function go(event, path) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    navigate(base + path);
  }
</script>

<div class="page">
  <canvas
    bind:this={canvas}
    aria-label="{total} meme templates arranged as a DNA double helix, oldest first"
  ></canvas>

  <div class="layout">
    <div
      class="words"
      bind:this={words}
    >
      <h2>
        meme
        <span class="dates">(1976 –<span class="blank"></span>)</span>
      </h2>
      <p>
        {total} templates from this collection, two to a rung, oldest at the top. The word they all go by turned {age} this
        year.
      </p>
      <p class="links">
        <a
          href="{base}random"
          onclick={(event) => go(event, 'random')}>open one at random</a
        >
        <a
          href="{base}gallery"
          onclick={(event) => go(event, 'gallery')}>read all of them</a
        >
        <a
          href="{base}visualization"
          onclick={(event) => go(event, 'visualization')}>see the charts</a
        >
      </p>
    </div>
  </div>
</div>

<style>
  .page {
    position: absolute;
    inset: 0;
    background: linear-gradient(#3f9d5c, #dfe95f 88%);
    color: #17170f;
    font-family: Caprasimo, 'Cooper Black', serif;
  }
  canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }
  .layout {
    position: absolute;
    inset: 0 0 auto;
    height: var(--screen);
    display: grid;
    align-items: center;
    padding: calc(var(--header) + 0.5rem) 7vw 2rem;
    pointer-events: none;
  }
  .words {
    position: relative;
    width: min(100%, calc(var(--u) * 50));
    pointer-events: auto;
  }
  h2 {
    font-size: calc(var(--u) * 15);
    line-height: 0.86;
    letter-spacing: -0.035em;
  }
  .dates {
    display: block;
    margin-top: 0.28em;
    font-size: 0.4em;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  /* Where the second date would go. */
  .blank {
    display: inline-block;
    width: 2.3em;
    height: 0.9em;
    margin-inline: 0.22em 0.1em;
    vertical-align: -0.1em;
    border-left: 0.09em solid #e24e56;
    animation: caret 1.1s steps(1) infinite;
  }
  @keyframes caret {
    50% {
      border-color: transparent;
    }
  }
  p {
    margin-top: 1.2em;
    max-width: 30em;
    font-family: RoutedGothic, sans-serif;
    font-size: clamp(1.0625rem, calc(var(--u) * 1.6), 1.75rem);
    line-height: 1.45;
  }
  .links {
    margin-top: 1.9em;
    max-width: none;
    font-family: inherit;
    font-size: clamp(1rem, calc(var(--u) * 1.4), 1.5rem);
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem 0.8rem;
  }
  /* Three more cells, of the same family as the ones in 1976. */
  .links a {
    --light: #ffa092;
    --body: #e24e56;
    --shade: #78182e;
    padding: 0.85em 1.25em 0.9em;
    border: max(2px, calc(var(--u) * 0.26)) solid #17170f;
    border-radius: 58% 42% 52% 48% / 62% 56% 44% 38%;
    background: radial-gradient(ellipse at 34% 26%, var(--light), var(--body) 46% 72%, var(--shade) 130%);
    color: #fff;
    line-height: 1;
    text-decoration: none;
    transition: border-radius 0.3s ease;
  }
  .links a:nth-child(2) {
    --light: #f6b2e8;
    --body: #be54aa;
    --shade: #54185c;
    border-radius: 46% 54% 47% 53% / 55% 60% 40% 45%;
  }
  .links a:nth-child(3) {
    --light: #80e2d0;
    --body: #14807a;
    --shade: #08424e;
    border-radius: 55% 45% 58% 42% / 48% 58% 42% 52%;
  }
  .links a:hover {
    border-radius: 44% 56% 45% 55% / 45% 42% 58% 55%;
  }
  .links a:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }

  @media (orientation: portrait) {
    .page {
      background: linear-gradient(#3f9d5c, #dfe95f 62%);
    }
    .layout {
      align-items: end;
      padding: 0;
    }
    /* The words stand on a hill, with the strand behind it. */
    .words {
      width: 100%;
      padding: 2.5rem max(1.375rem, calc(50vw - 17rem)) 4.5rem;
      background: linear-gradient(#4fd0c0 0.75rem, #128089);
    }
    .words::before {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      /* Reaches well into the slope below, so no seam shows. */
      bottom: calc(100% - 0.5rem);
      height: 3.25rem;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 390 44' preserveAspectRatio='none'%3E%3Cpath d='M0 26C50 2 92 4 142 18s96 20 142 4 74-20 106-8v26H0z' fill='%2317170f'/%3E%3Cpath d='M0 31C52 9 92 9 142 24s98 21 142 6 74-19 106-11v25H0z' fill='%234fd0c0'/%3E%3C/svg%3E")
        0 0 / 100% 100%;
    }
    h2 {
      font-size: calc(var(--u) * 10);
    }
    p {
      font-size: clamp(1.0625rem, calc(var(--u) * 1.75), 1.625rem);
    }
    .links a {
      padding: 0.85em 1.1em 0.9em;
    }
  }
  /* A phone on its side has no room for everything. */
  @media (orientation: landscape) and (max-height: 520px) {
    .words {
      width: 58vw;
    }
    h2 {
      font-size: calc(var(--u) * 13);
    }
    p {
      margin-top: 0.8em;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .blank {
      animation: none;
    }
  }
</style>
