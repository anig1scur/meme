<script>
  import gsap from 'gsap';
  import sticker from '$assets/imgs/characteristic/symbolic.svg';
  import guy from '$assets/story/macro-y-u-no-guy.webp';

  export let active = false;
  /** Set by the page: takes the reader to a scene. */
  export let travel = () => {};

  /*
   * 2007, as a forum thread. Somebody asks for a trailer, somebody posts a
   * link, and the pointer goes and clicks it. What it opens is the next scene,
   * so nobody has to explain the joke.
   */
  let board;
  let link;
  let cursor;
  let pressed = false;
  let over = false;

  export function build({portrait, width, height}) {
    gsap.set(board, {clearProps: 'transform'});
    const box = link.getBoundingClientRect();
    const frame = board.getBoundingClientRect();
    const x = box.left - frame.left + Math.min(box.width * 0.55, width * 0.6);
    const y = box.top - frame.top + box.height * 0.5;
    const zoom = portrait ? 1.45 : 2.1;
    const goal = [width * (portrait ? 0.56 : 0.5), height * 0.5];

    const tl = gsap.timeline({defaults: {ease: 'none'}});
    tl.fromTo(
      board,
      {scale: 1, x: 0, y: 0, transformOrigin: '0 0'},
      {scale: zoom, x: goal[0] - x * zoom, y: goal[1] - y * zoom, duration: 0.8, ease: 'power1.inOut'},
      0.35,
    );
    tl.fromTo(
      cursor,
      {x: width * 0.92, y: height * 0.94},
      {x: goal[0], y: goal[1], duration: 0.8, ease: 'power2.inOut'},
      0.35,
    );
    const hand = {at: 0};
    tl.to(hand, {at: 1, duration: 0.3, onUpdate: () => ((over = hand.at > 0.05), (pressed = hand.at > 0.6))}, 1.1);
    tl.to(cursor, {scale: 0.82, duration: 0.05, yoyo: true, repeat: 1}, 1.26);
    tl.to({}, {duration: 0.12});
    return tl;
  }

  function open(event) {
    event.preventDefault();
    travel('video-scene', {play: true});
  }
</script>

<div
  class="page"
  class:active
