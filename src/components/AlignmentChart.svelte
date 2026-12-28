<script lang="js">
  import gsap from 'gsap';
  import Alignment from '$assets/imgs/meme_alignment_chart.png';

  export let active = false;

  let frame;
  let chart;

  // On an upright phone the chart is wider than the screen, so scrolling
  // walks along it from the first column to the last.
  export function build() {
    const hidden = Math.max(0, chart.offsetWidth - frame.clientWidth);
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    tl.fromTo(chart, {x: 0}, {x: -hidden, duration: hidden ? 1 : 0.01}, 0.2);
    tl.to({}, {duration: hidden ? 0.25 : 0.55});
    return tl;
  }
</script>

<div
  class="alignment"
  class:active
>
  <div class="content font-georgia">
    <h2>Meme Alignment Chart</h2>
    <div
      class="frame"
      bind:this={frame}
    >
      <img
        bind:this={chart}
        src={Alignment}
        width="1707"
        height="977"
        alt="A three by three chart. The columns ask how strict you are about form: only images, image plus text, or anything at all. The rows ask how strict you are about influence: it must be shared widely, it may express a subtle idea, or any content works."
      />
    </div>
    <p>
      credit:
      <a
        class="font-bold italic"
        href="https://www.douban.com/group/topic/248751460">_____是meme吗？</a
      >
      from
      <a
        class="font-bold italic"
        href="https://www.douban.com/people/2809507/">Ali</a
      >
    </p>
  </div>
</div>

<style>
  .alignment {
    position: absolute;
    inset: 0;
    background: #fff;
  }
  .content {
    height: var(--screen);
    padding-block: calc(var(--header) + 0.5rem) 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: calc(var(--screen) * 0.04);
  }
  h2 {
    font-size: clamp(1.75rem, calc(var(--u) * 3.4), 3.5rem);
    line-height: 1.1;
    text-align: center;
    padding-inline: 1.25rem;
    text-wrap: balance;
  }
  .frame {
    width: 100%;
    padding-inline: 1.25rem;
    display: flex;
  }
  img {
    width: auto;
    height: auto;
    max-width: min(100%, 76rem);
    max-height: calc(var(--screen) * 0.62);
    margin-inline: auto;
  }
  p {
    font-size: 0.9375rem;
    padding-inline: 1.25rem;
    text-align: center;
  }
  @media (orientation: portrait) {
    img {
      flex: none;
      height: calc(var(--screen) * 0.56);
      max-width: none;
      max-height: none;
      margin-inline: 0;
    }
  }
</style>
