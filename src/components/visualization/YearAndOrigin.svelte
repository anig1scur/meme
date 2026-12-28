<script>
  import {scaleLinear, scaleOrdinal, scaleSqrt} from 'd3';
  import {cubicInOut} from 'svelte/easing';
  import Card from '../Card.svelte';
  import Chapter from './Chapter.svelte';
  import raw from '/public/meme_stats.json';

  const validOrigins = [
    'Instagram',
    'Tumblr',
    'Facebook',
    'TikTok',
    '4chan',
    'Twitter',
    'YouTube',
    'Reddit',
    'Unknown',
    'Other',
  ];
  const validOriginsSet = new Set(validOrigins);
  const normalizeOrigin = (origin) => (validOriginsSet.has(origin) ? origin : 'Other');

  const BEFORE = 'Before 2000';
  const yearStep = 2.5;
  const getYearBucket = (year) => Math.floor(year / yearStep) * yearStep;

  const groupedMemeData = raw.reduce((acc, {year, origin, ...rest}) => {
    const bucket = !year || year === 'Unknown' || Number(year) < 2000 ? BEFORE : getYearBucket(year);
    const originGroup = normalizeOrigin(origin);
    const key = `${bucket}-${originGroup}`;

    if (!acc[key]) acc[key] = {key, year: bucket, origin: originGroup, count: 0, memes: []};
    acc[key].count++;
    acc[key].memes.push({year, origin, ...rest});
    return acc;
  }, {});
  // Large ones first, so a small bubble is never buried under a big one.
  const memeData = Object.values(groupedMemeData).sort((a, b) => b.count - a.count);
  const maxCount = Math.max(...memeData.map((d) => d.count));

  // Drawn at the size of the box it is in, so the labels stay readable.
  let width = 0;
  $: narrow = width < 640;
  $: height = narrow ? 540 : Math.min(640, Math.max(520, width * 0.66));
  $: margin = narrow ? {top: 24, bottom: 48, left: 64, right: 22} : {top: 36, bottom: 84, left: 88, right: 36};
  $: innerWidth = Math.max(0, width - margin.left - margin.right);
  $: innerHeight = height - margin.top - margin.bottom;

  // "Before 2000" is its own first step, one bucket left of the year 2000.
  $: yearScale = scaleLinear()
    .domain([2000 - yearStep, 2022.5])
    .range([narrow ? 14 : 24, innerWidth]);
  $: x = (year) => yearScale(year === BEFORE ? 2000 - yearStep : year);
  $: y = (origin) => (validOrigins.indexOf(origin) / (validOrigins.length - 1)) * innerHeight;
  $: rScale = scaleSqrt()
    .domain([0, maxCount])
    .range(narrow ? [3, Math.min(26, innerWidth / 11)] : [5, Math.min(48, innerWidth / 17)]);
  $: ticks = [BEFORE, 2005, 2010, 2015, 2020];

  const colorScale = scaleOrdinal()
    .domain([...validOrigins, 'Other'])
    .range(['#FF265C', '#FFE700', '#4ED7E9', '#70ED02', '#9370DB', '#FF8C00', '#808080']);

  const span = (year) => (year === BEFORE ? BEFORE : `${Math.ceil(year)} – ${Math.ceil(year + yearStep) - 1}`);

  let selected = null;
  let opener;
  $: panel = {width: Math.min(540, width), height: Math.min(540, height)};

  function open(event, d) {
    opener = event.currentTarget;
    selected = d;
  }
  function close() {
    selected = null;
    opener?.focus({preventScroll: true});
  }

  /** The bubble swells into the panel, and shrinks back into place. */
  function morph(node, {d}) {
    const r = rScale(d.count);
    const cx = margin.left + x(d.year);
    const cy = margin.top + y(d.origin);
    const goal = {left: (width - panel.width) / 2, top: (height - panel.height) / 2, ...panel};
    const color = colorScale(d.origin);
    const mix = (a, b, t) => a + (b - a) * t;
    return {
      duration: 380,
      easing: cubicInOut,
      css: (t) =>
        `left:${mix(cx - r, goal.left, t)}px;top:${mix(cy - r, goal.top, t)}px;` +
        `width:${mix(r * 2, goal.width, t)}px;height:${mix(r * 2, goal.height, t)}px;` +
        `border-radius:${mix(r, 12, t)}px;` +
        `background:color-mix(in srgb, #E4E2DC ${t * 100}%, ${color});--content:${Math.max(0, t * 2 - 1)}`,
    };
  }

  const focus = (node) => node.focus({preventScroll: true});
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && selected && close()} />

