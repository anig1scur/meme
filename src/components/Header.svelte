<script>
  import {useLocation, navigate} from 'svelte-routing';

  const location = useLocation();
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const navItems = [
    {path: `${base}/`, label: 'Meme'},
    {path: `${base}/gallery`, label: 'Gallery'},
    {path: `${base}/random`, label: 'Random'},
    {path: `${base}/visualization`, label: 'Visualization'},
  ];

  const clean = (path) => path.replace(/\/+$/, '');
  $: current = clean($location.pathname);
  $: isHome = current === base;

  // The story on the home page needs the whole screen, so there the bar steps
  // aside while you scroll down and comes back as soon as you scroll up.
  let hidden = false;
  let lastY = 0;
  function onScroll() {
    const y = Math.max(0, window.scrollY);
    if (Math.abs(y - lastY) < 6) return;
    hidden = isHome && y > lastY && y > 80;
    lastY = y;
  }
  $: if (!isHome) hidden = false;

  function go(event, path) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    if (clean(path) === current) {
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    navigate(path);
  }
</script>

<svelte:window onscroll={onScroll} />

<header
  class="font-routedgothic"
  class:hidden-bar={hidden}
>
  <nav aria-label="Main">
    {#each navItems as item}
      {@const active = clean(item.path) === current}
      <a
        href={item.path}
        class:active
        aria-current={active ? 'page' : undefined}
        onclick={(event) => go(event, item.path)}
      >
        {item.label}
      </a>
    {/each}
  </nav>
</header>

<style>
  header {
    position: fixed;
    inset: 0 0 auto;
    z-index: 50;
    height: var(--header);
    /* A page can recolour the bar for as long as it is open. */
    background: var(--bar, #22c55e);
    border-block: 3px solid var(--bar-edge, #052e16);
    transition: transform 0.25s ease;
  }
  header.hidden-bar:not(:focus-within) {
    transform: translateY(-100%);
  }
  nav {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(0.125rem, 1.6vw, 1rem);
    padding-inline: 0.5rem;
  }
  a {
    display: flex;
    align-items: center;
    height: 1.875rem;
    padding: 0 clamp(0.4rem, 2vw, 0.75rem);
    border: 2px solid transparent;
    border-radius: 0.25rem;
    font-size: clamp(0.8125rem, 3.9vw, 1rem);
    line-height: 1;
    color: var(--bar-text, #052e16);
    text-decoration: none;
    transition: background-color 0.15s ease;
  }
  a:hover {
    background: rgb(255 255 255 / 0.25);
  }
  a.active {
    background: var(--bar-on, #fef08a);
    border-color: var(--bar-on, #166534);
    color: var(--bar-on-text, #854d0e);
    font-style: italic;
    animation: pop 0.3s ease-out;
  }
  a:focus-visible {
    outline: 2px solid var(--bar-text, #052e16);
    outline-offset: 2px;
  }
  @keyframes pop {
    from {
      transform: scale(0.7);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    header,
    a.active {
      transition: none;
      animation: none;
    }
  }
</style>
