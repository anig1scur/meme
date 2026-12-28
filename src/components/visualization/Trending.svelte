<script>
  import stats from '/public/meme_stats.json';
  import LineGraph from '../chart/LineGraph.svelte';
  import Chapter from './Chapter.svelte';
  import Pager from './Pager.svelte';

  const itemsPerPage = 9;
  const total = 63;
  const trending = stats.filter((item) => Array.isArray(item.trend)).slice(0, total);

  let page = 0;
  $: visible = trending.slice(page * itemsPerPage, (page + 1) * itemsPerPage);
</script>

<Chapter title="Google Trends of Memes Since 2004">
  <div class="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-9">
    {#each visible as data, index (data.name)}
      <LineGraph
        {data}
        {index}
      />
    {/each}
  </div>
  <Pager
    pages={Math.ceil(trending.length / itemsPerPage)}
    bind:current={page}
    color="#16a34a"
    label="Google Trends pages"
  />
</Chapter>
