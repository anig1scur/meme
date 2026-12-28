<script>
  import {onMount} from 'svelte';
  import gsap from 'gsap';
  import fry from '$assets/story/macro-futurama-fry-not-sure-if.webp';
  import bear from '$assets/story/macro-confession-bear.webp';
  import cat from '$assets/story/macro-grumpy-cat.webp';
  import doge from '$assets/story/macro-doge.webp';
  import guy from '$assets/story/macro-y-u-no-guy.webp';
  import ned from '$assets/story/macro-brace-yourselves-winter-is-coming.webp';
  import wallUrl from '$assets/story/wall.webp';
  import genome from '$assets/story/genome.json';
  import sticker from '$assets/imgs/characteristic/participatory.svg';

  export let active = false;

  const templates = [
    {src: fry, name: 'Futurama Fry'},
    {src: bear, name: 'Confession Bear'},
    {src: cat, name: 'Grumpy Cat'},
    {src: doge, name: 'Doge'},
    {src: guy, name: 'Y U No Guy'},
  ];

  // One picture says two different things, a third makes a confession, and then
  // the reader gets the keyboard.
  const demo = [
    {template: 0, top: 'Not sure if new joke', bottom: 'or same picture, new words'},
    {template: 0, top: 'Not sure if funny', bottom: 'or just loud white letters'},
    {template: 1, top: 'I run out of my imagination', bottom: 'So miserable'},
    {template: 2, top: '', bottom: ''},
  ];
  const TYPING = 0.72; // share of a step spent typing

  let canvas;
  let pictures = [];
  let ready = 0;
  let beat = 0;

  let mine = false;
  let template = 2;
  let top = '';
  let bottom = '';

  $: step = Math.min(demo.length - 1, Math.floor(beat));
  $: typed = type(demo[step], beat - step);
  $: yourTurn = mine || step === demo.length - 1;
  $: shown = mine
    ? {template, top, bottom, ghost: !top && !bottom}
    : yourTurn
      ? {...demo[step], ghost: true}
      : typed;
  $: draw(shown, ready, canvas);

  function type(line, at) {
    const letters = line.top.length + line.bottom.length;
    const count = Math.round(gsap.utils.clamp(0, 1, at / TYPING) * letters);
    return {
      template: line.template,
      top: line.top.slice(0, count),
      bottom: line.bottom.slice(0, Math.max(0, count - line.top.length)),
    };
  }

  function take() {
    if (mine) return;
    mine = true;
    template = shown.template;
  }

  function pick(i) {
    mine = true;
    template = i;
  }

  function draw(meme, _ready, target) {
    const picture = pictures[meme.template];
    if (!target || !picture?.complete || !picture.naturalWidth) return;
    const {width, height} = target;
    const ink = target.getContext('2d');
    ink.drawImage(picture, 0, 0, width, height);
    if (meme.ghost) {
      ink.globalAlpha = 0.55;
      caption(ink, 'Your words', width, height, 'top');
      caption(ink, 'go here', width, height, 'bottom');
      ink.globalAlpha = 1;
      return;
    }
    caption(ink, meme.top, width, height, 'top');
    caption(ink, meme.bottom, width, height, 'bottom');
  }

  function caption(ink, text, width, height, edge) {
    const words = text.toUpperCase().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    let size = height * 0.17;
    let lines;
    // Shrink until it fits on two lines.
    for (; size > height * 0.07; size *= 0.92) {
      ink.font = `${size}px Impact, Anton, 'Arial Narrow Bold', sans-serif`;
      lines = [''];
      for (const word of words) {
        const longer = `${lines[lines.length - 1]} ${word}`.trim();
        if (ink.measureText(longer).width > width * 0.94 && lines[lines.length - 1]) lines.push(word);
        else lines[lines.length - 1] = longer;
      }
      if (lines.length <= 2 && lines.every((line) => ink.measureText(line).width <= width * 0.94)) break;
    }
    ink.textAlign = 'center';
    ink.textBaseline = 'alphabetic';
    ink.lineJoin = 'round';
    ink.lineWidth = size * 0.14;
    ink.strokeStyle = '#000';
    ink.fillStyle = '#fff';
    lines.forEach((line, i) => {
      const y = edge === 'top' ? size * (1.02 + i * 1.08) : height - size * (0.22 + (lines.length - 1 - i) * 1.08);
      ink.strokeText(line, width / 2, y);
      ink.fillText(line, width / 2, y);
    });
  }

  function save() {
    canvas.toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'my-meme.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, 'image/png');
  }

  onMount(() => {
    pictures = templates.map(({src}) => {
      const picture = new Image();
      picture.onload = () => ready++;
      picture.src = src;
      return picture;
    });
    document.fonts?.load("20px 'Anton'").then(() => ready++);

    const load = (src, done) => {
      const picture = new Image();
      picture.onload = () => {
        done(picture);
        paint();
      };
      picture.src = src;
    };
    load(ned, (picture) => (hero = picture));
    load(wallUrl, (picture) => (wallPicture = picture));
  });

  /*
   * It opens on one macro that fills the screen, then pulls back until that
   * one is a tile in a wall: every template of the collection's three busiest
   * years. The generator lands on top of it.
   */
  const {count: howMany, from, to} = genome.peak;
  const tile = {width: 240, height: 135, across: 10};
  let wall;
  let wallPicture;
  let hero;
  let zoom = {out: 0};
  let captions;
  let tally;

  function paint() {
    if (!wall || !wallPicture || !hero) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = wall.clientWidth;
    const height = wall.clientHeight;
    if (wall.width !== Math.round(width * ratio) || wall.height !== Math.round(height * ratio)) {
      wall.width = Math.round(width * ratio);
      wall.height = Math.round(height * ratio);
    }
    const ink = wall.getContext('2d');
    const upright = height > width;
    const columns = upright ? 5 : 9;
    const rows = Math.ceil(howMany / columns) + 1;
    const w = width / columns;
    const h = Math.max((w * 9) / 16, height / (rows - 1));
    const centre = {c: Math.floor(columns / 2), r: Math.floor(rows / 2) - (upright ? 1 : 1)};
    // Far enough in, at the start, for the middle tile to cover the screen.
    const near = Math.max(width / w, height / h) * 1.01;
    const scale = near ** (1 - zoom.out);
    const mid = {x: (centre.c + 0.5) * w, y: (centre.r + 0.5) * h};
    const look = {x: mid.x + (width / 2 - mid.x) * zoom.out, y: mid.y + (height / 2 - mid.y) * zoom.out};

    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.fillStyle = '#000';
    ink.fillRect(0, 0, width, height);
    ink.translate(width / 2, height / 2);
    ink.scale(scale, scale);
    ink.translate(-look.x, -look.y);

    const cover = (picture, sx, sy, sw, sh, x, y) => {
      const fit = Math.max(w / sw, h / sh);
      const cw = w / fit;
      const ch = h / fit;
      ink.drawImage(picture, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, x, y, w, h);
    };
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        if (c === centre.c && r === centre.r) {
          cover(hero, 0, 0, hero.naturalWidth, hero.naturalHeight, c * w, r * h);
          continue;
        }
        const k = i++ % genome.peak.tiles;
        const [sx, sy] = [(k % tile.across) * tile.width, Math.floor(k / tile.across) * tile.height];
        cover(wallPicture, sx, sy, tile.width, tile.height, c * w, r * h);
      }
    }
  }

  let site;

  export function build({portrait, height}) {
    zoom = {out: 0};
    paint();
    const over = Math.max(0, site.offsetHeight - height);
    const at = {beat: 0};
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    const [above, below] = captions.children;
    tl.fromTo(above, {opacity: 0}, {opacity: 1, duration: 0.02}, 0.1);
    tl.fromTo(below, {opacity: 0}, {opacity: 1, duration: 0.02}, 0.35);
    tl.to(captions, {opacity: 0, duration: 0.1}, 0.75);
    tl.to(zoom, {out: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: paint}, 0.7);
    tl.fromTo(tally, {opacity: 0}, {opacity: 1, duration: 0.03}, 1.4);
    tl.fromTo(site, {y: -height * 1.15}, {y: 0, duration: 0.35, ease: 'bounce.out'}, 1.95);
    // On a phone the window needs all of the wall.
    if (portrait) tl.to(tally, {opacity: 0, duration: 0.08}, 1.92);
    const start = 2.25;
    tl.to(at, {beat: demo.length - 1, duration: 1.9, onUpdate: () => (beat = at.beat)}, start);
    // Too tall for a small screen: move up to the fields once it is your turn.
    if (over) tl.to(site, {y: -over, duration: 0.25}, start + 1.65);
    tl.to({}, {duration: 0.55});
    return tl;
  }

  $: likes = Math.round(420 + beat * 1240);
  const count = (n) => (n > 999 ? `${(n / 1000).toFixed(1)}k` : n);
