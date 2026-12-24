// Tệp mẫu. Chạy "node build.mjs" để tạo sw.js sau mỗi lần sửa.
const V='spa-__V__',FILES=__FILES__;
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('spa-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
