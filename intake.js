/* 屋主資料（設計師後台、業務後台共用）：房屋資訊與上傳資料、和邱大師數位學生的 AI 對話紀錄。
   資料來源：前台 front.A（訪談答案＋會員中心「我的房子與需求」存回同一份）、front.photo（上傳的平面圖／現況照片）、front.qa（問邱大師）。
   示範案件沒有真實對話，用 demo() 依案件欄位組出示範資料，畫面上標「示範資料」。 */
(function(){
var HF=[["房屋基本資料",[["地點坪數","地點與坪數"],["地址","詳細地址"],["建物類型","建物類型"],["房屋","屋況／屋齡"],["室內實坪","室內實坪"],["格局","格局"],["樓層","樓層"],["陽台","陽台"]]],
  ["現況與施工限制",[["裝修規定","大樓裝修規定"]]],
  ["生活與預算",[["成員","居住成員"],["生活重心","生活重心"],["主要困擾","主要困擾"],["文化藝術","收藏與藝術品"],["喜歡的感覺","喜歡的感覺"],["風格偏好","心動的風格"],["預算","預算範圍"],["時程","希望入住"],["平面圖","平面圖／照片"]]]];
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function val(A,k){return [].concat(A[k]||[]).filter(function(x){return x!=null&&String(x).trim()!=="";}).join("、");}
function qs(){try{return (window.getKB&&getKB().questions)||[];}catch(e){return [];}}
function photos(f){return [].concat(f.photos||[]).concat(f.photo?[f.photo]:[]).filter(Boolean);}

/* 房屋資訊與上傳資料 */
/* opt.hideAddr：設計師在屋主付款前看不到詳細地址（和手機一樣屬於個資，付款後約丈量才需要） */
function house(f,opt){opt=opt||{};var A=f.A||{},miss=[],n=0;
  var cells=HF.map(function(g){var rows=g[1].filter(function(x){var v=val(A,x[0]);if(!v)miss.push(x[1]);return !!v;});n+=rows.length;
    return rows.length?'<div class="ji-g"><b>'+g[0]+'</b><dl>'+rows.map(function(x){return '<dt>'+x[1]+'</dt><dd>'+(x[0]==="地址"&&opt.hideAddr?'<span class="ji-lk">已填，屋主付款後顯示</span>':esc(val(A,x[0])))+'</dd>';}).join("")+'</dl></div>':'';}).filter(Boolean);
  var P=photos(f),up='<div class="ji-up"><b>上傳的平面圖／現況照片</b>'+(P.length?'<div class="ji-ph">'+P.map(function(u,i){return '<button type="button" data-ji-img="'+i+'" aria-label="放大第 '+(i+1)+' 張照片"><img src="'+esc(u)+'" alt="屋主上傳的照片 '+(i+1)+'"></button>';}).join("")+'</div>':'<p class="ji-m">屋主還沒上傳。</p>')+'</div>';
  /* 照片放在中間那欄（現況與施工限制底下），不另起一列留白 */
  if(opt.noPhotos)up='';else if(cells.length>=2)cells[1]='<div class="ji-col">'+cells[1]+up+'</div>';else cells.push(up);var h=cells.join("");
  return '<section class="ji-box" aria-label="房屋資訊與上傳資料"><div class="ji-h"><h3>房屋資訊與上傳資料</h3><span>已填 '+n+' / '+(n+miss.length)+' 項'+(f.demo?'・示範資料':'')+'</span></div>'
   +(n?'<div class="ji-gs">'+h+'</div>':'<p class="ji-m">屋主還沒填房屋資料。</p>')
   +(miss.length?'<p class="ji-m">還沒填：'+miss.map(esc).join("、")+'</p>':'')
   +(n?'':up)+'</section>';}

/* AI 對話紀錄：依題目順序列出數位學生的提問與屋主回答，接著是「問邱大師」 */
function chat(f){var A=f.A||{},Q=qs(),qa=f.qa||[],P=photos(f),rows=[],ans=0;
  Q.forEach(function(q,i){var v=val(A,q.key);if(!v&&i>=(f.qi||0)&&!f.done)return;if(v)ans++;
    rows.push('<div class="ji-ai"><i>數</i><p>'+esc(q.q)+'</p></div>'+(v?'<div class="ji-me"><p>'+esc(v)+'</p></div>':'<div class="ji-me sk"><p>（跳過）</p></div>')
      +(q.key==="平面圖"&&P.length?'<div class="ji-me"><p>上傳了 '+P.length+' 張照片（見上方「上傳的平面圖／現況照片」）</p></div>':''));});
  var ask=[];for(var i=0;i<qa.length;i++){var x=qa[i];ask.push(x.r==="me"?'<div class="ji-me"><p>'+esc(x.t)+'</p></div>':'<div class="ji-ai"><i>邱</i><p>'+esc(x.t)+'</p></div>');}
  var total=Q.length;
  return '<section class="ji-box" aria-label="AI 對話紀錄"><div class="ji-h"><h3>和邱大師數位學生的對話</h3><span>回答 '+ans+' / '+total+' 題'+(qa.length?'・問邱大師 '+Math.ceil(qa.length/2)+' 次':'')+(f.demo?'・示範資料':'')+'</span></div>'
   +(rows.length?'<details class="ji-d"><summary>展開完整對話</summary><div class="ji-chat">'+rows.join("")+(ask.length?'<div class="ji-sep">問邱大師</div>'+ask.join(""):'')+'</div></details>':'<p class="ji-m">屋主還沒開始和數位學生對話。</p>')+'</section>';}

/* 示範資料：沒有真實對話的示範案件／示範會員，依欄位組出合理的回答 */
function demo(o){var A={},put=function(k,v){if(v&&v!=="—"&&v!=="未填")A[k]=[].concat(v);};
  put("地點坪數",[o.area||o.city,o.ping?o.ping+" 坪":(o.size&&o.size!=="—"?o.size:"")].filter(function(x){return x&&x!=="—";}).join("，"));
  put("房屋",o.house);put("預算",o.budget);put("時程",o.movein);put("風格偏好",o.styles||o.style);
  var Q=qs();(o.answers||[]).forEach(function(a){for(var i=0;i<Q.length;i++){if((Q[i].opts||[]).indexOf(a)>=0){A[Q[i].key]=(A[Q[i].key]||[]).concat(a);return;}}A["主要困擾"]=(A["主要困擾"]||[]).concat(a);});
  if(!o.answers){put("成員","夫妻＋1 個小孩");put("生活重心","客廳追劇、陪小孩玩");put("主要困擾",["收納不足","玄關雜亂"]);put("喜歡的感覺","放鬆、溫暖");}
  if(o.note)A["主要困擾"]=(A["主要困擾"]||[]).concat(o.note);
  put("建物類型","電梯大樓");if(o.addr)put("地址",o.addr);put("格局","3 房 2 廳 2 衛");
  return {A:A,qi:Q.length,done:true,qa:[],demo:true};}

function box(f,opt){f=f||{};return '<div class="ji">'+house(f,opt)+chat(f)+'</div>';}

/* 放大照片 */
document.addEventListener("click",function(e){var b=e.target.closest("[data-ji-img]");if(b){var src=b.querySelector("img").src,w=document.createElement("div");w.className="ji-lb";w.setAttribute("role","dialog");w.setAttribute("aria-label","照片放大");
    w.innerHTML='<img src="'+src+'" alt=""><button type="button" aria-label="關閉">×</button>';document.body.appendChild(w);w.querySelector("button").focus();return;}
  var lb=e.target.closest(".ji-lb");if(lb)lb.remove();});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var lb=document.querySelector(".ji-lb");if(lb)lb.remove();}});

