<script>
  import {COLORS} from './capsule.js';

  export let meme;
  export let src;
  export let size = [16, 9];
  export let color = 0;
  export let number = 1;
  export let total = 1;
  export let hidden = false;

  let sheet;
  let head;
  let body;
  let foot;
  export const parts = () => ({sheet, head, body, foot});

  // The texts come from a page, with its footnotes and its "(shown below)".
  const clean = (text = '') =>
    (text ?? '')
      .replace(/\s*\[\d+\]/g, '')
      .replace(/\s*\([^()]*\b(?:below|shown (?:above|left|right))\b[^()]*\)/gi, '')
      .replace(/,? (?:as )?shown below(?=[,.])/gi, '')
      .replace(/([\w"”’)])$/, '$1.')
      .trim();
  $: about = clean(meme.about);
  $: story = clean(meme.origin_story);
  $: facts = [
    ['Born', meme.year],
    ['In', meme.origin],
    ['Kind', meme.type],
  ].filter(([, value]) => value && value !== 'Unknown');
  $: long = meme.name.length > 30 || meme.name.split(/\s+/).some((word) => word.length > 13);
</script>

<article
  bind:this={sheet}
  class="sheet font-routedgothic"
  class:hidden
  style:--ink={COLORS[color].ink}
>
  <div
    class="panel head"
    bind:this={head}
  >
    <div class="front">
      <p class="number">No. {String(number).padStart(3, '0')} <span>of {total}</span></p>
      <h1 class:long>{meme.name}</h1>
    </div>
    <div class="back"></div>
  </div>

  <div
    class="panel body"
    bind:this={body}
  >
    <div class="front">
      <img
        {src}
        alt={meme.name}
        width={size[0]}
        height={size[1]}
        style:--ratio={size[0] / size[1]}
      />
    </div>
  </div>

  <div
    class="panel foot"
    bind:this={foot}
  >
    <div class="front">
      {#if facts.length}
        <dl>
          {#each facts as [label, value]}
            <div>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          {/each}
        </dl>
      {/if}
      <div
        class="texts"
        class:one={!about || !story}
      >
        {#if about}
          <section>
            <h2>What it is</h2>
            <p>{about}</p>
          </section>
        {/if}
        {#if story}
          <section>
            <h2>How it started</h2>
            <p>{story}</p>
          </section>
        {/if}
      </div>
      <p class="links">
        <a
          href={meme.link}
          target="_blank"
          rel="noreferrer noopener">Read on at Know Your Meme</a
        >
        {#if meme.imgflip}
          <a
            href={meme.imgflip.replace(/^http:/, 'https:')}
            target="_blank"
            rel="noreferrer noopener">Make your own on Imgflip</a
          >
        {/if}
      </p>
    </div>
    <div class="back"></div>
  </div>
</article>

<style>
  .sheet {
    --paper: #fffaf0;
    position: relative;
    width: 100%;
    max-width: 47rem;
    margin-inline: auto;
    color: var(--ink);
    user-select: text;
  }
  .hidden {
    visibility: hidden;
  }
  .panel {
    position: relative;
    transform-style: preserve-3d;
  }
  .head {
    transform-origin: 50% 100%;
  }
  .foot {
    transform-origin: 50% 0;
  }
  .front,
  .back {
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    background: var(--paper);
  }
  .front {
    position: relative;
  }
  .back {
    position: absolute;
    inset: 0;
    transform: rotateX(180deg);
    background: #ece3cf;
  }

  /* One spot colour, and the paper showing through for the name. */
  .head .front {
    padding: 1.125rem clamp(1rem, 3.4vw, 2rem) 1.375rem;
    background: var(--ink);
    color: var(--paper);
  }
  .number {
    font-size: 0.9375rem;
    line-height: 1.3;
  }
  .number span {
    opacity: 0.75;
  }
  h1 {
    margin-top: 0.5rem;
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: clamp(1.625rem, 3.3vw, 2.75rem);
    line-height: 1.08;
    letter-spacing: -0.01em;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  h1.long {
    font-size: clamp(1.25rem, 2.5vw, 2rem);
    line-height: 1.14;
  }

  .body .front {
    padding: clamp(0.75rem, 2vw, 1.25rem) clamp(0.75rem, 3.4vw, 2rem);
  }
  /* Halftone, printed light. */
  .body .front::before {
    content: '';
    position: absolute;
    inset: 0;
    opacity: 0.32;
    background: radial-gradient(circle, var(--ink) 0 24%, transparent 30%) 0 0 / 8px 8px;
  }
  img {
    --tall: min(27rem, 50svh);
    position: relative;
    display: block;
    width: min(100%, calc(var(--tall) * var(--ratio)));
    height: auto;
    margin-inline: auto;
    background: var(--paper);
    border: 2px solid var(--ink);
  }

  .foot .front {
    padding: 1.125rem clamp(1rem, 3.4vw, 2rem) 1.5rem;
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem 1.75rem;
    padding-bottom: 0.875rem;
    border-bottom: 2px solid var(--ink);
    font-size: 1rem;
    line-height: 1.35;
  }
  dl div {
    display: flex;
    gap: 0.5rem;
    min-width: 0;
  }
  dt {
    opacity: 0.8;
  }
  dd {
    min-width: 0;
    overflow-wrap: anywhere;
    font-style: italic;
  }
  .texts {
    margin-top: 1rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem 2rem;
    font-size: 1rem;
    line-height: 1.5;
  }
  .texts.one {
    grid-template-columns: 1fr;
  }
  h2 {
    margin-bottom: 0.25rem;
    font-family: 'Dela Gothic One', 'Arial Black', sans-serif;
    font-size: 1rem;
    line-height: 1.3;
  }
  .links {
    margin-top: 1.125rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.75rem;
    line-height: 1.5;
  }
  .links a {
    padding-block: 0.25rem;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }
  .links a:hover {
    text-decoration-thickness: 4px;
  }
  .links a:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }

  /* The creases it was folded along. */
  .body::before,
  .body::after {
    content: '';
    position: absolute;
    z-index: 1;
    left: 0;
    right: 0;
    height: 9px;
    pointer-events: none;
  }
  .body::before {
    top: 0;
    background: linear-gradient(rgb(60 40 0 / 0.2), transparent);
  }
  .body::after {
    bottom: 0;
    background: linear-gradient(transparent, rgb(60 40 0 / 0.14));
  }

  @media (max-width: 1080px) {
    .texts {
      grid-template-columns: 1fr;
    }
  }
</style>
