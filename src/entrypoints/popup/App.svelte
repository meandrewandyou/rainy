<script lang="ts">
  import { browser } from 'wxt/browser';
  import type { PageStatus, RainyOrder, Weather } from '@/shared/messages';
  import { siteOf, withItem, withoutItem } from '@/shared/settings';
  import { getStatus, onStatusChange } from '@/shared/status';
  import Button from '@/ui/Button.svelte';
  import Sky from '@/ui/Sky.svelte';
  import Switch from '@/ui/Switch.svelte';
  import { liveSettings } from '@/ui/settings.svelte';
  import '@/ui/theme.css';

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

  const opened = findTab();
  const inPrivate = opened.then((tab) => tab?.incognito ?? false);
  const settings = liveSettings(inPrivate);
  let tabId = $state<number>();
  let site = $state<string | null>(null);
  let status = $state<PageStatus>();
  let loaded = $state(false);
  let needsReload = $state(false);

  const off = $derived(site !== null && settings.value.offSites.includes(site));
  const news = $derived(site === null ? 'elsewhere' : off ? 'off' : (status?.weather ?? 'clear'));

  async function findTab() {
    // a tab can be named in the address, which lets the popup be opened as a page of its own
    const named = Number(new URLSearchParams(location.search).get('tab'));
    return named ? await browser.tabs.get(named) : (await browser.tabs.query({ active: true, currentWindow: true }))[0];
  }

  async function load() {
    const tab = await opened;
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
  <main class="flex min-h-85 flex-col p-5">
    <header class="mb-auto px-1 pt-14.5 pb-7">
      <h1 class="text-[32px] leading-[1.08] font-bold tracking-[-0.028em] text-balance">{NEWS[news][0]}</h1>
      <p class="mt-2 text-pretty">{NEWS[news][1]}</p>
    </header>

    {#if site}
      <section class="glass grid gap-3.5 rounded-3xl p-4">
        <div class="flex items-center justify-between gap-4">
          <div class="min-w-0">
            <strong class="block truncate font-semibold">{site}</strong>
            <span class="text-[13px] text-ink-soft">{off ? 'Rainy is off' : 'Rainy is on'}</span>
          </div>
          <Switch checked={!off} label="Rainy on {site}" onchange={setOn} />
        </div>
        {#if needsReload}
          <Button main onclick={reload}>Reload page to apply</Button>
        {:else if !off}
          {#if status?.canUndo}
            <Button onclick={() => order({ type: 'rainy:undo' })}>Show the banner again</Button>
          {/if}
          <Button onclick={pick}>Hide something yourself</Button>
        {/if}
      </section>
    {/if}

    <footer class="flex justify-between px-1 pt-4 text-[13px]">
      <span class="font-semibold">Rainy</span>
      <button class="cursor-pointer underline underline-offset-3" onclick={() => browser.runtime.openOptionsPage()}>Settings</button>
    </footer>
  </main>
{/if}
