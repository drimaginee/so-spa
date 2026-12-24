const V='spa-68c44e6dd5',FILES=["./","style.css","theme.js","local.js","store.js","brand.js","drive.js","app.js","install.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","fonts/latin-400.woff2","fonts/latin-500.woff2","fonts/latin-600.woff2","fonts/latin-700.woff2","fonts/vietnamese-400.woff2","fonts/vietnamese-500.woff2","fonts/vietnamese-600.woff2","fonts/vietnamese-700.woff2"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('spa-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
