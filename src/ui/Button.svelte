<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { main = false, small = false, children, ...rest }: HTMLButtonAttributes & { main?: boolean; small?: boolean } = $props();
</script>

<button
  class={[
    'rim inline-flex cursor-pointer items-center justify-center rounded-[20px] font-semibold',
    small ? 'min-h-8 px-3.5 text-[13px]' : 'min-h-10 px-4.5',
    main
      ? 'bg-accent text-on-accent hover:bg-[color-mix(in_srgb,var(--accent)_86%,var(--ink))]'
      : 'bg-glass-strong hover:bg-[color-mix(in_srgb,var(--glass-strong)_70%,var(--rim))]',
  ]}
  {...rest}
>
  {@render children?.()}
</button>
