'use strict';
const cacheName='circles-v3-shell-01';
const urls=['./','index.html','style.css','app.js','core.js','bulk.js','import.js','season.js','folder.js','reader.js','excel.js','workspace.js','app.webmanifest','icon-192.png','icon-512.png'].map(name=>new URL(name,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('circles-v3-shell-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!urls.includes(e.request.url))return;
  e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request)||fetch(e.request)))
});
