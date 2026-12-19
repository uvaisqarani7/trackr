const SW_VERSION = 'v106';
const CACHE_NAME = 'trackr-' + SW_VERSION;
const AUTH_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
// Bump the shell version alongside the versioned local asset URLs in index.html.
// Browser integrity checks also catch a deployment changing partway through an install.
// tests/app-shell.test.cjs checks these digests against the repository files.
const CORE_ASSETS = {
  'css/styles.css': 'sha256-P/uUbAwhzwiXN7d7vFr6491TLKVXp2c6ILparrx/P7U=',
  'css/ember.css': 'sha256-hKY8cwFGiBaZC657BmcB8kGaSw8peTMtqZNOg3Lyh4k=',
  'css/form-pickers.css': 'sha256-ovxcDoBOHzoVpfqiICcURgwb37Mnu2oiaENn+6AieGU=',
  'css/auth.css': 'sha256-7fPKJuRYYH9F1KUDu8FJ2dmPV6MvRizCPaOc12ZkIHY=',
  'css/interactions.css': 'sha256-gM/jzFSSW0oohmetpwMzK495pVHZ/7q6RHqIANy7x+A=',
  'js/money-math.js': 'sha256-erkeZWkFsIU0y/5XUOo63eg4/4PjpOVn1l2PTrivoIY=',
  'js/storage.js': 'sha256-+xoNLCHAGTpF0rroNmVPZVXhqLVZ8bNMiQjSVDoNQSs=',
  'js/ledger-sync.js': 'sha256-bYl+iJGOjZjtkNpHL0GycygN5o/5Q+8QizVvUdUx+Kc=',
  'js/supabase.js': 'sha256-hCOKdV6K6sU6hnxF64X4RgyvH+PsHbvxlL2Etf0R6S4=',
  'js/overview.js': 'sha256-sR8JxqnDCLbD+nOM0F6hylrLReRs0oN78YEUFyGQG5Y=',
  'js/form-pickers.js': 'sha256-06Za/7bgRypz7lUAVA6WYh0pwY3FAF3KygiXIilZnVA=',
  'js/interactions.js': 'sha256-v+q962cIdBWODzj//JKeJ1bBL4TfqgG5EgA0rqIkS0E=',
  'js/auth.js': 'sha256-dLANecbShKma6bBUazAzAWMFP8+klcXW/cgF8goMdf4=',
  'js/liquid-dock.js': 'sha256-rH53fdQRqpNLAw97AeWIzPzxCP5OkFli/OiJ99bhFcs=',
  'js/app.js': 'sha256-PxWcgvUnXbxxZq7zEhKLSKW0ULd71jrlaHW3nwcCDdA='
};
const OPTIONAL_FILES = {
  'fonts/outfit-variable.woff2': '',
  'manifest.json': '',
  'icon-192.png': '', // Used by notification icons and badges.
  'icon-tr-192-v105.png': 'sha256-l4LfqvN0OcalLLu35rZf/h8iPyrP/DiJW4MqcbEiqcE=',
  'icon-tr-512-v105.png': 'sha256-ZbxjcB4TSFtAavHfxHZw3g8STyFOXUNtdgV7hC6AIqA=',
  'icon-tr-maskable-192-v105.png': 'sha256-QWvk1HvT+MBOqpkS3zIXIWWYIEHRveK7bFOgoS6jELs=',
  'icon-tr-maskable-512-v105.png': 'sha256-5dF+ywbsLJ/rSkeD8aazXkuLpgBpoOq0SeRjcIYi/Mc='
};
const scope = self.registration.scope;
const indexUrl = new URL('index.html', scope).href;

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

function releaseRequest(path, integrity = '') {
  const url = new URL(path, scope);
  url.searchParams.set('v', SW_VERSION);
  return new Request(url, { cache: 'reload', integrity });
}

async function cacheAppShell(cache) {
  // Pages serves the root document directly and redirects /index.html to it.
  const html = await fetch(releaseRequest('./'));
  if (!html.ok || !(await html.clone().text()).includes('<meta name="trackr-build" content="' + SW_VERSION + '">')) {
    throw new Error('The current deployment does not contain the expected Trackr page.');
  }
  await Promise.all(Object.entries(CORE_ASSETS).map(async ([path, integrity]) => {
    const request = releaseRequest(path, integrity);
    const response = await fetch(request);
    const type = response.headers.get('Content-Type') || '';
    const valid = path.endsWith('.css') ? /^text\/css\b/i.test(type) : /^(text|application)\/(java|ecma)script\b/i.test(type);
    if (!response.ok || !valid) throw new Error('Missing Trackr asset: ' + path);
    await cache.put(request, response);
  }));
  await cache.put(indexUrl, html);
}

async function cacheOptionalFiles(cache) {
  const sdk = new Request(AUTH_SDK, { mode: 'cors', credentials: 'omit', cache: 'reload' });
  const files = Object.entries(OPTIONAL_FILES).map(([path, integrity]) =>
    new Request(new URL(path, scope), { cache: 'reload', integrity }));
  await Promise.allSettled([...files.map(request => cache.add(request)), (async () => {
    try {
      const response = await fetch(sdk, { signal: AbortSignal.timeout?.(8000) });
      if (!response.ok) throw new Error('SDK unavailable');
      await cache.put(sdk, response);
    } catch {
      // Keep the public login library available offline during a CDN outage.
      const previous = await caches.match(sdk);
      if (previous) await cache.put(sdk, previous);
    }
  })()]);
}

self.addEventListener('install', event => {
  diagLog('install:start');
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cacheAppShell(cache);
      await cacheOptionalFiles(cache);
      diagLog('install:complete');
    } catch (error) {
      diagLog('install:failed', error.message);
      throw error; // The browser keeps the previous worker active.
    }
  })());
  // A completed update waits for the user's Update button.
});

self.addEventListener('activate', event => {
  diagLog('activate:start');
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => /^trackr-v\d+$/.test(key) && key !== CACHE_NAME);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
    diagLog('activate:complete');
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    diagLog('message:skip-waiting-received');
    self.skipWaiting();
  }
  // The page compares its own build with the active worker after an update in another tab.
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
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const navigation = event.request.mode === 'navigate';
  const shellNavigation = navigation && (url.origin + url.pathname === scope || url.origin + url.pathname === indexUrl);
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(shellNavigation ? indexUrl : event.request);
    if (cached) {
      if (navigation) diagLog('fetch:navigate-served-from-cache', url.pathname);
      return cached;
    }
    try {
      const response = await fetch(event.request);
      if (navigation) diagLog('fetch:navigate-served-from-network', url.pathname + ' (' + response.status + ')');
      if (response.ok && response.status !== 206 && !navigation) {
        event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
      }
      return response;
    } catch (error) {
      if (!navigation) throw error;
      diagLog('fetch:navigate-network-failed', url.pathname);
      return await cache.match(indexUrl) || new Response(OFFLINE_FALLBACK_HTML, { headers: { 'Content-Type': 'text/html' } });
    }
  })());
});
