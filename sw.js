// Generated with scripts/build-locales.py from public files only.
const prefix = 'sharedtrucks-public-'
const version = prefix + 'b7a352604a1a48d5'
const pages = new Set(["/", "/am/", "/om/", "/so/"])
const assets = new Set([
  "/broker/styles.css?v=c4420d2fe8",
  "/broker/site.js?v=7e0d85c1be",
  "/broker/assets/inter-variable.woff2",
  "/assets/noto-sans-ethiopic.woff",
  "/site.webmanifest",
  "/am/site.webmanifest",
  "/om/site.webmanifest",
  "/so/site.webmanifest",
  "/apple-touch-icon.png",
  "/broker/assets/icon-192.png",
  "/broker/assets/icon-512.png",
  "/broker/assets/icon-maskable-512.png",
  "/broker/assets/highlands.svg",
  "/broker/assets/freight.svg?v=a311cc29b7",
  "/broker/assets/favicon.svg",
  "/broker/assets/sharedtrucks-broker-horizontal.svg"
])

self.addEventListener('install', event => {
  // Only anonymous, predefined requests can populate this cache.
  const files = [...pages, ...assets].map(path => new Request(path, {
    credentials: 'omit', redirect: 'error', cache: 'reload', mode: 'same-origin'
  }))
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

async function offlineHome(path) {
  const page = await caches.match(path, {cacheName: version})
  if (!page) return Response.error()
  // A browser may report navigator.onLine even after the request failed.
  // Mark the fallback itself, preserving the original security headers.
  const html = (await page.text()).replace('<html ', '<html data-offline ')
  const headers = new Headers(page.headers)
  for (const name of ['content-length', 'content-encoding', 'etag']) headers.delete(name)
  return new Response(html, {headers})
}

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.headers.has('authorization') || request.headers.has('range')) return
  const path = url.pathname + url.search
  if (request.mode === 'navigate') {
    // Fresh HTML when online. Only known homepages have an offline equivalent.
    const home = path.replace(/\/index\.html$/, '/')
    if (!pages.has(home)) return
    event.respondWith(fetch(request).catch(() => offlineHome(home)))
  } else if (assets.has(path)) {
    event.respondWith(caches.match(path, {cacheName: version}).then(response => response || fetch(request)))
  }
})
