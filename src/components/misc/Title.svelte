<script>
  export let text = 'The Selfish Gene';
  export let strokeColor = '#768C3A';
</script>

<h2
  class="font-georgia"
  style:-webkit-text-stroke-color={strokeColor}
>
  {#each text.toUpperCase().split(' ') as word}
    <span class="word"><span class="initial">{word[0]}</span>{word.slice(1)}</span>{' '}
  {/each}
</h2>

<style>
  h2 {
    font-size: calc(var(--u) * 3.3);
    line-height: 1.15;
    font-weight: 700;
    color: #768c3a5a;
    -webkit-text-stroke-width: 1.5px;
  }
  .word {
    display: inline-block;
    white-space: nowrap;
  }
  .initial {
    font-size: 1.45em;
  }
  @media (orientation: portrait) {
    h2 {
      font-size: calc(var(--u) * 3.2);
      -webkit-text-stroke-width: 1px;
    }
  }
</style>
