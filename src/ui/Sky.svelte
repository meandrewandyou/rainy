<script lang="ts">
  import { onMount } from 'svelte';
  import type { Weather } from '@/shared/messages';
  import { rainOnGlass } from './drops.svelte';

  let { weather = 'clear' }: { weather?: Weather | 'off' } = $props();

  // the weather follows the page: sun when it's clear, overcast when Rainy is off, a storm for pay walls
  const stormy = $derived(weather === 'paywall' || weather === 'unsure');
  const sunGone = $derived(weather === 'off' || weather === 'paywall');
  const sunDim = $derived(weather === 'hidden' || weather === 'unsure' || weather === 'working');

  const drops = rainOnGlass();
  const elements: Record<number, HTMLElement | undefined> = {};
  onMount(() => drops.start((id) => elements[id]));
</script>

<div class="sky fixed inset-0 -z-1 overflow-hidden" aria-hidden="true">
  <div
    class={[
      'sun absolute -top-32.5 -right-27.5 size-95 transition-[opacity,translate] duration-1000 ease-out',
      sunGone && 'translate-x-15 -translate-y-15 opacity-0',
      sunDim && 'opacity-55',
    ]}
  ></div>
  <div class="cloud top-23 -left-17.5 h-27.5 w-75 motion-safe:animate-drift"></div>
  <div class="cloud top-44 -right-37.5 h-32.5 w-95 opacity-80 motion-safe:animate-drift motion-safe:[animation-direction:alternate-reverse] motion-safe:[animation-duration:64s]"></div>
  <div class="cloud -bottom-10 -left-10 h-42.5 w-115"></div>
  <div class={['absolute inset-0 bg-[linear-gradient(rgb(128_146_164/0.62),rgb(196_208_219/0.4))] transition-opacity duration-800', weather !== 'off' && 'opacity-0']}></div>
  <div class={['absolute inset-0 bg-[linear-gradient(rgb(58_82_130/0.42),rgb(160_170_205/0.18))] transition-opacity duration-800', !stormy && 'opacity-0']}></div>
  {#each drops.all as { id, left, top, size, stretch, fresh } (id)}
    <i
      bind:this={elements[id]}
      class={['drop', fresh && 'motion-safe:animate-condense']}
      style="left:{left}%; top:{top}%; width:{size}px; height:{size * stretch}px"
    ></i>
  {/each}
</div>
