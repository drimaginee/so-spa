const V='spa-5131e82edf',FILES=["./","style.css","theme.js","local.js","store.js","brand.js","drive.js","app.js","install.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","fonts/latin-400.woff2","fonts/latin-500.woff2","fonts/latin-600.woff2","fonts/latin-700.woff2","fonts/vietnamese-400.woff2","fonts/vietnamese-500.woff2","fonts/vietnamese-600.woff2","fonts/vietnamese-700.woff2"];
const home=r=>r.mode==='navigate'&&['','index.html'].includes(new URL(r.url).pathname.slice(new URL(registration.scope).pathname.length));
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('spa-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>await c.match(home(r)?'./':r,{ignoreSearch:true})||fetch(r)))});
