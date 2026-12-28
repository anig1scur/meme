<script>
  import gsap from 'gsap';
  import Grass from '../misc/Grass.svelte';
  import contagious from '$assets/imgs/characteristic/contagious.svg';
  import intertextuality from '$assets/imgs/characteristic/intertextuality.svg';
  import participatory from '$assets/imgs/characteristic/participatory.svg';
  import relatable from '$assets/imgs/characteristic/relatable.svg';
  import selfReplicating from '$assets/imgs/characteristic/selfreplicating.svg';
  import symbolic from '$assets/imgs/characteristic/symbolic.svg';

  export let active = false;

  // `wide` and `tall` are [left %, top %, width in --u] for a landscape and a
  // portrait screen; `turn` is how far the sticker tilts as it floats up.
  const traits = [
    {src: contagious, name: 'Contagious', wide: [3, 58, 16], tall: [3, 41, 19], turn: -9},
    {src: intertextuality, name: 'Intertextuality', wide: [17, 68, 16], tall: [48, 45, 19], turn: 8},
    {src: participatory, name: 'Participatory', wide: [31, 77, 16], tall: [6, 56, 18], turn: -12},
    {src: symbolic, name: 'Symbolic', wide: [51, 74, 12], tall: [55, 73, 13], turn: 10},
    {src: selfReplicating, name: 'Self-replicating', wide: [64, 63, 16], tall: [5, 74, 18], turn: -6},
    {src: relatable, name: 'Relatable', wide: [81, 62, 13], tall: [58, 57, 14], turn: 14},
  ];

  const files = Object.values(
    import.meta.glob('$assets/imgs/figures/*.webp', {eager: true, query: '?url', import: 'default'}),
  );
  // Height as a share of the screen, and a small lift so they do not line up.
  const sizes = [0.3, 0.27, 0.31, 0.27, 0.25, 0.27, 0.34, 0.29, 0.3, 0.33];
  const lifts = [0, 0.03, 0, 0.05, 0, 0.02, 0, 0.04, 0, 0];

  let title;
  let stickers = [];
  let figures = [];
  let crowd;

  export function build({portrait, height}) {
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    const climb = portrait ? -0.13 : -0.36;

    tl.fromTo(
      title,
      {y: 0, scale: 1},
      {y: height * (portrait ? -0.05 : -0.16), scale: portrait ? 0.82 : 0.7, duration: 0.6, ease: 'power1.out'},
      0,
    );
    stickers.forEach((sticker, i) => {
      tl.fromTo(
        sticker,
        {y: 0, scale: 1, rotate: 0},
        {y: height * climb, scale: portrait ? 0.86 : 0.8, rotate: traits[i].turn, duration: 0.55, ease: 'power1.out'},
        0,
      );
    });
    // Upright, the front row comes first and the back row rises behind it.
    figures.forEach((figure, i) => {
      const turn = portrait ? (i + 5) % 10 : i;
      const drop = crowd.clientHeight - figure.parentElement.offsetTop + 8;
      tl.fromTo(figure, {y: drop}, {y: 0, duration: 0.24, ease: 'back.out(1.2)'}, 0.3 + turn * 0.13);
    });
    tl.to({}, {duration: 0.25});
    return tl;
  }

  // Portrait: two rows of five, the back row first. Landscape: one long row.
  const place = (i) => {
    const back = i < 5;
    const slot = i % 5;
    return [
      `--h:${sizes[i]}`,
      `--lift:${lifts[i]}`,
      `--x:${(i / (files.length - 1)) * 100}%`,
      `--tall-h:${(back ? 0.6 : 0.68) * sizes[i]}`,
      `--tall-x:${slot * 25}%`,
      `--tall-lift:${back ? 0.09 : 0}`,
      `z-index:${back ? 2 : 3}`,
    ].join(';');
  };
</script>

<div
  class="intro"
  class:active
