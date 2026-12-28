<script lang="js">
  import Footer from '../components/Footer.svelte';
  import YearAndOrigin from '../components/visualization/YearAndOrigin.svelte';
  import Trending from '../components/visualization/Trending.svelte';
  import Sentiment from '../components/visualization/Sentiment.svelte';
</script>

<div class="page font-routedgothic">
  <YearAndOrigin />
  <Trending />
  <Sentiment />
</div>
<Footer />

<style>
  .page {
    max-width: 82rem;
    margin-inline: auto;
    padding: calc(var(--header) + 3.5rem) clamp(1rem, 4vw, 3rem) 2rem;
    display: grid;
    gap: clamp(4rem, 9vw, 7rem);
  }
</style>