</script>

<div
  class="page"
  class:active
>
  <canvas
    class="wall"
    bind:this={wall}
    aria-hidden="true"
  ></canvas>
  <div
    class="captions"
    bind:this={captions}
  >
    <p>Brace yourselves</p>
    <p>everyone has the template now</p>
  </div>
  <p
    class="tally"
    bind:this={tally}
  >
    <span>{howMany} of the {genome.total} templates on this site</span>
    <span>are from {from}, {from + 1} or {to}</span>
  </p>

  <div
    class="site"
    bind:this={site}
  >
    <div class="masthead">
      <span class="logo">macro-o-matic</span>
      <span class="tagline">same picture, new words</span>
      <img
        class="sticker"
        src={sticker}
        alt="Participatory"
      />
    </div>

    <div class="work">
      <div class="canvas">
        <canvas
          bind:this={canvas}
          width="1280"
          height="720"
          aria-label={shown.ghost ? 'A template waiting for your words' : `${shown.top} ${shown.bottom}`}
        ></canvas>
        <div
          class="reactions"
          aria-hidden="true"
        >
          <span>😂 {count(likes)}</span>
          <span>👍 {count(Math.round(likes * 0.62))}</span>
          <span>😮 {count(Math.round(likes * 0.17))}</span>
          <span>😢 {count(Math.round(likes * 0.05))}</span>
        </div>
      </div>

      <div class="panel">
        <div>
          <p class="step">1. Pick a picture</p>
          <div class="strip">
            {#each templates as item, i}
              <button
                class:chosen={shown.template === i}
                aria-label={item.name}
                aria-pressed={shown.template === i}
                onclick={() => pick(i)}
              >
                <img
                  src={item.src}
                  alt=""
                />
              </button>
            {/each}
          </div>
        </div>

        <div>
          <p class="step">2. {yourTurn ? 'Your turn. Say something' : 'Say something'}</p>
          <div class="fields">
            <input
              type="text"
              placeholder="Top text"
              aria-label="Top text"
              maxlength="60"
              value={mine ? top : shown.ghost ? '' : shown.top}
              onfocus={take}
              oninput={(event) => {
                take();
                top = event.currentTarget.value;
              }}
            />
            <input
              type="text"
              placeholder="Bottom text"
              aria-label="Bottom text"
              maxlength="60"
              value={mine ? bottom : shown.ghost ? '' : shown.bottom}
              onfocus={take}
              oninput={(event) => {
                take();
                bottom = event.currentTarget.value;
              }}
            />
          </div>
        </div>

        <div class="send">
          <p class="step">3. Send it to someone</p>
          <button
            class="save"
            onclick={save}>Save picture</button
          >
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .page {
    position: absolute;
    inset: 0;
    overflow: hidden;
    overflow: clip;
    background: #000;
    font-family: Verdana, Geneva, Tahoma, sans-serif;
    color: #223;
  }
  .wall {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .captions,
  .tally {
    position: absolute;
    inset: 0 0 auto;
    height: var(--screen);
    padding: calc(var(--screen) * 0.05) 3vw calc(var(--screen) * 0.06);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
    font-family: Impact, Anton, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    line-height: 1.05;
    color: #fff;
    -webkit-text-stroke: 0.09em #000;
    paint-order: stroke fill;
  }
  .captions {
    font-size: calc(var(--u) * 10);
  }
  .captions p + p {
    font-size: 0.72em;
  }
  .tally {
    font-size: calc(var(--u) * 5.2);
  }
  .site {
    position: relative;
    --text: clamp(0.8125rem, calc(var(--u) * 0.95), 1.125rem);
    min-height: var(--screen);
    width: min(84vw, calc(var(--u) * 92));
    margin-inline: auto;
    padding: calc(var(--header) + 0.5rem) 0 2.25rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .masthead {
    position: relative;
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    padding: 0.6rem 1rem;
    border-radius: 0.5rem 0.5rem 0 0;
    background: linear-gradient(#5b8fce, #2f64a6);
    color: #fff;
  }
  .logo {
    font-weight: 700;
    font-size: calc(var(--text) * 1.35);
    white-space: nowrap;
    text-shadow: 0 -1px 0 rgb(0 0 0 / 0.35);
  }
  .sticker {
    position: absolute;
    right: -2.5%;
    bottom: 0.4rem;
    width: calc(var(--u) * 12.5);
    padding: 0.5rem;
    background: #fff;
    rotate: 6deg;
  }
  .tagline {
    font-size: calc(var(--text) * 0.92);
  }
  .work {
    display: grid;
    grid-template-columns: minmax(0, 1.85fr) minmax(15rem, 1fr);
    gap: 1.25rem;
    padding: 1.125rem;
    background: #fff;
    border: 1px solid #b7c6d8;
    border-top: 0;
  }
  canvas {
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid #000;
    background: #333;
  }
  .reactions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.625rem;
    font-size: var(--text);
  }
  .reactions span {
    padding: 0.2rem 0.55rem;
    border: 1px solid #ccd6e2;
    border-radius: 1rem;
    background: #f4f8fc;
    font-variant-numeric: tabular-nums;
  }
  .panel {
    display: flex;
    flex-direction: column;
    gap: 1.125rem;
  }
  .step {
    margin-bottom: 0.45rem;
    font-size: var(--text);
    font-weight: 700;
    color: #2f64a6;
  }
  .strip {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.375rem;
  }
  .strip button {
    padding: 0;
    aspect-ratio: 1;
    border: 2px solid #c6d2df;
    overflow: hidden;
  }
  .strip button.chosen {
    border-color: #e8590c;
  }
  .strip img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .fields {
    display: grid;
    gap: 0.5rem;
  }
  input {
    width: 100%;
    padding: 0.55rem 0.7rem;
    /* Below 16px, iOS zooms the whole page in when the field gets focus. */
    font-size: max(1rem, var(--text));
    line-height: 1.3;
    color: #223;
    background: #fff;
    border: 1px solid #93a7bd;
    box-shadow: inset 0 1px 3px rgb(0 0 0 / 0.14);
    user-select: text;
  }
  .save {
    padding: 0.7rem 1.1rem;
    border: 1px solid #b34a08;
    border-radius: 0.375rem;
    background: linear-gradient(#ffa24d, #e8590c);
    color: #1f0d00;
    font-weight: 700;
    font-size: calc(var(--text) * 1.15);
  }
  .save:hover {
    background: linear-gradient(#ffb067, #f06a1f);
  }

  @media (orientation: portrait) {
    .captions {
      font-size: calc(var(--u) * 7);
    }
    .captions p + p {
      font-size: 0.86em;
    }
    .tally {
      font-size: calc(var(--u) * 3.9);
    }
    .sticker {
      right: 1%;
      width: calc(var(--u) * 12);
    }
    .site {
      width: min(100% - 1.5rem, calc(var(--u) * 46));
      padding-top: calc(var(--header) + 0.25rem);
    }
    .work {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.875rem;
      padding: 0.75rem;
    }
    .panel {
      gap: 0.8rem;
    }
    .step {
      margin-bottom: 0.3rem;
    }
    .strip {
      gap: 0.5rem;
    }
    .strip button {
      aspect-ratio: 4 / 3;
    }
    .send {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .send .step {
      margin: 0;
    }
  }
  @media (max-width: 374px) {
    .tagline {
      display: none;
    }
  }
</style>
