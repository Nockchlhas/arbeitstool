importScripts('gemeinsam.js');
const C='arbeitstool-v2.2.0',F=['./','./index.html','./gemeinsam.js','./manifest.json','./icon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!=C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
// Das Wecksignal enthält keine Daten. Der Text entsteht hier aus den lokal gespeicherten Einträgen.
async function tagesmeldung(){
 let m={title:'Arbeitstool',body:'Bitte öffnen und offene Fristen prüfen.'};
 try{const it=await AT.S.get('kv','items');if(Array.isArray(it))m=AT.uebersicht(it,AT.isoD(new Date()))}catch(e){}
 await self.registration.showNotification(m.title,{body:m.body,icon:'icon.svg',tag:'tag',renotify:true,requireInteraction:true});
}
self.addEventListener('push',e=>e.waitUntil(tagesmeldung()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>w.length?w[0].focus():clients.openWindow('./index.html')))});
