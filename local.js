// Kho dữ liệu nằm ngay trên máy (IndexedDB), không gửi đi đâu.
window.OFFLINE=true;
{
  const merge=(a,b)=>{const o={...a};for(const k in b){const v=b[k];o[k]=v&&typeof v==='object'&&!Array.isArray(v)?merge(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?o[k]:{},v):v}return o};
  const opening=new Promise((ok,no)=>{const q=indexedDB.open('spa-so',1);q.onupgradeneeded=()=>q.result.createObjectStore('docs');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
  const subs=new Set,bc=window.BroadcastChannel?new BroadcastChannel('spa-so'):null,fire=()=>subs.forEach(f=>f());
  if(bc)bc.onmessage=fire;document.addEventListener('visibilitychange',()=>document.hidden||fire());
  const meta={fromCache:false,hasPendingWrites:false};
  // Đọc rồi ghi trong cùng một giao dịch, chỉ báo xong khi máy đã ghi thật
  const write=async(path,fn)=>{const d=await opening;await new Promise((ok,no)=>{const t=d.transaction('docs','readwrite',{durability:'strict'}),s=t.objectStore('docs'),g=s.get(path);g.onsuccess=()=>{try{s.put(fn(g.result),path)}catch(e){t.abort()}};t.oncomplete=ok;t.onabort=t.onerror=()=>no({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'})});fire();bc?.postMessage(1)};
  const read=async fn=>{const d=await opening;return new Promise((ok,no)=>{const s=d.transaction('docs').objectStore('docs'),r=fn(s);r.onsuccess=()=>ok(r.result);r.onerror=()=>no({code:'unavailable'})})};
  const db={
    // set cũng gộp, để hai cửa sổ cùng mở không ghi đè nhau
    doc:p=>({get:async()=>{const v=await read(s=>s.get(p));return{exists:!!v,data:()=>v,metadata:meta}},set:d=>write(p,o=>merge(o||{},d)),update:d=>write(p,o=>merge(o||{},d))}),
    collection:c=>({onSnapshot(next,err){let run=0;const f=async()=>{const me=++run;try{const range=IDBKeyRange.bound(c+'/',c+'/\uffff'),[ks,vs]=await Promise.all([read(s=>s.getAllKeys(range)),read(s=>s.getAll(range))]);if(me===run)next({docs:ks.map((k,i)=>({id:k.slice(c.length+1),data:()=>vs[i]})),metadata:meta})}catch(e){err?.(e)}};subs.add(f);f();return()=>subs.delete(f)}})
  };
  const downloads={async save({filename,data}){
    const type=filename.endsWith('.json')?'application/json':'text/csv',file=new File([data],filename,{type});
    let done=false;
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});done=true}catch(e){if(e.name==='AbortError')throw{code:'declined'}}
    if(!done){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
    if(filename.endsWith('.json')){try{localStorage.spaBackup=Date.now()}catch{}window.checkBackup?.()}
  }};
  window.claude={use:async n=>{if(n==='downloads')return downloads;if(n==='db')try{await opening;return db}catch{return null}return null}};
}
