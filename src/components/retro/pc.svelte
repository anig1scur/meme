<script>
  import {onMount} from 'svelte';
  import gsap from 'gsap';
  import {draggable} from '@neodrag/svelte';
  import DancingBaby from '../animation/DancingBaby.svelte';
  import Hampster from './hampster.svelte';

  export let active = false;

  const clock = () => new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  let currentTime = clock();
  let isNotepadOpen = true;
  let isSettingsOpen = false;
  let isPlayerOpen = true;
  let notepadContent =
    'The 90s gave us some of the first viral memes, like Dancing Baby and Hampster Dance, spreading through emails and early websites. Despite slow internet, these simple, quirky animations became digital culture icons, paving the way for modern memes.';
  let isPlaying = false;
  let elapsed = 83;
  const length = 296;
  let volume = 50;

  onMount(() => {
    const interval = setInterval(() => {
      currentTime = clock();
      if (isPlaying && active) elapsed = (elapsed + 1) % length;
    }, 1000);
    return () => clearInterval(interval);
  });

  const minutes = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function toggleWindow(windowName) {
    if (windowName === 'notepad') isNotepadOpen = !isNotepadOpen;
    if (windowName === 'settings') isSettingsOpen = !isSettingsOpen;
    if (windowName === 'player') isPlayerOpen = !isPlayerOpen;
  }

  /*
   * The windows are laid out on a desk of fixed size, one for a landscape and
   * one for an upright screen, and the whole desk is scaled to fit. That keeps
   * their arrangement intact and everything on screen at any size.
   */
  let deskWidth = 0;
  let deskHeight = 0;
  $: portrait = deskHeight + 56 >= deskWidth;
  $: deskSize = portrait ? [390, 726] : [1210, 780];
  $: fit = Math.min(deskWidth / deskSize[0], deskHeight / deskSize[1], 1.7) || 1;

  let slots = {};
  const order = ['notepad', 'hampster', 'player', 'mail'];
  let stack = {notepad: 1, hampster: 2, player: 3, mail: 4, settings: 5};
  function raise(name) {
    const top = Math.max(...Object.values(stack));
    if (stack[name] < top) stack = {...stack, [name]: top + 1};
  }

  // Dragging needs `touch-action: none`, which on a phone would trap the
  // finger that is trying to scroll. So windows only move with a mouse.
  const canDrag = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
  const drag = (node, options = {handle: '.bar', cancel: 'button'}) =>
    canDrag ? draggable(node, options) : undefined;

  /** Windows pop up one after another, the way they did. */
  export function build() {
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    order.forEach((name, i) => {
      tl.fromTo(
        slots[name],
        {scale: 0.6, opacity: 0},
        {scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(1.7)'},
        i * 0.32,
      );
    });
    tl.to({}, {duration: 0.6});
    return tl;
  }
</script>

<div class="os font-vcr">
  <div class="menu">
    <div class="flex items-center">
      <button>MemeOS</button>
      <button>File</button>
      <button>Edit</button>
      <button>View</button>
    </div>
    <div class="whitespace-nowrap">{currentTime}</div>
  </div>

  <div class="desktop">
    <div
      class="pattern"
      aria-hidden="true"
    ></div>

    <div
      class="measure"
      bind:clientWidth={deskWidth}
      bind:clientHeight={deskHeight}
    >
      <div
        class="desk"
        class:portrait
        style="width:{deskSize[0]}px;height:{deskSize[1]}px;transform:translateX(-50%) scale({fit})"
      >
        <div class="icons">
          <button onclick={() => toggleWindow('notepad')}>
            <span class="icon"><span class="sheet"></span></span>
            <span class="label">Notepad</span>
          </button>
          <button onclick={() => toggleWindow('settings')}>
            <span class="icon">⚙️</span>
            <span class="label">Settings</span>
          </button>
          <button onclick={() => toggleWindow('player')}>
            <span class="icon">♬</span>
            <span class="label">Music</span>
          </button>
        </div>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="slot notepad"
          style:z-index={stack.notepad}
          bind:this={slots.notepad}
          onpointerdown={() => raise('notepad')}
        >
          {#if isNotepadOpen}
            <div
              class="window"
              use:drag
            >
              <div class="bar">
                <span>Notepad</span>
                <button
                  aria-label="Close Notepad"
                  onclick={() => toggleWindow('notepad')}>✕</button
                >
              </div>
              <textarea
                placeholder="What's on your mind?"
                aria-label="Notepad"
                bind:value={notepadContent}
              ></textarea>
              <div class="px-2 py-1.5 text-xs text-gray-500">
                <div>Lines: {notepadContent.split('\n').length}</div>
                <div>Characters: {notepadContent.length}</div>
              </div>
            </div>
          {/if}
        </div>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="slot settings"
          style:z-index={stack.settings}
          onpointerdown={() => raise('settings')}
        >
          {#if isSettingsOpen}
            <div
              class="window"
              use:drag
            >
              <div class="bar">
                <span>Settings</span>
                <button
                  aria-label="Close Settings"
                  onclick={() => toggleWindow('settings')}>✕</button
                >
              </div>
              <div class="p-3">
                <h3 class="font-medium text-gray-800 mb-2">Appearance</h3>

                <div class="mb-4">
                  <div class="text-sm text-gray-600 mb-1">Theme Color</div>
                  <div class="flex space-x-2">
                    <div class="w-6 h-6 bg-pink-400 rounded-full border-2 border-gray-400"></div>
                    <div class="w-6 h-6 bg-purple-400 rounded-full border border-gray-400"></div>
                    <div class="w-6 h-6 bg-blue-400 rounded-full border border-gray-400"></div>
                    <div class="w-6 h-6 bg-green-400 rounded-full border border-gray-400"></div>
                  </div>
                </div>

                <div class="mb-4">
                  <label
                    class="block text-sm text-gray-600 mb-1"
                    for="desktop-pattern">Desktop Pattern</label
                  >
                  <select
                    id="desktop-pattern"
                    class="text-sm border border-gray-300 rounded p-1 w-full"
                  >
                    <option>Music Notes</option>
                    <option>Raindrops</option>
                    <option>Solid Color</option>
                    <option>Pixel Art</option>
                  </select>
                </div>

                <div>
                  <div class="text-sm text-gray-600 mb-1">Sound Effects</div>
                  <label class="flex items-center text-sm">
                    <input
                      type="checkbox"
                      class="mr-2"
                      checked
                    />
                    Enable typing sounds
                  </label>
                  <label class="flex items-center text-sm">
                    <input
                      type="checkbox"
                      class="mr-2"
                      checked
                    />
                    Enable click sounds
                  </label>
                </div>
              </div>
            </div>
          {/if}
        </div>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="slot hampster"
          style:z-index={stack.hampster}
          bind:this={slots.hampster}
          onpointerdown={() => raise('hampster')}
        >
          <div
            class="window"
            use:drag
          >
            <div class="bar">
              <span>Hampster Dance</span>
              <button
                aria-label="Close Hampster Dance"
                onclick={() => alert('it just did nothing!')}>✕</button
              >
            </div>
            <Hampster />
          </div>
        </div>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="slot player"
          style:z-index={stack.player}
          bind:this={slots.player}
          onpointerdown={() => raise('player')}
        >
          {#if isPlayerOpen}
            <div
              class="window"
              use:drag
            >
              <div class="bar">
                <span>Meme Player</span>
                <button
                  aria-label="Close Meme Player"
                  onclick={() => toggleWindow('player')}>✕</button
                >
              </div>
              <div class="p-3">
                <div class="mb-2 text-center">
                  <div
                    class="disc bg-cat"
                    class:playing={isPlaying && active}
                  >
                    <span>♪</span>
                  </div>
                  <div class="mt-2 font-medium text-gray-800 text-sm">Why Cats Are So Cute?</div>
                  <div class="text-xs text-gray-500">Meow</div>
                </div>

                <div class="flex items-center justify-center space-x-3 mb-2">
                  <button
                    class="text-xl text-gray-600 hover:text-pink-500"
                    aria-label="Back to start"
                    onclick={() => (elapsed = 0)}>⏮</button
                  >
                  <button
                    class="w-8 text-2xl text-gray-800 hover:text-pink-500"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    onclick={() => (isPlaying = !isPlaying)}
                  >
                    {isPlaying ? '⏸' : '▶'}
                  </button>
                  <button
                    class="text-xl text-gray-600 hover:text-pink-500"
                    aria-label="Skip ahead"
                    onclick={() => (elapsed = Math.min(length - 1, elapsed + 30))}>⏭</button
                  >
                </div>

                <div class="mb-1">
                  <div class="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                    <div
                      class="h-1 bg-gradient-to-r from-[#D12459] to-[#FFD0DE]"
                      style="width: {(elapsed / length) * 100}%"
                    ></div>
                  </div>
                  <div class="flex justify-between text-xs text-gray-500 mt-1">
                    <span>{minutes(elapsed)}</span>
                    <span>{minutes(length)}</span>
                  </div>
                </div>

                <div class="flex items-center">
                  <span class="text-sm mr-2">🔊</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    aria-label="Volume"
                    bind:value={volume}
                    class="w-full min-w-0 accent-[#D12459]"
                  />
                </div>
              </div>
            </div>
          {/if}
        </div>

        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="slot mail"
          style:z-index={stack.mail}
          bind:this={slots.mail}
          onpointerdown={() => raise('mail')}
        >
          <div
            class="window bg-mail"
            use:drag={{cancel: 'button'}}
          >
            <div class="message">
              <p>Kindly check the attached DANCING&nbsp;BABY&nbsp;-&gt;</p>
              <DancingBaby />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="status">
    <div class="flex items-center space-x-4">
      <span>CPU: 2%</span>
      <span>RAM: 128Mb</span>
    </div>
    <div class="flex items-center space-x-2">
      <span class="px-1 py-0.5 bg-gradient-to-r from-[#D12459] to-[#FFD0DE] rounded">wifi</span>
      <span class="px-1 py-0.5 bg-gray-700 rounded">vol</span>
      <span class="px-1 py-0.5 bg-gray-700 rounded">bat</span>
    </div>
  </div>
</div>

<style>
  .os {
    position: absolute;
    inset: 0;
    background: #f4f4f5;
  }
  .menu {
    height: 2rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-right: 1rem;
    background: linear-gradient(to right, #d12459, #ffd0de);
    color: #fff;
    font-size: clamp(0.8125rem, 3.6vw, 1rem);
  }
  .menu button {
    height: 2rem;
    padding: 0 clamp(0.5rem, 2vw, 0.75rem);
  }
  .menu button:hover {
    background: rgb(0 0 0 / 0.18);
  }
  .menu > div:last-child {
    color: #8a1239;
  }
  .status {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--live) - 1.5rem);
    height: 1.5rem;
    padding-inline: 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #71717a;
    color: #fff;
    font-size: 0.75rem;
  }

  .pattern {
    position: absolute;
    inset: 2rem 0 0;
    opacity: 0.12;
    background-image: linear-gradient(#f9a8d4 1px, transparent 1px), linear-gradient(90deg, #f9a8d4 1px, transparent 1px),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Ctext x='70' y='84' font-size='40' text-anchor='middle' fill='%23ec4899'%3E%E2%99%AA%3C/text%3E%3C/svg%3E");
    background-size: 140px 140px;
  }
  .measure {
    position: absolute;
    top: 2rem;
    left: 0;
    right: 0;
    height: calc(var(--screen) - 3.5rem);
  }
  .desk {
    position: absolute;
    top: 0;
    left: 50%;
    transform-origin: 50% 0;
  }

  .icons {
    position: absolute;
    top: 16px;
    left: 16px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .icons button {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: none;
    padding: 0;
  }
  .icon {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    background: #fff;
    border: 1px solid #9ca3af;
    font-size: 20px;
  }
  .sheet {
    width: 32px;
    height: 32px;
    background: #f3f4f6;
    border: solid #9ca3af;
    border-width: 0 1px 1px 0;
  }
  .label {
    margin-top: 4px;
    padding-inline: 4px;
    font-size: 14px;
    line-height: 20px;
    background: #fff;
  }

  .slot {
    position: absolute;
  }
  .notepad {
    left: 130px;
    top: 28px;
    width: 320px;
  }
  .settings {
    left: 420px;
    top: 230px;
    width: 288px;
  }
  .hampster {
    left: 300px;
    top: 300px;
    width: 400px;
  }
  .player {
    left: 104px;
    top: 392px;
    width: 250px;
  }
  .mail {
    left: 560px;
    top: 96px;
    width: 580px;
  }

  .window {
    background-color: #fff;
    border: 1px solid #6b7280;
    box-shadow: 0 10px 18px -4px rgb(0 0 0 / 0.22);
  }
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 8px;
    background: linear-gradient(to right, #d12459, #ffd0de);
    color: #fff;
    cursor: grab;
  }
  .bar button {
    width: 24px;
    height: 24px;
    background: none;
    color: #8a1239;
  }
  .bar button:hover {
    background: #db2777;
    color: #fff;
  }
  textarea {
    display: block;
    width: 100%;
    height: 176px;
    padding: 8px;
    font-size: 14px;
    line-height: 1.45;
    resize: none;
    outline: none;
    border-bottom: 1px solid #d1d5db;
  }

  .disc {
    width: 116px;
    height: 116px;
    margin-inline: auto;
    border-radius: 50%;
    background-size: cover;
    background-position: 50% 30%;
    filter: grayscale(1);
    display: grid;
    place-items: center;
    animation: spin 5s linear infinite paused;
  }
  .disc.playing {
    animation-play-state: running;
    filter: none;
  }
  .disc span {
    font-size: 24px;
    color: #fff;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .mail .window {
    border: 0;
    aspect-ratio: 696 / 498;
    background-size: 100% 100%;
    cursor: grab;
    position: relative;
  }
  .message {
    position: absolute;
    inset: 47% 1.6% 2.5%;
    padding: 0 4%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: #fff;
    border: 2px solid #e8d9d9;
    color: #8a2a47;
  }
  .message :global(.thumb) {
    flex: none;
    height: 88%;
  }

  .portrait .icons {
    top: 12px;
    left: 14px;
    flex-direction: row;
    gap: 14px;
  }
  .portrait .label {
    font-size: 12px;
    line-height: 16px;
  }
  .portrait .notepad {
    left: 14px;
    top: 96px;
    width: 262px;
  }
  .portrait textarea {
    height: 168px;
    font-size: 12px;
  }
  .portrait .hampster {
    left: 112px;
    top: 236px;
    width: 264px;
  }
  .portrait .player {
    left: 12px;
    top: 372px;
    width: 206px;
  }
  .portrait .settings {
    left: 80px;
    top: 150px;
    width: 250px;
  }
  .portrait .mail {
    left: 22px;
    top: 464px;
    width: 356px;
  }
  .portrait .disc {
    width: 92px;
    height: 92px;
  }
  .portrait .message {
    font-size: 13px;
  }
</style>
