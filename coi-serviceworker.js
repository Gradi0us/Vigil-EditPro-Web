/*! coi-serviceworker (COOP/COEP injector for SharedArrayBuffer) + Vigil EditPro offline app-shell cache.
 *  ONE service worker controls the scope: it both injects cross-origin isolation headers and caches the shell.
 *  - navigations / index.html: network-first (timeout) -> cache fallback
 *  - same-origin ./assets/* (Vite content-hashed): cache-first
 *  - NOT cached here: ./models/*, any cross-origin request (huggingface.co, fonts...), non-GET.
 *    AI models are cached by the app itself (Cache API 'vigil-ai-models-v1' / transformers cache / OPFS).
 */
if (typeof window === 'undefined') {
  const SHELL_PREFIX = 'vigil-shell-';
  const SHELL_CACHE = SHELL_PREFIX + 'v1'; // bump when the caching strategy changes
  const NET_TIMEOUT_MS = 4000;
  const scope = self.registration.scope; // ends with '/'
  const ASSETS = scope + 'assets/';
  const MODELS = scope + 'models/';

  const withIsolation = (response) => {
    if (!response || response.status === 0) return response;
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  };

  const fetchWithTimeout = (request, ms) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    return fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
  };

  const put = (request, response) => {
    if (!response || !response.ok || response.type === 'opaque') return;
    const copy = response.clone();
    caches.open(SHELL_CACHE).then((c) => c.put(request, copy)).catch(() => {});
  };

  async function networkFirst(request) {
    try {
      const res = await fetchWithTimeout(request, NET_TIMEOUT_MS);
      put(request, res);
      return res;
    } catch (e) {
      const cache = await caches.open(SHELL_CACHE);
      const hit = (await cache.match(request, { ignoreSearch: true })) || (await cache.match(scope)) || (await cache.match(scope + 'index.html'));
      if (hit) return hit;
      throw e;
    }
  }

  async function cacheFirst(request) {
    const cache = await caches.open(SHELL_CACHE);
    const hit = await cache.match(request);
    if (hit) return hit;
    const res = await fetch(request);
    put(request, res);
    return res;
  }

  self.addEventListener('install', (event) => {
    self.skipWaiting();
    // best-effort precache of the shell entry; never blocks/fails install
    event.waitUntil(
      caches
        .open(SHELL_CACHE)
        .then((c) => fetchWithTimeout(scope, NET_TIMEOUT_MS).then((r) => r.ok && c.put(scope, r)))
        .catch(() => {})
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        // only our own old shell caches; never touch model caches (vigil-ai-models-*, transformers-cache, ...)
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith(SHELL_PREFIX) && k !== SHELL_CACHE).map((k) => caches.delete(k))))
        .catch(() => {})
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;

    const url = req.url;
    const sameScope = url.startsWith(scope);
    let handler;
    if (req.method !== 'GET' || !sameScope || url.startsWith(MODELS)) handler = fetch(req);
    else if (req.mode === 'navigate') handler = networkFirst(req);
    else if (url.startsWith(ASSETS)) handler = cacheFirst(req);
    else handler = fetch(req);

    event.respondWith(
      handler.then(withIsolation).catch((e) => {
        console.error(e);
        return Response.error();
      })
    );
  });
} else {
  // Always register: provides offline shell + PWA installability even where the host already sends COOP/COEP.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./coi-serviceworker.js')
      .then((reg) => {
        // reload once only when isolation is missing and this page is not yet controlled
        if (!window.crossOriginIsolated && reg.active && !navigator.serviceWorker.controller) {
          window.location.reload();
        }
      })
      .catch(() => {});
  }
}
