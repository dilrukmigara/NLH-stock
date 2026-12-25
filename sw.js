const cache='nlh-stock-v2'
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','./index.html','./app.js','./style.css','./icon.png','./app.webmanifest'].map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(cache).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))})
