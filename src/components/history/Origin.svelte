<script>
  import gsap from 'gsap';
  import Gene from '../../assets/imgs/the_selfish_gene.jpg';
  import Line from '../misc/Line.svelte';
  import Book from '../misc/Book.svelte';
  import Title from '../misc/Title.svelte';
  import MemeToDNA from '../animation/MemeToDNA.svelte';

  export let active = false;

  let morph;
  let dna;
  let page;
  let book;
  let tilt;
  let title;
  let quote;
  let desc;

  export function build({height}) {
    const tl = gsap.timeline({defaults: {ease: 'none'}});
    const over = Math.max(0, page.scrollHeight - height);

    // Starts from the last picture of 1976, so there is nothing to fade in.
    tl.add(morph.build(), 0);
    tl.to(dna, {y: -height * 1.1, rotate: 30, duration: 0.7, ease: 'power1.in'}, 2.1);

    tl.fromTo(book, {y: height}, {y: 0, duration: 0.65, ease: 'power1.out'}, 2.3);
    tl.fromTo(
      tilt,
      {scale: 0.7, rotateX: 3, rotateY: -25},
      {scale: 1, rotateX: 0, rotateY: 12, duration: 0.65, ease: 'power1.out'},
      2.3,
    );
    tl.fromTo(title, {opacity: 0, y: 60}, {opacity: 1, y: 0, duration: 0.3, ease: 'power1.out'}, 2.7);
    tl.fromTo(quote, {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.25, ease: 'power1.out'}, 2.85);
    tl.fromTo(desc, {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.25, ease: 'power1.out'}, 3);
    if (over) tl.fromTo(page, {y: 0}, {y: -over, duration: over / height + 0.15}, 3.45);
    tl.to({}, {duration: 0.45});
    return tl;
  }
</script>

<div
  class="gene"
  class:active
>
  <div class="opening">
    <div bind:this={dna}>
      <MemeToDNA bind:this={morph} />
    </div>
  </div>

  <div
    class="page"
    bind:this={page}
  >
    <div
      class="book-slot"
      bind:this={book}
    >
      <div
        class="tilt"
        bind:this={tilt}
      >
        <Book
          image={Gene}
          altText="Cover of The Selfish Gene by Richard Dawkins"
        />
      </div>
    </div>

    <div
      class="heading"
      bind:this={title}
    >
      <Title text="The Selfish Gene" />
    </div>

    <blockquote
      class="font-georgia"
      bind:this={quote}
    >
      <p>“The survival value of the God meme in the meme pool results from its great psychological appeal.”</p>
      <footer>- Richard Dawkins</footer>
    </blockquote>

    <div
      class="desc"
      bind:this={desc}
    >
      <div class="line"><Line /></div>
      <p>
        The meme first appeared in Richard Dawkins’ first book, “The Selfish Gene” (1976), and was an attempt to
        understand why some behaviours, from an evolutionary perspective, seemed to make no sense but, somehow or other,
        were found to be very common in human societies.
      </p>
    </div>
  </div>
</div>

<style>
  .gene {
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, #f7fff5, #d6eed0);
    color: #536720;
  }
  .opening {
    position: absolute;
    inset: 0 0 auto;
    height: var(--screen);
    display: grid;
    place-items: center;
  }

  .page {
    --book: calc(var(--u) * 17);
    position: absolute;
    inset: 0 0 auto;
    min-height: var(--screen);
    padding: calc(var(--header) + 0.75rem) 1.5rem 2.5rem;
    display: grid;
    grid-template-columns: auto minmax(0, calc(var(--u) * 46));
    grid-template-areas:
      'book title'
      'book quote'
      'book desc';
    column-gap: calc(var(--u) * 7);
    align-content: center;
    justify-content: center;
  }
  .book-slot {
    grid-area: book;
    align-self: center;
    perspective: 60rem;
  }
  .tilt {
    transform-style: preserve-3d;
  }
  .heading {
    grid-area: title;
    align-self: end;
  }
  blockquote {
    grid-area: quote;
    margin-top: calc(var(--u) * 1.6);
    font-size: clamp(1rem, calc(var(--u) * 1.4), 1.375rem);
    line-height: 1.6;
  }
  blockquote footer {
    margin-top: 0.5rem;
    text-align: right;
    font-style: italic;
    font-size: 0.9em;
  }
  .desc {
    grid-area: desc;
    position: relative;
    margin-top: calc(var(--u) * 4);
    font-size: clamp(0.9375rem, calc(var(--u) * 1.15), 1.1875rem);
    line-height: 1.6;
  }
  .desc p {
    max-width: 34em;
  }
  .line {
    position: absolute;
    right: calc(100% + 0.75rem);
    top: 0.25rem;
    width: calc(var(--u) * 5);
    transform: rotate(180deg) scaleY(-1);
  }
  .line :global(svg) {
    width: 100%;
    height: auto;
  }

  @media (orientation: portrait) {
    .page {
      --book: min(34vw, calc(var(--u) * 13.5));
      padding-inline: 1.5rem;
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas:
        'book title'
        'quote quote'
        'desc desc';
      column-gap: calc(var(--u) * 2.8);
      max-width: calc(var(--u) * 46);
      margin-inline: auto;
    }
    .heading {
      align-self: center;
    }
    blockquote {
      margin-top: calc(var(--u) * 3);
      font-size: clamp(1rem, calc(var(--u) * 1.8), 1.625rem);
    }
    .desc {
      margin-top: calc(var(--u) * 2);
      font-size: clamp(0.9375rem, calc(var(--u) * 1.55), 1.375rem);
    }
    .line {
      display: none;
    }
  }
</style>
