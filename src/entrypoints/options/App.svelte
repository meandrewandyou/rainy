<script lang="ts">
  import { browser } from 'wxt/browser';
  import { withoutItem, type Mode } from '@/shared/settings';
  import Button from '@/ui/Button.svelte';
  import Sky from '@/ui/Sky.svelte';
  import { liveSettings } from '@/ui/settings.svelte';
  import '@/ui/theme.css';
  import { dependencies, version } from '../../../package.json';

  const MODES: { value: Mode; title: string; detail: string }[] = [
    { value: 'reject', title: 'Reject, then hide', detail: "Says no for you. Hides the banner when there's no way to say no." },
    { value: 'hide', title: 'Only hide', detail: 'Never clicks anything. The site gets no answer at all.' },
  ];

  const HEADING = 'mb-3 text-[19px] font-[650] tracking-[-0.015em]';

  const autoconsentVersion = dependencies['@duckduckgo/autoconsent'];
  const settings = liveSettings();
  const picked = $derived(Object.entries(settings.value.hiddenBySite));

  // Firefox asks about private windows by itself when Rainy is installed
  const incognito = import.meta.env.BROWSER === 'firefox' ? undefined : browser.extension.isAllowedIncognitoAccess();
  const openBrowserSettings = () => browser.tabs.create({ url: `chrome://extensions/?id=${browser.runtime.id}` });

  function forgetPicked(site: string) {
    const { [site]: _, ...rest } = settings.value.hiddenBySite;
    return settings.save({ hiddenBySite: rest });
  }
</script>

{#snippet siteList(sites: { site: string; note?: string }[], empty: string, action: string, onclick: (site: string) => void)}
  {#if sites.length}
    <ul class="glass divide-y divide-ink/12 rounded-3xl px-4.5 py-1">
      {#each sites as { site, note } (site)}
        <li class="flex items-center justify-between gap-4 py-3">
          <span class="min-w-0 font-semibold wrap-anywhere">{site}{#if note}<small class="block text-[13px] font-normal text-ink-soft">{note}</small>{/if}</span>
          <Button small aria-label="{action}: {site}" onclick={() => onclick(site)}>{action}</Button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>{empty}</p>
  {/if}
{/snippet}

<Sky />

{#if settings.ready}
  <main class="mx-auto max-w-160 px-6 pt-22 pb-24">
    <h1 class="text-[56px] leading-none font-bold tracking-[-0.04em]">Rainy</h1>

    <section class="mt-11">
      <h2 class={HEADING} id="mode">When a cookie banner shows up</h2>
      <div class="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3" role="radiogroup" aria-labelledby="mode">
        {#each MODES as { value, title, detail }}
          <label class="flex cursor-pointer gap-3 rounded-3xl p-4.5 glass has-checked:glass-chosen has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            <input class="mt-0.5 size-4.5 flex-none accent-accent focus-visible:outline-none" type="radio" name="mode" {value} checked={settings.value.mode === value} onchange={() => settings.save({ mode: value })} />
            <span><strong class="mb-0.5 block font-semibold">{title}</strong>{detail}</span>
          </label>
        {/each}
      </div>
    </section>

    <section class="mt-11">
      <h2 class={HEADING}>Sites where Rainy is off</h2>
      {@render siteList(
        settings.value.offSites.map((site) => ({ site })),
        'None. You can turn Rainy off for a site from its popup.',
        'Turn on',
        (site) => settings.save({ offSites: withoutItem(settings.value.offSites, site) }),
      )}
    </section>

    <section class="mt-11">
      <h2 class={HEADING}>Things you hid yourself</h2>
      {@render siteList(
        picked.map(([site, selectors]) => ({ site, note: selectors.length === 1 ? '1 thing hidden' : `${selectors.length} things hidden` })),
        'Nothing yet. If a banner slips through, hide it from the popup.',
        'Show again',
        forgetPicked,
      )}
    </section>

    <section class="mt-11">
      <h2 class={HEADING}>Pay walls where you stayed</h2>
      {@render siteList(
        settings.value.stayedSites.map((site) => ({ site })),
        "None. Sites that charge for rejecting cookies get a warning, unless you've chosen to stay.",
        'Warn me again',
        (site) => settings.save({ stayedSites: withoutItem(settings.value.stayedSites, site) }),
      )}
    </section>

    {#await incognito then allowed}
      {#if allowed !== undefined}
        <section class="mt-11">
          <h2 class={HEADING}>Incognito windows</h2>
          {#if allowed}
            <p>Rainy works there too. Whatever you change there is forgotten when you close your last incognito window.</p>
          {:else}
            <div class="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4.5">
              <p class="min-w-60 flex-1">Rainy is off there until you allow it. Open its page in your browser's settings and turn on "Allow in Incognito".</p>
              <Button small onclick={openBrowserSettings}>Open browser settings</Button>
            </div>
          {/if}
        </section>
      {/if}
    {/await}

    <section class="mt-11 max-w-[62ch] space-y-2.5">
      <h2 class={HEADING}>About</h2>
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
