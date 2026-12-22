# Rainy

A browser extension that clears cookie pop-ups away.

1. **Reject.** When a known consent tool appears, Rainy says no for you.
2. **Hide.** When there is no way to say no, it hides the banner and gives scrolling back.
3. **Never accept.** A guard blocks any automated click on a button labelled "Accept", "Pay" or "Sign in".

Sites that make you pay to refuse cookies are left alone, with a card that tells you what's going on. That
includes sites whose "Continue without accepting" turns out to lead to a payment page.

Pay walls are recognised in English, German, French, Italian and Spanish.

Everything happens on your device. There are no analytics and no servers.

## Develop

```sh
npm install
npm run dev            # Chrome, with reload on save
npm run dev:firefox
npm run build:all      # .output/chrome-mv3, firefox-mv3 and opera-mv3
npm test               # unit tests, then a real Chromium with the extension loaded
```

The browser tests need Chromium once: `npx playwright install chromium`. To use one you already have, set
`RAINY_CHROMIUM` to its path.

To try a build by hand, open `chrome://extensions` (or `opera://extensions`), turn on developer mode and
load `.output/chrome-mv3` unpacked. In Firefox, open `about:debugging#/runtime/this-firefox` and load
`.output/firefox-mv3/manifest.json` as a temporary add-on.

## Built with

WXT, Svelte and TypeScript. Rejecting banners is powered by DuckDuckGo's
[autoconsent](https://github.com/duckduckgo/autoconsent), used unmodified under the MPL-2.0.
Rainy isn't affiliated with or endorsed by DuckDuckGo.
