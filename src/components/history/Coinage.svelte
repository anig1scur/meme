<script>
  import {onMount} from 'svelte';
  import gsap from 'gsap';
  import sticker from '$assets/imgs/characteristic/selfreplicating.svg';
  import {draw, measure, forgetWidths} from './replication.js';

  export let active = false;

  let canvas;
  let need;
  let sound;
  let stickers = [];

  const start = () => ({rise: 0, born: 0, examples: 0, cut: 0, gone: 0, generation: 0, dive: 0});
  let state = start();
  let view;

  const calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(time = 0) {
    if (!canvas || !view) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(view.w * ratio);
    const height = Math.round(view.full * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ink = canvas.getContext('2d');
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(ink, view, state, calm ? 0 : time);
  }

  let frame;
  function loop(time) {
    paint(time);
    frame = active ? requestAnimationFrame(loop) : undefined;
  }
  $: if (active && canvas && !frame) frame = requestAnimationFrame(loop);

  onMount(() => {
    document.fonts?.load("40px 'Caprasimo'").then(() => {
      forgetWidths();
      paint();
    });
    return () => cancelAnimationFrame(frame);
  });

  export function build({width, height}) {
    view = measure(width, height, canvas.clientHeight);
    state = start();
    const move = (goal, duration, at, ease = 'none') =>
      tl.to(state, {...goal, duration, ease, onUpdate: () => paint(performance.now())}, at);

    const tl = gsap.timeline({defaults: {ease: 'none'}});
    move({rise: 1}, 0.55, 0);
    move({born: 1}, 0.32, 0.36, 'back.out(1.3)');
    tl.fromTo(need, {opacity: 0, y: 40}, {opacity: 1, y: 0, duration: 0.14, ease: 'power2.out'}, 0.42);
    move({examples: 1}, 0.4, 0.62);
    move({cut: 1}, 0.62, 1.2);
    tl.to(need, {opacity: 0, y: -30, duration: 0.1}, 1.28);
    tl.fromTo(sound, {opacity: 0, y: 40}, {opacity: 1, y: 0, duration: 0.14, ease: 'power2.out'}, 1.38);
    move({gone: 1}, 0.25, 1.78);
    tl.to(sound, {opacity: 0, y: -30, duration: 0.1}, 1.98);
    move({generation: 6}, 1.5, 1.95, 'sine.in');
    stickers.forEach((copy, i) => {
      tl.fromTo(copy, {scale: 1.8, opacity: 0}, {scale: 1, opacity: 1, duration: 0.07}, 3.4 + i * 0.09);
    });
    tl.to(stickers, {opacity: 0, duration: 0.08}, 3.9);
    move({dive: 1}, 0.6, 3.92, 'power2.inOut');
    tl.to({}, {duration: 0.02});
    return tl;
  }
</script>

<div
  class="world"
  class:active
>
  <canvas
    bind:this={canvas}
    role="img"
    aria-label="A cell with the word mimeme in it loses the letters m and i. The meme that is left divides again and again until it fills the screen. Some copies come out as mème, 迷因, 梗, ミーム, 밈 or мем, and so do their descendants."
  ></canvas>

  <p
    class="line need"
    bind:this={need}
  >
    1976. Richard Dawkins needs a word for whatever gets copied from brain to brain.
  </p>
  <p
    class="line sound"
    bind:this={sound}
  >
    “Mimeme” is Greek enough. He wants it to sound like “gene”.
  </p>

  {#each [0, 1, 2] as i}
    <img
      class="sticker s{i}"
      bind:this={stickers[i]}
      src={sticker}
      alt={i ? '' : 'Self-replicating'}
    />
  {/each}
</div>

<style>
  .world {
    position: absolute;
    inset: 0;
    overflow: hidden;
    overflow: clip;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .line {
    position: absolute;
    left: 6vw;
    top: calc(var(--screen) * 0.1);
    max-width: 17em;
    font-family: Caprasimo, 'Cooper Black', serif;
    font-size: calc(var(--u) * 3.5);
    line-height: 1.12;
    letter-spacing: -0.015em;
    color: #17170f;
    text-wrap: balance;
  }
  .sticker {
    position: absolute;
    width: calc(var(--u) * 30);
  }
  .s0 {
    left: 9%;
    top: calc(var(--screen) * 0.16);
    rotate: -7deg;
  }
  .s1 {
    left: 54%;
    top: calc(var(--screen) * 0.42);
    rotate: 5deg;
  }
  .s2 {
    left: 20%;
    top: calc(var(--screen) * 0.72);
    rotate: -3deg;
  }

  @media (orientation: portrait) {
    .line {
      left: 1.375rem;
      right: 1.375rem;
      top: calc(var(--screen) * 0.09);
      font-size: calc(var(--u) * 3.05);
    }
    .s0 {
      left: 4%;
    }
    .s1 {
      left: 20%;
    }
    .s2 {
      left: 7%;
    }
  }
</style>
