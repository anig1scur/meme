<script>
  import gsap from 'gsap';
  import {Heart, MessageCircle, Share, Music} from 'lucide-svelte';
  import monkeys from '$assets/story/clip-cgi-monkeys-dancing.webp';
  import knives from '$assets/story/clip-knife-cat.webp';
  import crying from '$assets/story/clip-thumbs-up-crying-cat.webp';
  import pikachu from '$assets/story/clip-surprised-pikachu.webp';
  import monkeysGlow from '$assets/story/glow-cgi-monkeys-dancing.webp';
  import knivesGlow from '$assets/story/glow-knife-cat.webp';
  import cryingGlow from '$assets/story/glow-thumbs-up-crying-cat.webp';
  import pikachuGlow from '$assets/story/glow-surprised-pikachu.webp';
  import sticker from '$assets/imgs/characteristic/relatable.svg';

  export let active = false;

  const clips = [
    {src: monkeys, glow: monkeysGlow, move: 'bounce', text: ['POV: the meeting just got cancelled'], user: 'fridayfeeling', likes: '1.1M'},
    {src: knives, glow: knivesGlow, move: 'zoom', text: ['me after reading', '“can we talk?”'], user: 'notpanicking', likes: '862K'},
    {src: crying, glow: cryingGlow, move: 'nod', text: ['“no no it’s fine”'], user: 'itsfine_', likes: '2.4M'},
    {src: pikachu, glow: pikachuGlow, move: 'zoom', text: ['me: one more and then I’ll sleep', 'the sun:'], user: 'justonemore', likes: '3.9M'},
  ];

  // It starts on the lock screen, at 20:15. The notifications bring the news.
  const alerts = [
    {app: 'Vine', when: '2013', text: 'Say hello to six seconds of video.'},
    {app: 'Vine', when: '2017', text: 'We’re shutting down on January 17.'},
    {app: 'For You', when: 'now', text: 'Somebody you don’t know did exactly what you do.'},
    {app: 'For You', when: 'now', text: 'Is this you?'},
    {app: 'For You', when: 'now', text: 'It’s you again.'},
  ];
  let phone;
  let aside;
  let lock;
  let notes = [];

  let track;
  let slide = 0;
  let metres = 0;

  /*
   * How far the reader's finger has really travelled down this page. A CSS
   * pixel is about 1/96 inch on a desktop screen and 1/160 inch on a phone.
   */
  const perPixel =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 0.0254 / 160 : 0.0254 / 96;
  const measure = () => (metres = window.scrollY * perPixel);
  $: if (active) measure();

  export function build({portrait, height}) {
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    if (!portrait) {
      tl.fromTo(phone, {y: height}, {y: 0, duration: 0.3, ease: 'power2.out'}, 0);
      tl.fromTo(aside, {opacity: 0}, {opacity: 1, duration: 0.15}, 1.55);
    }
    const at = {slide: 0};
    notes.forEach((note, i) => {
      tl.fromTo(note, {opacity: 0, y: -14, scale: 0.94}, {opacity: 1, y: 0, scale: 1, duration: 0.09}, 0.3 + i * 0.16);
    });
    tl.fromTo(lock, {yPercent: 0}, {yPercent: -101, duration: 0.3, ease: 'power2.inOut'}, 1.25);
    for (let i = 1; i <= clips.length; i++) {
      tl.to({}, {duration: i === 1 ? 0.35 : 0.3});
      tl.to(track, {yPercent: -100 * i, duration: 0.26, ease: 'power2.inOut'});
      tl.to(at, {slide: i, duration: 0.26, ease: 'none', onUpdate: () => (slide = Math.round(at.slide))}, '<');
    }
    tl.to({}, {duration: 0.6});
    return tl;
  }
</script>

<svelte:window onscroll={() => active && measure()} />

<div
  class="page"
  class:active
