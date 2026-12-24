// Bộ màu: [tên, nền đầu trang, màu nút, nền đầu trang khi tối]. Mã màu đầy đủ nằm ở style.css.
const COLORS={"hong": ["Hồng phấn", "#fde0e8", "#bd4573", "#3b202c"], "la": ["Xanh lá", "#d3ecdf", "#2f7d5a", "#1c3329"], "lam": ["Xanh lam", "#d6e8f9", "#3674ab", "#1d3043"], "ma": ["Xanh lá mạ", "#e8f2be", "#64791b", "#2e351a"]};
const getColor=()=>{let c;try{c=localStorage.spaColor}catch{}return COLORS[c]?c:'hong'};
function setColor(c){
  document.documentElement.dataset.c=c;
  document.querySelector('meta[name=theme-color]').content=COLORS[c][matchMedia('(prefers-color-scheme:dark)').matches?3:1];
}
setColor(getColor());
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>setColor(document.documentElement.dataset.c));
