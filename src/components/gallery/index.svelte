<script lang="ts">
  import CursorFollower from '../CursorFollower.svelte';
  import {onMount} from 'svelte';
  import sizes from '../../assets/meme_sizes.json';

  const base = import.meta.env.BASE_URL;
  const hasMouse = window.matchMedia('(pointer: fine)').matches;

  let memeData = [];
  let commonWords = [
    'to',
    'get',
    'it',
    'a',
    'is',
    'the',
    'and',
    'of',
    'in',
    'for',
    'that',
    'this',
    'on',
    'with',
    'by',
    'at',
    'from',
    'be',
    'as',
    'an',
    'are',
    'was',
    'were',
    'been',
    'have',
    'has',
    'had',
    'do',
    'does',
    'did',
    'can',
    'could',
    'will',
    'would',
    'should',
    'may',
    'might',
    'must',
    'shall',
    'their',
    'they',
    'he',
    'she',
    'his',
    'her',
    'them',
    'its',
    'our',
    'your',
    'but',
    'or',
    'one',
    'if',
    'not',
    'am',
  ];

  const commonWordsSet = new Set(commonWords);

  const colors = [
    'text-pink-500',
    'text-blue-500',
    'text-yellow-500',
    'text-green-500',
    'text-red-500',
    'text-purple-500',
    'text-cyan-500',
    'text-orange-500',
  ];

  function randomItalic() {
    return Math.random() < 0.4 ? 'italic' : '';
  }

  function randomBold() {
    return Math.random() < 0.4 ? 'font-semibold' : '';
  }

  function randomColor() {
    return Math.random() < 0.5 ? colors[Math.floor(Math.random() * colors.length)] : '';
  }

  function randomFontSize(baseSize = 16) {
    return baseSize + Math.floor(Math.random() * 4);
  }

  function highlightRandomWords(text: string) {
    const words = text.split(' ');
    return words
      .map((word) => {
        const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
        if (commonWordsSet.has(cleanWord) || Math.random() >= 0.4) {
          return word;
        }
        return `<span class="${randomColor()} ${randomItalic()}">${word}</span>`;
      })
      .join(' ');
  }

  function randomChar() {
    const arrows = ['☟', 'ツ', '︶︶︶︶', '©', '𓆩⟡𓆪', '✮', '☃', '✹', '‰', '❑', '◪', '🦋⃤♡⃤'];
    return Math.random() < 0.6 ? arrows[Math.floor(Math.random() * arrows.length)] : '';
  }

  function randomRotation() {
    return `rotate(${Math.floor(Math.random() * 20)}deg)`;
  }

  function randomGraffiti() {
    const graffitiTypes = [
      `<svg width="40" height="40" style="transform:${randomRotation()}" class="absolute left-[50%] -z-10"><circle cx="20" cy="20" r="10" stroke="#222" stroke-width="2" fill="none"/></svg>`,
      `<svg width="50" height="50" style="transform:${randomRotation()}" class="absolute left-[50%] -z-10"><polygon points="25,5 35,40 5,15 45,15 15,40" stroke="#333" stroke-width="2" fill="none"/></svg>`,
      `<svg width="100" height="40" style="transform:${randomRotation()}" class="absolute left-[50%] -z-10"><path d="M10,30 Q50,-10 90,30" stroke="#444" stroke-width="2" fill="none"/></svg>`,
      `<svg width="40" height="40" style="transform:${randomRotation()}" class="absolute left-[50%] -z-10"><rect x="10" y="10" width="20" height="20" stroke="#555" stroke-width="2" fill="none"/></svg>`,
      `<svg width="40" height="40" style="transform:${randomRotation()}" class="absolute left-[50%] -z-10"><ellipse cx="20" cy="20" rx="15" ry="10" stroke="#666" stroke-width="2" fill="none"/></svg>`,
    ];
    return Math.random() < 0.5 ? graffitiTypes[Math.floor(Math.random() * graffitiTypes.length)] : '';
  }

  let customizedMeme = {};

  function getCustomizedMeme(meme) {
    const id = meme.image || meme.name;
    if (!customizedMeme[id]) {
      customizedMeme[id] = {
        highlightedAbout: meme.about ? highlightRandomWords(meme.about) : '',
        randomGraffiti: randomGraffiti(),
        randomChar: randomChar(),
        fontSize: randomFontSize(18),
        nameColor: randomColor(),
        nameItalic: randomItalic(),
        nameBold: randomBold(),
      };
    }
    return customizedMeme[id];
  }

  const pageSize = 30;
  let columnCount = 2;
  let width = 0;
  let shown = 0;
  let sentinel;

  const columnsFor = (w) => (w >= 1280 ? 5 : w >= 1024 ? 4 : w >= 640 ? 3 : 2);
  $: columnCount = columnsFor(width);

  /*
   * Every card goes to the column that is shortest so far. Heights are worked
   * out from the picture's size and the length of the text, so cards never
   * change place once they are there, whatever order the pictures load in.
   */
  function estimate(meme, columnWidth) {
    const [w, h] = sizes[meme.image] ?? [16, 9];
    const lines = ((meme.about?.length ?? 0) * 7.6) / columnWidth;
    return (columnWidth * h) / w + lines * 23 + 210;
  }

  $: columns = arrange(memeData.slice(0, shown), columnCount, width);

  function arrange(memes, count, w) {
    const result = Array.from({length: count}, () => ({height: 0, memes: []}));
    for (const meme of memes) {
      const shortest = result.reduce((a, b) => (b.height < a.height ? b : a));
      shortest.memes.push(meme);
      shortest.height += estimate(meme, w / count - 20);
    }
    return result;
  }

  onMount(() => {
    // Well ahead of the reader, so a fast flick does not run out of page.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) more();
      },
      {rootMargin: '3000px 0px'},
    );
    const more = () => {
      if (shown >= memeData.length) return;
      shown += pageSize;
      // Observe again: it only reports changes, and one page may not be enough.
      observer.unobserve(sentinel);
      requestAnimationFrame(() => sentinel && observer.observe(sentinel));
    };

    fetch(`${base}meme_details.json`)
      .then((response) => response.json())
      .then((memes) => {
        memeData = memes;
        shown = pageSize;
        observer.observe(sentinel);
      });

    return () => observer.disconnect();
  });
