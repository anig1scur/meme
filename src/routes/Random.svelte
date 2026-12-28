<script>
  import {onMount, tick} from 'svelte';
  import gsap from 'gsap';
  import sizes from '../assets/meme_sizes.json';
  import tiles from '$assets/story/genome.webp';
  import genome from '$assets/story/genome.json';
  import {createPit} from '../components/random/pit.js';
  import {colorOf} from '../components/random/capsule.js';
  import Capsule from '../components/random/Capsule.svelte';
  import Leaflet from '../components/random/Leaflet.svelte';

  const base = import.meta.env.BASE_URL;
  const picture = (meme) => `${base}top/images/${meme.image}`;
  const slug = (meme) => meme.image.replace(/\.\w+$/, '');
  // Not something to hand to a stranger who asked for anything.
  const LEFT_OUT = ['kill-yourself.jpg'];
  const FOUND = 'meme:found';

  let memes = [];
  let state = 'loading'; // loading, ready, jammed
  let shown = null;
  let upcoming = null;
  let opened = [];
  let found = new Set();
  let color = 0;

  let wall;
  let area;
  let glass;
  let canvas;
  let chute;
  let knob;
  let egg;
  let capsule;
  let leaflet;

  let pit;
  let show = null;
  let angle = 0;
  let calm = false;

  $: numbers = new Map(memes.map((meme, i) => [meme.image, i + 1]));
  $: digits = String(found.size).padStart(3, '0').split('');

  // ---- which one ---------------------------------------------------------
  // No repeats before everything has come out once.
  function draw() {
    let left = memes.filter((meme) => !found.has(meme.image) && meme !== shown);
    if (!left.length) left = memes.filter((meme) => meme !== shown);
    return left[Math.floor(Math.random() * left.length)];
  }
  // The next picture is loading while you look at this one.
  function prepare(meme = draw()) {
    const image = new Image();
    image.src = picture(meme);
    const patience = new Promise((resolve) => setTimeout(resolve, 2500));
    return {meme, loaded: Promise.race([image.decode().catch(() => {}), patience])};
  }
  function remember(meme) {
    found = new Set(found).add(meme.image);
    opened = [meme, ...opened.filter((other) => other !== meme)].slice(0, 12);
    try {
      // So the address can be passed on, and opens the same one.
      window.history.replaceState(window.history.state, '', `#${slug(meme)}`);
      localStorage.setItem(FOUND, JSON.stringify([...found]));
    } catch {
      // Private windows keep nothing, and that is fine.
    }
  }

  // ---- the machine -------------------------------------------------------
  let waiting = false;
  async function turn(pick) {
    if (state !== 'ready' || waiting) return;
    show?.progress(1);
    waiting = true;
    const next = pick ? prepare(pick) : (upcoming ?? prepare());
    angle += 360 - (((angle % 360) + 360) % 360) || 360;
    gsap.to(knob, {rotate: angle, duration: calm ? 0 : 0.6, ease: 'back.out(1.2)', overwrite: true});

    const old = shown && leaflet?.parts();
    const out = old && !calm ? gsap.to(old.sheet, {y: window.innerHeight, rotate: 7, duration: 0.3, ease: 'power2.in'}) : null;
    if (!calm) pit.stir(true);
    await Promise.all([next.loaded, out, new Promise((resolve) => setTimeout(resolve, calm ? 0 : 330))]);
    pit.stir(false);

    shown = next.meme;
    color = colorOf(shown.name);
    remember(shown);
    window.scrollTo(0, 0);
    await tick();
    waiting = false;
    open();
    upcoming = prepare();
  }

  /** A capsule comes out, splits, and the leaflet in it unfolds. */
  function open() {
    const {sheet, head, body, foot} = leaflet.parts();
    const flat = () => gsap.set([sheet, head, body, foot], {clearProps: 'transform,transformOrigin,transformStyle,opacity'});
    flat();
    if (calm) {
      show = gsap.fromTo(sheet, {opacity: 0}, {opacity: 1, duration: 0.2});
      return;
    }
    const {lid, cup, photo} = capsule.parts();
    const door = chute.getBoundingClientRect();
    const pane = glass.getBoundingClientRect();
    const paper = body.getBoundingClientRect();
    const upright = !door.width;
    const to = {
      x: paper.left + paper.width / 2,
      y: Math.min(paper.top + paper.height / 2, window.innerHeight * 0.55),
      size: Math.min(260, paper.width * 0.62),
    };
    const taken = pit.take(color, pane.width / 2, upright ? 0 : pane.height);
    const from = upright
      ? {x: pane.left + taken.x, y: pane.top + taken.y, size: taken.r * 2}
      : {x: door.left + door.width / 2, y: door.bottom - door.height * 0.42, size: door.height * 0.8};
    const place = ({x, y, size}) => ({x: x - 50, y: y - 50, scale: size / 100});

    gsap.set([lid, cup, photo], {clearProps: 'all'});
    show = gsap.timeline({
      onComplete: () => {
        flat();
        gsap.set(egg, {visibility: 'hidden'});
      },
    });
    // Right away, not at the next tick: the leaflet must not show for a frame.
    gsap.set(sheet, {opacity: 0, transformPerspective: 1500});
    gsap.set(egg, {visibility: 'visible', opacity: 1, ...place(from), rotate: 0});
    let t = 0;
    if (!upright) {
      // Down the chute first, seen only through its mouth.
      const mouth = {
        clipPath: `polygon(${[
          [door.left, door.top],
          [door.right, door.top],
          [door.right, door.bottom],
          [door.left, door.bottom],
        ]
          .map(([x, y]) => `${x}px ${y}px`)
          .join(',')})`,
      };
      gsap.set(egg.parentNode, mouth);
      show.fromTo(egg, {y: place(from).y - door.height, rotate: -120}, {y: place(from).y, rotate: 0, duration: 0.42, ease: 'bounce.out'}, 0);
      t = 0.46;
      show.set(egg.parentNode, {clipPath: 'none'}, t);
    }
    show.to(egg, {x: place(to).x, duration: 0.36, ease: 'power1.inOut'}, t);
    show.to(egg, {y: place(to).y, duration: 0.36, ease: upright ? 'power2.out' : 'back.out(1.6)'}, t);
    show.to(egg, {scale: place(to).scale, rotate: 360, duration: 0.36, ease: 'power2.inOut'}, t);
    t += 0.38;
    show.set(photo, {opacity: 1}, t);
    show.to(lid, {y: -150, x: 40, rotate: 38, svgOrigin: '0 0', duration: 0.34, ease: 'power2.out'}, t);
    show.to(cup, {y: 140, rotate: -14, svgOrigin: '0 0', duration: 0.34, ease: 'power2.in'}, t);
    show.to(egg, {opacity: 0, duration: 0.16}, t + 0.2);

    const rise = to.y - (paper.top + paper.height / 2);
    const middle = head.offsetHeight + body.offsetHeight / 2;
    show.set(sheet, {opacity: 1, transformStyle: 'preserve-3d'}, t + 0.04);
    show.fromTo(
      sheet,
      {scale: 0.22, y: rise, transformOrigin: `50% ${middle}px`},
      {scale: 1, y: 0, duration: 0.36, ease: 'back.out(1.25)'},
      t + 0.04,
    );
    show.fromTo(head, {rotateX: 179.9, z: 1}, {rotateX: 0, z: 0, duration: 0.36, ease: 'power2.inOut'}, t + 0.2);
    show.fromTo(foot, {rotateX: -179.9, z: 2}, {rotateX: 0, z: 0, duration: 0.42, ease: 'back.out(1.1)'}, t + 0.32);
  }

  // ---- hands -------------------------------------------------------------
  // The knob follows a finger; letting go finishes the turn.
  let grip = null;
  function bearing(event) {
    const box = knob.getBoundingClientRect();
    return (Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180) / Math.PI;
  }
  function grab(event) {
    if (event.button || state !== 'ready') return;
    knob.setPointerCapture(event.pointerId);
    gsap.killTweensOf(knob);
    grip = {at: bearing(event), moved: 0, clicked: 0};
  }
  function twist(event) {
    if (!grip) return;
    const now = bearing(event);
    const by = ((now - grip.at + 540) % 360) - 180;
    grip.at = now;
    grip.moved += Math.abs(by);
    // It has a ratchet: a twelfth of a turn at a time.
    grip.clicked += by;
    const notch = Math.trunc(grip.clicked / 15) * 15;
    if (notch) {
      grip.clicked -= notch;
      angle += notch;
      gsap.to(knob, {rotate: angle, duration: 0.08, overwrite: true});
    }
  }
  function release(event) {
    if (!grip) return;
    grip = null;
    if (event.type === 'pointerup') turn();
  }

  function keys(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.key === 'ArrowRight' || (event.key === ' ' && !event.target.closest?.('a, button'))) turn();
    else if (event.key === 'ArrowLeft') back();
    else return;
    event.preventDefault();
  }
  const back = () => opened[1] && turn(opened[1]);

  const fromHash = () => memes.find((meme) => slug(meme) === decodeURIComponent(window.location.hash.slice(1)));
  function follow() {
    const meme = fromHash();
    if (meme && meme !== shown) turn(meme);
  }

  function finger(event) {
    const box = glass.getBoundingClientRect();
    pit?.poke({x: event.clientX - box.left, y: event.clientY - box.top});
  }

  // ---- starting up -------------------------------------------------------
  async function load() {
    state = 'loading';
    try {
      const response = await fetch(`${base}meme_details.json`);
      if (!response.ok) throw new Error(response.statusText);
      const all = await response.json();
      memes = all.filter((meme) => !LEFT_OUT.includes(meme.image));
      state = 'ready';
      await tick();
      turn(fromHash());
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

    pit = createPit(canvas, {tiles: genome.total, columns: genome.cols, tile: genome.tile});
    const fit = () => {
      const {width, height} = glass.getBoundingClientRect();
      const upright = !chute.getBoundingClientRect().width;
      const radius = upright ? Math.min(46, width * 0.105) : Math.min(36, width * 0.098);
      pit.resize(width, height, radius, upright ? 0.62 : 0.74, {settle: calm});
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(glass);
    const sheet = new Image();
    sheet.src = tiles;
    sheet.decode().then(
      () => pit?.dress(sheet),
      () => {},
    );
    load();

    return () => {
      watcher.disconnect();
      show?.kill();
      gsap.killTweensOf(knob);
      pit.stop();
      pit = null;
    };
  });
</script>

<svelte:window
  onkeydown={keys}
  onhashchange={follow}
/>

<div
  class="wall"
  bind:this={wall}
>
  <section
    class="machine"
    aria-label="Meme capsule machine"
  >
    <div class="sign">
      <p
        class="lot"
        aria-label="{memes.length || 384} kinds"
      >
        全{memes.length || 384}種
      </p>
      <p class="font-routedgothic">Memes, one to a capsule. You get what you get.</p>
    </div>

    <div
      class="glass"
      bind:this={glass}
      onpointermove={finger}
      onpointerleave={() => pit?.poke(null)}
      role="presentation"
    >
      <canvas bind:this={canvas}></canvas>
    </div>

    <div class="face font-routedgothic">
      <div class="previous">
        {#if opened[1]}
          <button
            class="again"
            onclick={back}
            aria-label="Back to {opened[1].name}"
          >
            <img
              src={picture(opened[1])}
              alt=""
            />
            <span>Back</span>
          </button>
        {/if}
      </div>

      <div class="plate">
        <svg
          viewBox="-100 -100 200 200"
          aria-hidden="true"
        >
          <circle
            r="96"
            fill="#fffaf0"
            stroke="#17170f"
            stroke-width="6"
          />
          <path
            d="M-58 -58A82 82 0 0 1 58 -58"
            fill="none"
            stroke="#e24e56"
            stroke-width="9"
          />
          <path
            d="M76 -39L45 -51L68 -74Z"
            fill="#e24e56"
          />
        </svg>
        <button
          class="knob"
          bind:this={knob}
          onpointerdown={grab}
          onpointermove={twist}
          onpointerup={release}
          onpointercancel={release}
          onclick={(event) => event.detail === 0 && turn()}
          aria-label="Turn the knob for another meme"
          aria-disabled={state !== 'ready'}
        >
          <svg
            viewBox="-100 -100 200 200"
            aria-hidden="true"
          >
            <path
              d={Array.from({length: 48}, (_, i) => {
                const a = (i / 48) * Math.PI * 2;
                const far = i % 4 < 2 ? 96 : 88;
                return `${i ? 'L' : 'M'}${(Math.cos(a) * far).toFixed(1)} ${(Math.sin(a) * far).toFixed(1)}`;
              }).join('') + 'Z'}
              fill="#f3bd1d"
              stroke="#17170f"
              stroke-width="7"
              stroke-linejoin="round"
            />
            <circle
              r="70"
              fill="#ffd94f"
              stroke="#17170f"
              stroke-width="4"
            />
            <rect
              x="-24"
              y="-88"
              width="48"
              height="176"
              rx="22"
              fill="#f3bd1d"
              stroke="#17170f"
              stroke-width="7"
            />
            <rect
              x="-11"
              y="-74"
              width="9"
              height="146"
              rx="4.5"
              fill="#fff"
              opacity=".7"
            />
          </svg>
        </button>
      </div>

      <div class="counter">
        <p
          class="digits"
          aria-label="{found.size} found"
        >
          {#each digits as digit}<span>{digit}</span>{/each}
        </p>
        <p class="of">of {memes.length || 384} found</p>
      </div>

      <div
        class="chute"
        bind:this={chute}
      >
        <span class="flap"></span>
      </div>
    </div>
  </section>

  <div
    class="area"
    bind:this={area}
  >
    {#if state === 'jammed'}
      <div class="slip font-routedgothic">
        <h1>The machine is jammed</h1>
        <p>The memes did not load. Check your connection, then give it another go.</p>
        <button onclick={load}>Try again</button>
      </div>
    {:else if shown}
      <Leaflet
        bind:this={leaflet}
        meme={shown}
        src={picture(shown)}
        size={sizes[shown.image]}
        {color}
        number={numbers.get(shown.image)}
        total={memes.length}
      />
      {#if opened.length > 1}
        <nav
          class="shelf"
          aria-label="Opened just now"
        >
          {#each opened.slice(1) as meme (meme.image)}
            <button
              onclick={() => turn(meme)}
              aria-label={meme.name}
              title={meme.name}
            >
              <img
                src={picture(meme)}
                alt=""
              />
            </button>
          {/each}
        </nav>
      {/if}
    {/if}
  </div>

  <p
    class="sr-only"
    aria-live="polite"
  >
    {shown?.name ?? ''}
  </p>

  <div class="flight">
    <div
      class="egg"
      bind:this={egg}
    >
      <Capsule
        bind:this={capsule}
        {color}
        src={shown ? picture(shown) : ''}
      />
    </div>
  </div>
</div>

<style>
  .wall {
    --ink: #17170f;
    --body: #2f55e8;
    position: relative;
    min-height: 100vh;
    min-height: 100svh;
    overflow: hidden;
    overflow: clip;
    padding-top: var(--header);
    display: grid;
    grid-template-columns: clamp(17rem, 27vw, 25rem) minmax(0, 1fr);
    background: #ffd21f;
  }

  /* ---- the machine ---- */
  .machine {
    position: sticky;
    top: var(--header);
    height: calc(100vh - var(--header));
    height: calc(100svh - var(--header));
    margin-left: clamp(1.25rem, 4vw, 4.5rem);
    padding-top: 1.75rem;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  .sign {
    margin-inline: 1.25rem;
    padding: 0.75rem 1rem 0.625rem;
    background: #fffaf0;
    border: 4px solid var(--ink);
    border-bottom: 0;
    border-radius: 1.125rem 1.125rem 0 0;
    color: var(--ink);
  }
  .lot {
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: clamp(2.25rem, 4vw, 3.5rem);
    line-height: 1;
    white-space: nowrap;
    color: #e24e56;
  }
  .sign p:last-child {
    margin-top: 0.375rem;
    font-size: 0.9375rem;
    line-height: 1.3;
  }
  .glass {
    position: relative;
    overflow: hidden;
    background: linear-gradient(#cfeaf5, #a9d6ea);
    border: 4px solid var(--ink);
    box-shadow: inset 0 0 0 0.75rem var(--body);
    border-radius: 1.25rem 1.25rem 0 0;
    padding: 0.75rem;
  }
  .glass::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      112deg,
      transparent 12%,
      rgb(255 255 255 / 0.42) 12% 19%,
      transparent 19% 22%,
      rgb(255 255 255 / 0.42) 22% 24%,
      transparent 24%
    );
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  .face {
    position: relative;
    padding: 1rem 1.25rem 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: 1.25rem;
    background: var(--body);
    border: 4px solid var(--ink);
    border-top: 0;
    border-bottom: 0;
  }
  .previous {
    display: none;
  }
  .plate {
    position: relative;
    width: clamp(7rem, 11vw, 9.75rem);
    aspect-ratio: 1;
  }
  .plate > svg {
    width: 100%;
    height: 100%;
  }
  .knob {
    position: absolute;
    inset: 16%;
    padding: 0;
    background: none;
    border-radius: 50%;
    cursor: grab;
    touch-action: none;
  }
  .knob:active {
    cursor: grabbing;
  }
  .knob svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .knob:focus-visible {
    outline: 4px solid #e24e56;
    outline-offset: 4px;
  }
  .counter {
    color: #fffaf0;
  }
  .digits {
    display: inline-flex;
    gap: 3px;
    padding: 5px;
    background: var(--ink);
    border-radius: 0.375rem;
  }
  .digits span {
    width: 1.5em;
    padding-block: 0.12em;
    display: grid;
    place-items: center;
    background: linear-gradient(#fffaf0 49%, #cfc8b6 49% 52%, #f3ecdc 52%);
    border-radius: 0.1875rem;
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: clamp(1.125rem, 1.8vw, 1.5rem);
    line-height: 1.25;
    color: var(--ink);
  }
  .of {
    margin-top: 0.375rem;
    font-size: 1rem;
    line-height: 1.3;
  }
  .chute {
    grid-column: 1 / -1;
    height: clamp(5.25rem, 15svh, 8.5rem);
    margin-top: 1rem;
    overflow: hidden;
    background: linear-gradient(#0a0a08, #33332a);
    border: 4px solid var(--ink);
    border-bottom: 0;
    border-radius: 1.5rem 1.5rem 0 0;
    box-shadow: 0 0 0 0.5rem #1f3db8;
  }

  /* A flap of clear plastic you would push with your hand. */
  .flap {
    display: block;
    height: 46%;
    background: linear-gradient(112deg, transparent 58%, rgb(255 255 255 / 0.25) 58% 66%, transparent 66% 70%, rgb(255 255 255 / 0.25) 70% 72%, transparent 72%),
      rgb(169 214 234 / 0.28);
    border-bottom: 4px solid rgb(207 234 245 / 0.75);
  }

  /* ---- what came out ---- */
  .area {
    min-width: 0;
    padding: 2rem clamp(1.5rem, 5vw, 5rem) 3rem;
    align-self: center;
  }
  .shelf {
    max-width: 47rem;
    margin: 1.25rem auto 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
  }
  .shelf button,
  .again img {
    width: 3.25rem;
    height: 3.25rem;
    border-radius: 50%;
    border: 3px solid var(--ink);
    overflow: hidden;
    background: #fffaf0;
  }
  .shelf button {
    padding: 0;
    transition: translate 0.15s;
  }
  .shelf button:hover {
    translate: 0 -4px;
  }
  .shelf button:focus-visible,
  .again:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
  .shelf img,
  .again img {
    display: block;
    object-fit: cover;
  }
  .shelf img {
    width: 100%;
    height: 100%;
  }
  .slip {
    max-width: 26rem;
    margin-inline: auto;
    padding: 1.5rem;
    background: #fffaf0;
    color: var(--ink);
    line-height: 1.5;
  }
  .slip h1 {
    margin-bottom: 0.5rem;
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: 1.75rem;
    line-height: 1.1;
  }
  .slip button {
    margin-top: 1rem;
    padding: 0.75rem 1.25rem;
    background: var(--body);
    color: #fff;
    border-radius: 0.5rem;
  }

  .flight {
    position: fixed;
    inset: 0;
    z-index: 30;
    pointer-events: none;
  }
  .egg {
    position: absolute;
    left: 0;
    top: 0;
    width: 100px;
    height: 100px;
    visibility: hidden;
  }

  /* ---- held upright, you are looking straight into the machine ---- */
  @media (max-width: 860px) and (orientation: portrait) {
    .wall {
      --dash: 6.75rem;
      display: block;
      background: linear-gradient(#cfeaf5, #a9d6ea);
      padding-bottom: calc(var(--dash) + 3.75rem);
    }
    .machine {
      position: static;
      display: contents;
    }
    .sign,
    .chute {
      display: none;
    }
    .glass {
      position: fixed;
      inset: var(--header) 0 calc(var(--dash) - 0.5rem);
      padding: 0;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
    .area {
      position: relative;
      z-index: 1;
      padding: 1rem 0.875rem 0;
      pointer-events: none;
    }
    .area > :global(*) {
      pointer-events: auto;
    }
    .face {
      position: fixed;
      z-index: 20;
      inset: auto 0 0;
      height: var(--dash);
      padding: 0 1rem;
      grid-template-columns: 1fr auto 1fr;
      border: 0;
      border-top: 4px solid var(--ink);
    }
    .plate {
      width: 8.25rem;
      margin-top: -2.5rem;
    }
    .previous {
      display: block;
    }
    .again {
      display: grid;
      justify-items: center;
      gap: 0.125rem;
      padding: 0;
      background: none;
      color: #fffaf0;
      font-size: 0.875rem;
    }
    .counter {
      justify-self: end;
      text-align: center;
    }
    .of {
      font-size: 0.875rem;
    }
    .shelf {
      display: none;
    }
  }

  /* A phone on its side: the knob, a slice of the pile, and the leaflet. */
  @media (max-height: 520px) and (orientation: landscape) {
    .wall {
      grid-template-columns: 13.5rem minmax(0, 1fr);
    }
    .machine {
      margin-left: 1rem;
      padding-top: 0.75rem;
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .sign,
    .counter {
      display: none;
    }
    .face {
      grid-template-columns: 1fr;
      justify-items: center;
      padding-top: 0.5rem;
    }
    .plate {
      width: 6.5rem;
    }
    .chute {
      width: 100%;
      height: 3.25rem;
      margin-top: 0.5rem;
    }
    .area {
      padding: 1rem 1.25rem 2rem;
    }
  }
</style>
