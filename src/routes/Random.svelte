<script>
  import {onMount, tick} from 'svelte';
  import gsap from 'gsap';
  import {compose, lay, hash, PAPERS, FACES, LAYOUT_COUNT} from '../components/random/copier.js';

  const base = import.meta.env.BASE_URL;
  const picture = (meme) => `${base}top/images/${meme.image}`;
  const slug = (meme) => meme.image.replace(/\.\w+$/, '');
  // Not something to hand to a stranger who asked for anything.
  const LEFT_OUT = ['kill-yourself.jpg'];
  const FOUND = 'meme:found';
  const TONER = '#12100e';
  const PLAIN = '#f1efe8';

  let memes = [];
  let state = 'warming'; // warming, ready, jammed
  let found = new Set();
  let history = []; // {meme, layout, paper}, oldest first
  let at = -1;
  let shown = null; // the flyer on the page
  let next = null; // the one after it, already printed

  let page;
  let poster;
  let canvas;
  let over;
  let light;

  let ink;
  let scanning = null;
  let calm = false;
  let alive = true;

  // The texts come from a page, with its footnotes and its "(shown below)".
  const clean = (text = '') =>
    (text ?? '')
      .replace(/\s*\[\d+\]/g, '')
      .replace(/\s*\([^()]*\b(?:below|shown (?:above|left|right))\b[^()]*\)/gi, '')
      .replace(/,? (?:as )?shown below(?=[,.])/gi, '')
      .replace(/([\w"”’)])$/, '$1.')
      .trim();
  const facts = (meme) =>
    [[meme.year, meme.origin].filter((part) => part && part !== 'Unknown').join(', '), meme.type]
      .filter(Boolean)
      .map((part) => `${part}.`)
      .join(' ');

  // ---- which one, and what it looks like ------------------------------------
  // No repeats before everything has come out once.
  function draw() {
    const last = shown?.meme;
    let left = memes.filter((meme) => !found.has(meme.image) && meme !== last);
    if (!left.length) left = memes.filter((meme) => meme !== last);
    return left[Math.floor(Math.random() * left.length)];
  }
  function dress(meme) {
    const before = history[history.length - 1];
    const seed = hash(slug(meme));
    let layout = seed % LAYOUT_COUNT;
    if (layout === before?.layout) layout = (layout + 1) % LAYOUT_COUNT;
    let paper = (seed >>> 8) % PAPERS.length;
    if (paper === before?.paper) paper = (paper + 1) % PAPERS.length;
    return {meme, layout, paper};
  }

  const size = () => {
    const box = poster.getBoundingClientRect();
    return {
      w: Math.round(box.width),
      h: Math.round(box.height),
      dpr: Math.min(box.width > 900 ? 1.5 : 2, window.devicePixelRatio || 1),
      tall: window.matchMedia('(max-aspect-ratio: 95/100)').matches,
    };
  };
  const lettering = () =>
    Promise.all(Object.values(FACES).map((face) => document.fonts.load(`40px ${face}`, 'Meme 2017'))).catch(() => {});

  async function print(entry) {
    const image = new Image();
    image.src = picture(entry.meme);
    await Promise.all([image.decode(), lettering()]);
    return {...compose(entry.meme, image, {...size(), layout: entry.layout, paper: PAPERS[entry.paper]}), entry};
  }
  /** The next one is printed while you look at this one, and once the light is off. */
  function prepare() {
    const entry = dress(draw());
    new Image().src = picture(entry.meme);
    let start;
    const quiet = new Promise((resolve) => {
      start = resolve;
      setTimeout(resolve, 1100);
    });
    next = {entry, start, flyer: quiet.then(() => print(entry))};
    next.flyer.catch(() => {});
  }

  // ---- out it comes ----------------------------------------------------------
  let busy = false;
  async function show(entry, flyer) {
    if (busy) return;
    busy = true;
    try {
      const printed = await (flyer ?? print(entry));
      if (!alive) return;
      scanning?.kill();
      shown = printed;
      pulled = null;
      remember(entry.meme);
      window.scrollTo(0, 0);
      await tick();
      scan();
    } catch (error) {
      console.error('This one did not print:', error);
    } finally {
      busy = false;
    }
  }
  async function another() {
    if (state !== 'ready' || busy) return;
    if (at < history.length - 1) {
      at += 1;
      show(history[at]);
      return;
    }
    const {entry, flyer, start} = next;
    start();
    history = [...history, entry].slice(-60);
    at = history.length - 1;
    await show(entry, flyer);
    prepare();
  }
  function back() {
    if (at < 1 || busy) return;
    at -= 1;
    show(history[at]);
  }

  function remember(meme) {
    found = new Set(found).add(meme.image);
    try {
      // So the address can be passed on, and opens the same one.
      window.history.replaceState(window.history.state, '', `#${slug(meme)}`);
      localStorage.setItem(FOUND, JSON.stringify([...found]));
    } catch {
      // Private windows keep nothing, and that is fine.
    }
  }

  /** The bar at the top is toner and paper too, for as long as you are here. */
  const bar = (paper) => ({
    '--bar': TONER,
    '--bar-edge': TONER,
    '--bar-text': paper,
    '--bar-on': paper,
    '--bar-on-text': TONER,
  });
  const tint = (paper) =>
    Object.entries(bar(paper)).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));

  /** The light goes down the page, and behind it is the flyer. */
  function scan() {
    const {w, h, dpr, paper} = shown;
    canvas.width = Math.round(w * dpr);
    // Upright there is a little page left under the flyer, for the rows to run into.
    canvas.height = Math.round(Math.max(h, canvas.clientHeight) * dpr);
    ink = canvas.getContext('2d');
    tint(paper);
    if (calm) {
      lay(ink, shown);
      over.style.clipPath = 'none';
      return;
    }
    const flyer = shown;
    const head = {y: 0};
    const full = over.offsetHeight;
    const end = Math.min(full, h) + 60;
    const paint = () => {
      lay(ink, flyer, head.y);
      over.style.clipPath = `inset(0 -100% ${Math.max(0, full - head.y)}px -100%)`;
      light.style.transform = `translateY(${head.y}px)`;
    };
    paint();
    scanning = gsap
      .timeline({
        onComplete: () => {
          over.style.clipPath = 'none';
          light.style.opacity = 0;
        },
      })
      .set(light, {opacity: 1})
      .to(head, {y: end, duration: 0.85, ease: 'power1.inOut', onUpdate: paint});
  }

  // ---- hands on the glass ------------------------------------------------------
  // Whatever moves across the page takes the toner with it, and it creeps back.
  let pulled = null;
  let speeds = null;
  let frame = 0;
  let last = null;
  function drag(event) {
    if (!shown || calm || scanning?.isActive()) return;
    const box = canvas.getBoundingClientRect();
    const y = event.clientY - box.top;
    const dx = last && event.timeStamp - last.time < 120 ? event.clientX - last.x : 0;
    last = {x: event.clientX, time: event.timeStamp};
    if (!dx) return;
    const {shift, step, h} = shown;
    pulled ??= new Float32Array(shift.length);
    if (speeds?.length !== shift.length) speeds = new Float32Array(shift.length);
    const reach = h * 0.075;
    const c = y / step;
    for (let i = Math.max(0, Math.floor(c - (reach * 3) / step)); i < Math.min(shift.length, c + (reach * 3) / step); i++) {
      const d = ((i - c) * step) / reach;
      speeds[i] += dx * 0.24 * Math.exp(-d * d);
    }
    if (!frame) frame = requestAnimationFrame(relax);
  }
  function relax() {
    if (!pulled || scanning?.isActive()) {
      frame = 0;
      return;
    }
    let most = 0;
    for (let i = 0; i < pulled.length; i++) {
      speeds[i] = (speeds[i] - pulled[i] * 0.035) * 0.86;
      pulled[i] += speeds[i];
      most = Math.max(most, Math.abs(pulled[i]), Math.abs(speeds[i]) * 4);
    }
    if (most < 0.4) {
      pulled = null;
      speeds.fill(0);
    }
    lay(ink, shown, Infinity, pulled);
    frame = pulled ? requestAnimationFrame(relax) : 0;
  }

  function keys(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.key === 'ArrowRight' || (event.key === ' ' && !event.target.closest?.('a, button'))) another();
    else if (event.key === 'ArrowLeft') back();
    else return;
    event.preventDefault();
  }

  // ---- starting up ---------------------------------------------------------------
  const fromHash = () => {
    const wanted = decodeURIComponent(window.location.hash.slice(1));
    return wanted && memes.find((meme) => slug(meme) === wanted);
  };
  function open(meme) {
    const entry = dress(meme);
    history = [...history.slice(0, at + 1), entry];
    at = history.length - 1;
    return show(entry);
  }
  function follow() {
    const meme = fromHash();
    if (meme && meme !== shown?.meme) open(meme);
  }

  async function load() {
    state = 'warming';
    try {
      const response = await fetch(`${base}meme_details.json`);
      if (!response.ok) throw new Error(response.statusText);
      memes = (await response.json()).filter((meme) => !LEFT_OUT.includes(meme.image));
      state = 'ready';
      await open(fromHash() || draw());
      prepare();
    } catch (error) {
      console.error('Error fetching memes:', error);
      state = 'jammed';
    }
  }

  onMount(() => {
    calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      found = new Set(JSON.parse(localStorage.getItem(FOUND) ?? '[]'));
    } catch {
      found = new Set();
    }
    tint(PLAIN);
    load();

    let {innerWidth: width, innerHeight: height} = window;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let timer;
    const refit = () => {
      if (window.innerWidth === width && (touch || window.innerHeight === height)) return;
      width = window.innerWidth;
      height = window.innerHeight;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!shown) return;
        const again = await print(shown.entry);
        if (!alive) return;
        scanning?.progress(1);
        shown = again;
        pulled = null;
        await tick();
        canvas.width = Math.round(again.w * again.dpr);
        canvas.height = Math.round(Math.max(again.h, canvas.clientHeight) * again.dpr);
        lay(ink, again);
        if (next) next.flyer = print(next.entry);
      }, 150);
    };
    window.addEventListener('resize', refit);
    return () => {
      alive = false;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      scanning?.kill();
      window.removeEventListener('resize', refit);
      Object.keys(bar()).forEach((name) => document.documentElement.style.removeProperty(name));
    };
  });

  const px = (n) => `${n.toFixed(1)}px`;
  $: spot = shown?.text;
