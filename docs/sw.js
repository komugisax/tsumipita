const cacheName='tsumipita-'+self.registration.scope+'-8fe9bb06cb82'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.png','small.png'])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tsumipita-'+self.registration.scope+'-')&&k!==cacheName).map(k=>caches.delete(k)))))
self.onfetch=e=>e.respondWith(caches.open(cacheName).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))
