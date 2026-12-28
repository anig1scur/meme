<script lang="js">
  import {onMount} from 'svelte';
  import gsap from 'gsap';
  import {ScrollTrigger} from 'gsap/ScrollTrigger';
  import {ScrollToPlugin} from 'gsap/ScrollToPlugin';

  import Intro from '../components/history/Intro.svelte';
  import AlignmentChart from '../components/AlignmentChart.svelte';
  import Coinage from '../components/history/Coinage.svelte';
  import Origin from '../components/history/Origin.svelte';
  import Forwarded from '../components/history/Forwarded.svelte';
  import Pc from '../components/retro/pc.svelte';
  import Forum from '../components/history/Forum.svelte';
  import Youtube from '../components/retro/youtube.svelte';
  import ImageMacro from '../components/history/ImageMacro.svelte';
  import ShortVideo from '../components/history/ShortVideo.svelte';
  import VideoCall from '../components/history/VideoCall.svelte';
  import Reposts from '../components/history/Reposts.svelte';
  import Genome from '../components/history/Genome.svelte';
  import LongCat from '../components/history/LongCat.svelte';
  import {timeline as eras} from '../components/history/chapters.js';

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  // The address bar of a phone browser sliding away is not a resize.
  ScrollTrigger.config({ignoreMobileResize: true});

  /*
   * How the story scrolls
   *
   * One screen-high stage sticks to the viewport while the page scrolls past
   * behind it. All scenes are stacked on that stage, and a single timeline,
   * scrubbed by the scroll position, decides which one is showing and how far
   * along it is. Nothing is pinned, and nothing plays on its own clock, so any
   * scroll position always gives the same picture however fast you got there.
   *
   * A scene may export `build({portrait, width, height})` and return a gsap
   * timeline. One second in it is PACE screens of scrolling. `enter` is how the
   * scene arrives on top of the one before, `overlap` how much of that arrival
   * its own timeline may already use.
   */
  const PACE = 0.85;
  const scenes = [
    {id: 'intro', component: Intro},
    {id: 'alignment', component: AlignmentChart, enter: 'split', enterFor: 0.5},
    // Draws its own way in, over the scene before.
    {id: 'coinage', component: Coinage, enter: 'cut', enterFor: 0.5, overlap: 0.5},
    // Its first picture is the last one of the scene before.
    {id: 'gene-scene', component: Origin, enter: 'cut', enterFor: 0.01},
    {id: 'forwarded', component: Forwarded, enter: 'rise', enterFor: 0.35},
    {id: 'desktop-scene', component: Pc, enter: 'corner', enterFor: 0.7, overlap: 0.35},
    {id: 'forum', component: Forum, enter: 'dialup', enterFor: 0.55},
    {id: 'video-scene', component: Youtube, enter: 'split', enterFor: 0.4},
    {id: 'macro', component: ImageMacro, enter: 'cut', enterFor: 0.01},
    {id: 'feed', component: ShortVideo, enter: 'cut', enterFor: 0.01},
    {id: 'call', component: VideoCall, enter: 'rise', enterFor: 0.4},
    {id: 'repost-scene', component: Reposts, enter: 'cut', enterFor: 0.01},
    {id: 'genome', component: Genome, enter: 'iris', enterFor: 0.6},
  ];

  const ENTER = {
    split: [{clipPath: 'inset(0% 50% 0% 50%)'}, {clipPath: 'inset(0% 0% 0% 0%)'}],
    rise: [{clipPath: 'inset(100% 0% 0% 0%)'}, {clipPath: 'inset(0% 0% 0% 0%)'}],
    // A picture coming in over a modem, a strip at a time.
    dialup: [{clipPath: 'inset(0% 0% 100% 0%)'}, {clipPath: 'inset(0% 0% 0% 0%)', ease: 'steps(9)'}],
    corner: [{clipPath: 'circle(0% at 0% 100%)'}, {clipPath: 'circle(150% at 0% 100%)'}],
    iris: [{clipPath: 'circle(0% at 50% 50%)'}, {clipPath: 'circle(80% at 50% 50%)'}],
    fade: [{opacity: 0}, {opacity: 1}],
    cut: [{opacity: 1}, {opacity: 1}],
  };

  let story;
  let stage;
  let probe;
  let sections = [];
  let parts = [];

  let current = 0;
  let stops = [];
  let position = 0;
  let starts = [];
  let total = 1;
  const lengthOf = (i) => (starts[i + 1] ?? total) - starts[i];
  let trigger;
  let context;

  function compose() {
    // The scene on show, and how far through it. Scenes differ in length between
    // an upright and a wide screen, so a share of the whole would drift.
    const place = position && {scene: current, at: (position * total - starts[current]) / lengthOf(current)};
    context?.revert();

    const width = stage.clientWidth;
    const height = probe.clientHeight;
    const env = {portrait: height >= width, width, height};

    context = gsap.context(() => {
      const tl = gsap.timeline({defaults: {ease: 'none'}});
      starts = [];
      let t = 0;

      scenes.forEach((scene, i) => {
        starts[i] = t;
        if (i > 0) {
          const [from, to] = ENTER[scene.enter];
          tl.set(sections[i], {visibility: 'visible'}, t);
          tl.fromTo(sections[i], from, {...to, duration: scene.enterFor}, t);
          t += scene.enterFor;
          tl.set(sections[i - 1], {visibility: 'hidden'}, t);
        }
        const part = parts[i].build?.(env);
        if (part) {
          const at = t - (scene.overlap ?? 0);
          tl.add(part, at);
          t = at + part.duration();
        }
      });

      total = t;
      story.style.height = `calc(${(total * PACE).toFixed(3)} * var(--screen) + var(--full))`;

      stops = eras.map((era) => {
        const i = scenes.findIndex((scene) => scene.id === era.id);
        return {...era, at: starts[i] / total, land: (starts[i] + scenes[i].enterFor + 0.1) / total};
      });

      tl.eventCallback('onUpdate', () => {
        const time = tl.time();
        position = time / total;
        let next = starts.length - 1;
        while (next > 0 && starts[next] > time) next--;
        if (next !== current) {
          sections[current].querySelectorAll('video').forEach((video) => video.pause());
          current = next;
        }
      });

      trigger = ScrollTrigger.create({
        trigger: story,
        start: 'top top',
        end: 'bottom bottom',
        animation: tl,
        scrub: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? true : 0.3,
      });
    });

    // Rebuilt because the window changed: stay at the same moment of the story.
    if (place) {
      trigger.refresh();
      const time = starts[place.scene] + place.at * lengthOf(place.scene);
      window.scrollTo(0, trigger.start + (time / total) * (trigger.end - trigger.start));
      trigger.update();
      trigger.getTween()?.progress(1);
    }
  }

  function jump(share, onComplete) {
    gsap.to(window, {
      scrollTo: {y: trigger.start + share * (trigger.end - trigger.start), autoKill: true},
      duration: 1.2,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete,
    });
  }

  /** For links inside a scene that lead to another one. */
  function travel(id, {play = false} = {}) {
    const i = scenes.findIndex((scene) => scene.id === id);
    jump((starts[i] + scenes[i].enterFor + 0.1) / total, () => play && parts[i].play?.());
  }

  onMount(() => {
    compose();

    let alive = true;
    // Text is measured, so measure again once the real fonts are in.
    document.fonts?.ready.then(() => alive && compose());
    // Decode the pictures before they are needed, so none pops in half drawn.
    stage.querySelectorAll('img').forEach((image) => image.decode?.().catch(() => {}));

    let width = window.innerWidth;
    let height = window.innerHeight;
    let timer;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const onResize = () => {
      // On a phone a change of height alone is the address bar or the keyboard.
      if (window.innerWidth === width && (touch || window.innerHeight === height)) return;
      width = window.innerWidth;
      height = window.innerHeight;
      clearTimeout(timer);
      timer = setTimeout(compose, 120);
    };
    window.addEventListener('resize', onResize);

    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      gsap.killTweensOf(window);
      context?.revert();
    };
  });