>
  <h1
    class="title"
    bind:this={title}
  >
    <span class="sr-only">Chronicle of Meme</span>
    <span
      class="word chronicle"
      aria-hidden="true"
    ></span>
    <span
      class="word of-meme"
      aria-hidden="true"
    ></span>
  </h1>

  <div class="ground">
    <div class="hill sand"></div>
    <div class="hill meadow"></div>
    <div class="grass one"><Grass /></div>
    <div class="grass two"><Grass /></div>
    <div class="grass three"><Grass /></div>
    <div class="grass four"><Grass /></div>
  </div>

  {#each traits as trait, i}
    <div
      class="trait"
      style="--wx:{trait.wide[0]}%;--wy:{trait.wide[1]};--ww:{trait.wide[2]};--tx:{trait.tall[0]}%;--ty:{trait
        .tall[1]};--tw:{trait.tall[2]}"
    >
      <img
        bind:this={stickers[i]}
        src={trait.src}
        alt={trait.name}
      />
    </div>
  {/each}

  <div
    class="crowd"
    bind:this={crowd}
  >
    {#each files as src, i}
      <div
        class="spot"
        style={place(i)}
      >
        <img
          bind:this={figures[i]}
          {src}
          alt=""
        />
      </div>
    {/each}
  </div>
</div>

<style>
  .intro {
    position: absolute;
    inset: 0;
    background: #ffca58;
  }

  /* The lettering is one 2163 x 207 picture. It is shown as two pieces, so it
     can sit on one line on a wide screen and on two on a phone. */
  .title {
    --px: calc(min(75vw, var(--u) * 82) / 2163);
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--screen) * 0.28);
    display: flex;
    justify-content: center;
    gap: calc(var(--px) * 15);
  }
  .word {
    height: calc(var(--px) * 207);
    background-image: url('$assets/imgs/chronicle_of_meme.png');
    background-size: calc(var(--px) * 2163) 100%;
    background-repeat: no-repeat;
  }
  .chronicle {
    width: calc(var(--px) * 1190);
  }
  .of-meme {
    width: calc(var(--px) * 958);
    background-position: 100% 0;
  }

  .ground {
    position: absolute;
    inset: 0 0 auto;
    height: var(--live);
  }
  .hill {
    position: absolute;
    border-radius: 50%;
  }
  .sand {
    left: -12.5%;
    top: 70%;
    width: 110%;
    height: 70%;
    background: linear-gradient(to bottom, #fff4dd, #e4b040);
  }
  .meadow {
    left: 50%;
    top: 60%;
    width: 70%;
    height: 60%;
    background: linear-gradient(to right, #22c55d, #adff81);
  }
  .grass {
    position: absolute;
    bottom: -0.5rem;
  }
  .one {
    left: 9rem;
    width: 6rem;
    color: #845925;
  }
  .two {
    left: 8rem;
    width: 3rem;
    color: #a17540;
  }
  .three {
    left: 70%;
    width: 6rem;
    color: #fff;
  }
  .four {
    left: 75%;
    width: 3rem;
    color: #fff;
  }

  .trait {
    position: absolute;
    left: var(--wx);
    top: calc(var(--screen) * var(--wy) / 100);
    width: calc(var(--u) * var(--ww));
    z-index: 1;
  }
  .trait img {
    width: 100%;
  }

  .crowd {
    position: absolute;
    inset: 0 0 auto;
    height: var(--live);
    overflow: hidden;
    overflow: clip;
    pointer-events: none;
  }
  .spot {
    position: absolute;
    bottom: calc(var(--screen) * var(--lift) * -1);
    left: calc(var(--x) * 0.88 + 6%);
    height: calc(var(--screen) * var(--h));
    transform: translateX(-50%);
  }
  .spot img {
    height: 100%;
    width: auto;
    max-width: none;
  }

  @media (orientation: portrait) {
    .title {
      --px: calc(min(86vw, var(--u) * 40) / 1190);
      top: calc(var(--screen) * 0.13);
      flex-direction: column;
      align-items: center;
      gap: calc(var(--px) * 10);
    }
    .sand {
      left: -25%;
      top: 62%;
      width: 130%;
    }
    .meadow {
      left: 38%;
      top: 54%;
      width: 100%;
    }
    .one {
      left: 3.5rem;
      width: 4.5rem;
    }
    .two {
      left: 2.5rem;
      width: 2.25rem;
    }
    .three {
      width: 4.5rem;
    }
    .four {
      left: 80%;
      width: 2.25rem;
    }
    .trait {
      left: var(--tx);
      top: calc(var(--screen) * var(--ty) / 100);
      width: calc(var(--u) * var(--tw));
    }
    .spot {
      bottom: calc(var(--screen) * var(--tall-lift));
      left: calc(var(--tall-x) * 0.8 + 10%);
      height: calc(var(--screen) * var(--tall-h));
    }
  }
</style>
