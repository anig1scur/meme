<script>
  export let title;
</script>

<!-- A chart with its title: beside it, one word to a line, where there is room,
     and above it on a phone. -->
<section>
  <h2 class="font-georgia">{title}</h2>
  <div class="min-w-0"><slot /></div>
</section>

<style>
  section {
    display: grid;
    grid-template-columns: 9.5rem minmax(0, 1fr);
    align-items: start;
    gap: clamp(1.5rem, 4vw, 4rem);
  }
  h2 {
    position: sticky;
    top: calc(var(--header) + 2rem);
    font-size: 2.625rem;
    line-height: 1.42;
    font-weight: 700;
    font-style: italic;
    text-align: center;
    color: #3f3f46;
    word-spacing: 9rem;
  }
  @media (max-width: 1023px) {
    section {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem;
    }
    h2 {
      position: static;
      font-size: clamp(1.625rem, 6.4vw, 2.5rem);
      line-height: 1.2;
      text-align: left;
      word-spacing: normal;
      text-wrap: balance;
    }
  }
</style>
