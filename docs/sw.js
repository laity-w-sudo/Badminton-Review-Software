const prefix='laity-review-',cacheName=prefix+'1.0.0-release'
const files=['./','index.html','app.css','app.mjs','art.mjs','engine.mjs','coach.mjs','scan.mjs','icon-192.png','icon-512.png','app.webmanifest','assets/pose.task','assets/vision.mjs',...['','_nosimd'].flatMap(n=>['js','wasm'].map(ext=>'assets/wasm/vision_wasm'+n+'_internal.'+ext))]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))
 if(!self.registration.active)await self.skipWaiting()
})()))
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope)||u.pathname.endsWith('version.json'))return
 e.respondWith((async()=>{
 const c=await caches.open(cacheName)
 return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)
 })())
})
