<script lang="ts">
  import { withoutItem, type Mode } from '@/shared/settings';
  import Sky from '@/ui/Sky.svelte';
  import { liveSettings } from '@/ui/settings.svelte';
  import '@/ui/sky.css';
  import { dependencies, version } from '../../../package.json';

  const MODES: { value: Mode; title: string; detail: string }[] = [
    { value: 'reject', title: 'Reject, then hide', detail: "Says no for you. Hides the banner when there's no way to say no." },
    { value: 'hide', title: 'Only hide', detail: 'Never clicks anything. The site gets no answer at all.' },
  ];

  const autoconsentVersion = dependencies['@duckduckgo/autoconsent'];
  const settings = liveSettings();
  const picked = $derived(Object.entries(settings.value.hiddenBySite));

  function forgetPicked(site: string) {
    const { [site]: _, ...rest } = settings.value.hiddenBySite;
    return settings.save({ hiddenBySite: rest });
  }
</script>

{#snippet siteList(sites: { site: string; note?: string }[], empty: string, action: string, onclick: (site: string) => void)}
  {#if sites.length}
    <ul class="glass">
      {#each sites as { site, note } (site)}
        <li>
          <span class="name">{site}{#if note}<small>{note}</small>{/if}</span>
          <button class="button small" aria-label="{action}: {site}" onclick={() => onclick(site)}>{action}</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">{empty}</p>
  {/if}
{/snippet}

<Sky />

{#if settings.ready}
  <main>
    <h1>Rainy</h1>

    <section>
      <h2 id="mode">When a cookie banner shows up</h2>
      <div class="modes" role="radiogroup" aria-labelledby="mode">
        {#each MODES as { value, title, detail }}
          <label class="glass">
            <input type="radio" name="mode" {value} checked={settings.value.mode === value} onchange={() => settings.save({ mode: value })} />
            <span><strong>{title}</strong>{detail}</span>
          </label>
        {/each}
      </div>
    </section>

    <section>
      <h2>Sites where Rainy is off</h2>
      {@render siteList(
        settings.value.offSites.map((site) => ({ site })),
        'None. You can turn Rainy off for a site from its popup.',
        'Turn on',
        (site) => settings.save({ offSites: withoutItem(settings.value.offSites, site) }),
      )}
    </section>

    <section>
      <h2>Things you hid yourself</h2>
      {@render siteList(
        picked.map(([site, selectors]) => ({ site, note: selectors.length === 1 ? '1 thing hidden' : `${selectors.length} things hidden` })),
        'Nothing yet. If a banner slips through, hide it from the popup.',
        'Show again',
        forgetPicked,
      )}
    </section>

    <section>
      <h2>Pay walls where you stayed</h2>
      {@render siteList(
        settings.value.stayedSites.map((site) => ({ site })),
        "None. Sites that charge for rejecting cookies get a warning, unless you've chosen to stay.",
        'Warn me again',
        (site) => settings.save({ stayedSites: withoutItem(settings.value.stayedSites, site) }),
      )}
    </section>

    <section class="about">
      <h2>About</h2>
      <p>Version {version}. Everything Rainy does happens on this device. It collects nothing and sends nothing.</p>
      <p>
        Rejecting banners is powered by DuckDuckGo's autoconsent {autoconsentVersion}, used unmodified under the
        <a href="/licenses/autoconsent-MPL-2.0.txt" target="_blank">Mozilla Public License 2.0</a>. Its
        <a href="https://github.com/duckduckgo/autoconsent/tree/v{autoconsentVersion}" target="_blank" rel="noreferrer">source code is on GitHub</a>.
        Rainy isn't affiliated with or endorsed by DuckDuckGo.
      </p>
      <p>The interface is built with Svelte, under the <a href="/licenses/svelte-MIT.txt" target="_blank">MIT License</a>.</p>
    </section>
  </main>
{/if}

<style>
  main { max-width: 640px; margin: 0 auto; padding: 88px 24px 96px; }
  h1 { font-size: 56px; line-height: 1; font-weight: 700; letter-spacing: -0.04em; }
  section { margin-top: 44px; }
  h2 { margin-bottom: 12px; font-size: 19px; font-weight: 650; letter-spacing: -0.015em; }
  .modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
  label { display: flex; gap: 12px; padding: 18px; border-radius: 24px; cursor: pointer; }
  label:has(:checked) { background: var(--glass-strong); box-shadow: inset 0 0 0 2px var(--accent), 0 10px 30px -10px var(--shade); }
  label:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; }
  label strong { display: block; margin-bottom: 2px; font-weight: 600; }
  input { flex: none; width: 18px; height: 18px; margin: 2px 0 0; accent-color: var(--accent); }
  input:focus-visible { outline: none; }
  ul { padding: 4px 18px; border-radius: 24px; }
  li { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 0; }
  li + li { border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
  .name { min-width: 0; overflow-wrap: anywhere; font-weight: 600; }
  small { display: block; font-size: 13px; font-weight: 400; color: var(--ink-soft); }
  .empty { color: var(--ink); }
  .about p { max-width: 62ch; }
  .about p + p { margin-top: 10px; }
</style>
