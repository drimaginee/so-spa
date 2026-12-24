// Lớp dữ liệu. Mỗi loại là một collection; bản ghi được gom theo "ngăn" thời gian tạo
// (4 ngăn mỗi tháng) để số document luôn nhỏ. Tồn kho và công nợ KHÔNG lưu riêng mà
// luôn tính lại từ các phiếu, nên sửa hay xoá phiếu thì số liệu tự đúng.
const KINDS=['customers','products','services','appts','visits','moves','pays'];
const pad=n=>String(n).padStart(2,'0');
const ymd=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hm=(d=new Date())=>pad(d.getHours())+':'+pad(d.getMinutes());
const toD=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=toD(s);d.setDate(d.getDate()+n);return ymd(d)};
const newId=()=>{const d=new Date();return ymd(d).slice(0,7)+'-'+Math.floor((d.getDate()-1)/8)+'~'+Array.from(crypto.getRandomValues(new Uint8Array(10)),x=>(x%36).toString(36)).join('')};
const ID=/^\d{4}-\d{2}-\d~[a-z0-9]{6,12}$/;
const norm=s=>String(s||'').trim().toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const key=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
const num=x=>Number.isFinite(+x)?+x:0;

// Mã khách (KH001) và mã sản phẩm (SP001): tự cấp số kế tiếp, người dùng sửa được.
const PRE={customers:'KH',products:'SP'};
const cleanCode=s=>String(s||'').replace(/\s+/g,'').toUpperCase();
const nextCode=(kind,recs)=>{const re=new RegExp('^'+PRE[kind]+'(\\d{1,9})$');let m=0;for(const r of Object.values(recs)){const x=re.exec(r.code||'');if(x)m=Math.max(m,+x[1])}return PRE[kind]+String(m+1).padStart(3,'0')};
// Bản ghi chưa có mã, hoặc trùng mã sau khi khôi phục, được cấp mã mới theo thứ tự tạo
function missingCodes(kind,recs){
  const used=new Set,all={...recs},out={};
  for(const r of Object.values(recs).sort((a,b)=>num(a.at)-num(b.at)||a.id.localeCompare(b.id))){
    if(r.code&&!used.has(r.code)){used.add(r.code);continue}
    const n={...r,code:nextCode(kind,all)};used.add(n.code);all[r.id]=out[r.id]=n;
  }
  return out;
}

const Store={
  db:null,demo:null,real:Object.fromEntries(KINDS.map(k=>[k,{}])),buckets:{},synced:new Set,dead:null,onchange(){},_c:null,
  get S(){return this.demo||this.real},
  get ready(){return !!this.demo||this.synced.size===KINDS.length},
  changed(){this._c=null;this.onchange()},
  async start(){
    this.db=await (window.claude?.use?.('db')??null);
    if(!this.db){this.dead=window.OFFLINE?'Máy không cho mở sổ dữ liệu. Hãy tắt chế độ ẩn danh rồi mở lại.':'Chưa mở được sổ dữ liệu. Hãy đăng nhập Claude rồi mở lại trang này.';this.changed();return}
    for(const k of KINDS)this.db.collection(k).onSnapshot(s=>{
      const all={};this.buckets[k]=new Set;
      for(const d of s.docs){this.buckets[k].add(d.id);for(const[id,r]of Object.entries(d.data()?.r||{}))if(r)all[id]={...r,id}}
      this.real[k]=all;if(!s.metadata.fromCache)this.synced.add(k);this.changed();
    },()=>{this.dead='Mất kết nối với sổ dữ liệu. Hãy đóng rồi mở lại trang.';this.changed()});
  },
  _q:Promise.resolve(),
  // Ghi lần lượt từng phiếu. r=null là xoá.
  put(kind,recs){const p=this._q.then(()=>this._put(kind,recs));this._q=p.catch(()=>{});return p},
  async _put(kind,recs){
    if(this.demo){for(const[id,r]of Object.entries(recs))r?this.demo[kind][id]={...r,id}:delete this.demo[kind][id];return this.changed()}
    if(!this.db||this.dead)throw{code:'unavailable'};
    const by={};for(const[id,r]of Object.entries(recs)){let v=null;if(r){v={...r};delete v.id}(by[id.split('~')[0]]??={})[id]=v}
    for(const[b,r]of Object.entries(by)){
      const ref=this.db.doc(kind+'/'+b);
      if(!this.buckets[kind]?.has(b)){
        const s=await ref.get();
        if(!s.exists){if(s.metadata?.fromCache)throw{code:'unavailable'};await ref.set({r});(this.buckets[kind]??=new Set).add(b);continue}
      }
      await ref.update({r});
    }
  },
  // Số liệu suy ra
  get calc(){
    if(this._c)return this._c;
    const S=this.S,stock={},led={c:{},s:{}},cust={},sup={};
    const add=(k,ref,e)=>{if(e.amt)(led[k][ref]??=[]).push(e)};
    for(const m of Object.values(S.moves)){
      stock[m.pid]=(stock[m.pid]||0)+(m.type==='out'?-1:1)*num(m.qty);
      if(m.type==='in'&&m.sup){sup[key(m.sup)]=m.sup;add('s',key(m.sup),{amt:num(m.total)-num(m.paid),date:m.date,at:m.at,kind:'moves',id:m.id})}
    }
    for(const v of Object.values(S.visits)){
      for(const i of v.items||[])stock[i.pid]=(stock[i.pid]||0)-num(i.q);
      const c=cust[v.cid]??={n:0,spent:0,last:''};c.n++;c.spent+=num(v.total);if(v.date>c.last)c.last=v.date;
      add('c',v.cid,{amt:num(v.total)-num(v.paid),date:v.date,at:v.at,kind:'visits',id:v.id});
    }
    for(const p of Object.values(S.pays)){if(p.k==='s')sup[key(p.ref)]??=p.name||p.ref;add(p.k,p.k==='s'?key(p.ref):p.ref,{amt:(p.type==='pay'?-1:1)*num(p.amt),date:p.date,at:p.at,kind:'pays',id:p.id})}
    const bal={c:{},s:{}};
    for(const k of['c','s'])for(const[ref,es]of Object.entries(led[k])){
      es.sort((a,b)=>a.date.localeCompare(b.date)||num(a.at)-num(b.at));
      let run=0,since='';for(const e of es){if(run<=0&&run+e.amt>0)since=e.date;run+=e.amt}
      bal[k][ref]={amt:run,since};
    }
    for(const k in stock)stock[k]=Math.round(stock[k]*1000)/1000;
    return this._c={stock,led,cust,sup,bal};
  }
};

