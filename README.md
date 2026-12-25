<img src="public/icon/128.png" width="72" alt="">

# Rainy

[![CI](https://github.com/meandrewandyou/rainy/actions/workflows/ci.yml/badge.svg)](https://github.com/meandrewandyou/rainy/actions/workflows/ci.yml)

A browser extension that clears cookie pop-ups away, for Chrome, Firefox and Opera.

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

### Privacy

Everything happens on your device. Rainy has no servers and no analytics, and collects nothing. It asks for access
to all websites because a cookie banner can show up on any of them.

### Limits

- The guard reads button labels, so an unusually worded button could get past it. A few of autoconsent's rules
  also run their own code on the page, which the guard doesn't see.
- When a pay wall sits in a frame, Rainy can't look through its settings for a free way out. It then only calls the
  wall out if it offers no settings, or says itself that going without tracking costs money.
- The automated tests run in Chromium. The Firefox and Opera builds haven't been tried in those browsers yet.

## Install

Rainy isn't in the browser stores yet, so build it first. You need Node 22.13 or newer (but not 23).

```sh
npm ci
npm run build:all
```

- **Chrome:** open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick
  `.output/chrome-mv3`.
- **Opera:** do the same at `opera://extensions` with `.output/opera-mv3`.
- **Firefox 140 or newer:** open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and pick
  `.output/firefox-mv3/manifest.json`. Firefox removes it when it closes.

`.output` is a hidden folder. In the macOS file picker, press Cmd+Shift+. to see it.

## Develop

```sh
npm run dev                       # Chrome, reloading as you save
npm run dev:firefox
npx playwright install chromium   # once, for the browser tests
npm test                          # unit tests, then Chromium with the extension loaded
npm run check                     # types
```

To test with a Chromium you already have, set `RAINY_CHROMIUM` to its path.

| Where | What |
| --- | --- |
| `src/entrypoints` | The background script, the script that runs on pages, the popup and the settings page |
| `src/lib/watcher.ts` | Decides what happens to a banner: reject, hide or call out |
| `src/lib/text.ts` | Reads banners and buttons, in every supported language |
| `src/lib/guard.ts` | Holds the engine to "never accept" |
| `src/lib/copy.ts` | The pay-wall card's words |
| `tests/pages` | Sample banners and pay walls used by the browser tests |

When Rainy gets a real site wrong, the best fix starts with a sample page in `tests/pages` that behaves the same way.

## License and credits

Rainy is open source under the [MIT License](LICENSE).

Built with [WXT](https://wxt.dev) and [Svelte](https://svelte.dev). Most banners are rejected using DuckDuckGo's
[autoconsent](https://github.com/duckduckgo/autoconsent), used unmodified under the
[MPL-2.0](public/licenses/autoconsent-MPL-2.0.txt). Rainy isn't affiliated with or endorsed by DuckDuckGo.
