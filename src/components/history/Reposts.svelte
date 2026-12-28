<script>
  import gsap from 'gsap';
  import {Heart, Repeat2, MessageCircle, Play} from 'lucide-svelte';
  import rick0 from '$assets/story/rick-0.webp';
  import rick1 from '$assets/story/rick-1.webp';
  import rick2 from '$assets/story/rick-2.webp';
  import rick3 from '$assets/story/rick-3.webp';

  export let active = false;

  /*
   * Four pictures nested inside each other, all in the same 3 : 4 frame of
   * 300 x 400. `hole` is where a level shows the one before it. The camera
   * starts on the innermost and pulls back one level at a time.
   */
  const W = 300;
  const H = 400;
  const levels = [
    {hole: null, line: 'a music video from 1987.'},
    {hole: {x: 42, y: 66, w: 216}, line: 'a post of'},
    {hole: {x: 48, y: 82, w: 204}, line: 'a screenshot of'},
    {hole: {x: 50, y: 112, w: 150}, line: 'Your aunt has sent you'},
  ];
  const last = levels.length - 1;

  // Position and scale of every level, in the coordinates of the outermost.
  const placed = [];
  placed[last] = {x: 0, y: 0, scale: 1};
  for (let i = last; i > 0; i--) {
    const {hole} = levels[i];
    const outer = placed[i];
    placed[i - 1] = {
      x: outer.x + hole.x * outer.scale,
      y: outer.y + hole.y * outer.scale,
      scale: (outer.scale * hole.w) / W,
    };
  }
  const holeStyle = ({x, y, w}) => `left:${x}px;top:${y}px;transform:scale(${w / W})`;

  let at = 0;
  $: camera = look(at);
  $: seen = Math.round(at);

  function look(q) {
    const i = Math.min(last - 1, Math.floor(q));
    const f = q - i;
    const a = placed[i];
    const b = placed[i + 1];
    const scale = a.scale ** (1 - f) * b.scale ** f;
    // Moving the corner in step with the scale keeps the zoom on one point.
    const k = (scale - a.scale) / (b.scale - a.scale);
    const x = a.x + (b.x - a.x) * k;
    const y = a.y + (b.y - a.y) * k;
    return `scale(${1 / scale}) translate(${-x}px, ${-y}px)`;
  }

  // The copies get worse as they travel: each is a real, lower quality JPEG.
  $: worn = (generation) => (seen >= generation ? 1 : 0);

  // What a level lays over the one inside it only shows once the camera is back
  // far enough to see that level.
  $: overlay = gsap.utils.clamp(0, 1, (at - 1.35) * 3);

  let frameWidth = 0;

  export function build() {
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    const pull = {at: 0};
    const update = () => (at = pull.at);
    for (let i = 1; i <= last; i++) {
      tl.to({}, {duration: 0.3});
      tl.to(pull, {at: i, duration: 0.45, ease: 'power1.inOut', onUpdate: update});
    }
    tl.to({}, {duration: 0.6});
    return tl;
  }
</script>

<div
  class="page"
  class:active
