<script lang="ts">
  import type { Weather } from '@/shared/messages';

  let { weather = 'clear' }: { weather?: Weather | 'off' } = $props();

  // left %, top %, size in px, and how far from round each drop is
  const drops: [number, number, number, number][] = [
    [6, 9, 15, 1.12], [13, 19, 7, 1], [27, 6, 9, 1.05], [41, 17, 5, 1], [52, 8, 12, 1.15], [91, 25, 17, 1.2],
    [79, 47, 6, 1], [94, 58, 8, 1.1], [4, 55, 10, 1.1], [70, 5, 6, 1], [80, 18, 5, 1], [66, 45, 6, 1.05],
    [97, 9, 9, 1.1], [3, 80, 6, 1], [96, 86, 11, 1.12], [46, 95, 7, 1], [18, 96, 9, 1.1],
  ];
</script>

<div class="sky {weather}" aria-hidden="true">
  <div class="sun"></div>
  <div class="cloud one"></div>
  <div class="cloud two"></div>
  <div class="cloud three"></div>
  <div class="overcast"></div>
  {#each drops as [left, top, size, stretch]}
    <i style="left:{left}%; top:{top}%; width:{size}px; height:{size * stretch}px"></i>
  {/each}
  <i class="runner"></i>
</div>

<style>
  .sky {
    position: fixed; inset: 0; z-index: -1; overflow: hidden;
    background: linear-gradient(178deg, var(--zenith), var(--mid) 46%, var(--horizon));
  }
  .sun {
    position: absolute; top: -130px; right: -110px; width: 380px; height: 380px;
    background: radial-gradient(circle, var(--sun) 6%, var(--glow) 34%, transparent 68%);
    transition: opacity 0.8s, transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .cloud {
    position: absolute; border-radius: 50%; filter: blur(22px);
    background: radial-gradient(closest-side, var(--cloud), transparent);
  }
  .one { width: 300px; height: 110px; left: -70px; top: 92px; }
  .two { width: 380px; height: 130px; right: -150px; top: 176px; opacity: 0.8; }
  .three { width: 460px; height: 170px; left: -40px; bottom: -40px; }

  /* the weather follows the page: sun when it's clear, overcast when Rainy is off, a storm for pay walls */
  .overcast { position: absolute; inset: 0; opacity: 0; transition: opacity 0.8s; }
  .off .overcast { opacity: 1; background: linear-gradient(rgb(128 146 164 / 0.62), rgb(196 208 219 / 0.4)); }
  .paywall .overcast, .unsure .overcast { opacity: 1; background: linear-gradient(rgb(58 82 130 / 0.42), rgb(160 170 205 / 0.18)); }
  .off .sun, .paywall .sun { opacity: 0; transform: translate(60px, -60px); }
  .hidden .sun, .unsure .sun, .working .sun { opacity: 0.55; }

  i {
    position: absolute; border-radius: 48% 48% 52% 52% / 44% 44% 56% 56%;
    background: radial-gradient(circle at 34% 24%, rgb(255 255 255 / 0.95) 0 9%, transparent 22%),
      linear-gradient(160deg, rgb(13 70 125 / 0.2), rgb(255 255 255 / 0.4) 78%);
    box-shadow: inset 0 -1px 1.5px rgb(255 255 255 / 0.75), inset 0 1px 1.5px rgb(10 58 106 / 0.22),
      0 1.5px 2.5px rgb(10 58 106 / 0.2);
  }
  .runner { display: none; }

  @media (prefers-reduced-motion: no-preference) {
    .one { animation: drift 46s ease-in-out infinite alternate; }
    .two { animation: drift 64s ease-in-out infinite alternate-reverse; }
    .runner { display: block; left: 73%; top: -4%; width: 9px; height: 13px; animation: run 13s 2s cubic-bezier(0.6, 0, 0.6, 1) infinite; }
    @keyframes drift { to { transform: translateX(70px); } }
    @keyframes run {
      0% { top: -4%; }
      18% { top: 14%; }
      34% { top: 15%; }
      60% { top: 58%; }
      72% { top: 60%; }
      100% { top: 104%; }
    }
  }
</style>