>
  <div class="layout">
    <div
      class="phone"
      bind:this={phone}
    >
      <div class="screen">
        <div
          class="lock"
          bind:this={lock}
        >
          <img
            class="wallpaper"
            src={knivesGlow}
            alt=""
          />
          <p class="time">20:15</p>
          <p class="date">You were just checking the time</p>
          <ul>
            {#each alerts as alert, i}
              <li bind:this={notes[i]}>
                {#if alert.app === 'Vine'}
                  <span class="app vine">V</span>
                {:else}
                  <span class="app"
                    ><img
                      src={sticker}
                      alt="Relatable"
                    /></span
                  >
                {/if}
                <div>
                  <p class="from"><b>{alert.app}</b> <span>{alert.when}</span></p>
                  <p>{alert.text}</p>
                </div>
              </li>
            {/each}
          </ul>
          <p class="unlock">slide up to unlock</p>
        </div>
        <div
          class="track"
          bind:this={track}
        >
          {#each clips as clip, i}
            <article
              class="clip"
              class:on={active && slide === i}
            >
              <img
                class="glow"
                src={clip.glow}
                alt=""
              />
              <p class="caption">
                {#each clip.text as line}<span>{line}</span>{/each}
              </p>
              <img
                class="picture {clip.move}"
                src={clip.src}
                alt=""
              />
              <div class="rail">
                <span><Heart fill="currentColor" />{clip.likes}</span>
                <span><MessageCircle fill="currentColor" />same</span>
                <span><Share />share</span>
              </div>
              <div class="credit">
                <strong>@{clip.user}</strong>
                <span class="sound"><Music /> original sound, used by everyone</span>
              </div>
              <div class="loop"></div>
            </article>
          {/each}
          <article class="clip end">
            <p>You have scrolled about</p>
            <p class="metres">{metres.toFixed(1)} m</p>
            <p>to get to this sentence.</p>
            <p class="more">One more?</p>
          </article>
        </div>
      </div>
    </div>

    <div
      class="aside"
      bind:this={aside}
    >
      <p class="metres">{metres.toFixed(1)} m</p>
      <p>That is about how far you have scrolled down this page so far. Nobody told you to.</p>
    </div>
  </div>
</div>

<style>
  .page {
    position: absolute;
    inset: 0;
    background: #000;
    color: #fff;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  }
  .layout {
    height: var(--screen);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: calc(var(--u) * 8);
  }
  .phone {
    height: min(86%, 54rem);
    aspect-ratio: 9 / 17.5;
    padding: 0.625rem;
    border-radius: 2.75rem;
    background: #2f2c40;
    box-shadow: 0 0 0 2px #4a4663;
  }
  .screen {
    position: relative;
    height: 100%;
    border-radius: 2.2rem;
    overflow: hidden;
    overflow: clip;
    background: #000;
  }
  .track {
    height: 100%;
  }

  .lock {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    background: #1c2530;
    text-align: center;
  }
  .wallpaper {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.5;
  }
  .lock > :not(.wallpaper) {
    position: relative;
  }
  .time {
    margin-top: 9%;
    font-size: 5.25rem;
    line-height: 1.1;
    font-weight: 200;
    letter-spacing: -0.02em;
  }
  .date {
    font-size: 1rem;
  }
  .lock ul {
    margin: 1.5rem 0.625rem 0;
    display: grid;
    gap: 0.4rem;
    text-align: left;
  }
  .lock li {
    padding: 0.6rem 0.75rem;
    display: grid;
    grid-template-columns: 2.25rem 1fr;
    align-items: center;
    gap: 0.7rem;
    border-radius: 0.8rem;
    background: rgb(228 232 238 / 0.92);
    color: #15181d;
    font-size: 0.875rem;
    line-height: 1.3;
  }
  .from {
    display: flex;
    justify-content: space-between;
  }
  .from b {
    font-weight: 600;
  }
  .from span {
    color: #56606c;
  }
  .app {
    width: 2.25rem;
    height: 2.25rem;
    display: grid;
    place-items: center;
    border-radius: 0.55rem;
    background: #14121f;
    overflow: hidden;
  }
  .app img {
    width: 88%;
  }
  .vine {
    background: #00b488;
    color: #fff;
    font: italic 700 1.4rem/1 Georgia, serif;
  }
  .unlock {
    margin-top: auto;
    padding-bottom: 1.5rem;
    font-weight: 300;
    font-size: 1.1875rem;
  }
  .clip {
    position: relative;
    height: 100%;
    display: grid;
    align-content: center;
    overflow: hidden;
    overflow: clip;
  }
  /* A 16 x 9 pixel copy stretched over the clip: blurred for free. */
  .glow {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0.55;
    object-fit: cover;
  }
  .picture {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    animation: 0.9s ease-in-out infinite alternate paused;
  }
  .on .picture {
    animation-play-state: running;
  }
  .bounce {
    animation-name: bounce;
    animation-duration: 0.32s;
  }
  .zoom {
    animation-name: zoom;
    animation-duration: 2.4s;
  }
  .nod {
    animation-name: nod;
  }
  @keyframes bounce {
    to {
      transform: translateY(-5%);
    }
  }
  @keyframes zoom {
    to {
      transform: scale(1.18);
    }
  }
  @keyframes nod {
    from {
      transform: rotate(-1.5deg);
    }
    to {
      transform: rotate(1.5deg) scale(1.04);
    }
  }

  .caption {
    position: absolute;
    z-index: 1;
    left: 8%;
    right: 8%;
    bottom: 66%;
    display: grid;
    justify-items: center;
    gap: 0.25rem;
    text-align: center;
    font-size: 1.125rem;
    line-height: 1.3;
  }
  .caption span {
    padding: 0.3rem 0.7rem;
    border-radius: 0.5rem;
    background: #fff;
    color: #111;
  }
  .rail {
    position: absolute;
    z-index: 1;
    right: 0.75rem;
    bottom: 5.5rem;
    display: grid;
    gap: 0.9rem;
    justify-items: center;
    font-size: 0.75rem;
  }
  .rail span {
    display: grid;
    justify-items: center;
    gap: 0.2rem;
  }
  .rail :global(svg) {
    width: 1.75rem;
    height: 1.75rem;
  }
  .credit {
    position: absolute;
    left: 1rem;
    right: 4.5rem;
    bottom: 1.5rem;
    display: grid;
    gap: 0.25rem;
    font-size: 0.875rem;
  }
  .sound {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.8125rem;
  }
  .sound :global(svg) {
    flex: none;
    width: 0.875rem;
    height: 0.875rem;
  }
  .loop {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 3px;
    background: #fff;
    transform-origin: 0 0;
    transform: scaleX(0);
  }
  /* Six seconds, then around again. */
  .on .loop {
    animation: loop 6s linear infinite;
  }
  @keyframes loop {
    to {
      transform: scaleX(1);
    }
  }

  .end {
    justify-items: center;
    gap: 0.5rem;
    background: #000;
    text-align: center;
    font-size: 1.0625rem;
  }
  .metres {
    white-space: nowrap;
    font-size: 5rem;
    font-weight: 200;
    letter-spacing: -0.03em;
    line-height: 1.05;
    font-variant-numeric: tabular-nums;
  }
  .more {
    margin-top: 1.5rem;
    color: #a3a3a3;
  }

  .aside {
    max-width: 19em;
    text-wrap: pretty;
    font-size: clamp(1rem, calc(var(--u) * 1.4), 1.5rem);
    line-height: 1.55;
  }
  .aside .metres {
    margin-bottom: 1rem;
    font-size: calc(var(--u) * 10);
  }

  @media (orientation: portrait) {
    .layout {
      height: var(--live);
    }
    .phone {
      width: 100%;
      height: 100%;
      padding: 0;
      aspect-ratio: auto;
      border-radius: 0;
      background: none;
      box-shadow: none;
    }
    .screen {
      border-radius: 0;
    }
    .aside {
      display: none;
    }
    .time {
      margin-top: 14%;
      font-size: calc(var(--u) * 10);
    }
    .lock ul {
      width: min(100% - 1.25rem, 32rem);
      margin-inline: auto;
    }
    .unlock {
      padding-bottom: 4.5rem;
    }
    .caption {
      font-size: clamp(1.125rem, calc(var(--u) * 2.1), 2rem);
      bottom: calc(50% + 28.125vw + 1.5rem);
    }
    .credit {
      bottom: 3.75rem;
    }
    .rail {
      bottom: 7.5rem;
    }
    .loop {
      bottom: 2.75rem;
      height: 2px;
    }
  }
  /* A phone on its side: the drawn phone is tiny, so keep only the joke. */
  @media (orientation: landscape) and (max-height: 520px) {
    .phone {
      height: 92%;
      padding: 0.25rem;
      border-radius: 1.25rem;
    }
    .screen {
      border-radius: 1rem;
    }
    .rail,
    .credit,
    .date,
    .unlock,
    .lock li:nth-child(n + 4) {
      display: none;
    }
    .time {
      margin-top: 0.5rem;
      font-size: 2.25rem;
    }
    .lock ul {
      margin-top: 0.4rem;
    }
    .lock li {
      grid-template-columns: 1fr;
      padding: 0.35rem 0.5rem;
      font-size: 0.6875rem;
    }
    .app {
      display: none;
    }
    .caption {
      font-size: 0.75rem;
      bottom: 64%;
    }
    .end {
      font-size: 0.75rem;
    }
    .end .metres {
      font-size: 2rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .picture,
    .on .loop {
      animation: none;
    }
  }
</style>