</script>

<div
  class="story font-routedgothic"
  bind:this={story}
>
  <div
    class="stage"
    bind:this={stage}
  >
    <div
      class="probe"
      bind:this={probe}
    ></div>
    {#each scenes as scene, i (scene.id)}
      <section
        class="scene"
        class:first={i === 0}
        id={scene.id}
        bind:this={sections[i]}
      >
        <svelte:component
          this={scene.component}
          bind:this={parts[i]}
          active={current === i}
          {travel}
        />
      </section>
    {/each}
  </div>
</div>

<LongCat
  {stops}
  {position}
  onjump={(stop) => jump(stop.land)}
/>

<style>
  .story {
    /* --screen is the smallest the viewport gets (address bar showing), and
       what the scenes are laid out in. --full is the largest, and what the
       backgrounds fill, so there is never a gap below them. --live follows
       the bar, for things that stand on the bottom edge. */
    --screen: 100vh;
    --full: 100vh;
    --live: 100vh;
    position: relative;
    height: 2600vh;
    background: #ffca58;
  }
  @supports (height: 100svh) {
    .story {
      --screen: 100svh;
      --full: 100lvh;
      --live: 100dvh;
    }
  }

  .stage {
    /* About a hundredth of the screen's short side. Scenes size themselves
       with it, so they fit a small phone and a wide monitor alike. */
    --u: min(1vw, calc(var(--screen) * 0.0165));
    position: sticky;
    top: 0;
    height: var(--full);
    overflow: hidden;
    overflow: clip;
  }
  @media (orientation: portrait) {
    .stage {
      --u: min(2.56vw, calc(var(--screen) * 0.0135));
    }
  }

  .probe {
    position: absolute;
    height: var(--screen);
    width: 0;
  }

  .scene {
    position: absolute;
    inset: 0;
    /* What is layered inside a scene stays inside it. */
    isolation: isolate;
    visibility: hidden;
  }
  .scene.first {
    visibility: visible;
  }
</style>
