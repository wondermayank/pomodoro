const C='lofi-v1',F=['./','index.html','manifest.json','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>{if(e.request.url.includes('/videos/'))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
