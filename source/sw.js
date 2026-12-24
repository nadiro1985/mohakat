// The site keeps working without internet once this has stored a copy of it.
const C='mohakat',FILES=['./','manifest.webmanifest','icon.png','icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/version\.json|mohakat\.html/.test(u.pathname))return;
 const page=e.request.mode==='navigate',key=page?registration.scope:e.request;
 e.respondWith(caches.open(C).then(async c=>{const r=await c.match(key,{ignoreSearch:true,ignoreVary:true});if(r)return r;
  const n=await fetch(e.request);if(page&&n.ok&&!n.redirected&&u.href.split(/[?#]/)[0]===registration.scope)e.waitUntil(c.put(key,n.clone()));return n}))});