var c=document.createElement("style");c.textContent=
 ".ji{display:grid;gap:16px}.ji-box{background:#fff;border:1px solid #E4DED4;border-radius:14px;padding:20px 22px;display:grid;gap:12px;font-size:14px;color:#1F1D1A;min-width:0}"
+".ji-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}.ji-h h3{margin:0;font-size:17px}.ji-h span{font-size:12.5px;color:#6B655C}"
+".ji-gs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px 24px}.ji-g>b{display:block;font-size:13px;color:#6B655C;margin-bottom:6px}"
+".ji-g dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0}.ji-g dt{color:#6B655C;white-space:nowrap}.ji-g dd{margin:0;word-break:break-word}"
+".ji-m{margin:0;color:#6B655C;font-size:13px;line-height:1.7}.ji-up{display:grid;gap:8px;align-content:start}.ji-col{display:flex;flex-direction:column;gap:22px}.ji-up>b{font-size:13px;color:#6B655C}"
+".ji-ph{display:flex;flex-wrap:wrap;gap:10px}.ji-ph button{padding:0;border:1px solid #E4DED4;border-radius:10px;overflow:hidden;cursor:zoom-in;background:#F7F4EF;width:120px;height:90px}.ji-ph img{width:100%;height:100%;object-fit:cover;display:block}"
+".ji-d summary{cursor:pointer;font-weight:700;color:#C4521F;list-style:none;display:inline-flex;align-items:center;gap:6px;min-height:36px}.ji-d summary::before{content:'▸'}.ji-d[open] summary::before{content:'▾'}.ji-d summary::-webkit-details-marker{display:none}"
+".ji-chat{display:grid;gap:8px;max-height:520px;overflow:auto;padding:12px;background:#F7F4EF;border-radius:12px;margin-top:8px}"
+".ji-ai{display:flex;gap:8px;align-items:flex-start;max-width:85%}.ji-ai i{flex:none;width:26px;height:26px;border-radius:50%;background:#1F1D1A;color:#fff;font-style:normal;font-size:12px;display:grid;place-items:center}"
+".ji-ai p,.ji-me p{margin:0;padding:8px 12px;border-radius:12px;line-height:1.6}.ji-ai p{background:#fff;border:1px solid #E4DED4}.ji-me{display:flex;justify-content:flex-end}.ji-me p{background:#1F1D1A;color:#fff;max-width:80%}.ji-me.sk p{background:#EFEAE2;color:#6B655C}"
+".ji-lk{color:#6B655C}.ji-sep{text-align:center;font-size:12px;color:#6B655C;margin:6px 0}"
+".ji-lb{position:fixed;inset:0;z-index:200;background:rgba(31,29,26,.8);display:flex;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}.ji-lb img{max-width:100%;max-height:100%;border-radius:8px}.ji-lb button{position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;font-size:24px;cursor:pointer}"
+"@media(max-width:520px){.ji-box{padding:16px}.ji-ai,.ji-me p{max-width:100%}}";
document.head.appendChild(c);
window.JCIntake={box:box,house:house,chat:chat,demo:demo,photos:photos};
})();
