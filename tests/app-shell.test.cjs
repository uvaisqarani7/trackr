const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const source = file => readFileSync(join(__dirname, '..', file), 'utf8');
const html = source('index.html');
const worker = source('sw.js');
const build = html.match(/<meta name="trackr-build" content="(v\d+)">/)[1];
const localAssets = [...html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map(match => match[1]);
const launcherIcons = new Set(JSON.parse(source('manifest.json')).icons.map(icon => icon.src));
const scope = 'https://preview.example/trackr/';
const sdk = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
const href = value => new URL(value.url || value, scope).href;
const digest = bytes => 'sha256-' + createHash('sha256').update(bytes).digest('base64');

function harness() {
  const events = new Map(), stores = new Map(), requests = [], overrides = new Map();
  let claimed = false, offline = false;
  async function fetch(request) {
    const url = new URL(href(request));
    requests.push({url: url.href, cache: request.cache, integrity: request.integrity});
    if (offline) throw new Error('offline');
    const path = url.pathname.slice(new URL(scope).pathname.length);
    const isAsset = url.origin === new URL(scope).origin && /^(css|js)\//.test(path);
    const isIcon = url.origin === new URL(scope).origin && launcherIcons.has(path);
    const type = isIcon ? 'image/png' : url.pathname.endsWith('/') ? 'text/html' : path.endsWith('.css') ? 'text/css' : 'text/javascript';
    const body = isIcon ? readFileSync(join(__dirname, '..', path)) : isAsset ? source(path) : type === 'text/html' ? html : url.pathname;
    const response = overrides.has(url.href) ? overrides.get(url.href)() : new Response(body, {headers: {'Content-Type': type}});
    if (request.integrity && response.ok) {
      const expected = digest(Buffer.from(await response.clone().arrayBuffer()));
      assert.equal(request.integrity, expected, 'Asset fingerprint for ' + path + ' should be ' + expected);
    }
    return response;
  }
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async match(key) { return entries.get(href(key))?.clone(); },
        async put(key, value) { entries.set(href(key), value.clone()); },
        async add(key) { const value = await fetch(key); if (!value.ok) throw new Error('missing'); await this.put(key, value); }
      };
    },
    async match(key) {
      for (const cache of stores.values()) if (cache.has(href(key))) return cache.get(href(key)).clone();
    },
    async keys() { return [...stores.keys()]; },
    async delete(key) { return stores.delete(key); }
  };
  const self = {
    location: new URL('sw.js', scope), registration: {scope},
    clients: {async claim() { claimed = true; }},
    addEventListener(type, handler) { events.set(type, handler); }
  };
  vm.runInNewContext(worker, {self, caches, fetch, URL, Request, Response, AbortSignal}, {filename: 'sw.js'});
  function run(type) {
    let work;
    events.get(type)({waitUntil(promise) { work = promise; }});
    return work;
  }
  function request(path, mode = 'cors') {
    let response;
    events.get('fetch')({request: {url: href(path), mode, method: 'GET'}, respondWith(value) { response = value; }, waitUntil() {}});
    return response;
  }
  return {run, request, caches, requests, overrides, get claimed() { return claimed; }, goOffline() { offline = true; }};
}

test('one fresh document and the exact scripts/styles it names work offline', async () => {
  const h = harness();
  await h.run('install');
  const pageFetches = h.requests.filter(r => new URL(r.url).pathname.endsWith('/'));
  assert.equal(pageFetches.length, 1);
  assert.equal(pageFetches[0].cache, 'reload');
  const files = h.requests.filter(r => r.url.startsWith(scope) && /\/(js|css)\//.test(r.url));
  assert.deepEqual(files.map(r => r.url).sort(), localAssets.map(href).sort());
  for (const r of files) {
    assert.equal(new URL(r.url).searchParams.get('v'), build);
    assert.equal(r.cache, 'reload');
    assert.equal(r.integrity, digest(source(new URL(r.url).pathname.slice(new URL(scope).pathname.length))));
  }
  h.goOffline();
  for (const route of ['./', './?via=installed', './index.html?from=bookmark']) {
    assert.equal(await (await h.request(route, 'navigate')).text(), html);
  }
  for (const path of localAssets) assert.equal(await (await h.request(path)).text(), source(path.split('?')[0]));
  for (const path of launcherIcons) {
    const bytes = readFileSync(join(__dirname, '..', path));
    assert.equal(h.requests.find(request => request.url === href(path))?.integrity, digest(bytes));
    const cached = await h.request(path);
    assert.equal(cached.headers.get('Content-Type'), 'image/png');
    assert.deepEqual(Buffer.from(await cached.arrayBuffer()), bytes);
  }
  await assert.rejects(h.request('missing.css'), /offline/);
  assert.equal(h.request('https://db.example/rest/v1/entries'), undefined);
});

test('stale HTML or a missing, stale or HTML-substituted asset blocks a new installation', async () => {
  for (const [key, response] of [
    ['./?v=' + build, () => new Response('<html>Older layout</html>')],
    [localAssets[0], () => new Response('Missing', {status: 404})],
    [localAssets.at(-1), () => new Response(html, {headers: {'Content-Type':'text/html'}})],
    [localAssets[1], () => new Response('/* previous release */', {headers: {'Content-Type':'text/css'}})]
  ]) {
    const h = harness();
    const old = await h.caches.open('trackr-v1');
    await old.put(scope, new Response('working old page'));
    h.overrides.set(href(key), response);
    await assert.rejects(h.run('install'));
    assert.equal(await (await old.match(scope)).text(), 'working old page');
    assert.equal(h.claimed, false);
  }
});

test('a CDN outage preserves the cached login library, and activation retires only Trackr releases', async () => {
  const h = harness();
  const old = await h.caches.open('trackr-v1');
  await old.put(sdk, new Response('cached SDK'));
  await h.caches.open('unrelated-cache');
  h.overrides.set(sdk, () => { throw new Error('CDN unavailable'); });
  await h.run('install');
  await h.run('activate');
  h.goOffline();
  assert.equal(h.claimed, true);
  assert.deepEqual((await h.caches.keys()).sort(), ['trackr-' + build, 'unrelated-cache'].sort());
  assert.equal(await (await h.request(sdk)).text(), 'cached SDK');
});
