<script>
  import {LayerCake, Svg} from 'layercake';
  import Radar from '../chart/Radar.svelte';
  import AxisRadial from '../chart/AxisRadial.svelte';
  import Chapter from './Chapter.svelte';
  import Pager from './Pager.svelte';
  import raw from '/public/meme_stats.json';

  const xKey = ['humour', 'sarcasm', 'offensive', 'motivation', 'overall'];
  const itemsPerPage = 6;
  const totalPages = 7;
  let page = 0;

  const data = raw.slice(0, itemsPerPage * totalPages).map((d) => {
    const [humour, sarcasm, offensive, motivation] = d.emotion;
    const overall = (humour + motivation - sarcasm - offensive + 10) / 4;

    return {...d, humour, sarcasm, offensive, motivation, overall};
  });

  // The labels sit outside the circle, so its size is what they leave over.
  let cell = 0;
  $: radius = Math.min(82, Math.max(34, (cell / 2 - 46) / 1.12));
</script>

<Chapter title="Emotion Radar of Memes">
  <div class="grid grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-8 sm:gap-x-8 sm:gap-y-12">
    {#each data.slice(page * itemsPerPage, (page + 1) * itemsPerPage) as item, i (item.name)}
      <div class="min-w-0">
        <div
          bind:clientWidth={cell}
          style:height="{radius * 2 + 56}px"
        >
          {#key radius}
            <LayerCake
              x={xKey}
              xDomain={[0, 5]}
              xRange={() => [0, radius]}
              data={[item]}
            >
              <Svg>
                <AxisRadial labelPlacementFactor={1.17} />
                <Radar r={radius > 60 ? 4.5 : 3} />
              </Svg>
            </LayerCake>
          {/key}
        </div>
        <a
          target="_blank"
          rel="noreferrer noopener"
          href={item.link}
          title={item.name}
          class="block mt-1 text-gray-700 text-sm text-center truncate"
        >
          {item.name}
        </a>
      </div>
    {/each}
  </div>
  <Pager
    pages={totalPages}
    bind:current={page}
    color="#ff00cc"
    label="Emotion radar pages"
  />
</Chapter>
