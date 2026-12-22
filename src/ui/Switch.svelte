<script lang="ts">
  let { checked, label, onchange }: { checked: boolean; label: string; onchange: (on: boolean) => void } = $props();
</script>

<input type="checkbox" role="switch" aria-label={label} {checked} onchange={(event) => onchange(event.currentTarget.checked)} />

<style>
  input {
    appearance: none; flex: none; position: relative; width: 51px; height: 31px; margin: 0; border-radius: 16px;
    background: var(--track); cursor: pointer; transition: background 0.25s;
  }
  input::before {
    content: ''; position: absolute; inset: 2px auto 2px 2px; width: 27px; border-radius: 50%;
    background: radial-gradient(circle at 35% 28%, #fff 30%, #e3f1fc); box-shadow: 0 2px 5px rgb(5 40 75 / 0.3);
    transition: transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  input:checked { background: var(--accent); }
  input:checked::before { transform: translateX(20px); }
  @media (prefers-reduced-motion: reduce) { input, input::before { transition: none; } }
</style>
