<script lang="js">
  import Header from '../components/Header.svelte';
  import Footer from '../components/Footer.svelte';
  import { onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';

  let memeData = [];
  let randomMeme = null;
  let isLoading = true;

  onMount(async () => {
    try {
      const response = await fetch('./meme_details.json');
      memeData = await response.json();
      pickRandom();
    } catch (error) {
      console.error('Error fetching memes:', error);
    } finally {
      isLoading = false;
    }
  });

  function pickRandom() {
    if (memeData.length > 0) {
      let nextMeme;
      do {
        nextMeme = memeData[Math.floor(Math.random() * memeData.length)];
      } while (memeData.length > 1 && randomMeme && nextMeme.name === randomMeme.name);
      
      randomMeme = nextMeme;
    }
  }
</script>

<Header />

<main class="min-h-screen bg-yellow-50 pt-24 pb-12 px-4 flex items-center justify-center font-routedgothic">
  {#if isLoading}
    <div class="text-4xl animate-bounce">LOADING...</div>
  {:else if randomMeme}
    <div 
      class="max-w-2xl w-full"
      in:fly={{ y: 40, duration: 400 }}
    >
      <div 
        class="bg-white rounded-[12px] border-[4px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-4 md:p-8 transform -rotate-2 hover:rotate-0 transition-transform duration-300 relative"
      >
        <div class="absolute -top-6 -right-6 text-6xl opacity-20 select-none">ツ</div>
        <div class="absolute -bottom-4 -left-4 text-4xl text-pink-600 opacity-80 select-none italic">#random</div>

        <div class="bg-gray-100 border-2 border-black overflow-hidden mb-6 group relative">
          <img 
            src={'top/images/' + randomMeme.image} 
            alt={randomMeme.name} 
            class="w-full h-auto object-contain max-h-[60vh] transition-transform duration-500 group-hover:scale-105" 
          />
        </div>

        <div class="space-y-4">
          <h2 class="text-3xl md:text-5xl font-bold text-black italic uppercase underline decoration-pink-500 decoration-4">
            {randomMeme.name}
          </h2>

          {#if randomMeme.about}
            <p class="text-lg md:text-xl text-gray-800 leading-relaxed font-sans border-l-4 border-yellow-400 pl-4">
              {randomMeme.about}
            </p>
          {/if}

          <div class="flex flex-wrap gap-4 text-sm md:text-base text-gray-600 pt-4 border-t-2 border-dashed border-gray-300">
            <div class="px-3 py-1 bg-blue-100 border border-black">{randomMeme.year}</div>
            <div class="px-3 py-1 bg-green-100 border border-black truncate max-w-xs">{randomMeme.origin}</div>
            {#if randomMeme.type}
              <div class="px-3 py-1 bg-purple-100 border border-black">{randomMeme.type}</div>
            {/if}
          </div>

          <div class="grid grid-cols-2 gap-4 pt-6">
            <a 
              href={randomMeme.link} 
              target="_blank"
              class="flex items-center rounded-[12px] justify-center py-3 bg-white border-2 border-black hover:bg-gray-50 transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1"
            >
              KNOW YOUR MEME
            </a>
            <button 
              onclick={pickRandom}
              class="py-3 bg-pink-500 rounded-[12px] text-white border-2 border-black hover:bg-pink-600 transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 font-bold italic"
            >
              NEXT MEME →
            </button>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="text-2xl">Something went wrong. NO MEMES FOUND :(</div>
  {/if}
</main>

<Footer />
