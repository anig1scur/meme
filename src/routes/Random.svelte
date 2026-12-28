<script lang="js">
  import Footer from '../components/Footer.svelte';
  import {onMount} from 'svelte';
  import {fly} from 'svelte/transition';
  import sizes from '../assets/meme_sizes.json';

  const base = import.meta.env.BASE_URL;
  const picture = (meme) => `${base}top/images/${meme.image}`;

  let memeData = [];
  let randomMeme = null;
  let upcoming = null;
  let isLoading = true;

  onMount(async () => {
    try {
      const response = await fetch(`${base}meme_details.json`);
      memeData = await response.json();
      upcoming = prepare();
      await pickRandom();
    } catch (error) {
      console.error('Error fetching memes:', error);
    } finally {
      isLoading = false;
    }
  });

  // The next meme is chosen, and its picture loaded, while you look at this one.
  function prepare(not) {
    let meme;
    do {
      meme = memeData[Math.floor(Math.random() * memeData.length)];
    } while (memeData.length > 1 && meme.name === not?.name);
    const image = new Image();
    image.src = picture(meme);
    return {meme, loaded: image.decode().catch(() => {})};
  }

  async function pickRandom() {
    if (!upcoming) return;
    const next = upcoming;
    upcoming = null;
    await next.loaded;
    randomMeme = next.meme;
    upcoming = prepare(randomMeme);
    if (window.scrollY) window.scrollTo({top: 0});
  }
</script>

<div class="page font-routedgothic">
  {#if isLoading}
    <div class="text-4xl animate-bounce">LOADING...</div>
  {:else if randomMeme}
    {#key randomMeme}
      <article in:fly={{y: 24, duration: 260}}>
        <div
          class="tag"
          aria-hidden="true"
        >
          #random
        </div>
        <div class="picture">
          <img
            src={picture(randomMeme)}
            alt={randomMeme.name}
            width={sizes[randomMeme.image]?.[0]}
            height={sizes[randomMeme.image]?.[1]}
          />
        </div>

        <div class="words">
          <h1>{randomMeme.name}</h1>

          {#if randomMeme.about}
            <p class="about">{randomMeme.about}</p>
          {/if}

          <div class="facts">
            <span class="bg-blue-100">{randomMeme.year}</span>
            <span class="bg-green-100">{randomMeme.origin}</span>
            {#if randomMeme.type}
              <span class="bg-purple-100">{randomMeme.type}</span>
            {/if}
          </div>
        </div>
      </article>
    {/key}

    <div class="actions">
      <a
        href={randomMeme.link}
        target="_blank"
        rel="noreferrer noopener"
      >
        KNOW YOUR MEME
      </a>
      <button onclick={pickRandom}>NEXT MEME →</button>
    </div>
  {:else}
    <div class="text-2xl text-center">Something went wrong. NO MEMES FOUND :(</div>
  {/if}
</div>

<Footer />

<style>
  .page {
    min-height: 100vh;
    min-height: 100svh;
    padding: calc(var(--header) + 3.5rem) 1.25rem 2rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    background: #fefce8;
  }
  article {
    position: relative;
    width: 100%;
    max-width: 68rem;
    padding: 2rem;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: center;
    gap: 2.25rem;
    background: #fff;
    border: 4px solid #000;
    border-radius: 12px;
    box-shadow: 6px 6px 0 #000;
    rotate: -1deg;
    transition: rotate 0.3s;
  }
  article:hover {
    rotate: 0deg;
  }
  .tag {
    position: absolute;
    bottom: calc(100% + 0.5rem);
    left: 0.25rem;
    font-size: 1.875rem;
    line-height: 1.2;
    font-style: italic;
    color: #db2777;
  }
  .picture {
    display: grid;
    place-items: center;
    background: #f3f4f6;
    border: 2px solid #000;
    overflow: hidden;
  }
  .picture img {
    width: 100%;
    height: auto;
    max-height: 58vh;
    object-fit: contain;
  }
  h1 {
    font-size: clamp(1.625rem, 2.7vw, 2.625rem);
    line-height: 1.2;
    font-weight: 700;
    font-style: italic;
    text-transform: uppercase;
    text-decoration: underline;
    text-decoration-color: #ec4899;
    text-decoration-thickness: 4px;
    text-underline-offset: 5px;
    overflow-wrap: anywhere;
  }
  .about {
    margin-top: 1.25rem;
    padding-left: 1rem;
    border-left: 4px solid #facc15;
    font-size: 1.0625rem;
    line-height: 1.6;
    color: #1f2937;
    max-height: 38vh;
    overflow-y: auto;
  }
  .facts {
    margin-top: 1.25rem;
    padding-top: 1.25rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    border-top: 2px dashed #d1d5db;
    font-size: 0.9375rem;
    color: #374151;
  }
  .facts span {
    padding: 0.2rem 0.7rem;
    border: 1px solid #000;
    overflow-wrap: anywhere;
  }
  .actions {
    width: 100%;
    max-width: 34rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  .actions > * {
    min-height: 3.125rem;
    padding: 0.5rem;
    display: grid;
    place-items: center;
    text-align: center;
    border: 2px solid #000;
    border-radius: 12px;
    background: #fff;
    color: #000;
    text-decoration: none;
    box-shadow: 4px 4px 0 #000;
    transition:
      transform 0.1s,
      box-shadow 0.1s;
  }
  .actions button {
    background: #db2777;
    color: #fff;
    font-weight: 700;
    font-style: italic;
  }
  .actions > *:hover {
    filter: brightness(0.96);
  }
  .actions > *:active {
    transform: translate(4px, 4px);
    box-shadow: 0 0 0 #000;
  }
  .actions > *:focus-visible {
    outline: 3px solid #db2777;
    outline-offset: 3px;
  }

  /* One column, and the buttons wait at the thumb instead of under the text. */
  @media (max-width: 860px) {
    .page {
      justify-content: flex-start;
      padding: calc(var(--header) + 3.25rem) 1rem 6rem;
    }
    article {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.125rem;
      padding: 1rem;
      border-width: 3px;
      box-shadow: 5px 5px 0 #000;
    }
    .tag {
      font-size: 1.5rem;
    }
    .picture img {
      max-height: 42vh;
    }
    .about {
      margin-top: 0.875rem;
      font-size: 1rem;
      max-height: none;
    }
    .facts {
      margin-top: 1rem;
      padding-top: 1rem;
      font-size: 0.875rem;
    }
    .actions {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 20;
      max-width: none;
      padding: 0.75rem 1rem 1rem;
      gap: 0.75rem;
      background: linear-gradient(to top, #fefce8 78%, transparent);
    }
  }
</style>
