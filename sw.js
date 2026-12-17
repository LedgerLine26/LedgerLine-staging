const CACHE_NAME = 'ledgerline-staging-v2.4-pages-cache-1';
const APP_SHELL = ['./', './index.html', './styles.css', './security.js', './app.js', './manifest.json', './assets/dm-sans400.ttf','./assets/brand.svg','./assets/favicon.png','./assets/icon-192.png','./assets/favicon64.png','./assets/dm-sans700.ttf','./assets/manrope400.ttf','./assets/icon-512.png','./assets/manrope700.ttf','./assets/apple-touch-icon.png', './assets/apple-touch-icon.png', './assets/icon-192.png', './assets/icon-512.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll([...new Set(APP_SHELL)])));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('ledgerline-staging-') && key !== CACHE_NAME).map((key) => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch',e=>{if(APP_SHELL.some(p=>new URL(p,self.registration.scope).href===e.request.url))e.respondWith(caches.open(CACHE_NAME).then(async c=>await c.match(e.request)||fetch(e.request)))})
