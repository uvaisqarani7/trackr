// Bump SW_VERSION on every deploy that changes any cached app-shell file
// (index.html/css/js). This is what actually invalidates old caches below -
// CACHE_NAME never changing between deploys is why updates used to go
// unnoticed forever (the activate handler's old-cache cleanup had nothing to
// clean, since the "old" and "new" cache name were identical).
const SW_VERSION = 'v79';
const CACHE_NAME = 'trackr-' + SW_VERSION;
const AUTH_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
const ASSETS = ['./', './index.html', './css/styles.css', './css/ember.css', './fonts/outfit-variable.woff2', './js/overview.js', './js/app.js', './js/money-math.js', './js/storage.js', './js/supabase.js', './js/ledger-sync.js', './manifest.json', './icon-192.png', './icon-512.png'];

// Last-resort response for a navigation when neither the network nor the cache has anything -
// e.g. installed to the home screen and opened before the very first precache ever completed.
// Without this, a fetch handler that resolves to `undefined` (a cache miss with no fallback) is
// treated by the browser as a hard network error - the raw, unbranded "This site can't be
// reached" page, which is exactly what was being reported for a fresh install opened offline.
ASSETS.push(new Request(AUTH_SDK,{mode:'cors',credentials:'omit'}));

const OFFLINE_FALLBACK_HTML = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trackr</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f3f3f4;color:#151515;text-align:center;padding:24px;box-sizing:border-box;}div{max-width:320px;}h2{margin:0 0 8px;}p{margin:0;color:#5b6478;font-size:14px;line-height:1.5;}</style></head><body><div><h2>Trackr needs a connection</h2><p>This device isn\'t online yet, so Trackr couldn\'t finish loading. Connect to the internet and reopen the app.</p></div></body></html>';

// ---------- Diagnostic log ----------
// Written directly to IndexedDB from inside the SW's own execution context -
// it has its own IndexedDB access independent of whether any page/tab is open,
// so this keeps recording through install/activate even if the tab that
// triggered the install gets closed immediately after. app.js writes to the
// same DB/store (source:'page') so a single timeline can be read from either
// side. Deliberately not logging every sub-resource fetch (would drown the
// signal) - only navigation requests plus the lifecycle events that matter
// for diagnosing the "installed icon opens to a network error" report.
const DIAG_DB_NAME = 'trackrDiagnostics';
const DIAG_STORE_NAME = 'events';
function diagLog(event, detail) {
  try {
    const req = indexedDB.open(DIAG_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DIAG_STORE_NAME)) {
        req.result.createObjectStore(DIAG_STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction(DIAG_STORE_NAME, 'readwrite');
        tx.objectStore(DIAG_STORE_NAME).add({
          ts: Date.now(), source: 'sw', swVersion: SW_VERSION, event,
          detail: detail == null ? null : String(detail)
        });
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      } catch (e) { try { db.close(); } catch (e2) {} }
    };
    req.onerror = () => {};
  } catch (e) {}
}

// Fires every time the browser spins this SW script up to handle an event
// (not just on install) - so its presence in the log at all confirms the
// browser reached the SW file, even if the page shell never rendered.
diagLog('sw:script-evaluated');

self.addEventListener('install', (event) => {
  diagLog('install:start');
  event.waitUntil(
    // Cached individually (not cache.addAll, which is all-or-nothing) so one resource failing
    // to fetch doesn't leave every other asset uncached too.
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((url) => cache.add(url).then(() => true).catch(() => false)))
    ).then((results) => {
      const failed = results.filter((ok) => !ok).length;
      diagLog('install:complete', failed ? (failed + ' of ' + ASSETS.length + ' assets failed to cache') : 'all assets cached');
    })
  );
  // No self.skipWaiting() here on purpose - a new worker now sits in the
  // "waiting" state until the page explicitly asks it to take over (see the
  // SKIP_WAITING message handler below), so app.js can prompt the user
  // instead of silently swapping the app shell out from under them.
});

