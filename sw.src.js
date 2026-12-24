// Tệp mẫu. Chạy "node build.mjs" để tạo sw.js sau mỗi lần sửa.
const V='spa-__V__',FILES=__FILES__;
const home=r=>r.mode==='navigate'&&['','index.html'].includes(new URL(r.url).pathname.slice(new URL(registration.scope).pathname.length));
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('spa-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>await c.match(home(r)?'./':r,{ignoreSearch:true})||fetch(r)))});
