<script>
  import Head from '$assets/imgs/cat/head.png';
  import Body from '$assets/imgs/cat/body.png';
  import Tail from '$assets/imgs/cat/tail.png';

  /** [{id, title, desc, at}], `at` being where the era starts, 0 to 1. */
  export let stops = [];
  /** How far along the story is, 0 to 1. */
  export let position = 0;
  export let onjump = () => {};

  $: from = stops[0]?.at ?? 1;
  $: grown = Math.min(1, Math.max(0, (position - from) / (1 - from)));
  $: visible = position >= from;
  $: active = stops.findLastIndex?.((stop) => position >= stop.at) ?? 0;
</script>

<!-- The longer the story, the longer the cat. On a wide screen it hangs from
     the top right and lists the eras; on a phone it lies along the bottom. -->
<nav
  class="font-routedgothic"
  class:visible
  style:--grown={grown}
  aria-label="Eras"
>
  <ol>
    {#each stops as stop, i}
      <li>
        <button
          class:active={i === active}
          aria-current={i === active ? 'step' : undefined}
          tabindex={visible ? 0 : -1}
          onclick={() => onjump(stop)}
        >
          <span class="desc">{stop.desc}</span>
          <span class="year">{stop.title}</span>
        </button>
      </li>
    {/each}
  </ol>
  <div
    class="cat"
    aria-hidden="true"
  >
    <img
      class="head"
      src={Head}
      alt=""
    />
    <img
      class="body"
      src={Body}
      alt=""
    />
    <img
      class="tail"
      src={Tail}
      alt=""
    />
  </div>
</nav>

<style>
  nav {
    --w: clamp(4.5rem, 6.4vw, 6.75rem);
    position: fixed;
    z-index: 40;
    top: 12vh;
    right: 0;
    opacity: 0;
    visibility: hidden;
    transform: translateX(60%);
    transition:
      transform 0.45s ease,
      opacity 0.3s,
      visibility 0.45s;
    pointer-events: none;
  }
  nav.visible {
    opacity: 1;
    visibility: visible;
    transform: none;
  }
  .cat {
    width: var(--w);
    display: flex;
    flex-direction: column;
    pointer-events: auto;
  }
  .cat img {
    display: block;
    width: 100%;
    max-width: none;
  }
  .head {
    /* Keeps the black "LOL" legible over the dark chapters. */
    filter: drop-shadow(0 0 1px #fff);
  }
  .body {
    height: calc(1vh + 48vh * var(--grown));
    /* Over the seams, and over the white edge below the head. */
    position: relative;
    z-index: 1;
    margin-block: -3px;
    object-fit: fill;
  }

  /* The eras are tied to the cat like luggage tags, one strip each. */
  ol {
    position: absolute;
    top: 1.75rem;
    right: calc(100% - 0.5rem);
    display: grid;
    justify-items: end;
    gap: 1px;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 0.12s,
      visibility 0.12s;
  }
  nav.visible:hover ol,
  nav.visible:has(button:focus-visible) ol {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  button {
    display: flex;
    gap: 0.75rem;
    padding: 0.45rem 0.6rem;
    background: #cfcbbf;
    color: #1c1b18;
    font-size: 0.875rem;
    line-height: 1.2;
    white-space: nowrap;
  }
  button:hover,
  button:focus-visible {
    background: #1c1b18;
    color: #fff;
  }
  button.active .year {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .year {
    min-width: 2.5em;
    text-align: right;
  }

  /* Phones, and windows too narrow to spare a strip on the right. */
  @media (orientation: portrait), (max-width: 1099px) {
    nav {
      --w: 3.5rem;
      top: auto;
      right: auto;
      left: 0;
      bottom: -0.95rem;
      width: 100%;
      height: var(--w);
      transform: translateY(100%);
    }
    ol {
      display: none;
    }
    .cat {
      position: absolute;
      left: 0;
      bottom: var(--w);
      transform: rotate(90deg);
      transform-origin: 0 100%;
      pointer-events: none;
    }
    .body {
      height: calc(100vw * 0.02 + (100vw - 7rem) * var(--grown));
    }
    .head {
      /* Leaves out the "LOL", which would be lying on its side. */
      aspect-ratio: 217 / 113;
      object-fit: cover;
      object-position: 50% 100%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    nav,
    ol {
      transition: none;
    }
  }
</style>
