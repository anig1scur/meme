<script>
  import {TOP, BOTTOM, INK, COLORS} from './capsule.js';

  export let color = 0;
  export let src = '';

  let lid;
  let cup;
  let photo;
  export const parts = () => ({lid, cup, photo});

  const id = `capsule-${Math.random().toString(36).slice(2, 8)}`;
  $: ({light, body, shade} = COLORS[color]);
</script>

<svg
  viewBox="-106 -106 212 212"
  aria-hidden="true"
>
  <defs>
    <radialGradient
      id="{id}-plastic"
      gradientUnits="userSpaceOnUse"
      cx="0"
      cy="10"
      r="105"
      fx="-30"
      fy="30"
    >
      <stop
        offset="0"
        stop-color={light}
      />
      <stop
        offset=".45"
        stop-color={body}
      />
      <stop
        offset="1"
        stop-color={shade}
      />
    </radialGradient>
    <clipPath id="{id}-round"><circle r="97" /></clipPath>
  </defs>

  <ellipse
    bind:this={photo}
    cx="0"
    cy="6"
    rx="100"
    ry="26"
    fill={shade}
    opacity="0"
  />
  <g clip-path="url(#{id}-round)">
    <g transform="rotate(-8)">
      <rect
        x="-60"
        y="-72"
        width="120"
        height="122"
        fill="#fff"
      />
      {#if src}
        <image
          href={src}
          x="-53"
          y="-65"
          width="106"
          height="106"
          preserveAspectRatio="xMidYMid slice"
        />
      {/if}
    </g>
  </g>
  <g bind:this={cup}>
    <path
      d={BOTTOM}
      fill="url(#{id}-plastic)"
      stroke={INK}
      stroke-width="7"
    />
  </g>
  <g bind:this={lid}>
    <path
      d={TOP}
      fill="#fff"
      fill-opacity=".3"
      stroke={INK}
      stroke-width="7"
    />
    <path
      d="M-71 -21A74 74 0 0 1 -32 -67M-10 -73A74 74 0 0 1 -5 -73.8"
      fill="none"
      stroke="#fff"
      stroke-width="13"
      stroke-linecap="round"
    />
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
</style>
