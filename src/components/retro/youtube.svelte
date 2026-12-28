<script>
  import gsap from 'gsap';
  import {ThumbsUp, ThumbsDown, Share2, Flag, Star, Play} from 'lucide-svelte';
  import RickRolled from '$assets/videos/RickRolled.mp4';
  import RickPoster from '$assets/imgs/rick_roll_poster.webp';

  export let active = false;

  let isPlaying = false;
  let videoElement;
  let page;

  // `isPlaying` follows the video, which the page also pauses when the reader
  // scrolls on to the next chapter.
  function togglePlay() {
    if (videoElement.paused) videoElement.play();
    else videoElement.pause();
  }

  /** Called when the reader fell for the link. */
  export const play = () => videoElement.play().catch(() => {});

  // Taller than the screen on a phone: scrolling then moves the page inside
  // the scene, like scrolling the site itself.
  export function build({height}) {
    const over = Math.max(0, page.offsetHeight - height);
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    if (over) tl.fromTo(page, {y: 0}, {y: -over, duration: over / height + 0.1}, 0.45);
    tl.to({}, {duration: over ? 0.35 : 0.8});
    return tl;
  }

  const relatedVideos = [
    {
      title: 'Evolution of Dance - By Judson Laipply',
      views: '123,456',
      author: 'JudsonLaipply',
      duration: '6:01',
      tint: 'from-[#8fb8de] to-[#d9e6f2]',
    },
    {
      title: 'Charlie bit my finger - again!',
      views: '98,765',
      author: 'HDCYT',
      duration: '0:56',
      tint: 'from-[#f2c48d] to-[#f8e6cf]',
    },
    {
      title: 'Leave Britney Alone!',
      views: '87,654',
      author: 'Chris Crocker',
      duration: '2:13',
      tint: 'from-[#c9a7d8] to-[#eadcf1]',
    },
    {
      title: 'Numa Numa',
      views: '76,543',
      author: 'Gary Brolsma',
      duration: '1:26',
      tint: 'from-[#9ccfa0] to-[#dcefdc]',
    },
    {
      title: 'Rick Astley - Never Gonna Give You Up',
      views: '65,432',
      author: 'RickAstleyVEVO',
      duration: '3:33',
      tint: 'from-[#e59a9a] to-[#f6dada]',
    },
  ];
</script>

<div
  class="scroller"
  class:active
>
  <div
    class="page"
    bind:this={page}
  >
    <div class="min-w-0">
      <div class="relative bg-black aspect-video mb-3 w-full overflow-hidden">
        <!-- svelte-ignore a11y_media_has_caption, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the button below does the same) -->
        <video
          bind:this={videoElement}
          src={RickRolled}
          poster={RickPoster}
          preload="none"
          playsinline
          class="absolute inset-0 w-full h-full object-cover"
          onclick={togglePlay}
          onplay={() => (isPlaying = true)}
          onpause={() => (isPlaying = false)}
          onended={() => (isPlaying = false)}
        ></video>
        {#if !isPlaying}
          <button
            onclick={togglePlay}
            class="absolute inset-0 w-full bg-black/40 grid place-items-center group"
          >
            <span class="bg-red-600 text-white px-5 py-2.5 rounded group-hover:bg-red-700">Play</span>
          </button>
        {/if}
      </div>

      <div class="border-b pb-3 mb-3">
        <h2 class="text-xl font-bold mb-1.5 leading-snug">Rick Astley - Never Gonna Give You Up</h2>
        <div class="flex flex-wrap gap-x-4 text-gray-600 text-sm">
          <span>Added: April 25, 2009</span>
          <span>From: Rick Astley</span>
          <span>Views: 1,234,567,890</span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3 pb-3 border-b text-sm">
        <span class="flex items-center gap-1.5"><ThumbsUp class="w-4 h-4" /> 12,345</span>
        <span class="flex items-center gap-1.5"><ThumbsDown class="w-4 h-4" /> 123</span>
        <span class="flex items-center gap-2 max-[359px]:hidden">
          <span class="chip"><Share2 class="w-4 h-4" /> Share</span>
          <span class="chip"><Star class="w-4 h-4" /> Favorite</span>
          <span class="chip"><Flag class="w-4 h-4" /> Flag</span>
        </span>
      </div>

      <div class="bg-gray-50 px-4 py-3 rounded mb-4">
        <h3 class="font-bold mb-1.5">Description:</h3>
        <p class="text-[0.8125rem] leading-relaxed text-gray-700">
          “Never Gonna Give You Up” was a global hit in 1987, topping charts in 25 countries including the UK and US.
          Produced by Stock Aitken Waterman, it was the lead single from Rick Astley's debut album
          <em>Whenever You Need Somebody</em>, which sold over 15 million copies worldwide.
        </p>
        <div class="mt-2.5 text-xs text-gray-600">Tags: viral video, internet meme, 2009</div>
      </div>

      <h3 class="font-bold mb-3">Comments</h3>
      <div class="flex gap-3">
        <div class="w-10 h-10 bg-[#ffd0de] text-[#8a1239] rounded-full flex-shrink-0 grid place-items-center">U</div>
        <div class="flex-grow">
          <div class="bg-gray-50 px-3 py-2 rounded">
            <p class="font-bold text-sm mb-0.5">User</p>
            <p class="text-sm">This is epic internet history right here!</p>
          </div>
          <div class="text-xs text-gray-500 mt-1">2 hours ago</div>
        </div>
      </div>
    </div>

    <aside>
      <h3 class="font-bold mb-3">Related Videos</h3>
      <ul class="related">
        {#each relatedVideos as video}
          <li class="flex gap-3">
            <div
              class="w-32 aspect-[4/3] flex-shrink-0 relative grid place-items-center bg-gradient-to-br {video.tint} text-white"
            >
              <Play
                class="w-7 h-7"
                fill="currentColor"
              />
              <span class="absolute bottom-1 right-1 bg-black text-white text-xs px-1 rounded">
                {video.duration}
              </span>
            </div>
            <div class="flex-1 min-w-0">
              <h4 class="text-sm leading-snug font-semibold text-blue-800 mb-1">{video.title}</h4>
              <p class="text-xs text-gray-600">From: {video.author}</p>
              <p class="text-xs text-gray-600">{video.views} views</p>
            </div>
          </li>
        {/each}
      </ul>
    </aside>
  </div>
</div>

<style>
  .scroller {
    position: absolute;
    inset: 0;
    background: #fff;
  }
  .page {
    max-width: min(86vw, calc(var(--u) * 78), 78rem);
    min-width: min(100%, 52rem);
    min-height: var(--screen);
    margin-inline: auto;
    padding: calc(var(--header) + 1rem) 1.25rem 3rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 19rem;
    gap: 2.5rem;
    align-content: center;
  }
  .related {
    display: grid;
    gap: 1rem;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.25rem 0.625rem;
    border-radius: 0.25rem;
    background: #f3f4f6;
  }
  @media (orientation: portrait) {
    .page {
      max-width: 42rem;
      min-width: 0;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.75rem;
      padding-bottom: 5rem;
    }
  }
</style>