self.addEventListener('activate', (event) => {
  diagLog('activate:start');
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => {
      self.clients.claim();
      diagLog('activate:complete');
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    diagLog('message:skip-waiting-received');
    self.skipWaiting();
  }
  // Lets the page ask the ACTUAL controlling worker what version it is, rather than trusting
  // a hardcoded string on the page side (which could itself be served from a stale cache) -
  // this is the one value that can't lie about which build is really running right now.
  if (event.data && event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: SW_VERSION });
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Auth must also boot on a previously installed device reopened offline.
  // Only this exact public script is cached. API requests pass through.
  if(event.request.url === AUTH_SDK){
    event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
      const hit = await cache.match(AUTH_SDK);
      if(hit) return hit;
      const response = await fetch(AUTH_SDK,{mode:'cors',credentials:'omit'});
      if(response.ok) await cache.put(AUTH_SDK,response.clone());
      return response;
    }));
    return;
  }
  // Cross-origin requests (Supabase's REST API, the CDN-hosted supabase-js bundle) must never
  // reach the logic below - it exists purely to serve THIS APP'S OWN shell/assets, and its
  // network-failure branch unconditionally falls back to cached index.html or the synthetic
  // offline page. Before this check, that fallback applied to every GET regardless of origin -
  // confirmed in production: six real diagnostic-log entries captured a cross-origin Supabase
  // API call, made while genuinely offline, receiving Trackr's own index.html (~28KB each) back
  // as its response body. supabase-js/postgrest-js has no way to parse that as JSON, so the
  // entire HTML document became the surfaced error message - inflating the diagnostic log by
  // ~168KB across those six events alone, and turning a plain, cleanly-classifiable network
  // failure into a resolved-but-garbled response shape instead. Letting a cross-origin request
  // fall through untouched here means it fails exactly the way a normal fetch() would when
  // offline - a rejected promise, a real network error - which is what every offline-handling
  // path in js/supabase.js (syncOrQueue, pullCloudData's own catch) already expects and handles
  // correctly today; this SW was the only place still doing the wrong thing.
  if (!event.request.url.startsWith(self.location.origin)) return;
  const isNavigation = event.request.mode === 'navigate';
  if (isNavigation) diagLog('fetch:navigate-start', event.request.url);
  event.respondWith(
    // Scoped to THIS version's own cache (caches.open(CACHE_NAME), not the bare caches.match()
    // this used to call) - the bare form searches every cache storage the origin has ever
    // created, including an older version's cache that's about to be deleted by activate() but
    // hasn't finished yet. css/styles.css and js/app.js are only ever cached opportunistically
    // here (not precached at install - see ASSETS above), so their very first fetch after an
    // update was exactly the scenario where this bit: a stale hit from the outgoing cache would
    // get returned instead of a fresh network fetch, and since a cache hit returns early below
    // without ever re-populating THIS version's cache, every later load kept re-serving that
    // same stale file indefinitely - not a one-time flash, a permanently stuck old app-shell
    // file on that device until a hard refresh cleared it manually.
    caches.open(CACHE_NAME).then((cache) => cache.match(event.request)).then((cached) => {
      if (cached) {
        if (isNavigation) diagLog('fetch:navigate-served-from-cache', event.request.url);
        return cached;
      }
      return fetch(event.request)
        .then((response) => {
          if (isNavigation) diagLog('fetch:navigate-served-from-network', event.request.url + ' (' + response.status + ')');
          // Cache same-origin app files as they're fetched - except 206 Partial Content
          // (audio/video elements can trigger Range requests, e.g. the sfx files), which
          // Cache.put() throws on outright since a partial response can't be replayed whole
          // later. Also guarded with its own catch: this is a fire-and-forget side effect,
          // not something that should ever affect the actual response being returned below.
          if (response.ok && response.status !== 206 && event.request.url.startsWith(self.location.origin)) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch((err) => {
          if (isNavigation) diagLog('fetch:navigate-network-failed', event.request.url + ' - ' + (err && err.message));
          return caches.open(CACHE_NAME).then((cache) => cache.match('./index.html')).then((cached) => {
            if (cached) {
              if (isNavigation) diagLog('fetch:navigate-fallback-cached-index', event.request.url);
              return cached;
            }
            if (isNavigation) diagLog('fetch:navigate-fallback-offline-html', event.request.url);
            return new Response(OFFLINE_FALLBACK_HTML, { headers: { 'Content-Type': 'text/html' } });
          });
        });
    })
  );
});
