<img src="public/icon/128.png" width="72" alt="">

# Rainy

[![CI](https://github.com/meandrewandyou/rainy/actions/workflows/ci.yml/badge.svg)](https://github.com/meandrewandyou/rainy/actions/workflows/ci.yml)

A browser extension that clears cookie pop-ups away. Made for Chrome, with early builds for Firefox and Opera.

> [!IMPORTANT]
> **The Firefox and Opera versions aren't fully usable yet.** Rainy does its job in both, but:
>
> - **Firefox** removes Rainy every time it closes, because the build isn't signed by Mozilla yet. You'd have to load
>   it again after each restart.
> - **Opera** only runs Rainy as an unpacked extension in Developer mode, and it never updates by itself, because Rainy
>   isn't in Opera's store. It's also tested by hand, not on every change.
>
> Chrome has the same Developer mode and update limits until Rainy is in the Chrome Web Store.

![Rainy's popup in three states: cookies rejected on a sunny sky, a pay wall on a stormy sky, and the dark theme](docs/popup.png)

## What it does

1. **Rejects.** When a cookie banner appears, Rainy says no for you.
2. **Hides.** When there's no way to say no, it hides the banner and gives scrolling back.
3. **Never accepts.** A guard blocks automated clicks on buttons labelled "Accept", "Pay" or "Sign in".

If a banner slips through, choose "Hide something yourself" in the popup and click it. It stays hidden on later
visits. You can also turn Rainy off for a site.

### Pay walls

Some sites make you pay to refuse cookies. Rainy leaves those alone and tells you what's going on:

![A sample news site with an accept-or-subscribe wall, and Rainy's card in the top right corner](docs/pay-wall.png)

That includes sites whose "Continue without accepting" turns out to lead to a payment page. Pay walls are
recognised in English, German, French, Italian and Spanish.

### Incognito

Chrome keeps extensions out of incognito windows until you allow them. In Rainy's settings, choose "Open browser
settings" and turn on "Allow in Incognito". Your usual settings apply there. Whatever you change in incognito, such as
turning Rainy off for a site, is kept in memory only and forgotten when you close your last incognito window.

### Privacy

Everything happens on your device. Rainy has no servers and no analytics, and collects nothing. It asks for access
to all websites because a cookie banner can show up on any of them.

### Limits

- The guard reads button labels, so an unusually worded button could get past it. A few of autoconsent's rules
  also run their own code on the page, which the guard doesn't see.
- When a pay wall sits in a frame, Rainy can't look through its settings for a free way out. It then only calls the
  wall out if it offers no settings, or says itself that going without tracking costs money.
- CI tests Rainy in Chromium and Firefox. Opera is tested by hand before a release.

## Install

Rainy isn't in the browser stores yet. Download the zip for your browser from the
[latest release](https://github.com/meandrewandyou/rainy/releases/latest) and unzip it. Keep the folder where it is
afterwards, as the browser runs Rainy from there.

- **Chrome:** open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick the folder.
- **Opera (not fully usable yet):** open `opera://extensions` and do the same.
- **Firefox 140 or newer (not fully usable yet):** open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and pick
  `manifest.json` in the folder. Firefox removes it when it closes, because the build isn't signed by Mozilla yet.

Installed this way, Rainy doesn't update itself. To update, replace the folder's contents with a newer release and
press the reload button on the extensions page.

## Develop

```sh
npm ci                            # needs Node 22.13 or newer, but not 23
npm run dev                       # Chrome, reloading as you save
npm run dev:firefox
npx playwright install chromium   # once, for the browser tests
npm test                          # unit tests, then Chromium with the extension loaded
npm run test:firefox              # the same scenarios in your installed Firefox, after build:firefox
npm run check                     # types
npm run build:all                 # .output/chrome-mv3, firefox-mv3 and opera-mv3
```

To test with a Chromium you already have, set `RAINY_CHROMIUM` to its path. That's also how to test in Opera, together
with `RAINY_BUILD=opera-mv3`.

To release a version, raise `version` in `package.json`, commit, and push a tag such as `v0.2.0`. CI tests it and
attaches the builds to a new release.

| Where | What |
| --- | --- |
| `src/entrypoints` | Where the browser starts each part: background, page script, popup, settings page |
| `src/page` | Everything that runs on web pages. `watcher.ts` decides what happens to a banner, `text.ts` reads it, `guard.ts` holds the engine to "never accept" |
| `src/page/overlay` | What Rainy draws on top of a page: the pay-wall card, its words in `copy.ts`, and the picker |
| `src/background` | Notices refusals that lead to a payment page |
| `src/shared` | Settings, page status and messages, used by all parts |
| `src/ui` | The look and the pieces of the popup and settings page |
| `config` | Builds autoconsent from its sources |
| `tests/unit`, `tests/e2e`, `tests/firefox` | Tests for the text rules, for Chromium and for Firefox |
| `tests/pages` | Sample banners and pay walls used by the browser tests |

When Rainy gets a real site wrong, the best fix starts with a sample page in `tests/pages` that behaves the same way.

## License and credits

Rainy is open source under the [MIT License](LICENSE).

Built with [WXT](https://wxt.dev), [Svelte](https://svelte.dev) and [Tailwind CSS](https://tailwindcss.com). Most banners are rejected using DuckDuckGo's
[autoconsent](https://github.com/duckduckgo/autoconsent), used unmodified under the
[MPL-2.0](public/licenses/autoconsent-MPL-2.0.txt). Rainy isn't affiliated with or endorsed by DuckDuckGo.
