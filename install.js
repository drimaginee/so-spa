{
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(console.error);
  navigator.storage?.persist?.().catch(()=>{});
  // Nhắc sao lưu khi đã 7 ngày có dữ liệu mà chưa sao lưu
  const draw0=draw,DAY=864e5;
  window.checkBackup=()=>{let old=false,n=0;try{const at=KINDS.flatMap(k=>Object.values(Store.real[k])).map(r=>num(r.at)).filter(Boolean);if(at.length){const last=+localStorage.spaBackup||Math.min(...at);n=Math.floor((Date.now()-last)/DAY);old=n>=7&&at.some(t=>t>last-1)}}catch{}
    const b=$('#bk');b.hidden=!old||!!Store.demo;b.firstChild.textContent=`Đã ${n} ngày chưa sao lưu sổ`};
  draw=()=>{draw0();checkBackup()};checkBackup();

  const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone,ua=navigator.userAgent;
  const ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,android=/Android/.test(ua);
  if(!app&&(ios||android)){
    const e=document.createElement('div');e.id='inst';e.setAttribute('role','dialog');e.setAttribute('aria-label','Cài ứng dụng');
    e.innerHTML=`<div>${LOGO_BIG}<h1>Cài Mei Spa vào điện thoại</h1>${ios
      ?'<ol><li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (hình vuông có mũi tên đi lên).</li><li>Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li><li>Từ nay mở bằng biểu tượng hoa mai trên màn hình chính.</li></ol><p class="owe">Hãy cài xong rồi mới nhập khách. Trên iPhone, dữ liệu nhập trong Safari không chuyển sang ứng dụng đã cài.</p>'
      :'<ol><li>Mở trang này bằng <b>Chrome</b>.</li><li>Bấm nút bên dưới. Nếu không thấy nút, mở <b>trình đơn ba chấm</b> và chọn <b>Thêm vào màn hình chính</b>.</li><li>Từ nay mở bằng biểu tượng hoa mai trên màn hình chính.</li></ol>'}
      <button class="btn p w" id="doinst" hidden>Cài ngay</button><p><button class="btn w" id="try">Xem thử với dữ liệu mẫu</button></p>${android?'<p><button class="btn w" id="web">Dùng luôn trong trình duyệt</button></p>':''}</div>`;
    document.body.append(e);
    $('#try').onclick=()=>{e.remove();A.demoOn()};if(android)$('#web').onclick=()=>e.remove();
    let ask;addEventListener('beforeinstallprompt',x=>{x.preventDefault();ask=x;$('#doinst')&&($('#doinst').hidden=false)});
    $('#doinst').onclick=()=>ask?.prompt();
    // Thoát dữ liệu mẫu trên iPhone thì quay lại màn hướng dẫn cài
    if(ios){const off=A.demoOff;A.demoOff=()=>{off();document.body.append(e)}}
  }
}
