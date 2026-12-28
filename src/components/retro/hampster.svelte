<script>
  import Hamster from '$assets/videos/HamsterDance.mp4';
  import HamsterPoster from '$assets/imgs/hamster_poster.webp';

  let video;
  let isPlaying = false;

  // `isPlaying` follows the video itself, which the page also pauses when the
  // reader scrolls on to the next chapter.
  function togglePlay() {
    if (video.paused) video.play();
    else video.pause();
  }
</script>

<div class="relative rounded-lg p-2 w-full text-center">
  <video
    bind:this={video}
    poster={HamsterPoster}
    preload="none"
    playsinline
    onplay={() => (isPlaying = true)}
    onpause={() => (isPlaying = false)}
    onended={() => (isPlaying = false)}
    class="w-full rounded-lg aspect-[4/3] object-cover"
  >
    <source
      src={Hamster}
      type="video/mp4"
    />
  </video>
  <button
    class="mt-3 bg-[#FFD0DE] text-[#8A2A47] px-2 py-1 rounded-lg hover:bg-[#f7b3c8] transition"
    onclick={togglePlay}
  >
    {isPlaying ? 'Pause' : 'Play'}
  </button>
</div>
