<script>
  import {line, scaleTime, scaleLinear, timeFormat, curveBasis} from 'd3';
  import {onMount} from 'svelte';

  export let data;
  export let index = 0;

  const height = 124;
  const pad = {top: 8, right: 16, bottom: 22, left: 24};

  const formatDate = timeFormat('%b, %Y');
  // One value for every month since January 2004.
  const months = data.trend.map((_, i) => new Date(2004, i, 1));

  let width = 0;
  $: xScale = scaleTime()
    .domain([months[0], months[months.length - 1]])
    .range([pad.left, Math.max(pad.left, width - pad.right)]);
  const yScale = scaleLinear()
    .domain([0, Math.max(...data.trend) || 1])
    .range([height - pad.bottom, pad.top]);

  $: path = line()
    .x((_, i) => xScale(months[i]))
    .y((d) => yScale(d))
    .curve(curveBasis)(data.trend);

  $: years = (width < 220 ? [2005, 2015, 2025] : [2005, 2010, 2015, 2020, 2025])
    .map((year) => new Date(year, 0, 1))
    .filter((date) => date <= months[months.length - 1]);
  const levels = yScale.ticks(3);

  let tooltip = null;
  function showTooltip(event) {
    const mouseX = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const date = xScale.invert(mouseX);
    const i = Math.round((date.getFullYear() - 2004) * 12 + date.getMonth());
    if (i < 0 || i >= data.trend.length) return (tooltip = null);
    tooltip = {x: xScale(months[i]), y: yScale(data.trend[i]), value: data.trend[i], date: formatDate(months[i])};
  }

  const colors = [
    'stroke-teal-500',
    'stroke-blue-600',
    'stroke-green-600',
    'stroke-yellow-500',
    'stroke-slate-500',
    'stroke-blue-400',
    'stroke-indigo-400',
    'stroke-pink-400',
    'stroke-orange-600',
  ];

  // Wait for the chart to be on screen before drawing the line.
  let root;
  let drawn = false;
  onMount(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        drawn = true;
        observer.disconnect();
      },
      {threshold: 0.2},
    );
    observer.observe(root);
    return () => observer.disconnect();
  });
</script>

<div
  class="graph"
  bind:this={root}
>
  <a
    target="_blank"
    rel="noreferrer noopener"
    href={`https://trends.google.com/trends/explore?date=all&q=${encodeURIComponent(data.name)}`}
    title={data.name}
    class="block text-sm text-gray-700 mb-1.5 text-center truncate"
  >
    {data.name}
  </a>
  <div
    class="relative"
    bind:clientWidth={width}
    style:height="{height}px"
  >
    {#if width}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <svg
        {width}
        {height}
        onpointermove={showTooltip}
        onpointerdown={showTooltip}
        onpointerleave={() => (tooltip = null)}
      >
        {#each levels as level}
          <line
            class="gridline"
            x1={pad.left}
            x2={width - pad.right}
            y1={yScale(level)}
            y2={yScale(level)}
          />
          <text
            x={pad.left - 5}
            y={yScale(level)}
            dy="0.35em"
            text-anchor="end">{level}</text
          >
        {/each}
        {#each years as year}
          <line
            class="gridline"
            x1={xScale(year)}
            x2={xScale(year)}
            y1={pad.top}
            y2={height - pad.bottom}
          />
          <text
            x={xScale(year)}
            y={height - 5}
            text-anchor="middle">{year.getFullYear()}</text
          >
        {/each}
        <path
          d={path}
          class={colors[index % colors.length]}
          class:drawn
          pathLength="1"
          style:transition-delay="{(index % 9) * 80}ms"
          stroke-width="1.5"
          fill="none"
          stroke-linecap="round"
        />
        {#if tooltip}
          <circle
            cx={tooltip.x}
            cy={tooltip.y}
            r="3.5"
            class="fill-gray-800"
          />
        {/if}
      </svg>
      {#if tooltip}
        <div
          class="tooltip"
          style="left:{Math.min(Math.max(tooltip.x, 44), width - 44)}px;top:{tooltip.y}px"
        >
          <p class="text-gray-600">{tooltip.date}</p>
          <p class="font-semibold text-blue-700">{tooltip.value}</p>
        </div>
      {/if}
    {/if}
  </div>
</div>

<style>
  .graph {
    min-width: 0;
  }
  svg {
    display: block;
    /* Sideways strokes read the chart, up and down still scrolls. */
    touch-action: pan-y;
  }
  text {
    font-size: 11px;
    fill: #71717a;
  }
  path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset 1.2s linear;
  }
  path.drawn {
    stroke-dashoffset: 0;
  }
  .tooltip {
    position: absolute;
    z-index: 10;
    width: 5.25rem;
    padding: 0.375rem 0.5rem;
    transform: translate(-50%, calc(-100% - 0.5rem));
    border: 1px solid #e5e7eb;
    border-radius: 0.5rem;
    background: #fff;
    box-shadow: 0 6px 14px -4px rgb(0 0 0 / 0.2);
    font-size: 0.75rem;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    path {
      transition: none;
    }
  }
</style>