>
  <div
    class="board"
    bind:this={board}
  >
    <div class="top">
      <b>FREE ROAM FORUMS</b>
      <span>FAQ :: Search :: Memberlist :: Log in</span>
    </div>
    <p class="crumbs">Free Roam Forums Forum Index -&gt; Off-Topic</p>
    <h2>GTA IV trailer??? site is down</h2>

    <table>
      <thead>
        <tr><th>Author</th><th>Message</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <b>niko_b</b>
            <small>Rookie</small>
            <small class="extra">Joined: 02 Mar 2007<br />Posts: 11</small>
          </td>
          <td>
            <p class="posted">Posted: Tue May 15, 2007 7:02 pm &nbsp; Post subject: GTA IV trailer??? site is down</p>
            <p>anyone got a mirror?? been pressing F5 for an hour</p>
          </td>
        </tr>
        <tr class="alt">
          <td>
            <b>duckroll4ever</b>
            <small>Regular</small>
            <img
              src={sticker}
              alt="Symbolic"
            />
            <small class="extra">Joined: 19 Sep 2005<br />Posts: 2,871</small>
          </td>
          <td>
            <p class="posted">Posted: Tue May 15, 2007 7:09 pm &nbsp; Post subject: MIRROR</p>
            <p>got it. full quality, be quick before they pull it</p>
            <p class="line">
              <a
                bind:this={link}
                class:over
                class:pressed
                href="#video-scene"
                onclick={open}>GTA4_trailer_1_HQ_(real).mov</a
              >
            </p>
          </td>
        </tr>
        <tr>
          <td>
            <b>y_u_no_guy</b>
            <small>Moderator</small>
            <img
              class="avatar"
              src={guy}
              alt=""
            />
            <small class="extra">Joined: 08 Jan 2004<br />Posts: 9,406</small>
          </td>
          <td>
            <p class="posted">Posted: Tue May 15, 2007 7:10 pm &nbsp; Post subject: Re: MIRROR</p>
            <p>oh you absolute</p>
            <p class="signature">
              _________________<br />i never click links from people with more than 2,000 posts
            </p>
          </td>
        </tr>
      </tbody>
    </table>
    <p class="crumbs">Page 1 of 312 &nbsp; Goto page 1, 2, 3 ... 310, 311, 312 &nbsp; Next</p>
  </div>

  <div
    class="cursor"
    bind:this={cursor}
    aria-hidden="true"
  >
    {#if over}
      <svg
        viewBox="0 0 24 24"
        style="translate:-9px -2px"
        ><path
          d="M8 1.5h3v8h1v-3h3v3h1v-2h3v3h1v-1h3v7l-2 3v3H10v-3l-6-7v-2h2l2 2z"
          fill="#fff"
          stroke="#000"
          stroke-width="1.3"
        /></svg
      >
    {:else}
      <svg viewBox="0 0 24 24"
        ><path
          d="M2 1v18l4.5-4.2L9.4 22l3.4-1.4-3-7H16z"
          fill="#fff"
          stroke="#000"
          stroke-width="1.3"
        /></svg
      >
    {/if}
  </div>
</div>

<style>
  .page {
    position: absolute;
    inset: 0;
    overflow: hidden;
    overflow: clip;
    background: #e5e5e5;
    color: #000;
    font-family: Verdana, Arial, Helvetica, sans-serif;
    font-size: clamp(0.75rem, calc(var(--u) * 0.95), 1.125rem);
    line-height: 1.45;
  }
  .board {
    min-height: var(--screen);
    padding: calc(var(--header) + 0.75rem) 4vw 2rem;
    background: #fff;
    border: solid #98aab1;
    border-width: 0 1px;
    margin-inline: 1.5vw;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    padding-bottom: 1em;
  }
  .top b {
    font: italic 700 2.1em/1 'Trebuchet MS', Verdana, sans-serif;
    letter-spacing: -0.04em;
    color: #006699;
  }
  .top span,
  .crumbs {
    color: #006699;
  }
  h2 {
    margin: 0.35em 0 0.5em;
    font: 700 1.6em/1.2 'Trebuchet MS', Verdana, sans-serif;
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 1px;
    border: 2px solid #006699;
    margin-bottom: 0.75em;
  }
  th {
    padding: 0.45em;
    background: linear-gradient(#0e8abd, #00547c);
    color: #ffa34f;
    font-weight: 700;
  }
  th:first-child {
    width: 12.5em;
  }
  td {
    padding: 0.7em;
    vertical-align: top;
    background: #efefef;
  }
  .alt td {
    background: #dee3e7;
  }
  td > b,
  small {
    display: block;
  }
  small {
    font-size: 0.86em;
  }
  td img {
    width: 7em;
    margin-block: 0.5em;
  }
  .avatar {
    aspect-ratio: 1;
    object-fit: cover;
  }
  .extra {
    margin-top: 0.5em;
  }
  .posted {
    margin-bottom: 0.7em;
    padding-bottom: 0.4em;
    border-bottom: 1px solid #b8c4cb;
    font-size: 0.86em;
  }
  .line {
    margin-top: 0.8em;
  }
  .line a {
    font-size: 1.15em;
    color: #0000ee;
    text-decoration: underline;
    overflow-wrap: anywhere;
  }
  .line a.over,
  .line a:hover {
    color: #dd6900;
  }
  .line a.pressed {
    color: #e00000;
    outline: 1px dotted #000;
  }
  .signature {
    margin-top: 1em;
    color: #555;
    font-size: 0.9em;
  }
  .cursor {
    position: absolute;
    top: 0;
    left: 0;
    width: 2.25rem;
    pointer-events: none;
  }
  .cursor svg {
    display: block;
    width: 100%;
  }

  @media (orientation: portrait) {
    .page {
      font-size: clamp(0.75rem, calc(var(--u) * 1.25), 1.25rem);
    }
    .board {
      margin: 0;
      padding-inline: 0.625rem;
      border: 0;
    }
    th:first-child {
      width: 8.6em;
    }
    td img {
      width: 5.6em;
    }
  }
</style>