<Chapter title="The Origin and Year of Memes">
  <div
    class="chart"
    bind:clientWidth={width}
    style:height="{height}px"
  >
    {#if width}
      <svg
        {width}
        {height}
      >
        <g transform="translate({margin.left},{margin.top})">
          {#each ticks as tick}
            <line
              class="gridline"
              x1={x(tick)}
              x2={x(tick)}
              y1="0"
              y2={innerHeight}
            ></line>
            <text
              class="label"
              x={x(tick)}
              y={innerHeight + margin.bottom - 8}
              text-anchor={narrow && tick === BEFORE ? 'start' : 'middle'}
              dx={narrow && tick === BEFORE ? -12 : 0}>{narrow && tick === BEFORE ? '< 2000' : tick}</text
            >
          {/each}
          {#each validOrigins as origin}
            <line
              class="gridline"
              x1="0"
              x2={innerWidth}
              y1={y(origin)}
              y2={y(origin)}
            ></line>
            <text
              class="label"
              x={-margin.left}
              y={y(origin)}
              dy="0.35em">{origin}</text
            >
          {/each}

          {#each memeData as d (d.key)}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <circle
              class="bubble"
              cx={x(d.year)}
              cy={y(d.origin)}
              r={rScale(d.count)}
              fill={colorScale(d.origin)}
              role="button"
              tabindex="0"
              aria-label="{d.origin}, {span(d.year)}: {d.count} memes"
              onclick={(event) => open(event, d)}
              onkeydown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  open(event, d);
                }
              }}><title>{d.origin}, {span(d.year)}: {d.count}</title></circle
            >
          {/each}
        </g>
      </svg>
    {/if}

    <!-- A list of one, so the panel keeps its content while it shrinks away. -->
    {#each selected ? [selected] : [] as d (d.key)}
      <button
        class="shade"
        aria-label="Close"
        tabindex="-1"
        onclick={close}
      ></button>
      <div
        class="panel"
        role="dialog"
        aria-label="{d.origin}, {span(d.year)}"
        style="left:{(width - panel.width) / 2}px;top:{(height - panel.height) /
          2}px;width:{panel.width}px;height:{panel.height}px"
        transition:morph={{d}}
      >
        <div class="panel-head">
          <span>{span(d.year)} | {d.origin} | {d.count}</span>
          <button
            aria-label="Close"
            use:focus
            onclick={close}>✕</button
          >
        </div>
        <div class="list">
          {#each d.memes as meme}
            <Card {...meme} />
          {/each}
        </div>
      </div>
    {/each}
  </div>
</Chapter>

<style>
  .chart {
    position: relative;
  }
  .label {
    font-size: 12px;
    fill: #71717a;
  }
  .bubble {
    stroke: #000;
    stroke-width: 1.5px;
    cursor: zoom-in;
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 0.15s ease;
  }
  .bubble:hover {
    transform: scale(1.08);
  }
  .bubble:focus-visible {
    outline: none;
    stroke-width: 4px;
  }
  .shade {
    position: absolute;
    inset: 0;
    background: none;
    cursor: zoom-out;
  }
  .panel {
    position: absolute;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1.5px solid #000;
    border-radius: 12px;
    background: #e4e2dc;
  }
  .panel > * {
    opacity: var(--content, 1);
  }
  .panel-head {
    flex: none;
    padding: 0.375rem 0.375rem 0.375rem 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid #000;
    font-style: italic;
  }
  .panel-head button {
    width: 2.5rem;
    height: 2.5rem;
    background: none;
    border-radius: 50%;
  }
  .panel-head button:hover {
    background: rgb(0 0 0 / 0.1);
  }
  .list {
    flex: 1;
    min-height: 0;
    padding: 1.25rem 7.5%;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
</style>
