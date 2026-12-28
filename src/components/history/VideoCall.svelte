<script>
  import gsap from 'gsap';
  import {Mic, MicOff, Video, Users, MessageSquare, ScreenShare} from 'lucide-svelte';
  import baby from '$assets/imgs/timeline/dancing_baby.webp';
  import hampster from '$assets/imgs/hamster_poster.webp';
  import rick from '$assets/story/rick-0.webp';
  import fry from '$assets/story/macro-futurama-fry-not-sure-if.webp';
  import bear from '$assets/story/macro-confession-bear.webp';
  import cat from '$assets/story/macro-grumpy-cat.webp';
  import doge from '$assets/story/macro-doge.webp';
  import guy from '$assets/story/macro-y-u-no-guy.webp';
  import monkeys from '$assets/story/clip-cgi-monkeys-dancing.webp';
  import crying from '$assets/story/clip-thumbs-up-crying-cat.webp';
  import pikachu from '$assets/story/clip-surprised-pikachu.webp';
  import sticker from '$assets/imgs/characteristic/intertextuality.svg';

  export let active = false;

  /* 2020, as the video call everybody was in. Every meme the story has met so
     far has joined, and then one of them starts sharing his screen. */
  const people = [
    {src: baby, name: 'Dancing Baby', plain: true},
    {src: hampster, name: 'Hampster (4)', muted: true},
    {src: fry, name: 'fry - not sure if muted'},
    {src: bear, name: 'Bear', muted: true},
    {src: cat, name: 'Grumpy Cat', muted: true},
    {src: rick, name: 'Rick', host: true},
    {src: guy, name: 'Y U NO UNMUTE'},
    {src: doge, name: 'such call', muted: true},
    {src: monkeys, name: 'Monkeys (iPad)'},
    {src: crying, name: 'cat (I’m fine)', muted: true},
    {src: pikachu, name: 'Pikachu', muted: true},
    {name: 'You', self: true},
  ];
  const rickAt = people.findIndex((person) => person.host);

  let grid;
  let tiles = [];
  let share;
  let chat;
  let stage = 0;
  // Who is talking, in turn.
  const talkers = [2, 6, 0, 8, 6, rickAt];
  $: talking = talkers[Math.min(talkers.length - 1, Math.floor(stage * talkers.length))];

  export function build({width, height}) {
    gsap.set(tiles, {clearProps: 'transform'});
    const at = {stage: 0};
    const box = tiles[rickAt].getBoundingClientRect();
    const home = grid.closest('.call').getBoundingClientRect();
    const zoom = Math.max(width / box.width, height / box.height) * 1.02;
    const tl = gsap.timeline({defaults: {ease: 'none'}});

    tiles.forEach((tile, i) => {
      const order = (i * 5) % tiles.length;
      tl.fromTo(tile, {opacity: 0}, {opacity: 1, duration: 0.02}, order * 0.055);
    });
    tl.to(at, {stage: 1, duration: 1.1, onUpdate: () => (stage = at.stage)}, 0.35);
    tl.fromTo(chat, {opacity: 0, y: 12}, {opacity: 1, y: 0, duration: 0.06}, 0.95);
    tl.fromTo(share, {opacity: 0}, {opacity: 1, duration: 0.03}, 1.45);
    tl.to(
      tiles[rickAt],
      {
        x: home.left + width / 2 - (box.left + box.width / 2),
        y: home.top + height / 2 - (box.top + box.height / 2),
        scale: zoom,
        borderRadius: 0,
        duration: 0.5,
        ease: 'power2.in',
      },
      1.75,
    );
    return tl;
  }
</script>

<div
  class="call"
  class:active
