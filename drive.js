// Sao lưu lên Google Drive của chính người dùng.
// Mã kết nối (OAuth client ID) không phải mật khẩu, để công khai được. Để trống thì phần Drive ẩn đi.
const DRIVE_ID='934493995858-qflvvbn8sdsfdl2kcp0h6doam3378hgu.apps.googleusercontent.com';
const Drive={
  token:null,until:0,msg:'',busy:false,back:null,
  scope:'https://www.googleapis.com/auth/drive.file',   // chỉ thấy tệp do ứng dụng này tạo
  home:location.origin+location.pathname.replace(/index\.html$/,''),
  get on(){return !!DRIVE_ID},
  get info(){try{return JSON.parse(localStorage.spaDrive||'null')}catch{return null}},
  set info(v){try{v?localStorage.spaDrive=JSON.stringify(v):localStorage.removeItem('spaDrive')}catch{}},
  say(m){this.msg=m;if(cur()?.t==='set')sheet(true)},

  // Đọc kết quả đăng nhập ngay khi trang mở, rồi xoá khỏi thanh địa chỉ
  catchReturn(){
    const h=new URLSearchParams(location.hash.slice(1));
    if(!h.has('state')||!(h.has('access_token')||h.has('error')))return;
    history.replaceState(null,'',location.pathname);
    let p=null;try{p=JSON.parse(localStorage.spaDriveWait||'null');localStorage.removeItem('spaDriveWait')}catch{}
    if(!p||p.state!==h.get('state')||Date.now()-p.t>9e5){this.back={err:'Chưa đăng nhập được. Hãy mở Mei Spa từ biểu tượng trên màn hình chính rồi thử lại.'};return}
    if(h.has('error')){this.back={err:h.get('error')==='access_denied'?'Bạn đã huỷ đăng nhập Google.':'Google chưa cho đăng nhập ('+h.get('error')+').'};return}
    if(!(h.get('scope')||this.scope).split(' ').includes(this.scope)){this.back={err:'Hãy đăng nhập lại và tích ô cho phép Mei Spa lưu tệp vào Google Drive.'};return}
    this.token=h.get('access_token');this.until=Date.now()+(num(h.get('expires_in'))||3600)*1000-6e4;this.back={act:p.act};
  },
  login(act){
    const state=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    try{localStorage.spaDriveWait=JSON.stringify({state,act,t:Date.now()})}catch{return this.say('Máy không cho lưu tạm, chưa đăng nhập được.')}
    const q=new URLSearchParams({client_id:DRIVE_ID,redirect_uri:this.home,response_type:'token',scope:this.scope,state});
    const mail=this.info?.mail;if(mail)q.set('login_hint',mail);else q.set('prompt','select_account');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+q);
  },
  async api(url,o={}){
    const stop=new AbortController,t=setTimeout(()=>stop.abort(),60000);
    try{
      const r=await fetch(url,{...o,signal:stop.signal,headers:{...o.headers,Authorization:'Bearer '+this.token}});
      if(r.ok)return r;
      if(r.status===401){this.token=null;throw 'login'}
      const why=(await r.json().catch(()=>null))?.error?.errors?.[0]?.reason;
      throw why==='storageQuotaExceeded'?'Google Drive của bạn đã đầy.':why==='accessNotConfigured'?'Google Drive API chưa được bật cho mã kết nối này.':`Google Drive báo lỗi ${r.status}. Hãy thử lại sau.`;
    }catch(e){throw typeof e==='string'?e:'Không kết nối được Google Drive. Hãy kiểm tra mạng.'}finally{clearTimeout(t)}
  },
  find(kind,extra=''){return this.api('https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q:`appProperties has { key='meispa' and value='${kind}' } and trashed=false`,orderBy:'createdTime desc',pageSize:'30',fields:'files(id,name,createdTime,appProperties)'})).then(r=>r.json()).then(j=>j.files||[])},
  async run(act){
    if(this.busy)return;
    if(Store.demo)return toast('Hãy thoát dữ liệu mẫu trước');
    if(!Store.ready)return toast('Sổ chưa mở xong, hãy thử lại');
    if(act==='up'&&!KINDS.some(k=>Object.keys(Store.real[k]).length))return this.say('Sổ đang trống, chưa có gì để sao lưu.');
    if(!navigator.onLine)return this.say('Đang không có mạng. Hãy bật mạng rồi thử lại.');
    if(!this.token||Date.now()>this.until)return this.login(act);
    this.busy=true;this.say(act==='up'?'Đang sao lưu lên Drive…':'Đang tìm bản sao lưu trên Drive…');
    try{
      if(!this.info?.mail){const u=await(await this.api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)')).json();this.info={...this.info,mail:u.user?.emailAddress||''}}
      if(act==='up')await this.upload();else{const files=await this.find('backup');this.msg=files.length?'':'Trên Drive này chưa có bản sao lưu nào của Mei Spa.';if(files.length)push({t:'dfiles',files})}
    }catch(e){if(e==='login'){this.busy=false;return this.login(act)}this.msg=typeof e==='string'?e:'Có lỗi, hãy thử lại.';if(typeof e!=='string')console.error(e)}
    this.busy=false;this.say(this.msg);
  },
  async upload(){
    const json={'Content-Type':'application/json'};
    let dir=(await this.find('folder'))[0];
    if(!dir)dir=await(await this.api('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:json,body:JSON.stringify({name:'Mei Spa sao lưu',mimeType:'application/vnd.google-apps.folder',appProperties:{meispa:'folder'}})})).json();
    const S=Store.real,n=k=>String(Object.keys(S[k]).length);
    const meta={name:`mei-spa-sao-luu-${ymd()}-${hm().replace(':','h')}.json`,mimeType:'application/json',parents:[dir.id],appProperties:{meispa:'backup',khach:n('customers'),phieu:n('visits')}};
    const b='meispa'+newId().slice(-10);
    const body=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${backupText()}\r\n--${b}--`;
    await this.api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});
    this.info={...this.info,last:Date.now()};try{localStorage.spaBackup=Date.now()}catch{}window.checkBackup?.();
    this.msg='Đã sao lưu lên Drive, trong thư mục "Mei Spa sao lưu".';
  },
  async restore(id){
    if(this.busy)return;if(!this.token||Date.now()>this.until)return this.login('list');
    this.busy=true;toast('Đang tải bản sao lưu…');
    try{const t=await(await this.api('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media')).text();const m=await importBackup(t);while(cur()?.t==='dfiles')ui.sheets.pop();sheet();toast(m)}
    catch(e){if(e==='login'){this.busy=false;return this.login('list')}toast(typeof e==='string'?e:'Có lỗi, hãy thử lại.')}
    this.busy=false;
  },
  off(){if(this.token)fetch('https://oauth2.googleapis.com/revoke',{method:'POST',mode:'no-cors',body:new URLSearchParams({token:this.token})}).catch(()=>{});this.token=null;this.info=null;this.say('Đã ngắt kết nối. Các bản sao lưu trên Drive vẫn còn.')},
  // Gọi một lần khi sổ đã mở: làm tiếp việc đang dở trước lúc đăng nhập
  resume(){if(!this.back||!Store.ready)return;const b=this.back;this.back=null;ui.sheets=[];push({t:'set'});if(b.err)this.say(b.err);else this.run(b.act)},
  view(){
    if(!this.on||Store.demo)return'';const i=this.info,d=i?.last&&new Date(i.last);
    return`<h3>Google Drive</h3><p><small>${i?.mail?`Đang dùng ${esc(i.mail)}. ${d?`Sao lưu gần nhất ${dl(ymd(d)).toLowerCase()} lúc ${hm(d)}.`:'Chưa sao lưu lần nào từ máy này.'}`:'Đăng nhập Google một lần để lưu sổ vào Drive của bạn. Mei Spa chỉ thấy tệp do chính ứng dụng tạo ra.'} <a class="lk" href="quyen-rieng-tu.html">Quyền riêng tư</a></small></p>${this.msg?`<p class="dmsg" role="status">${esc(this.msg)}</p>`:''}<div class="btns">${btn('dup','','Sao lưu lên Drive','p')}${btn('dlist','','Khôi phục từ Drive')}${i?btn('doff','','Ngắt kết nối Google Drive','w'):''}</div>`;
  }
};
Drive.catchReturn();
