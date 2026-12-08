/*! coi-serviceworker (minimal COOP/COEP injector for GitHub Pages SharedArrayBuffer support) */
if (typeof window === 'undefined') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
  self.addEventListener('fetch', (event) => {
    if (event.request.cache === 'only-if-cached' && event.request.mode !== 'same-origin') return;
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.status === 0) return response;
          const headers = new Headers(response.headers);
          headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
          headers.set('Cross-Origin-Opener-Policy', 'same-origin');
          return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
          });
        })
        .catch((e) => console.error(e))
    );
  });
} else {
  if (!window.crossOriginIsolated && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./coi-serviceworker.js')
      .then((reg) => {
        if (reg.active && !navigator.serviceWorker.controller) {
          window.location.reload();
        }
      })
      .catch(() => {});
  }
}
