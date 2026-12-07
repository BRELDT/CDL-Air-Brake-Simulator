// Bump the version whenever a shell asset changes. The waiting worker takes
// control after every tab using the previous build closes.
const prefix='cdl-air-brake-simulator:'+self.registration.scope+':';
const cacheName=prefix+'v1.0.2';
const shell=['./','./index.html','./style.css','./manifest.webmanifest','./icons/touch.png','./icons/192.png','./icons/512.png','./js/config.mjs','./js/engine.mjs','./js/app.mjs','./js/training.mjs','./js/gauge.mjs','./js/audio.mjs'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(shell.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(event.request,{ignoreSearch:true})||await fetch(event.request);
  })());
});