>
  <img
    class="wreck"
    src={rick3}
    alt=""
  />
  <div class="layout">
    <p class="sentence">
      {#each [...levels].reverse() as level, i}
        <span class:said={seen >= last - i}><mark>{level.line}</mark></span>{' '}
      {/each}
    </p>

    <div
      class="frame"
      bind:clientWidth={frameWidth}
    >
      <div
        class="fit"
        style="transform:scale({frameWidth / W})"
      >
        <div
          class="camera"
          style:transform={camera}
        >
          <!-- 3: the family chat -->
          <div class="level chat">
            <div class="chat-head">
              <span class="round">🏡</span>
              <div><b>Family</b><small>Mum, Dad, Auntie Lin and you</small></div>
            </div>
            <div class="bubble them">
              <b>Auntie Lin</b>
              have you seen this??
            </div>
            <div class="slab them"></div>
            <div
              class="bubble me"
              style="top:322px"
            >
              yes. in 2007
            </div>
            <div
              class="bubble them"
              style="top:356px"
            >
              <b>Dad</b> 😂😂😂
            </div>

            <!-- 2: the screenshot -->
            <div
              class="hole"
              style={holeStyle(levels[3].hole)}
            >
              <div class="level shot">
                <div class="bars"><i></i><i></i><i></i></div>
                <div class="shot-head"><span class="round">💀</span> daily.dose.of.lol <small>4h</small></div>
                <p
                  class="sticker"
                  style:opacity={overlay}
                >
                  HE’S BACK
                </p>
                <p class="mark">@daily.dose.of.lol</p>

                <!-- 1: the post -->
                <div
                  class="hole"
                  style={holeStyle(levels[2].hole)}
                >
                  <div class="level post">
                    <div class="post-head">
                      <span class="round">🕺</span>
                      <div><b>still not over it</b><small>@neverletyoudown</small></div>
                    </div>
                    <div class="post-foot">
                      <span><MessageCircle size="13" /> 1,987</span>
                      <span><Repeat2 size="14" /> 27K</span>
                      <span><Heart size="13" /> 194K</span>
                    </div>

                    <!-- 0: the video -->
                    <div
                      class="hole"
                      style={holeStyle(levels[1].hole)}
                    >
                      <div class="level video">
                        {#each [rick0, rick1, rick2, rick3] as src, generation}
                          <img
                            {src}
                            alt={generation === 0 ? 'Rick Astley singing into a microphone' : ''}
                            style:opacity={worn(generation)}
                          />
                        {/each}
                        <span class="play"><Play fill="currentColor" /></span>
                        <span class="seek"></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
    color: #fff;
  }
  /* The last copy of the copy, as big as it will go. */
  .wreck {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 20%;
    image-rendering: pixelated;
    filter: saturate(1.7) contrast(1.15);
  }
  .layout {
    position: relative;
    height: var(--screen);
    padding: calc(var(--header) + 0.5rem) 6vw 2.5rem;
    display: grid;
    grid-template-columns: minmax(0, calc(var(--u) * 38)) auto;
    align-items: center;
    justify-content: center;
    gap: calc(var(--u) * 8);
  }
  /* Live captions, as in the call this began in. */
  .sentence {
    display: grid;
    gap: 0.15em;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: calc(var(--u) * 2.9);
    line-height: 1.35;
  }
  .sentence mark {
    padding: 0.12em 0.4em;
    background: #000;
    color: #fff;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .sentence span {
    opacity: 0;
    transform: translateY(0.4em);
    transition:
      opacity 0.25s,
      transform 0.25s;
  }
  .sentence span.said {
    opacity: 1;
    transform: none;
  }

  .frame {
    position: relative;
    height: min(calc(var(--screen) * 0.76), 50rem);
    aspect-ratio: 3 / 4;
    border-radius: 1.25rem;
    overflow: hidden;
    overflow: clip;
    background: #000;
    box-shadow: 0 24px 60px rgb(0 0 0 / 0.55);
  }
  .fit,
  .camera,
  .hole {
    position: absolute;
    top: 0;
    left: 0;
    width: 300px;
    height: 400px;
    transform-origin: 0 0;
  }
  .level {
    position: absolute;
    inset: 0;
    overflow: hidden;
    overflow: clip;
    font-size: 13px;
    line-height: 1.3;
  }
  .round {
    flex: none;
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #cdbbff;
    font-size: 17px;
  }
  small {
    display: block;
    font-size: 11px;
    opacity: 0.75;
  }

  .video img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: opacity 0.2s;
  }
  .play {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }
  .play :global(svg) {
    width: 62px;
    height: 62px;
    color: rgb(255 255 255 / 0.9);
  }
  .seek {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 5px;
    background: linear-gradient(to right, #e11d1d 34%, rgb(255 255 255 / 0.45) 34%);
  }

  .post {
    background: #fff;
    color: #161a22;
  }
  .post-head {
    position: absolute;
    top: 14px;
    left: 16px;
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .post-foot {
    position: absolute;
    left: 42px;
    right: 42px;
    bottom: 15px;
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #55606e;
  }
  .post-foot span {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .shot {
    background: linear-gradient(160deg, #ff7a59, #b5179e 60%, #4361ee);
    color: #fff;
  }
  .bars {
    position: absolute;
    top: 10px;
    left: 12px;
    right: 12px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
  }
  .bars i {
    height: 3px;
    border-radius: 2px;
    background: #fff;
  }
  .bars i:last-child {
    background: rgb(255 255 255 / 0.4);
  }
  .shot-head {
    position: absolute;
    top: 22px;
    left: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sticker {
    position: absolute;
    z-index: 1;
    left: 72px;
    bottom: 36px;
    padding: 3px 12px;
    border-radius: 6px;
    background: #fff34d;
    color: #111;
    font: 700 23px/1.3 'Helvetica Neue', Helvetica, Arial, sans-serif;
    transform: rotate(-5deg);
  }
  .mark {
    position: absolute;
    bottom: 12px;
    width: 100%;
    text-align: center;
    font-size: 11px;
  }

  .chat {
    background: #e9e4f7;
    color: #1d1633;
  }
  .chat-head {
    position: absolute;
    inset: 0 0 auto;
    height: 54px;
    padding-inline: 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    background: #fff;
  }
  .bubble {
    position: absolute;
    padding: 5px 11px;
    border-radius: 13px;
    background: #fff;
  }
  .bubble b {
    font-size: 11px;
    color: #6d3fd1;
  }
  .them {
    left: 42px;
    top: 62px;
  }
  .them b {
    display: inline-block;
    margin-right: 4px;
  }
  .bubble.them:first-of-type b {
    display: block;
  }
  .me {
    right: 14px;
    background: #6d3fd1;
    color: #fff;
  }
  .slab {
    position: absolute;
    left: 45px;
    top: 107px;
    width: 160px;
    height: 210px;
    border-radius: 9px;
    background: #fff;
  }

  @media (orientation: portrait) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
      justify-items: center;
      align-content: center;
      gap: calc(var(--u) * 2.4);
      padding-inline: 1.25rem;
    }
    .sentence {
      width: min(100%, calc(var(--u) * 34));
      font-size: calc(var(--u) * 2.5);
    }
    .frame {
      height: calc(var(--screen) * 0.6);
      max-width: 100%;
    }
  }
</style>
