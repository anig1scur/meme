<script>
  import gsap from 'gsap';
  import baby from '$assets/imgs/timeline/dancing_baby.webp';
  import sticker from '$assets/imgs/characteristic/contagious.svg';

  export let active = false;

  /*
   * 1996, as the mail itself. Every forward puts another "Fwd:" on the subject
   * and another ">" on the text, and doubles the babies.
   */
  const chain = [
    ['Ron', '3D baby doing the cha-cha. it came as a sample file with the animation software'],
    ['Dave', 'WHY is he so good at this'],
    ['Karen', 'my cousin sent me this, turn your speakers on'],
    ['Mike', 'sorry if you already got this'],
    ['Lisa', 'you HAVE to see this'],
    ['Mum', 'how do I open the baby'],
  ];
  const last = chain.length;

  // Where the babies stand, from the middle outwards: 8 by 5 on a wide screen,
  // 5 by 8 on an upright one.
  const HOW_MANY = 40;
  const spread = (cols) => {
    const rows = HOW_MANY / cols;
    return Array.from({length: HOW_MANY}, (_, i) => {
      const x = (i % cols) - (cols - 1) / 2;
      const y = Math.floor(i / cols) - (rows - 1) / 2;
      const first = i === Math.floor(rows / 2) * cols + Math.floor(cols / 2);
      return {x: x / cols, y: y / rows, reach: first ? -1 : Math.hypot(x, y) + ((i * 29) % 7) / 6};
    }).sort((a, b) => a.reach - b.reach);
  };
  const wide = spread(8);
  const tall = spread(5);
  const babies = wide.map((spot, rank) => ({
    rank,
    style: [spot.x, spot.y, tall[rank].x, tall[rank].y].map((v, i) => `--${'abcd'[i]}:${v.toFixed(4)}`).join(';'),
  }));

  let sent = 0;
  $: crowd = Math.min(HOW_MANY, 2 ** sent);

  let first;
  let stamp;

  export function build() {
    const at = {sent: 0};
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    tl.to(at, {sent: last + 0.99, duration: 1.9, onUpdate: () => (sent = Math.floor(at.sent))}, 0);
    tl.fromTo(first, {scale: 3}, {scale: 1, duration: 0.45, ease: 'power2.inOut'}, 0.2);
    tl.fromTo(stamp, {scale: 1.8, opacity: 0}, {scale: 1, opacity: 1, duration: 0.08}, 1.65);
    tl.to({}, {duration: 0.3});
    return tl;
  }
</script>

<div
  class="mail font-vcr"
  class:active
>
  <div
    class="babies"
    aria-hidden="true"
  >
    {#each babies as item (item.rank)}
      <div
        class="spot"
        class:on={item.rank < crowd}
        class:flip={item.rank % 3 === 1}
        style={item.style}
      >
        {#if item.rank === 0}
          <img
            bind:this={first}
            src={baby}
            alt=""
          />
        {:else}
          <img
            src={baby}
            alt=""
          />
        {/if}
      </div>
    {/each}
  </div>

  <div class="text">
    <p class="subject">
      <mark>Subject: {'Fwd: '.repeat(sent)}dancing baby</mark>
    </p>
    <p class="to"><mark>To: {(5 ** Math.max(1, sent)).toLocaleString('en-US')} people</mark></p>
    <div class="quotes">
      {#each chain
        .slice(0, Math.max(1, sent))
        .reverse()
        .slice(0, 6) as [name, line], depth (name)}
        <p><mark>{'>'.repeat(depth)}{depth ? ' ' : ''}{line} -{name}</mark></p>
      {/each}
    </div>
  </div>

  <img
    class="stamp"
    bind:this={stamp}
    src={sticker}
    alt="Contagious"
  />
</div>

<style>
  .mail {
    position: absolute;
    inset: 0;
    overflow: hidden;
    overflow: clip;
    background-color: #ff8fb4;
    /* The tiled background every home page had. */
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' font-family='monospace' font-size='20' fill='%23f56c99'%3E%3Ctext x='6' y='22'%3E@%3C/text%3E%3Ctext x='34' y='48'%3E@%3C/text%3E%3C/svg%3E");
  }
  .babies {
    position: absolute;
    inset: 0 0 auto;
    height: var(--screen);
  }
  .spot {
    position: absolute;
    left: calc(50% + var(--a) * 100%);
    top: calc(50% + var(--b) * 100%);
    height: 21%;
    translate: -50% -50%;
    visibility: hidden;
  }
  .spot.on {
    visibility: inherit;
  }
  .spot.flip {
    scale: -1 1;
  }
  .spot img {
    height: 100%;
    width: auto;
    max-width: none;
  }

  .text {
    position: absolute;
    inset: 0 0 auto;
    height: var(--screen);
    padding: calc(var(--header) + 0.75rem) 3vw 2.5rem;
    display: flex;
    flex-direction: column;
    color: #000;
  }
  mark {
    padding: 0.08em 0.3em;
    background: #fff;
    color: inherit;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .subject {
    font-size: calc(var(--u) * 4.4);
    line-height: 1.32;
    color: #0000c8;
  }
  .to {
    margin-top: 0.75rem;
    font-size: clamp(1rem, calc(var(--u) * 1.6), 1.75rem);
  }
  .quotes {
    margin-top: auto;
    display: grid;
    gap: 0.3rem;
    font-size: clamp(0.8125rem, calc(var(--u) * 1.25), 1.375rem);
    line-height: 1.5;
  }
  .stamp {
    position: absolute;
    right: 9vw;
    top: calc(var(--screen) * 0.52);
    width: calc(var(--u) * 30);
    rotate: -11deg;
  }

  @media (orientation: portrait) {
    .spot {
      left: calc(50% + var(--c) * 100%);
      top: calc(50% + var(--d) * 100%);
      height: 13%;
    }
    .text {
      padding: calc(var(--header) + 0.25rem) 1rem 4.25rem;
    }
    .subject {
      font-size: calc(var(--u) * 3);
    }
    .stamp {
      right: 4vw;
      top: calc(var(--screen) * 0.44);
      width: calc(var(--u) * 25);
    }
  }
</style>
