const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const vnd=n=>(n<0?'-':'')+Math.abs(Math.round(n)).toLocaleString('vi-VN')+'\u00a0đ';
const qty=n=>num(n).toLocaleString('vi-VN');
const WD=['CN','T2','T3','T4','T5','T6','T7'],WL=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const dm=s=>{const d=toD(s);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+(d.getFullYear()!==new Date().getFullYear()?'/'+d.getFullYear():'')};
const dl=s=>s===ymd()?'Hôm nay':s===addD(ymd(),-1)?'Hôm qua':s===addD(ymd(),1)?'Ngày mai':WL[toD(s).getDay()]+', '+dm(s);
const I={cal:'<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',his:'<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>',cus:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-7 8-7s8 2 8 7"/>',box:'<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',owe:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"/>',gear:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const TABS=[['lich','Lịch hẹn','cal','Đặt lịch'],['lich-su','Lịch sử','his','Tính tiền'],['khach','Khách','cus','Thêm khách'],['kho','Kho','box','Thêm sản phẩm'],['cong-no','Công nợ','owe','Ghi nợ']];
const HOW=['Tiền mặt','Chuyển khoản'];
let ui={tab:'lich',day:ymd(),mon:ymd().slice(0,7),hf:'all',cf:'all',pf:'all',df:'c',q:'',sheets:[]};
let late=false,saving=false;
const S=()=>Store.S,C=()=>Store.calc,cur=()=>ui.sheets.at(-1);
const cn=id=>S().customers[id]?.name||'Khách đã xoá',pn=id=>S().products[id]?.name||'Sản phẩm đã xoá';
const digits=q=>/^[\d\s+.()-]+$/.test(q)?q.replace(/\D/g,''):'';
const code=(k,id)=>S()[k][id]?.code||'';
const debt=id=>C().bal.c[id]?.amt||0;
const vals=k=>Object.values(S()[k]);
const btn=(a,v,t,c='')=>`<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const empty=(h,p,b)=>`<div class="empty">${ART}<h2>${h}</h2><p>${p}</p>${b||''}</div>`;
const what=v=>[...(v.lines||[]).map(l=>l.n),...(v.items||[]).map(i=>i.n+(i.q!==1?' × '+qty(i.q):''))].join(', ')||'Không ghi dịch vụ';
const chips=(k,cur,a)=>`<div class="chips">${a.map(([v,t])=>`<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;

/* ---------- Các màn hình ---------- */
const title=(t,x='')=>`<div class="top"><div class="logo">${LOGO}</div>${x}</div><h1>${t}</h1>`;
const gear=`<button class="ic" data-a="open" data-t="set" aria-label="Cài đặt: màu, bảng giá, sao lưu">${ic('gear')}</button>`;
const monBar=()=>`<div class="mv"><button class="ic" data-a="mon" data-v="-1" aria-label="Tháng trước">${ic('l')}</button><span>Tháng ${+ui.mon.slice(5)}/${ui.mon.slice(0,4)}</span><button class="ic" data-a="mon" data-v="1" aria-label="Tháng sau">${ic('r')}</button></div>`;
const V={
  lich(){
    const s=S(),d=toD(ui.day),mon=addD(ui.day,-((d.getDay()+6)%7)),T=ymd();
    const on={};for(const a of vals('appts'))if(a.st!=='cancel')on[a.date]=(on[a.date]||0)+1;
    for(const v of vals('visits'))if(!s.appts[v.id])on[v.date]=(on[v.date]||0)+1;
    const wk=Array.from({length:7},(_,i)=>{const x=addD(mon,i),D=toD(x),n=on[x]||0;return`<button data-a="day" data-v="${x}" aria-pressed="${x===ui.day}" class="${n?'has':''} ${x===T?'now':''}" aria-label="${WL[D.getDay()]} ${dm(x)}, ${n} lượt">${WD[D.getDay()]}<b>${D.getDate()}</b><i style="width:${Math.min(n*5,30)}px"></i></button>`}).join('');
    const list=vals('appts').filter(a=>a.date===ui.day).map(a=>({a,v:s.visits[a.id],t:a.time}));
    for(const v of vals('visits'))if(v.date===ui.day&&!s.appts[v.id])list.push({v,t:v.time});
    list.sort((x,y)=>String(x.t).localeCompare(String(y.t)));
    const wait=list.filter(x=>x.a&&!x.v&&x.a.st==='booked'),next=ui.day===T&&wait.length?(wait.find(x=>x.t>=hm())||wait[0]):null;
    const head=title(dl(ui.day),gear)+`<p class="sub">${list.length?`${wait.length} lịch đang chờ, ${list.filter(x=>x.v).length} lượt đã xong`:'Chưa có lịch'}</p>
      <div class="mv"><button class="ic" data-a="day" data-v="${addD(ui.day,-7)}" aria-label="Tuần trước">${ic('l')}</button><span>Tháng ${d.getMonth()+1}/${d.getFullYear()}<input type="date" id="goday" value="${ui.day}" aria-label="Chọn ngày"></span><button class="ic" data-a="day" data-v="${addD(ui.day,7)}" aria-label="Tuần sau">${ic('r')}</button></div><div class="wk">${wk}</div>`;
    const rows=list.map(x=>{const{a,v}=x,o=v||a,st=v?'done':a.st!=='booked'?'off':x===next?'next':'';
      return`<button class="row ap ${st}" data-a="open" data-t="${v?'visit':'appt'}" data-id="${esc(o.id)}"><span class="t">${esc(o.time)}</span><span class="c"><b>${esc(cn(o.cid))}</b><small>${esc(v?what(v):[a.svc,a.dur&&a.dur+' phút'].filter(Boolean).join(', '))}</small>${v?`<span class="tag">Đã xong, ${vnd(v.total)}</span>`:a.st==='cancel'?'<small>Đã huỷ</small>':a.st==='noshow'?'<small>Khách không đến</small>':''}</span></button>`}).join('');
    const first=!vals('customers').length&&!vals('appts').length&&!vals('visits').length;
    return{head,body:rows?rows+`<p>${btn('fVisit','','Khách vãng lai, tính tiền ngay','w')}</p>`
      :empty(first?'Bắt đầu từ lịch hẹn đầu tiên':'Ngày này còn trống',first?'Đặt lịch xong, khách và dịch vụ sẽ tự được lưu lại cho lần sau.':'Đặt lịch mới hoặc tính tiền cho khách vãng lai.',`<div class="btns">${btn('fAppt','','Đặt lịch','p')}${btn('fVisit','','Tính tiền ngay')}${first&&!Store.demo?btn('demoOn','','Xem thử với dữ liệu mẫu','w'):''}</div>`)};
  },
  'lich-su'(){
    const inM=x=>x.date?.startsWith(ui.mon),vs=vals('visits').filter(inM),ps=vals('pays').filter(inM),ms=vals('moves').filter(inM);
    const sum=(a,f)=>a.reduce((t,x)=>t+num(f(x)),0),rev=sum(vs,v=>v.total),got=sum(vs,v=>v.paid)+sum(ps.filter(p=>p.k==='c'&&p.type==='pay'),p=>p.amt);
    const head=title('Lịch sử',gear)+monBar()+`<p class="big">${vnd(rev)}</p><p class="sub">Doanh thu từ ${vs.length} lượt khách</p><div class="fig"><div><span>Tiền đã thu</span><b>${vnd(got)}</b></div><div><span>Ghi nợ trong tháng</span><b>${vnd(sum(vs,v=>Math.max(0,num(v.total)-num(v.paid))))}</b></div></div>`;
    let ev=[];if(ui.hf==='all'||ui.hf==='v')ev.push(...vs.map(v=>['visits',v]));if(ui.hf==='all'||ui.hf==='p')ev.push(...ps.map(v=>['pays',v]));if(ui.hf==='all'||ui.hf==='m')ev.push(...ms.map(v=>['moves',v]));
    const q=norm(ui.q);if(q)ev=ev.filter(([k,x])=>norm([...evText(k,x),...evCodes(k,x)].join(' ')).includes(q));
    ev.sort((a,b)=>b[1].date.localeCompare(a[1].date)||num(b[1].at)-num(a[1].at));
    let last='',h='';for(const[k,x]of ev){if(x.date!==last){last=x.date;const t=sum(vs.filter(v=>v.date===last),v=>v.total);h+=`<p class="day"><span>${dl(last)}</span>${t?`<span>${vnd(t)}</span>`:''}</p>`}h+=evRow(k,x)}
    return{head,body:h||empty(q?'Không tìm thấy':'Tháng này chưa có gì',q?'Thử tên khác hoặc chuyển sang tháng khác.':'Mỗi lần tính tiền, thu nợ hay nhập xuất kho sẽ hiện ở đây.')};
  },
  khach(){
    const c=C(),T=ymd(),all=vals('customers').filter(x=>!x.off),q=norm(ui.q),ph=digits(ui.q);
    const list=all.filter(x=>(!q||norm(x.name).includes(q)||norm(x.code).includes(q)||ph&&String(x.phone).replace(/\D/g,'').includes(ph))&&(ui.cf==='all'||ui.cf==='owe'&&debt(x.id)>0||ui.cf==='bday'&&x.bday?.slice(5,7)===T.slice(5,7)||ui.cf==='old'&&c.cust[x.id]?.last&&c.cust[x.id].last<addD(T,-45)));
    list.sort((a,b)=>a.name.trim().split(' ').at(-1).localeCompare(b.name.trim().split(' ').at(-1),'vi')||a.name.localeCompare(b.name,'vi'));
    const head=title('Khách hàng',gear)+`<p class="sub">${all.length} khách, ${all.filter(x=>c.cust[x.id]?.last.startsWith(T.slice(0,7))).length} người đã đến trong tháng này</p>`;
    return{head,body:list.map(x=>{const u=c.cust[x.id],o=debt(x.id);return`<button class="row" data-a="open" data-t="cust" data-id="${esc(x.id)}"><span class="m"><b>${esc(x.name)}</b><small>${esc([x.code,x.phone||'Chưa có số điện thoại'].filter(Boolean).join(', '))}</small></span><span class="r">${o>0?`<span class="owe">Nợ ${vnd(o)}</span>`:''}<small>${ui.cf==='bday'?'Sinh '+esc(x.bday.slice(8)+'/'+x.bday.slice(5,7)):u?`${u.n} lượt, ${dm(u.last)}`:'Chưa đến lần nào'}</small></span></button>`}).join('')
      ||empty(all.length?'Không có khách phù hợp':'Chưa có khách nào',all.length?'Thử bỏ bớt bộ lọc hoặc tìm tên khác.':'Thêm tên và số điện thoại, hoặc cứ đặt lịch, khách mới sẽ tự được lưu.')};
  },
  kho(){
    const st=C().stock,all=vals('products').filter(p=>!p.off),q=norm(ui.q),low=p=>(st[p.id]||0)<=num(p.min);
    const list=all.filter(p=>(!q||norm(p.name).includes(q)||norm(p.code).includes(q))&&(ui.pf==='all'||low(p))).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
    const head=title('Kho sản phẩm',gear)+`<p class="big">${vnd(all.reduce((t,p)=>t+Math.max(0,st[p.id]||0)*num(p.cost),0))}</p><p class="sub">Giá trị hàng tồn theo giá nhập gần nhất, ${all.filter(low).length} sản phẩm sắp hết</p>`;
    return{head,body:list.map(p=>`<button class="row" data-a="open" data-t="prod" data-id="${esc(p.id)}"><span class="m"><b>${esc(p.name)}</b><small>${esc(p.code?p.code+', ':'')}${p.price?'bán '+vnd(p.price):'chỉ dùng tại spa'}</small></span><span class="r"><span class="${low(p)?'owe':''}">${qty(st[p.id])} ${esc(p.unit)}</span>${low(p)?`<small class="owe">${(st[p.id]||0)<=0?'Hết hàng':'Sắp hết'}</small>`:''}</span></button>`).join('')
      ||empty(all.length?'Không có sản phẩm phù hợp':'Kho đang trống',all.length?'Thử bỏ bộ lọc hoặc tìm tên khác.':'Thêm sản phẩm kèm số lượng đang có. Bán cho khách thì kho tự trừ.')};
  },
  'cong-no'(){
    const b=C().bal,tot=k=>Object.values(b[k]).reduce((t,x)=>t+Math.max(0,x.amt),0),k=ui.df;
    const head=title('Công nợ',gear)+`<div class="fig"><div><span>Khách nợ mình</span><b class="big">${vnd(tot('c'))}</b></div><div><span>Mình nợ nhà cung cấp</span><b class="big">${vnd(tot('s'))}</b></div></div>`;
    const list=Object.entries(b[k]).filter(([,x])=>x.amt!==0).map(([ref,x])=>({ref,...x,name:k==='c'?cn(ref):C().sup[ref]||ref,code:k==='c'?code('customers',ref):''})).filter(x=>!ui.q||norm(x.name+' '+x.code).includes(norm(ui.q))).sort((x,y)=>y.amt-x.amt);
    return{head,body:list.map(x=>`<button class="row" data-a="open" data-t="led" data-k="${k}" data-id="${esc(x.ref)}"><span class="m"><b>${esc(x.name)}</b><small>${x.code?esc(x.code)+', ':''}${x.amt>0?'nợ từ '+dl(x.since).toLowerCase():k==='c'?'khách trả dư':'mình trả dư'}</small></span><span class="r ${x.amt>0?'owe':''}">${vnd(Math.abs(x.amt))}</span></button>`).join('')
      ||empty('Không có khoản nợ nào',k==='c'?'Khi tính tiền mà khách trả thiếu, phần còn lại tự vào đây.':'Khi nhập hàng mà chưa trả đủ, phần còn lại tự vào đây.')};
  }
};
const TOOLS={lich:()=>'','lich-su':()=>find('Tìm khách, dịch vụ, sản phẩm, mã')+chips('hf',ui.hf,[['all','Tất cả'],['v','Dịch vụ'],['p','Thu, trả nợ'],['m','Nhập xuất kho']]),
  khach:()=>find('Tìm tên, mã khách hoặc số điện thoại')+chips('cf',ui.cf,[['all','Tất cả'],['owe','Còn nợ'],['old','Lâu chưa đến'],['bday','Sinh nhật tháng này']]),
  kho:()=>find('Tìm tên hoặc mã sản phẩm')+chips('pf',ui.pf,[['all','Tất cả'],['low','Sắp hết']]),
  'cong-no':()=>chips('df',ui.df,[['c','Khách nợ'],['s','Nợ nhà cung cấp']])+find('Tìm tên hoặc mã khách')};
const find=p=>`<input id="q" type="search" autocomplete="off" placeholder="${p}" aria-label="${p}" value="${esc(ui.q)}">`;
const evCodes=(k,x)=>k==='visits'?[code('customers',x.cid),...(x.items||[]).map(i=>code('products',i.pid))]:k==='pays'?[code('customers',x.ref)]:[code('products',x.pid)];
function evText(k,x){
  if(k==='visits')return[cn(x.cid),what(x)];
  if(k==='pays'){const n=x.k==='c'?cn(x.ref):x.name||x.ref;return[n,(x.type==='charge'?(x.k==='c'?'Ghi nợ thêm':'Ghi nợ nhà cung cấp'):x.k==='c'?'Khách trả nợ':'Trả nợ nhà cung cấp')+(x.note?', '+x.note:'')]}
  return[pn(x.pid),(x.type==='in'?'Nhập kho':x.type==='out'?'Xuất kho':'Kiểm kho')+(x.sup?', '+x.sup:'')+(x.note?', '+x.note:'')];
}
function evRow(k,x){
  const[a,b]=evText(k,x),o=num(x.total)-num(x.paid);
  const r=k==='visits'?vnd(x.total)+(o>0?`<small class="owe">Nợ ${vnd(o)}</small>`:''):k==='pays'?vnd(x.amt):`${x.type==='out'?'-':x.qty>0?'+':''}${qty(x.qty)}<small>${x.type==='in'?vnd(x.total):''}</small>`;
  return`<button class="row" data-a="open" data-t="${k==='visits'?'visit':'ev'}" data-k="${k}" data-id="${esc(x.id)}"><span class="m"><b>${esc(a)}</b><small>${esc(b)}</small></span><span class="r">${r}</span></button>`;
}

/* ---------- Tờ chi tiết ---------- */
const kv=a=>`<div class="kv">${a.map(([k,v,c])=>`<div><span>${k}</span><b class="${c||''}">${v}</b></div>`).join('')}</div>`;
const D={
  appt({id}){const a=S().appts[id];if(!a)return null;const c=S().customers[a.cid]||{},o=debt(a.cid);
    return[cn(a.cid),`<p>${dl(a.date)} lúc ${esc(a.time)}${a.dur?', '+a.dur+' phút':''}</p>${kv([['Dịch vụ',esc(a.svc||'Chưa ghi')],['Giá dự kiến',vnd(a.price)],...(o>0?[['Đang nợ',vnd(o),'owe']]:[])])}${a.note?`<p>${esc(a.note)}</p>`:''}${c.note?`<p><small>Lưu ý về khách: ${esc(c.note)}</small></p>`:''}${phone(c)}
    <div class="btns">${a.st==='booked'?btn('done',id,'Làm xong, tính tiền','p w')+btn('fAppt',id,'Sửa hoặc dời lịch')+btn('remind',id,'Chép tin nhắc hẹn')+btn('st',id+'|noshow','Khách không đến')+btn('st',id+'|cancel','Huỷ lịch'):btn('st',id+'|booked','Khôi phục lịch','p w')+btn('fAppt',id,'Sửa')+btn('del','appts|'+id,'Xoá hẳn')}${btn('open2','cust|'+a.cid,'Xem hồ sơ khách','w')}</div>`]},
  visit({id}){const v=S().visits[id];if(!v)return null;const o=num(v.total)-num(v.paid);
    return[cn(v.cid),`<p>${dl(v.date)} lúc ${esc(v.time)}</p>${[...(v.lines||[]).map(l=>[l.n,l.p]),...(v.items||[]).map(i=>[i.n+' × '+qty(i.q),i.q*i.p])].map(([n,p])=>`<div class="row"><span class="m">${esc(n)}</span><span class="r">${vnd(p)}</span></div>`).join('')}${v.disc?`<div class="row"><span class="m">Giảm giá</span><span class="r">-${vnd(v.disc)}</span></div>`:''}<div class="sum"><span>Tổng tiền</span><b>${vnd(v.total)}</b></div><p>Khách trả ${vnd(v.paid)}${v.paid?', '+esc(v.how).toLowerCase():''}${o>0?`. <span class="owe">Ghi nợ ${vnd(o)}</span>`:''}</p>${v.note?`<p><small>${esc(v.note)}</small></p>`:''}
    <div class="btns">${btn('fVisit',id,'Sửa')}${btn('del','visits|'+id,'Xoá phiếu')}${btn('open2','cust|'+v.cid,'Xem hồ sơ khách','w')}</div>`]},
  cust({id}){const x=S().customers[id];if(!x)return null;const u=C().cust[id],o=debt(id),T=ymd();
    const vs=vals('visits').filter(v=>v.cid===id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),ap=vals('appts').filter(a=>a.cid===id&&a.st==='booked'&&!S().visits[a.id]&&a.date>=T).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    return[x.name,`<p><span class="tag">Mã khách ${esc(x.code)}</span></p>${phone(x)}${kv([['Đã chi',vnd(u?.spent||0)],['Số lượt',u?.n||0],[o<0?'Trả dư':'Đang nợ',vnd(Math.abs(o)),o>0?'owe':'']])}${x.bday?`<p>Sinh nhật ${esc(x.bday.split('-').reverse().join('/'))}</p>`:''}${x.note?`<p>${esc(x.note)}</p>`:''}
    <div class="btns">${btn('fAppt','c:'+id,'Đặt lịch','p')}${btn('fVisit','c:'+id,'Tính tiền')}${o>0?btn('fPay','c|pay|'+id,'Thu nợ','w'):''}${btn('fCust',id,'Sửa')}${btn('delc',id,'Xoá khách')}</div>
    ${ap.length?'<h3>Lịch sắp tới</h3>'+ap.map(a=>`<button class="row" data-a="open" data-t="appt" data-id="${esc(a.id)}"><span class="m"><b>${dl(a.date)}, ${esc(a.time)}</b><small>${esc(a.svc)}</small></span></button>`).join(''):''}
    <h3>Các lần đã đến</h3>${vs.map(v=>`<button class="row" data-a="open" data-t="visit" data-id="${esc(v.id)}"><span class="m"><b>${dl(v.date)}</b><small>${esc(what(v))}</small></span><span class="r">${vnd(v.total)}${v.total>v.paid?`<small class="owe">Ghi nợ ${vnd(v.total-v.paid)}</small>`:''}</span></button>`).join('')||'<p><small>Chưa có lần nào.</small></p>'}`]},
  prod({id}){const p=S().products[id];if(!p)return null;const n=C().stock[id]||0;
    const h=[...vals('moves').filter(m=>m.pid===id).map(m=>({k:'moves',id:m.id,d:m.date,at:m.at,t:m.type==='in'?'Nhập kho':m.type==='out'?'Xuất kho':'Kiểm kho',s:[m.sup,m.note].filter(Boolean).join(', '),q:(m.type==='out'?-1:1)*m.qty})),...vals('visits').flatMap(v=>(v.items||[]).filter(i=>i.pid===id).map(i=>({k:'visits',id:v.id,d:v.date,at:v.at,t:'Bán cho khách',s:cn(v.cid),q:-i.q})))].sort((a,b)=>b.d.localeCompare(a.d)||num(b.at)-num(a.at));
    return[p.name,`<p><span class="tag">Mã sản phẩm ${esc(p.code)}</span></p>${kv([['Còn trong kho',qty(n)+' '+esc(p.unit),n<=p.min?'owe':''],['Giá nhập',vnd(p.cost)],['Giá bán',vnd(p.price)]])}<div class="btns">${btn('fMove','in|'+id,'Nhập kho','p')}${btn('fMove','out|'+id,'Xuất kho')}${btn('fMove','adj|'+id,'Kiểm kho')}${btn('fProd',id,'Sửa')}${btn('delp',id,'Ngừng bán, ẩn khỏi kho','w')}</div>
    <h3>Thẻ kho</h3>${h.map(m=>`<button class="row" data-a="open" data-t="${m.k==='visits'?'visit':'ev'}" data-k="${m.k}" data-id="${esc(m.id)}"><span class="m"><b>${m.t}</b><small>${dl(m.d)}${m.s?', '+esc(m.s):''}</small></span><span class="r">${m.q>0?'+':''}${qty(m.q)}</span></button>`).join('')||'<p><small>Chưa nhập xuất lần nào.</small></p>'}`]},
  ev({k,id}){const x=S()[k]?.[id];if(!x)return null;const[a,b]=evText(k,x);
    return[a,`<p>${dl(x.date)}</p>${kv(k==='pays'?[['Số tiền',vnd(x.amt)],...(x.type==='pay'?[['Hình thức',esc(x.how)]]:[])]:[['Số lượng',qty(x.qty)],...(x.type==='in'?[['Tiền hàng',vnd(x.total)],['Đã trả',vnd(x.paid)]]:[])])}<p>${esc(b)}</p><div class="btns">${btn('del',k+'|'+id,'Xoá phiếu này','w')}</div>`]},
  led({k,id}){const b=C().bal[k][id]?.amt||0,es=[...(C().led[k][id]||[])].reverse();
    return[k==='c'?cn(id):C().sup[id]||id,`${k==='c'?phone(S().customers[id]||{}):''}${kv([[b<0?'Trả dư':k==='c'?'Khách đang nợ':'Mình đang nợ',vnd(Math.abs(b)),b>0?'owe':'']])}<div class="btns">${b>0?btn('fPay',k+'|pay|'+id,k==='c'?'Thu nợ':'Trả nợ','p'):''}${btn('fPay',k+'|charge|'+id,'Ghi nợ thêm')}</div><h3>Diễn biến</h3>${es.map(e=>{const x=S()[e.kind][e.id];return`<button class="row" data-a="open" data-t="${e.kind==='visits'?'visit':'ev'}" data-k="${e.kind}" data-id="${esc(e.id)}"><span class="m"><b>${dl(e.date)}</b><small>${esc(evText(e.kind,x)[1])}${e.kind==='moves'?', '+esc(pn(x.pid)):''}</small></span><span class="r ${e.amt>0?'owe':''}">${e.amt>0?'+':''}${vnd(e.amt)}</span></button>`}).join('')}`]},
  dfiles({files}){return['Khôi phục từ Drive',`<p><small>Chọn một bản. Ứng dụng chỉ thêm những mục máy này đang thiếu, không ghi đè. Mục bạn đã xoá sau ngày sao lưu có thể hiện lại.</small></p>${files.map(f=>{const d=new Date(f.createdTime),p=f.appProperties||{};return`<button class="row" data-a="dget" data-v="${esc(f.id)}"><span class="m"><b>${dl(ymd(d))}, ${hm(d)}</b><small>${esc(p.khach||0)} khách, ${esc(p.phieu||0)} phiếu tính tiền</small></span><span class="r lk">Khôi phục</span></button>`}).join('')}`]},
  set(){const sv=vals('services').sort((a,b)=>a.name.localeCompare(b.name,'vi'));
    return['Cài đặt',`<h3 id="clt" style="margin-top:6px">Màu giao diện</h3><div class="sw" role="group" aria-labelledby="clt">${Object.entries(COLORS).map(([k,c])=>`<button data-a="color" data-v="${k}" aria-pressed="${k===document.documentElement.dataset.c}"><i style="--a:${c[1]};--b:${c[2]}"></i>${c[0]}</button>`).join('')}</div><h3>Bảng giá dịch vụ</h3>${sv.map(s=>`<button class="row" data-a="fSvc" data-v="${esc(s.id)}"><span class="m"><b>${esc(s.name)}</b><small>${s.dur||60} phút</small></span><span class="r">${vnd(s.price)}</span></button>`).join('')||'<p><small>Dịch vụ bạn gõ khi đặt lịch hoặc tính tiền sẽ tự lưu vào đây.</small></p>'}<p style="margin-top:12px">${btn('fSvc','','Thêm dịch vụ','w')}</p>
    ${Drive.view()}<h3>Sao lưu bằng tệp</h3><p><small>${window.OFFLINE?'Dữ liệu chỉ nằm trên máy này. Hãy sao lưu mỗi tuần, để mất máy vẫn còn sổ.':'Dữ liệu được lưu theo tài khoản Claude của bạn, mở trên máy nào cũng thấy. Nên tải một bản sao lưu mỗi tháng.'}</small></p><div class="btns">${btn('backup','','Tải bản sao lưu')}${btn('csv','','Tải lịch sử cho Excel')}${btn('restore','','Khôi phục từ bản sao lưu','w')}</div><input type="file" id="restoref" accept=".json,application/json" hidden>
    ${Store.demo?'':`<h3>Dùng thử</h3>${btn('demoOn','','Xem với dữ liệu mẫu','w')}`}`]}
};
const phone=c=>c.phone?`<p><a class="lk" href="tel:${esc(String(c.phone).replace(/[^\d+]/g,''))}">${esc(c.phone)}</a> <button class="lk" data-a="copy" data-v="${esc(c.phone)}">Chép số</button></p>`:'';

/* ---------- Biểu mẫu ---------- */
const fd=(l,x)=>`<label class="fd"><span>${l}</span>${x}</label>`;
const inp=(f,k,o={})=>`<input id="f-${k.replace(/\./g,'-')}" data-f="${k}" ${o.money?'data-money':''} ${o.n?'data-n':''} type="${o.type||'text'}" ${o.money?'inputmode="numeric"':o.n?'inputmode="decimal"':''} autocomplete="off" placeholder="${o.ph||''}" ${o.label?`aria-label="${o.label}"`:''} ${o.list?`list="${o.list}"`:''} value="${esc(show(path(f,k),o))}">`;
const show=(v,o)=>v===''||v==null?'':o.money?(+v).toLocaleString('vi-VN'):o.n?String(v).replace('.',','):v;
const path=(o,k)=>k.split('.').reduce((a,b)=>a?.[b],o);
const seg=(k,cur,a)=>`<div class="seg">${a.map(([v,t])=>`<button type="button" data-a="fset" data-k="${k}" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
const picker=f=>`${fd('Khách hàng',inp(f,'cname',{ph:'Gõ tên, mã khách hoặc số điện thoại'}))}<div class="sug" data-live="sug"></div>`;
const svcChips=a=>{const sv=vals('services');if(!sv.length)return'';const n={};for(const v of vals('visits'))for(const l of v.lines||[])n[key(l.n)]=(n[key(l.n)]||0)+1;return`<div class="chips wrap">${sv.sort((x,y)=>(n[key(y.name)]||0)-(n[key(x.name)]||0)).map(s=>`<button type="button" data-a="${a}" data-v="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>`};
const paySeg=(f,a)=>`<span class="lb" style="margin-top:16px">${a}</span>${seg('pm',f.pm,[['full','Trả đủ'],['part','Trả một phần'],['none','Ghi nợ hết']])}${f.pm==='part'?fd('Số tiền trả',inp(f,'paid',{money:1})):''}`;
const vTotal=f=>Math.max(0,f.lines.reduce((t,l)=>t+num(l.p),0)+f.items.reduce((t,i)=>t+num(i.q)*num(i.p),0)-num(f.disc));
const paidOf=(f,t)=>f.pm==='full'?t:f.pm==='none'?0:num(f.paid);
const need=(c,m)=>{if(!c)throw m};
const F={
  fAppt:{t:f=>f.edit?'Sửa lịch hẹn':'Đặt lịch hẹn',ok:'Lưu lịch',b:f=>`${picker(f)}<div class="g2">${fd('Ngày',inp(f,'date',{type:'date'}))}${fd('Giờ',inp(f,'time',{type:'time'}))}</div><p class="owe" data-live="clash"></p>${fd('Dịch vụ',inp(f,'svc',{ph:'Ví dụ: Chăm sóc da mặt'}))}${svcChips('pickSvc')}<div class="g2">${fd('Giá dự kiến',inp(f,'price',{money:1}))}${fd('Số phút',inp(f,'dur',{n:1}))}</div>${fd('Ghi chú',`<textarea id="f-note" data-f="note">${esc(f.note)}</textarea>`)}`,
    async save(f){need(f.date&&f.time,'Hãy chọn ngày và giờ hẹn.');const cid=await saveCust(f);await Store.put('appts',{[f.id]:{cid,date:f.date,time:f.time,dur:num(f.dur)||60,svc:f.svc.trim(),price:num(f.price),note:f.note.trim(),st:f.st,at:f.at}});await learn([{n:f.svc,p:f.price}],num(f.dur)||60);ui.day=f.date;return'Đã lưu lịch '+f.time+' '+dl(f.date).toLowerCase()}},
  fVisit:{t:f=>f.edit?'Sửa phiếu':'Tính tiền',ok:'Lưu phiếu',b:f=>`${picker(f)}<div class="g2">${fd('Ngày',inp(f,'date',{type:'date'}))}${fd('Giờ',inp(f,'time',{type:'time'}))}</div>
    <h3>Dịch vụ</h3>${svcChips('addSvc')}${f.lines.map((l,i)=>`<div class="ln">${inp(f,`lines.${i}.n`,{ph:'Tên dịch vụ',label:'Tên dịch vụ'})}${inp(f,`lines.${i}.p`,{money:1,ph:'Giá',label:'Giá dịch vụ'})}<button type="button" class="ic" data-a="rm" data-k="lines" data-v="${i}" aria-label="Bỏ dòng này">${ic('x')}</button></div>`).join('')}<button type="button" class="lk" data-a="addSvc" data-v="">Thêm dòng dịch vụ</button>
    <h3>Sản phẩm bán kèm</h3>${f.items.map((l,i)=>`<div class="ln it"><span class="n">${esc(l.n)}<small data-live="st${i}"></small></span>${inp(f,`items.${i}.q`,{n:1,label:'Số lượng '+esc(l.n)})}${inp(f,`items.${i}.p`,{money:1,label:'Đơn giá '+esc(l.n)})}<button type="button" class="ic" data-a="rm" data-k="items" data-v="${i}" aria-label="Bỏ sản phẩm này">${ic('x')}</button></div>`).join('')}${vals('products').some(p=>!p.off)?`<select id="f-additem" data-additem aria-label="Thêm sản phẩm" style="margin-top:8px"><option value="">Chọn sản phẩm để thêm</option>${vals('products').filter(p=>!p.off).sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(p=>`<option value="${esc(p.id)}">${esc(p.code?p.code+' ':'')}${esc(p.name)} (còn ${qty(C().stock[p.id])})</option>`).join('')}</select>`:'<p><small>Chưa có sản phẩm nào trong kho.</small></p>'}
    ${fd('Giảm giá',inp(f,'disc',{money:1,ph:'0'}))}<div class="sum"><span>Tổng tiền</span><b data-live="total"></b></div>${paySeg(f,'Khách trả')}<p class="owe" data-live="rest"></p>${f.pm!=='none'?`<div style="margin-top:12px">${seg('how',f.how,HOW.map(h=>[h,h]))}</div>`:''}${fd('Ghi chú',`<textarea id="f-note" data-f="note">${esc(f.note)}</textarea>`)}`,
    async save(f){const lines=f.lines.filter(l=>l.n.trim()||num(l.p)).map(l=>({n:l.n.trim()||'Dịch vụ',p:num(l.p)})),items=f.items.map(i=>({...i,q:num(i.q),p:num(i.p)}));need(lines.length||items.length,'Hãy thêm ít nhất một dịch vụ hoặc sản phẩm.');need(items.every(i=>i.q>0),'Số lượng sản phẩm phải lớn hơn 0.');
      const total=vTotal(f),paid=paidOf(f,total);need(num(f.disc)<=total+num(f.disc)&&num(f.disc)<=lines.reduce((t,l)=>t+l.p,0)+items.reduce((t,i)=>t+i.q*i.p,0),'Giảm giá đang lớn hơn tiền hàng.');need(paid<=total,'Số tiền trả đang lớn hơn tổng tiền.');if(f.auto){f.date=ymd();f.time=hm()}need(f.date&&f.time,'Hãy chọn ngày và giờ.');
      const cid=await saveCust(f);await Store.put('visits',{[f.id]:{cid,date:f.date,time:f.time,lines,items,disc:num(f.disc),total,paid,how:f.how,note:f.note.trim(),at:f.at}});await learn(lines,60);return total>paid?`Đã lưu, ghi nợ ${vnd(total-paid)}`:'Đã lưu phiếu '+vnd(total)}},
  fCust:{t:f=>f.edit?'Sửa khách hàng':'Thêm khách hàng',ok:'Lưu khách',b:f=>`${fd('Mã khách',inp(f,'code'))}${fd('Tên khách',inp(f,'name'))}${fd('Số điện thoại',inp(f,'phone',{type:'tel'}))}${fd('Ngày sinh',inp(f,'bday',{type:'date'}))}${fd('Lưu ý về da, dị ứng, sở thích',`<textarea id="f-note" data-f="note">${esc(f.note)}</textarea>`)}`,
    async save(f){need(f.name.trim(),'Hãy nhập tên khách.');const p=f.phone.replace(/\D/g,''),d=p&&vals('customers').find(c=>!c.off&&c.id!==f.id&&String(c.phone).replace(/\D/g,'')===p);need(!d,d&&`Số này đã có ở khách ${d.name}.`);await Store.put('customers',{[f.id]:{code:useCode('customers',f),name:f.name.trim(),phone:f.phone.trim(),bday:f.bday,note:f.note.trim(),off:false,at:f.at}});return'Đã lưu khách '+f.name.trim()}},
  fProd:{t:f=>f.edit?'Sửa sản phẩm':'Thêm sản phẩm',ok:'Lưu sản phẩm',b:f=>`${fd('Mã sản phẩm',inp(f,'code'))}${fd('Tên sản phẩm',inp(f,'name'))}<div class="g2">${fd('Đơn vị',inp(f,'unit',{ph:'chai, hộp, gói'}))}${f.edit?'':fd('Đang có sẵn',inp(f,'q0',{n:1,ph:'0'}))}${fd('Giá nhập',inp(f,'cost',{money:1}))}${fd('Giá bán',inp(f,'price',{money:1,ph:'Để trống nếu không bán'}))}${fd('Báo sắp hết khi còn',inp(f,'min',{n:1,ph:'0'}))}</div>`,
    async save(f){need(f.name.trim(),'Hãy nhập tên sản phẩm.');need(num(f.q0)>=0&&num(f.min)>=0,'Số lượng không được âm.');await Store.put('products',{[f.id]:{code:useCode('products',f),name:f.name.trim(),unit:f.unit.trim(),cost:num(f.cost),price:num(f.price),min:num(f.min),off:false,at:f.at}});if(!f.edit&&num(f.q0))await Store.put('moves',{[f.mid]:{pid:f.id,type:'adj',qty:num(f.q0),cost:num(f.cost),total:0,paid:0,sup:'',date:ymd(),note:'Tồn ban đầu',at:f.at}});return'Đã lưu '+f.name.trim()}},
  fMove:{t:f=>({in:'Nhập kho',out:'Xuất kho',adj:'Kiểm kho'})[f.type]+': '+pn(f.pid),ok:'Lưu phiếu kho',b:f=>`<p><small>Đang còn ${qty(C().stock[f.pid])} ${esc(S().products[f.pid]?.unit)}</small></p>${fd({in:'Số lượng nhập',out:'Số lượng xuất',adj:'Số lượng đếm được thực tế'}[f.type],inp(f,'qty',{n:1}))}${f.type==='in'?`${fd('Giá nhập một đơn vị',inp(f,'cost',{money:1}))}${fd('Nhà cung cấp',inp(f,'sup',{list:'sups',ph:'Bắt buộc nếu còn nợ tiền hàng'}))}<datalist id="sups">${[...new Set(Object.values(C().sup))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist><div class="sum"><span>Tiền hàng</span><b data-live="total"></b></div>${paySeg(f,'Mình đã trả')}`:''}${fd('Ngày',inp(f,'date',{type:'date'}))}${fd('Ghi chú',inp(f,'note',{ph:f.type==='out'?'Dùng tại spa, hỏng, hết hạn':''}))}`,
    async save(f){const now=C().stock[f.pid]||0;let q=num(f.qty);need(f.qty!=='','Hãy nhập số lượng.');need(f.type==='adj'?q>=0:q>0,'Số lượng chưa đúng.');need(f.type!=='out'||q<=now,`Trong kho chỉ còn ${qty(now)}.`);need(f.date,'Hãy chọn ngày.');
      if(f.type==='adj'){q=Math.round((q-now)*1000)/1000;need(q!==0,'Số đếm được khớp với sổ, không cần chỉnh.')}
      const total=f.type==='in'?q*num(f.cost):0,paid=f.type==='in'?paidOf(f,total):0;need(paid<=total,'Số tiền trả đang lớn hơn tiền hàng.');need(total===paid||f.sup.trim(),'Còn nợ tiền hàng thì cần ghi tên nhà cung cấp.');
      await Store.put('moves',{[f.id]:{pid:f.pid,type:f.type,qty:q,cost:num(f.cost),total,paid,sup:f.type==='in'?f.sup.trim():'',date:f.date,note:f.note.trim(),at:f.at}});
      const p=S().products[f.pid];if(f.type==='in'&&num(f.cost)&&p&&p.cost!==num(f.cost))await Store.put('products',{[f.pid]:{...p,cost:num(f.cost)}});return'Đã lưu phiếu kho'}},
  fPay:{t:f=>f.type==='pay'?(f.k==='c'?'Thu nợ':'Trả nợ')+(f.ref?': '+(f.k==='c'?cn(f.ref):f.name):''):'Ghi nợ',ok:'Lưu',b:f=>`${f.fixed?`<p><small>${f.type==='pay'?'Đang nợ '+vnd(C().bal[f.k][f.ref]?.amt||0):esc(f.k==='c'?cn(f.ref):f.name)}</small></p>`:seg('k',f.k,[['c','Khách nợ mình'],['s','Mình nợ nhà cung cấp']])+(f.k==='c'?picker(f):fd('Nhà cung cấp',inp(f,'name')))}${fd('Số tiền',inp(f,'amt',{money:1}))}${f.type==='pay'?`${btn('all','','Điền hết số nợ','')}<div style="margin-top:12px">${seg('how',f.how,HOW.map(h=>[h,h]))}</div>`:''}${fd('Ngày',inp(f,'date',{type:'date'}))}${fd('Ghi chú',inp(f,'note',{ph:f.type==='charge'?'Ví dụ: nợ cũ trước khi dùng sổ này':''}))}`,
    async save(f){const a=num(f.amt);need(a>0,'Hãy nhập số tiền.');need(f.date,'Hãy chọn ngày.');let ref=f.ref;if(!f.fixed){if(f.k==='c')ref=await saveCust(f);else{need(f.name.trim(),'Hãy nhập tên nhà cung cấp.');ref=key(f.name)}}
      const b=C().bal[f.k][ref]?.amt||0;need(f.type!=='pay'||a<=b,`Số nợ chỉ còn ${vnd(b)}.`);await Store.put('pays',{[f.id]:{k:f.k,ref,name:f.k==='s'?f.name.trim():'',type:f.type,amt:a,how:f.type==='pay'?f.how:'',date:f.date,note:f.note.trim(),at:f.at}});return f.type==='pay'?`Đã ghi ${vnd(a)}, còn nợ ${vnd(b-a)}`:'Đã ghi nợ '+vnd(a)}},
  fSvc:{t:f=>f.edit?'Sửa dịch vụ':'Thêm dịch vụ',ok:'Lưu dịch vụ',b:f=>`${fd('Tên dịch vụ',inp(f,'name'))}<div class="g2">${fd('Giá',inp(f,'price',{money:1}))}${fd('Số phút',inp(f,'dur',{n:1}))}</div>${f.edit?`<p style="margin-top:14px">${btn('del','services|'+f.id,'Xoá khỏi bảng giá','w')}</p>`:''}`,
    async save(f){need(f.name.trim(),'Hãy nhập tên dịch vụ.');await Store.put('services',{[f.id]:{name:f.name.trim(),price:num(f.price),dur:num(f.dur)||60,at:f.at}});return'Đã lưu dịch vụ'}}
};
// Để trống thì tự cấp mã. Mã của khách hay sản phẩm đã xoá vẫn được giữ, không dùng lại.
function useCode(kind,f){
  const c=cleanCode(f.code);need(c.length<=20,'Mã chỉ nên dài tối đa 20 ký tự.');if(!c)return nextCode(kind,S()[kind]);
  const d=vals(kind).find(x=>x.id!==f.id&&x.code===c);need(!d,d&&`Mã ${c} đã dùng cho ${d.name}${d.off?' (đã xoá)':''}.`);return c;
}
const active=()=>vals('customers').filter(c=>!c.off);
async function saveCust(f){
  if(f.cid)return f.cid;const n=f.cname.trim();need(n,'Hãy nhập tên khách.');
  const same=active().filter(c=>key(c.name)===key(n)&&c.id!==f.ncid);
  need(!same.length||f.isnew,'Đã có khách trùng tên. Hãy chọn trong danh sách gợi ý, hoặc bấm tạo khách mới.');
  await Store.put('customers',{[f.ncid]:{code:code('customers',f.ncid)||nextCode('customers',S().customers),name:n,phone:(f.phone||'').trim(),bday:'',note:'',off:false,at:f.at}});return f.ncid;
}
async function learn(lines,dur){const have=new Set(vals('services').map(s=>key(s.name))),r={};for(const l of lines)if(l.n?.trim()&&num(l.p)&&!have.has(key(l.n))){have.add(key(l.n));r[newId()]={name:l.n.trim(),price:num(l.p),dur,at:Date.now()}}if(Object.keys(r).length)await Store.put('services',r)}
const base=(o,x)=>({id:o?.id||newId(),edit:!!o,at:o?.at||Date.now(),note:o?.note||'',...x});
const custF=cid=>({cid:cid||'',cname:cid?cn(cid):'',phone:'',ncid:newId(),isnew:false});
const NEW={
  fAppt(v){const c=v.startsWith('c:')?v.slice(2):'',o=S().appts[v];if(o)return base(o,{...custF(o.cid),date:o.date,time:o.time,dur:o.dur,svc:o.svc,price:o.price,st:o.st});
    const T=ymd(),d=ui.tab==='lich'&&ui.day>=T?ui.day:T,h=new Date().getHours()+1;return base(null,{...custF(c),date:d,time:pad(d===T&&h<21?Math.max(h,8):9)+':00',dur:60,svc:'',price:'',st:'booked'})},
  fVisit(v){const c=v.startsWith('c:')?v.slice(2):'',o=S().visits[v];if(o)return base(o,{...custF(o.cid),date:o.date,time:o.time,lines:structuredClone(o.lines||[]),items:structuredClone(o.items||[]),disc:o.disc||'',pm:o.paid>=o.total?'full':o.paid?'part':'none',paid:o.paid,how:o.how||HOW[0],auto:false});
    return base(null,{...custF(c),date:ymd(),time:hm(),auto:true,lines:vals('services').length?[]:[{n:'',p:''}],items:[],disc:'',pm:'full',paid:'',how:HOW[0]})},
  fCust(v){const o=S().customers[v];return base(o,{code:o?.code||nextCode('customers',S().customers),name:o?.name||'',phone:o?.phone||'',bday:o?.bday||''})},
  fProd(v){const o=S().products[v];return base(o,{code:o?.code||nextCode('products',S().products),name:o?.name||'',unit:o?.unit||'',cost:o?.cost||'',price:o?.price||'',min:o?.min||'',q0:'',mid:newId()})},
  fMove(v){const[type,pid]=v.split('|');return base(null,{type,pid,qty:'',cost:S().products[pid]?.cost||'',sup:vals('moves').filter(m=>m.pid===pid&&m.sup).sort((a,b)=>b.at-a.at)[0]?.sup||'',pm:'full',paid:'',date:ymd()})},
  fPay(v){const[k,type,...r]=v.split('|'),ref=r.join('|');return base(null,{...custF(''),k:k||'c',type:type||'charge',ref,fixed:!!ref,name:k==='s'?C().sup[ref]||ref:'',amt:'',how:HOW[0],date:ymd()})},
  fSvc(v){const o=S().services[v];return base(o,{name:o?.name||'',price:o?.price||'',dur:o?.dur||60})}
};
function live(){
  const s=cur();if(!s?.f)return;const f=s.f,L={};
  if('cname'in f){
    const q=norm(f.cname),ph=digits(f.cname);
    if(!f.cid&&q){const m=active().filter(c=>norm(c.name).includes(q)||norm(c.code).includes(q)||ph.length>2&&String(c.phone).replace(/\D/g,'').includes(ph)).slice(0,5);
      L.sug=f.isnew||!m.length?`<p>Khách mới, sẽ được lưu vào danh sách.</p>`:m.map(c=>`<button type="button" data-a="pickC" data-v="${esc(c.id)}"><b>${esc(c.name)}</b> <small>${esc([c.code,c.phone].filter(Boolean).join(', '))}</small></button>`).join('')+`<button type="button" class="lk" data-a="newC">Tạo khách mới “${esc(f.cname)}”</button>`;
      L.isnew=f.isnew||!m.length}
    else L.sug=f.cid&&debt(f.cid)>0?`<p class="owe">Khách đang nợ ${vnd(debt(f.cid))}</p>`:'';
  }
  if(s.t==='fAppt'){const a=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},x=f.date&&f.time&&vals('appts').find(o=>o.id!==f.id&&o.st==='booked'&&!S().visits[o.id]&&o.date===f.date&&a(o.time)<a(f.time)+(num(f.dur)||60)&&a(f.time)<a(o.time)+(o.dur||60));L.clash=x?`Trùng giờ với ${esc(cn(x.cid))} lúc ${esc(x.time)}.`:''}
  if(s.t==='fVisit'){const t=vTotal(f),r=t-paidOf(f,t);L.total=vnd(t);L.rest=r>0?'Ghi nợ '+vnd(r):r<0?'Số tiền trả đang lớn hơn tổng tiền.':'';
    const was={};for(const i of S().visits[f.id]?.items||[])was[i.pid]=(was[i.pid]||0)+num(i.q);
    f.items.forEach((i,n)=>{const have=(C().stock[i.pid]||0)+(was[i.pid]||0);L['st'+n]=num(i.q)>have?`<span class="owe">Kho chỉ còn ${qty(have)}</span>`:`Còn ${qty(have)}`})}
  if(s.t==='fMove'&&f.type==='in')L.total=vnd(num(f.qty)*num(f.cost));
  for(const e of document.querySelectorAll('#sheet [data-live]')){const h=L[e.dataset.live]??'';if(e._h!==h){e._h=h;e.innerHTML=h}}
  const box=$('#newph');if(L.isnew&&!box){const l=document.createElement('label');l.className='fd';l.id='newph';l.innerHTML=`<span>Số điện thoại khách mới</span>${inp(f,'phone',{type:'tel'})}`;$('#sheet [data-live=sug]').after(l)}else if(!L.isnew&&box)box.remove();
}

/* ---------- Vẽ ---------- */
let toolTab='';
function draw(){
  $('#demo').hidden=!Store.demo;
  const note=Store.demo?'':Store.dead||(late&&!Store.ready?'Chưa kết nối được, số liệu có thể chưa mới nhất. Hãy kiểm tra mạng.':'');$('#note').hidden=!note;$('#note').textContent=note;
  const any=KINDS.some(k=>vals(k).length),v=V[ui.tab]();
  if(document.activeElement?.id!=='goday')$('#head').innerHTML=v.head;
  if(toolTab!==ui.tab){toolTab=ui.tab;$('#tools').innerHTML=TOOLS[ui.tab]()}
  $('#body').innerHTML=Store.ready||any?v.body:Store.dead?btn('demoOn','','Xem thử với dữ liệu mẫu','w'):'<p class="empty">Đang mở sổ…</p>';
  $('#nav').innerHTML=TABS.map(([k,t,i])=>`<button data-a="tab" data-v="${k}" ${k===ui.tab?'aria-current="page"':''}>${ic(i)}${t}</button>`).join('');
  $('#fab').textContent=TABS.find(t=>t[0]===ui.tab)[3];$('#fab').hidden=!Store.ready||!!$('#body .empty [data-a=fAppt]');
}
function sheet(keep){
  const s=cur(),d=$('#dlg');
  if(!s){if(d.open)d.close();$('#sheet').innerHTML='';return}
  const y=keep?d.scrollTop:0;let t,b;
  if(s.f){t=F[s.t].t(s.f);b=`<form id="form" novalidate>${F[s.t].b(s.f)}<div class="save"><p class="err" id="err" role="alert"></p><button class="btn p w" id="ok">${F[s.t].ok}</button></div></form>`}
  else{const r=D[s.t](s);if(!r){ui.sheets.pop();return sheet()}[t,b]=r}
  $('#sheet').innerHTML=`<div class="sh"><h2 id="dt" tabindex="-1">${esc(t)}</h2><button class="ic" data-a="close" aria-label="Đóng">${ic('x')}</button></div><div class="sb">${b}</div>`;
  if(!d.open)d.showModal();if(!keep)$('#dt').focus({preventScroll:true});d.scrollTop=y;live();
}
function refresh(){draw();const s=cur();if(!s)return;if(s.f){if(!saving)live()}else sheet(true)}
const push=s=>{ui.sheets.push(s);sheet()},pop=()=>{ui.sheets.pop();sheet()};
let tt;function toast(m,label,fn){$('#toast')?.remove();const e=document.createElement('div');e.id='toast';e.setAttribute('role','status');const p=document.createElement('span');p.textContent=m;e.append(p);if(fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{e.remove();fn()};e.append(b)}($('#dlg').open?$('#dlg'):document.body).append(e);clearTimeout(tt);tt=setTimeout(()=>e.remove(),fn?8000:4000)}
const fail=e=>({quota_exceeded:'Sổ đã đầy, không lưu thêm được. Hãy tải bản sao lưu.',invalid_argument:'Tài khoản này chỉ được xem, không lưu được.',resource_exhausted:'Đang lưu quá nhanh, hãy thử lại sau vài giây.'})[e?.code]||'Chưa lưu được, hãy kiểm tra mạng rồi bấm lưu lại.';
async function write(kind,recs,msg,undo){try{await Store.put(kind,recs);toast(msg,'Hoàn tác',undo&&(()=>write(kind,undo,'Đã hoàn tác')))}catch(e){toast(fail(e))}}

/* ---------- Thao tác ---------- */
const openF=(t,v='')=>{const f=NEW[t](v);push({t,f,was:JSON.stringify(f)})};
const A={
  tab(v){if(ui.tab!==v){ui.tab=v;ui.q=''}history.replaceState(null,'','#'+v);draw();scrollTo(0,0)},
  day(v){ui.day=v;draw()},mon(v){const d=toD(ui.mon+'-01');d.setMonth(d.getMonth()+ +v);ui.mon=ymd(d).slice(0,7);draw()},
  set(v,e){ui[e.dataset.k]=v;for(const b of e.parentNode.children)b.setAttribute('aria-pressed',b===e);draw()},
  fab(){({lich:()=>openF('fAppt'),'lich-su':()=>openF('fVisit'),khach:()=>openF('fCust'),kho:()=>openF('fProd'),'cong-no':()=>openF('fPay',ui.df+'|charge')})[ui.tab]()},
  open(v,e){push({t:e.dataset.t,k:e.dataset.k,id:e.dataset.id})},open2(v){const[t,id]=v.split('|');push({t,id})},
  close(){const s=cur();if(s.f&&saving)return;pop();if(s.f&&JSON.stringify(s.f)!==s.was)toast('Đã đóng, chưa lưu','Mở lại',()=>push(s))},
  done(v){const a=S().appts[v],f={...NEW.fVisit(''),...custF(a.cid),id:a.id,date:a.date,time:a.time,auto:false,lines:a.svc||a.price?[{n:a.svc,p:a.price}]:[{n:'',p:''}]};ui.sheets.pop();push({t:'fVisit',f,was:JSON.stringify(f)})},
  st(v){const[id,st]=v.split('|'),a=S().appts[id];pop();write('appts',{[id]:{...a,st}},{cancel:'Đã huỷ lịch',noshow:'Đã ghi khách không đến',booked:'Đã khôi phục lịch'}[st],{[id]:a})},
  del(v){const[k,id]=v.split('|'),o=S()[k][id];pop();write(k,{[id]:null},'Đã xoá',{[id]:o})},
  delc(v){const c=S().customers[v];if(debt(v)>0)return toast('Khách còn nợ, hãy thu nợ trước khi xoá');pop();write('customers',{[v]:{...c,off:true}},'Đã xoá khách '+c.name,{[v]:c})},
  delp(v){const p=S().products[v];pop();write('products',{[v]:{...p,off:true}},'Đã ẩn '+p.name,{[v]:p})},
  async copy(v){try{await navigator.clipboard.writeText(v);toast('Đã chép')}catch{toast('Máy không cho chép: '+v)}},
  remind(v){const a=S().appts[v];A.copy(`Chào ${cn(a.cid)}, Mei Spa nhắc bạn lịch hẹn ${a.svc?a.svc+' ':''}lúc ${a.time} ${WL[toD(a.date).getDay()].toLowerCase()} ngày ${dm(a.date)}. Nếu cần đổi giờ bạn nhắn lại giúp Mei Spa nhé.`)},
  fset(v,e){cur().f[e.dataset.k]=v;sheet(true)},
  pickC(v){const f=cur().f;f.cid=v;f.cname=cn(v);$('#f-cname').value=f.cname;live()},newC(){cur().f.isnew=true;live();$('#f-phone')?.focus()},
  pickSvc(v){const f=cur().f,s=S().services[v];Object.assign(f,{svc:s.name,price:s.price,dur:s.dur});sheet(true)},
  addSvc(v){const f=cur().f,s=S().services[v];if(s&&f.lines.length===1&&!f.lines[0].n&&!f.lines[0].p)f.lines=[];f.lines.push(s?{n:s.name,p:s.price}:{n:'',p:''});sheet(true);if(!s)$(`#f-lines-${f.lines.length-1}-n`).focus()},
  rm(v,e){cur().f[e.dataset.k].splice(+v,1);sheet(true)},
  all(){const f=cur().f;f.amt=C().bal[f.k][f.ref]?.amt||0;sheet(true)},
  demoOn(){Store.demo=demoData();ui.sheets=[];ui.day=ymd();sheet();Store.changed();scrollTo(0,0)},demoOff(){Store.demo=null;ui.sheets=[];sheet();Store.changed()},
  backup(){if(noDemo())save('mei-spa-sao-luu-'+ymd()+'.json',backupText())},
  bk(){if(Drive.on&&Drive.info){if(cur()?.t!=='set')push({t:'set'});Drive.run('up')}else A.backup()},
  dup(){Drive.run('up')},dlist(){Drive.run('list')},doff(){Drive.off()},dget(v){Drive.restore(v)},
  csv(){if(!noDemo())return;const q=x=>{x=String(x??'');if(/^[=+\-@\t]/.test(x)&&isNaN(x))x="'"+x;return'"'+x.replace(/"/g,'""')+'"'};save('mei-spa-lich-su-'+ymd()+'.csv','\ufeff'+[['Ngày','Giờ','Mã khách','Khách','Mã sản phẩm','Nội dung','Tổng tiền','Đã trả','Ghi nợ','Hình thức','Ghi chú'],...vals('visits').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(v=>[v.date,v.time,code('customers',v.cid),cn(v.cid),(v.items||[]).map(i=>code('products',i.pid)).join(' '),what(v),v.total,v.paid,v.total-v.paid,v.how,v.note])].map(r=>r.map(q).join(',')).join('\r\n'))},
  color(v){setColor(v);try{localStorage.spaColor=v}catch{toast('Máy không cho lưu lựa chọn màu')}sheet(true);$(`.sw [data-v=${v}]`).focus({preventScroll:true})},
  restore(){if(noDemo())$('#restoref').click()}
};
for(const k in F)A[k]=v=>openF(k,v);
const noDemo=()=>{if(Store.demo)toast('Hãy thoát dữ liệu mẫu trước');return !Store.demo};
const backupText=()=>JSON.stringify({app:'spa',v:1,at:ymd(),data:Store.real});
// Chỉ thêm mục còn thiếu, không ghi đè mục đang có trên máy
async function importBackup(text){
  let j;try{j=JSON.parse(text)}catch{}
  if(j?.app!=='spa'||!j.data)throw 'Tệp này không phải bản sao lưu của Mei Spa.';
  let n=0;
  try{for(const k of KINDS){const r={};for(const[id,o]of Object.entries(j.data[k]||{}))if(ID.test(id)&&o&&typeof o==='object'&&!Store.real[k][id]){r[id]=o;n++}if(Object.keys(r).length)await Store.put(k,r)}}catch(e){throw fail(e)}
  return n?`Đã khôi phục ${n} mục còn thiếu`:'Không thiếu mục nào so với bản sao lưu';
}
async function save(filename,data){const d=await window.claude?.use?.('downloads');if(!d)return toast('Máy này không tải được tệp. Hãy mở trang bằng trình duyệt.');try{await d.save({filename,data});toast(window.OFFLINE?'Đã xuất tệp, nhớ cất ở nơi an toàn':'Đã tải '+filename)}catch(e){if(e?.code!=='declined')toast('Chưa tải được tệp, hãy thử lại.')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(saving&&$('#dlg').contains(b))return;if(b.form)e.preventDefault();A[b.dataset.a](b.dataset.v||'',b)});
document.addEventListener('input',e=>{
  const i=e.target;if(i.id==='q'){ui.q=i.value;return draw()}
  const k=i.dataset.f;if(!k)return;const f=cur().f;let v=i.value;
  if('money'in i.dataset){const right=v.slice(i.selectionStart).replace(/\D/g,'').length,d=v.replace(/\D/g,'').slice(0,12);v=d?+d:'';i.value=d?v.toLocaleString('vi-VN'):'';let p=i.value.length,r=right;while(r&&p){p--;if(/\d/.test(i.value[p]))r--}i.setSelectionRange(p,p)}
  else if('n'in i.dataset){const t=v.replace(/[^\d,.]/g,'');if(t!==v)i.value=t;v=t===''?'':num(t.replace(',','.'))}
  const ks=k.split('.'),l=ks.pop();ks.reduce((a,b)=>a[b],f)[l]=v;
  if(k==='cname'){f.cid='';f.isnew=false}if((k==='date'||k==='time')&&'auto'in f)f.auto=false;live();
});
document.addEventListener('change',async e=>{
  const i=e.target;if(i.id==='goday'&&i.value){const v=i.value;i.blur();return A.day(v)}
  if('additem'in i.dataset&&i.value){const p=S().products[i.value],f=cur().f,h=f.items.find(x=>x.pid===p.id);if(h)h.q=num(h.q)+1;else f.items.push({pid:p.id,n:p.name,q:1,p:p.price});return sheet(true)}
  if(i.id==='restoref'&&i.files[0]){try{toast(await importBackup(await i.files[0].text()))}catch(x){toast(typeof x==='string'?x:'Chưa đọc được tệp này.')}finally{i.value=''}}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();if(saving)return;const s=cur(),ok=$('#ok'),err=$('#err');saving=true;ok.disabled=true;ok.textContent='Đang lưu…';err.textContent='';
  const slow=setTimeout(()=>{err.textContent='Mạng đang chậm, vẫn đang chờ lưu.'},10000);let m;
  try{m=await F[s.t].save(s.f)}catch(x){err.textContent=typeof x==='string'?x:fail(x);if(typeof x!=='string')console.error(x)}
  clearTimeout(slow);saving=false;if(m){if(cur()===s)pop();draw();toast(m)}else{ok.disabled=false;ok.textContent=F[s.t].ok}
});
$('#dlg').addEventListener('cancel',e=>{e.preventDefault();if(cur())A.close()});
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg')&&cur()&&!cur().f)pop()});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(V[h]&&h!==ui.tab)A.tab(h)});
let filling=false;
async function fillCodes(){
  if(filling||Store.demo||!Store.ready||Store.dead)return;filling=true;
  try{for(const k in PRE){const r=missingCodes(k,Store.real[k]);if(Object.keys(r).length)await Store.put(k,r)}}catch(e){console.error(e)}
  setTimeout(()=>filling=false,1000);
}
function start(d){
  if(d?.ui&&V[d.ui.tab]){ui={...ui,...d.ui};if(d.demo)Store.demo=d.demo}else{const h=location.hash.slice(1);if(V[h])ui.tab=h}
  // Tờ đang mở chỉ dựng lại khi dữ liệu đã về, vì nó cần tên khách, sản phẩm
  const wait=ui.sheets;if(!Store.demo)ui.sheets=[];else sheet();
  let back=!Store.demo&&wait.length;
  Store.onchange=()=>{if(back&&Store.ready){back=false;ui.sheets=wait;sheet()}if(Store.ready)late=false;refresh();fillCodes();Drive.resume()};
  draw();setTimeout(()=>{if(!Store.ready){late=true;draw()}},10000);Store.start();
}
window.claude?.hot?.snapshot?.(()=>({ui,demo:Store.demo}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
