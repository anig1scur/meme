<script>
  import DancingBaby from '$assets/imgs/timeline/dancing_baby.webp';

  export let src = DancingBaby;

  // A <dialog> opens in the browser's top layer, so the window it is opened
  // from can be moved, scaled or clipped without taking the picture with it.
  let dialog;
</script>

<button
  class="thumb"
  onclick={() => dialog.showModal()}
>
  <img
    {src}
    width="354"
    height="360"
    alt="Dancing Baby, enlarge"
  />
</button>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Escape already closes a dialog) -->
<dialog
  bind:this={dialog}
  onclick={() => dialog.close()}
>
  <img
    {src}
    width="354"
    height="360"
    alt="Dancing Baby"
  />
  <button aria-label="Close">✕</button>
</dialog>

<style>
  .thumb {
    height: 100%;
    padding: 0;
    background: none;
    cursor: zoom-in;
  }
  .thumb img {
    height: 100%;
    width: auto;
    object-fit: contain;
  }
  dialog {
    max-width: none;
    max-height: none;
    width: 100%;
    height: 100%;
    place-items: center;
    background: rgb(255 255 255 / 0.92);
    border: 0;
    cursor: zoom-out;
  }
  dialog[open] {
    display: grid;
  }
  dialog img {
    width: min(80vw, 75vh);
    height: auto;
  }
  dialog button {
    position: absolute;
    top: 1rem;
    right: 1rem;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
    background: #8a2a47;
    color: #fff;
  }
</style>
