<script lang="ts">
  import { browser } from 'wxt/browser';
  import type { PageStatus, RainyOrder, Weather } from '@/shared/messages';
  import { siteOf, withItem, withoutItem } from '@/shared/settings';
  import { getStatus, onStatusChange } from '@/shared/status';
  import Sky from '@/ui/Sky.svelte';
  import Switch from '@/ui/Switch.svelte';
  import { liveSettings } from '@/ui/settings.svelte';
  import '@/ui/sky.css';

  const NEWS: Record<Weather | 'off' | 'elsewhere', [title: string, detail: string]> = {
    clear: ['Clear skies', 'No cookie banner on this page.'],
    working: ['Clearing up…', 'Saying no to the cookies.'],
    rejected: ['Cookies rejected', 'They asked. Rainy said no.'],
    hidden: ['Banner hidden', "It's out of sight, and nothing was accepted."],
    paywall: ['Pay to say no', 'This site charges you for rejecting cookies.'],
    unsure: ['Left this one alone', 'The banner is unusual, so Rainy kept its hands off.'],
    off: ['Off on this site', 'Cookie banners show up as usual here.'],
    elsewhere: ['Nothing to do here', 'Rainy works on websites, not on browser pages.'],
  };

  const settings = liveSettings();
  let tabId = $state<number>();
  let site = $state<string | null>(null);
  let status = $state<PageStatus>();
  let loaded = $state(false);
  let needsReload = $state(false);

  const off = $derived(site !== null && settings.value.offSites.includes(site));
  const news = $derived(site === null ? 'elsewhere' : off ? 'off' : (status?.weather ?? 'clear'));

  async function load() {
    // a tab can be named in the address, which lets the popup be opened as a page of its own
    const named = Number(new URLSearchParams(location.search).get('tab'));
    const tab = named ? await browser.tabs.get(named) : (await browser.tabs.query({ active: true, currentWindow: true }))[0];
    site = siteOf(tab?.url);
    tabId = tab?.id;
    if (tabId !== undefined) {
      status = await getStatus(tabId);
      onStatusChange(tabId, (next) => (status = next));
    }
    loaded = true;
  }
  void load();

  async function setOn(on: boolean) {
    if (!site) return;
    const { offSites } = settings.value;
    await settings.save({ offSites: on ? withoutItem(offSites, site) : withItem(offSites, site) });
    needsReload = true;
  }

  async function reload() {
    await browser.tabs.reload(tabId);
    needsReload = false;
  }

  async function pick() {
    await order({ type: 'rainy:pick' });
    window.close();
  }

  const order = (message: RainyOrder) => browser.tabs.sendMessage(tabId!, message, { frameId: 0 }).catch(() => {});
</script>

<Sky weather={news === 'elsewhere' ? 'clear' : news} />

{#if loaded && settings.ready}
  <main>
    <header>
      <h1>{NEWS[news][0]}</h1>
      <p>{NEWS[news][1]}</p>
    </header>

    {#if site}
      <section class="glass">
        <div class="row">
          <div class="site">
            <strong>{site}</strong>
            <span>{off ? 'Rainy is off' : 'Rainy is on'}</span>
          </div>
          <Switch checked={!off} label="Rainy on {site}" onchange={setOn} />
        </div>
        {#if needsReload}
          <button class="button main" onclick={reload}>Reload page to apply</button>
        {:else if !off}
          {#if status?.canUndo}
            <button class="button" onclick={() => order({ type: 'rainy:undo' })}>Show the banner again</button>
          {/if}
          <button class="button" onclick={pick}>Hide something yourself</button>
        {/if}
      </section>
    {/if}

    <footer>
      <span>Rainy</span>
      <button onclick={() => browser.runtime.openOptionsPage()}>Settings</button>
    </footer>
  </main>
{/if}

<style>
  :global(body) { width: 340px; min-height: 340px; }
  main { display: flex; flex-direction: column; min-height: 340px; padding: 20px; }
  header { padding: 58px 4px 28px; margin-bottom: auto; }
  h1 { font-size: 32px; line-height: 1.08; font-weight: 700; letter-spacing: -0.028em; text-wrap: balance; }
  header p { margin-top: 8px; color: var(--ink); text-wrap: pretty; }
  section { display: grid; gap: 14px; padding: 16px; border-radius: 24px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .site { min-width: 0; }
  .site strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .site span { font-size: 13px; color: var(--ink-soft); }
  footer { display: flex; justify-content: space-between; padding: 16px 4px 0; font-size: 13px; }
  footer span { font-weight: 600; }
  footer button { padding: 0; border: 0; background: none; font: inherit; color: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
</style>
