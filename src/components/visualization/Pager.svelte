<script>
  export let pages;
  export let current = 0;
  export let color;
  export let label;
</script>

<nav aria-label={label}>
  {#each Array(pages) as _, i}
    <button
      style:--color={color}
      class:active={i === current}
      aria-label="Page {i + 1}"
      aria-current={i === current ? 'page' : undefined}
      onclick={() => (current = i)}
    ></button>
  {/each}
</nav>

<style>
  nav {
    display: flex;
    justify-content: center;
    margin-top: 1rem;
  }
  /* A small dot in a finger-sized button. */
  button {
    width: 2.5rem;
    height: 2.75rem;
    padding: 0;
    display: grid;
    place-items: center;
    background: none;
  }
  button::before {
    content: '';
    width: 1rem;
    height: 1rem;
    border: 2px solid var(--color);
    border-radius: 50%;
  }
  button:hover::before,
  button.active::before {
    background: color-mix(in srgb, var(--color) 50%, transparent);
  }
  button:focus-visible {
    outline: 2px solid var(--color);
    border-radius: 0.5rem;
  }
</style>
