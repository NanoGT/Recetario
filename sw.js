// Red primero, para recibir recetas nuevas; si no hay conexión o tarda, usa la copia guardada.
const CACHE = 'recetario-app-2';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('recetario-app-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const clave = e.request.mode === 'navigate' && /^(index\.html)?$/.test(u.pathname.slice(base.pathname.length)) ? './' : e.request;
  const red = fetch(e.request.url, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(clave, r.clone());
    return r;
  });
  e.waitUntil(red.catch(() => {}));
  e.respondWith((async () => {
    const copia = await caches.match(clave);
    if (!copia) return red;
    const espera = new Promise(ok => setTimeout(() => ok(copia), 3000));
    return Promise.race([red.then(r => r.ok ? r : copia).catch(() => copia), espera]);
  })());
});