>
  <div class="bar">
    <span>Monday catch-up <em>(everybody is still here)</em></span>
    <span>2020</span>
  </div>

  <div
    class="grid"
    bind:this={grid}
  >
    {#each people as person, i}
      <div
        class="tile"
        class:talking={i === talking}
        class:rick={person.host}
        class:plain={person.plain}
        class:self={person.self}
        bind:this={tiles[i]}
      >
        {#if person.self}
          <img
            class="sticker"
            src={sticker}
            alt="Intertextuality"
          />
        {:else}
          <img
            src={person.src}
            alt=""
          />
        {/if}
        <span class="name">
          {#if person.muted}<MicOff size="12" />{/if}{person.name}
        </span>
      </div>
    {/each}
  </div>

  <p
    class="chat"
    bind:this={chat}
  >
    <b>Pikachu to everyone, 28 Jul 2021:</b> rick just passed A BILLION views on youtube
  </p>
  <p
    class="share"
    bind:this={share}
  >
    <ScreenShare size="16" /> Rick has started sharing his screen
  </p>

  <div
    class="controls"
    aria-hidden="true"
  >
    <span><Mic size="20" />Mute</span>
    <span><Video size="20" />Stop video</span>
    <span><Users size="20" />12</span>
    <span><MessageSquare size="20" />Chat</span>
    <span class="leave">Leave</span>
  </div>
</div>

<style>
  .call {
    position: absolute;
    inset: 0;
    background: #1a1a1a;
    color: #fff;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: clamp(0.75rem, calc(var(--u) * 0.95), 1.0625rem);
  }
  .bar {
    position: absolute;
    inset: 0 0 auto;
    height: 2.75rem;
    padding-inline: 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .bar em {
    font-style: normal;
    color: #a9a9a9;
  }
  .grid {
    position: absolute;
    left: 0;
    right: 0;
    top: 2.75rem;
    height: calc(var(--screen) - 2.75rem - 4.5rem);
    padding: 0 0.5rem;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
    gap: 0.375rem;
  }
  .tile {
    position: relative;
    overflow: hidden;
    overflow: clip;
    border-radius: 0.5rem;
    background: #333;
  }
  .tile.talking {
    box-shadow: 0 0 0 3px #7ddc3c;
  }
  .tile.rick {
    z-index: 2;
  }
  .tile img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .tile.rick img {
    object-position: 50% 22%;
  }
  .tile.plain {
    background: #d8d3c8;
  }
  .tile.self {
    background: #ded5f5;
  }
  .tile.plain img,
  .tile .sticker {
    object-fit: contain;
  }
  .tile .sticker {
    padding: 8%;
  }
  .name {
    position: absolute;
    left: 0.3rem;
    bottom: 0.3rem;
    max-width: calc(100% - 0.6rem);
    padding: 0.15em 0.45em;
    display: flex;
    align-items: center;
    gap: 0.3em;
    border-radius: 0.25rem;
    background: rgb(0 0 0 / 0.68);
    white-space: nowrap;
    overflow: hidden;
  }
  .name :global(svg) {
    flex: none;
    color: #ff6b5e;
  }
  .chat {
    position: absolute;
    right: 1rem;
    top: calc(var(--screen) - 9.5rem);
    max-width: 23rem;
    padding: 0.7rem 0.9rem;
    border-radius: 0.5rem;
    background: #fff;
    color: #1a1a1a;
    line-height: 1.4;
    z-index: 1;
  }
  .chat b {
    display: block;
    font-weight: 500;
    color: #5b5b5b;
  }
  .share {
    position: absolute;
    z-index: 3;
    top: 0.5rem;
    left: 50%;
    translate: -50% 0;
    padding: 0.4rem 0.9rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    border-radius: 0.375rem;
    background: #2fa84f;
    color: #04210c;
    font-weight: 500;
    white-space: nowrap;
  }
  .controls {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--screen) - 4.25rem);
    height: 4rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(1rem, 4vw, 2.75rem);
    font-size: 0.6875rem;
    color: #d6d6d6;
  }
  .controls span {
    display: grid;
    justify-items: center;
    gap: 0.25rem;
  }
  .leave {
    padding: 0.4rem 0.8rem;
    border-radius: 0.375rem;
    background: #d42f27;
    color: #fff;
    font-size: 0.8125rem;
  }

  @media (orientation: portrait) {
    .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      height: calc(var(--screen) - 2.75rem - 6.25rem);
    }
    .chat {
      left: 0.75rem;
      right: 0.75rem;
      top: calc(var(--screen) - 12rem);
      max-width: none;
    }
    .controls {
      top: calc(var(--screen) - 6rem);
    }
  }
</style>
