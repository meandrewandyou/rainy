<script lang="ts">
  let { checked, label, onchange }: { checked: boolean; label: string; onchange: (on: boolean) => void } = $props();
</script>

<input
  class="relative h-7.75 w-12.75 flex-none cursor-pointer appearance-none rounded-2xl bg-track transition-colors duration-250
    before:absolute before:inset-y-0.5 before:left-0.5 before:w-6.75 before:rounded-full
    before:bg-[radial-gradient(circle_at_35%_28%,#fff_30%,#e3f1fc)] before:shadow-[0_2px_5px_rgb(5_40_75/0.3)]
    before:transition-transform before:duration-250 before:ease-[cubic-bezier(0.2,0.9,0.3,1.2)]
    checked:bg-accent checked:before:translate-x-5 motion-reduce:transition-none motion-reduce:before:transition-none"
  type="checkbox"
  role="switch"
  aria-label={label}
  {checked}
  onchange={(event) => onchange(event.currentTarget.checked)}
/>
