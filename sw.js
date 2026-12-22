// App-Hülle und Kartendaten offline verfügbar machen; online immer die neueste Version laden
const C = 'vv-v4';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'laender.txt', 'orte.txt']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== 'vv-teilen').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // „Teilen“ aus Google Fotos, Maps usw.: Dateien unverändert ablegen, dann die App öffnen
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/teilen')) {
    e.respondWith((async () => {
      const fd = await e.request.formData();
      const c = await caches.open('vv-teilen');
      for (const k of await c.keys()) await c.delete(k);
      const files = fd.getAll('fotos').filter(f => f && f.size);
      for (let i = 0; i < files.length; i++) await c.put('./geteilt/' + i, new Response(files[i], { headers: { 'Content-Type': files[i].type || 'image/jpeg', 'X-Name': encodeURIComponent(files[i].name || '') } }));
      await c.put('./geteilt/info', new Response(JSON.stringify({ n: files.length, title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '' })));
      return Response.redirect('./?teilen=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});