</script>

{#if hasMouse}
  <CursorFollower />
{/if}

<div
  class="wall font-routedgothic"
  bind:clientWidth={width}
  style:--columns={columnCount}
>
  {#each columns as column}
    <div class="min-w-0">
      {#each column.memes as meme}
        {@const customize = getCustomizedMeme(meme)}
        <article>
          <img
            loading="lazy"
            decoding="async"
            src={`${base}top/images/${meme.image}`}
            alt={meme.name}
            width={sizes[meme.image]?.[0]}
            height={sizes[meme.image]?.[1]}
          />
          <h2
            class="font-semibold text-gray-800"
            style:font-size="{customize.fontSize / 16}rem"
          >
            <span class={customize.nameColor + ' ' + customize.nameItalic + ' ' + customize.nameBold}>{meme.name}</span>
            <span
              class="whitespace-nowrap"
              aria-hidden="true">{customize.randomChar}</span
            >
          </h2>
          {#if meme.about}
            <p class="about">
              {@html customize.highlightedAbout}
              {@html customize.randomGraffiti}
            </p>
          {/if}
          <p class="mt-3 text-sm text-gray-500">{meme.year} &nbsp;|&nbsp; {meme.origin}</p>
          <p class="mt-1.5 text-sm font-semibold">{meme.type}</p>
          <p class="links">
            <a
              href={meme.imgflip}
              target="_blank"
              rel="noreferrer noopener">Imgflip</a
            >
            <a
              href={meme.link}
              target="_blank"
              rel="noreferrer noopener">Know your meme</a
            >
          </p>
        </article>
      {/each}
    </div>
  {/each}
</div>
<div bind:this={sentinel}></div>

<style>
  .wall {
    min-height: 100vh;
    overflow-x: hidden;
    overflow-x: clip;
    padding: calc(var(--header) + 1.25rem) clamp(0.75rem, 1.8vw, 1.75rem) 2rem;
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: clamp(0.875rem, 1.5vw, 1.5rem);
  }
  article {
    position: relative;
    padding-bottom: 2.25rem;
    overflow-wrap: anywhere;
  }
  img {
    width: 100%;
    height: auto;
    margin-bottom: 0.625rem;
    background: #ece9e1;
  }
  h2 {
    line-height: 1.3;
  }
  .about {
    position: relative;
    z-index: 0;
    margin-top: 0.5rem;
    line-height: 1.55;
    color: #4b5563;
    overflow-wrap: break-word;
  }
  .links {
    margin-top: 0.5rem;
    display: flex;
    flex-wrap: wrap;
    column-gap: 1rem;
  }
  .links a {
    padding-block: 0.25rem;
    color: #db2777;
  }
  @media (max-width: 639px) {
    article {
      font-size: 0.875rem;
      padding-bottom: 1.75rem;
    }
    h2 {
      font-size: 1.0625rem !important;
    }
    .about {
      line-height: 1.5;
    }
  }
</style>
