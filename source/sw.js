// The site keeps working without internet after the first visit.
const C='mohakat',FILES=['./','manifest.webmanifest','icon.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/version\.json|mohakat\.html/.test(u.pathname))return;
 const key=e.request.mode==='navigate'?registration.scope:e.request;
 e.respondWith(caches.open(C).then(c=>c.match(key).then(r=>r||fetch(e.request))))});