</script>

<svelte:window
  onkeydown={keys}
  onhashchange={follow}
/>

<div
  class="page font-routedgothic"
  bind:this={page}
  style:--paper={shown?.paper ?? PLAIN}
>
  <div
    class="poster"
    class:beside={spot}
    bind:this={poster}
    onpointermove={drag}
    onpointerleave={() => (last = null)}
    role="presentation"
  >
    <canvas
      bind:this={canvas}
      aria-hidden="true"
    ></canvas>
    <div
      class="light"
      bind:this={light}
      aria-hidden="true"
    ></div>
  </div>

  <article
    class="over"
    class:beside={spot}
    bind:this={over}
  >
    {#if shown}
      <img
        class="photo"
        src={picture(shown.meme)}
        alt={shown.meme.name}
        style:left={px(shown.photo.x)}
        style:top={px(shown.photo.y)}
        style:width={px(shown.photo.w)}
        draggable="false"
      />
      <div
        class="text"
        style:left={spot && px(spot.x)}
        style:margin-top={spot && px(spot.y)}
        style:width={spot && px(spot.w)}
        style:columns={spot && spot.columns > 1 ? spot.columns : null}
      >
        <h1 class:sr-only={shown.named}>{shown.meme.name}</h1>
        <p class="facts">{facts(shown.meme)}</p>
        {#if shown.meme.about}<p>{clean(shown.meme.about)}</p>{/if}
        {#if shown.meme.origin_story}<p>{clean(shown.meme.origin_story)}</p>{/if}
        <p class="links">
          <a
            href={shown.meme.link}
            target="_blank"
            rel="noreferrer noopener">Know Your Meme</a
          >
          {#if shown.meme.imgflip}
            <a
              href={shown.meme.imgflip.replace(/^http:/, 'https:')}
              target="_blank"
              rel="noreferrer noopener">Make your own</a
            >
          {/if}
        </p>
      </div>
    {:else if state === 'jammed'}
      <div class="notice">
        <h1>Paper jam</h1>
        <p>The memes did not load. Check your connection and try again.</p>
        <button onclick={load}>Try again</button>
      </div>
    {:else}
      <div class="notice"><p class="warming">Warming up</p></div>
    {/if}
  </article>

  <div class="panel">
    <button
      class="back"
      onclick={back}
      disabled={at < 1}>Back</button
    >
    <p>
      {#if memes.length}{found.size} of {memes.length}<span>&nbsp;seen</span>{/if}
    </p>
    <button
      class="another"
      onclick={another}
      disabled={state !== 'ready'}>Another one</button
    >
  </div>

  <p
    class="sr-only"
    aria-live="polite"
  >
    {shown?.meme.name ?? ''}
  </p>
</div>

<style>
  .page {
    --toner: #12100e;
    --panel: 3.75rem;
    --poster: calc(100svh - var(--header) - var(--panel));
    position: relative;
    min-height: 100vh;
    min-height: 100svh;
    overflow: hidden;
    overflow: clip;
    padding: var(--header) 0 var(--panel);
    display: grid;
    align-content: start;
    background: var(--paper);
    color: var(--toner);
  }
  /* The print and what is pasted on it share one cell. */
  .poster,
  .over {
    grid-area: 1 / 1;
  }
  .poster {
    position: relative;
    height: var(--poster);
    touch-action: pan-y;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    mix-blend-mode: multiply;
  }
  .light {
    position: absolute;
    z-index: 2;
    inset: -7rem 0 auto;
    height: 14rem;
    opacity: 0;
    pointer-events: none;
    background:
      linear-gradient(transparent calc(50% - 3px), #fff calc(50% - 2px) calc(50% + 2px), transparent calc(50% + 3px)),
      linear-gradient(rgb(240 255 238 / 0), rgb(240 255 238 / 0.85) 50%, rgb(240 255 238 / 0));
  }
  .over {
    position: relative;
    min-width: 0;
    pointer-events: none;
  }
  .photo {
    position: absolute;
    height: auto;
    max-width: none;
    background: #fff;
  }
  .text {
    font-size: 1rem;
    line-height: 1.42;
  }
  .over.beside .text {
    position: relative;
    padding-bottom: 2rem;
    column-gap: 1.75rem;
  }
  .text > *,
  .notice > * {
    pointer-events: auto;
    user-select: text;
  }
  .text p + p {
    margin-top: 0.7em;
  }
  h1 {
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: 1.25rem;
    line-height: 1.15;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  .facts {
    font-style: italic;
  }
  h1:not(.sr-only) + .facts {
    margin-top: 0.25rem;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
    break-inside: avoid;
  }
  .links a {
    padding-block: 0.375rem;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }
  .links a:hover {
    background: var(--toner);
    color: var(--paper);
  }

  .notice {
    padding: clamp(1.25rem, 4vw, 3rem);
    font-size: 1.125rem;
    line-height: 1.5;
  }
  .notice h1 {
    margin-bottom: 0.75rem;
    font-size: clamp(3rem, 12vw, 9rem);
    line-height: 0.95;
  }
  .notice button {
    margin-top: 1.25rem;
    padding: 0.875rem 1.25rem;
    background: var(--toner);
    color: var(--paper);
  }
  .warming {
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    animation: warm 1.4s steps(2) infinite;
  }
  @keyframes warm {
    50% {
      opacity: 0.3;
    }
  }

  .panel {
    position: fixed;
    z-index: 20;
    inset: auto 0 0;
    height: var(--panel);
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: stretch;
    background: var(--toner);
    color: var(--paper);
  }
  .panel p {
    align-self: center;
    padding-inline: 0.5rem;
    font-size: 1rem;
    white-space: nowrap;
  }
  @media (max-width: 370px) {
    .panel p span {
      display: none;
    }
    .panel .back {
      padding-inline: 1rem 0.5rem;
    }
  }
  .panel button {
    padding: 0 1.5rem;
    background: none;
    color: inherit;
  }
  .panel .another {
    margin: 4px 0 4px 4px;
    padding-inline: clamp(1.25rem, 3vw, 2.5rem);
    background: var(--paper);
    color: var(--toner);
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: clamp(1.125rem, 2vw, 1.5rem);
  }
  .panel button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .panel .another:not(:disabled):hover {
    background: #fff;
  }
  .panel .another:not(:disabled):active {
    background: var(--toner);
    color: var(--paper);
  }
  .page button:focus-visible,
  .links a:focus-visible {
    outline: 3px solid currentColor;
    outline-offset: -7px;
  }

  /* Upright, the flyer fills the screen and the reading matter follows under it. */
  @media (max-aspect-ratio: 95/100) {
    .page {
      --poster: calc(100svh - var(--header) - var(--panel) - 4.25rem);
    }
    canvas {
      height: calc(100% + 4.25rem);
    }
    .text {
      margin-top: calc(var(--poster) + 1rem);
      padding: 0 1rem 2rem;
      max-width: 40rem;
    }
    .text h1 {
      font-size: 1.375rem;
    }
  }
</style>