function demoData(){
  const T=ymd(),S=Object.fromEntries(KINDS.map(k=>[k,{}]));let at=1;
  const mk=(k,o)=>{const id=newId();S[k][id]={...o,at:at++,id};return id};
  const c=['Nguyễn Thu Hà','Trần Mỹ Linh','Lê Ngọc Anh','Phạm Bảo Châu','Võ Kim Ngân','Đặng Hoài Thương'].map((name,i)=>mk('customers',{name,phone:'0900 555 1'+pad(i*7+3),bday:i%2?'':(1988+i)+'-'+T.slice(5,7)+'-1'+i,note:i===2?'Da nhạy cảm, tránh tinh dầu sả':'',off:false}));
  const sv=[['Chăm sóc da mặt',350000,60],['Massage body 90 phút',480000,90],['Gội đầu dưỡng sinh',180000,45],['Triệt lông nách',250000,30]];
  sv.forEach(([name,price,dur])=>mk('services',{name,price,dur}));
  const p=[['Serum vitamin C','chai',210000,390000,3,8,'Mỹ phẩm Hoa Sen'],['Mặt nạ collagen','miếng',12000,30000,20,50,'Mỹ phẩm Hoa Sen'],['Dầu massage hạnh nhân','chai',95000,180000,2,3,'Kho Thảo Mộc'],['Khăn giấy spa','gói',18000,0,5,4,'']].map(([name,unit,cost,price,min,q,sup])=>{const pid=mk('products',{name,unit,cost,price,min,off:false});mk('moves',{pid,type:'in',qty:q,cost,total:q*cost,paid:sup==='Kho Thảo Mộc'?100000:q*cost,sup,date:addD(T,-20),note:''});return pid});
  mk('moves',{pid:p[2],type:'out',qty:1,cost:95000,total:0,paid:0,sup:'',date:addD(T,-6),note:'Dùng tại spa'});
  const vis=(ci,d,time,si,paid,items=[])=>{const lines=[{n:sv[si][0],p:sv[si][1]}],total=sv[si][1]+items.reduce((a,i)=>a+i.q*i.p,0);mk('visits',{cid:c[ci],date:addD(T,d),time,lines,items,disc:0,total,paid:paid??total,how:'Tiền mặt',note:''})};
  vis(1,-1,'10:00',1,200000);vis(2,-1,'14:30',0,null,[{pid:p[0],n:'Serum vitamin C',q:1,p:390000}]);vis(0,-3,'09:00',2);vis(4,-5,'16:00',3,0);vis(3,-9,'11:00',0,null,[{pid:p[1],n:'Mặt nạ collagen',q:5,p:30000}]);vis(5,-60,'15:00',1);
  mk('pays',{k:'c',ref:c[4],type:'pay',amt:100000,how:'Chuyển khoản',date:addD(T,-2),note:'',name:''});
  vis(3,0,'08:30',2);
  const ap=(ci,d,time,si,st='booked')=>mk('appts',{cid:c[ci],date:addD(T,d),time,dur:sv[si][2],svc:sv[si][0],price:sv[si][1],note:'',st});
  ap(0,0,'09:30',0);ap(1,0,'11:00',2);ap(2,0,'14:00',1);ap(5,0,'16:30',3,'cancel');ap(4,1,'10:00',1);ap(3,2,'15:00',0);
  for(const k in PRE)Object.assign(S[k],missingCodes(k,S[k]));
  return S;
}
if(typeof module!=='undefined')module.exports={Store,demoData,KINDS,ID,newId,norm,ymd,addD};
