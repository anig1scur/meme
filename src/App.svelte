<script lang="ts">
  import Header from './components/Header.svelte';
  import Home from './routes/Home.svelte';
  import {Router, Route} from 'svelte-routing';

  export let url: string = '';

  // svelte-routing calls `component` to get the page. Handing it the component
  // itself throws in Svelte 5, which also skips its scroll-to-top.
  const home = () => Home;
  const gallery = () => import('./routes/Gallery.svelte');
  const random = () => import('./routes/Random.svelte');
  const meme = () => import('./routes/Meme.svelte');
  const visualization = () => import('./routes/Visualization.svelte');
  const noMatch = () => import('./routes/NoMatch.svelte');
</script>

<svelte:head>
  {#if import.meta.env.PROD}
    <script
      defer
      data-domain={document.location.host}
      src="https://plausible.joincommunity.xyz/js/script.js"
    ></script>
  {/if}
</svelte:head>

<Router {url} basepath="/meme">
  <Header />
  <main class="select-none">
    <Route
      path="/"
      component={home}
    />
    <Route
      path="/gallery"
      component={gallery}
    />
    <Route
      path="/random"
      component={random}
    />
    <Route
      path="/mimimi"
      component={meme}
    />
    <Route
      path="/visualization"
      component={visualization}
    />
    <Route
      path="*"
      component={noMatch}
    />
  </main>
</Router>
