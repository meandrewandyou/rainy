// Drives a real Firefox with Rainy loaded, over WebDriver BiDi. Playwright can't load extensions there.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADDON_ID = 'rainy@rainy.extension';
// Firefox makes up a new address for an extension in each profile, unless it's told one
const ADDON_HOST = '11111111-2222-4333-8444-555555555555';
const BUILD = fileURLToPath(new URL('../../.output/firefox-mv3', import.meta.url));
const BINARY = process.env.FIREFOX_BIN ?? ['/Applications/Firefox.app/Contents/MacOS/firefox', '/usr/bin/firefox'].find(existsSync);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Calls `read` until `accept` likes the answer, then returns it. */
export async function until(read, accept = Boolean, what = 'condition', timeout = 12_000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (accept(value)) return value;
    if (Date.now() > end) throw new Error(`Timed out waiting for ${what}; last saw ${JSON.stringify(value)}`);
    await sleep(100);
  }
}

export async function launchFirefox() {
  if (!BINARY) throw new Error('Firefox not found. Set FIREFOX_BIN to its path.');
  const profile = await mkdtemp(join(tmpdir(), 'rainy-firefox-'));
  const uuids = JSON.stringify(JSON.stringify({ [ADDON_ID]: ADDON_HOST }));
  await writeFile(join(profile, 'user.js'), `user_pref("extensions.webextensions.uuids", ${uuids});\n`);
  const args = ['--headless', '--no-remote', '--remote-debugging-port', '0', '--profile', profile];
  const process_ = spawn(BINARY, args, {
    stdio: ['ignore', 'ignore', 'pipe'],
    // needed to open the extension's own pages
    env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' },
  });
  const exited = new Promise((resolve) => process_.once('exit', resolve));

  const address = await new Promise((resolve, reject) => {
    let log = '';
    process_.stderr.on('data', (chunk) => {
      log += chunk;
      const found = /WebDriver BiDi listening on (ws:\/\/\S+)/.exec(log);
      if (found) resolve(found[1]);
    });
    process_.once('error', reject);
    process_.once('exit', () => reject(new Error(`Firefox quit early:\n${log}`)));
  });

  const socket = new WebSocket(`${address}/session`);
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
  const waiting = new Map();
  let lastId = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  };
  const send = async (method, params = {}) => {
    const id = ++lastId;
    const reply = new Promise((resolve) => waiting.set(id, resolve));
    socket.send(JSON.stringify({ id, method, params }));
    const giveUp = setTimeout(() => socket.onmessage({ data: JSON.stringify({ id, type: 'error', error: 'no answer' }) }), 20_000);
    const { type, result, error, message } = await reply;
    clearTimeout(giveUp);
    if (type === 'error') throw new Error(`${method}: ${error}: ${message}`);
    return result;
  };
  const run = async (context, expression) => {
    const { type, result, exceptionDetails } = await send('script.evaluate', {
      expression: `(async () => JSON.stringify(await (${expression})))()`,
      target: { context },
      awaitPromise: true,
      userActivation: false,
    });
    if (type === 'exception') throw new Error(exceptionDetails.text);
    return result.value === undefined ? undefined : JSON.parse(result.value);
  };

  const quit = async () => {
    socket.close();
    process_.kill();
    await exited;
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  };

  let version;
  let chrome;
  try {
    version = (await send('session.new', { capabilities: {} })).capabilities.browserVersion;
    await send('webExtension.install', { extensionData: { type: 'path', path: BUILD } });
    chrome = (await send('browsingContext.getTree', { 'moz:scope': 'chrome' })).contexts[0].context;
  } catch (error) {
    await quit(); // or the test run would wait for Firefox forever
    throw error;
  }

  const pageFor = (context) => ({
    context,
    run: (expression) => run(context, expression),
    goto: (url) => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    reload: () => send('browsingContext.reload', { context, wait: 'complete' }),
    front: () => send('browsingContext.activate', { context }),
    close: () => send('browsingContext.close', { context }),
    /** A real click, as from a mouse, in the middle of what `target` evaluates to. */
    async click(target) {
      const [x, y] = await until(
        () => run(context, `(() => { const b = (${target})?.getBoundingClientRect(); return b?.width ? [b.x + b.width / 2, b.y + b.height / 2].map(Math.round) : null; })()`),
        Boolean,
        target,
      );
      const actions = [{ type: 'pointerMove', x, y }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }];
      await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', actions }] });
    },
    press: (key) =>
      send('input.performActions', {
        context,
        actions: [{ type: 'key', id: 'keyboard', actions: [{ type: 'keyDown', value: key }, { type: 'keyUp', value: key }] }],
      }),
  });

  return {
    version,
    /** Every page gets a window of its own: Rainy waits while its page is in a background tab. */
    async open(url) {
      const { context } = await send('browsingContext.create', { type: 'window' });
      const page = pageFor(context);
      if (url) await page.goto(url);
      return page;
    },
    /** Pages of the extension itself can only be opened from the browser's side. */
    async openOwn(path) {
      const url = `moz-extension://${ADDON_HOST}/${path}`;
      const tree = async () => (await send('browsingContext.getTree')).contexts;
      const before = new Set((await tree()).map(({ context }) => context));
      await run(chrome, `void gBrowser.addTrustedTab(${JSON.stringify(url)}, { inBackground: false })`);
      const opened = await until(async () => (await tree()).find((tab) => !before.has(tab.context) && tab.url === url), Boolean, url);
      return pageFor(opened.context);
    },
    quit,
  };
}
