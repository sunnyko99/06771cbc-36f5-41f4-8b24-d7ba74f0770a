/* 杰初 AI 設計師：右上角會員資訊、會員選單與會員中心（#member）。
   依賴 frontend.html 內的全域：DB, esc, toast, $, openLogin, openReg, saveState, dbShared, dbGet, isMember, dbLogout；以及 kb.js */
(function(){
"use strict";
function QQ(){return window.planQuota?planQuota(mem()):0;}   /* 目前方案每期 AI 渲染張數：免費 0（只看預設線稿）、進階 100、專業 300 */
function free(){var m=mem();return !m||m.plan==="free";}
var CHECKIN=[5,5,5,5,5,5,20];       /* 連續簽到第 1～7 天可得點數（示範） */
var NEWS=[                           /* 平台公告（示範內容，正式版由後台發布） */
  {d:"2026-12-01",t:"【上線通知】杰初 AI 大師設計師第一階段開放免費體驗"},
  {d:"2026-11-20",t:"【功能更新】風格概念報告新增色票與大師提醒"},
  {d:"2026-11-05",t:"【維護通知】11/08（六）02:00～04:00 系統維護"}];
var PLANS=[
  {n:"免費體驗",m:0,y:0,f:["AI 需求訪談與風格概念報告","依您的風格挑選預設範例圖","設計師平面方案回覆"],key:"free"},
  {n:"進階方案",m:499,y:399,f:["AI 依您的回答生成彩色渲染圖，每期 100 張","多種風格與氛圍比較","報告可分享給家人"],hot:true,key:"plus"},
  {n:"專業方案",m:999,y:799,f:["每期渲染圖 300 張","局部修改與材質鎖定","優先預約設計師"],key:"pro"},
  {n:"深度設計委託",custom:true,f:["邱大師團隊到府丈量","完整設計與施工圖","軟裝與工程統籌"],key:"vip"}];
var STATE={yearly:true};

function ymd(t){var d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function short(n){n=String(n||"");return n.length>=3?n.slice(-2):n;}
function maskPhone(p){p=String(p||"");return p.length===10?p.slice(0,4)+"-***-"+p.slice(7):p;}
function mem(){var m=dbShared().member;if(!m)return null;
  if(m.points==null)m.points=0;if(!m.plan)m.plan="free";if(!m.ck)m.ck={streak:0,last:""};if(!m.read)m.read=[];if(!m.pays)m.pays=[];return m;}
function saveMem(m){var d=dbShared();d.member=m;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(e){}}
function used(){if(free())return 0;var r=dbGet().report;return Math.min(QQ(),(r&&(r.gen||(r.renders&&r.renders.length)))||0);}
function streak(m){var t=ymd(Date.now()),y=ymd(Date.now()-864e5);return (m.ck.last===t||m.ck.last===y)?m.ck.streak:0;}
function signedToday(m){return m.ck.last===ymd(Date.now());}

/* 會員通知：由真實進度產生，加上平台公告 */
/* 業務後台改預約狀態時，屋主會收到的通知 */
var BOOK_MSG={"已聯絡":"杰初專人已與您聯絡，確認深度設計諮詢的細節。","已安排丈量":"已為您安排現場丈量，專人會再跟您確認時間與地點。","成交":"感謝您的委託！案件已成立，接下來進入丈量與工程規劃。","取消":"您的深度設計諮詢預約已取消。需要的話，可以在報告頁重新預約。"};
var BOOK_STEP=["待聯絡","已聯絡","已安排丈量","成交"];
function bookCard(d){var c=d.case;if(!c)return '<p class="mute" style="margin:0 0 12px">還沒有預約深度設計諮詢。<a href="#result">去預約 ›</a></p>';var st=c.st||"待聯絡";
  if(st==="取消")return '<p style="margin:0 0 12px"><b>預約諮詢：</b>已取消　<a href="#result">重新預約 ›</a></p>';var i=BOOK_STEP.indexOf(st);
  return '<p style="margin:0 0 6px"><b>預約諮詢</b>（'+esc(c.slot||"")+'）</p><ol class="prog" style="margin-bottom:14px">'+BOOK_STEP.map(function(s,j){return '<li class="'+(j<=i?"ok":"")+'"><i>'+(j<=i?"✓":"")+'</i>'+(s==="成交"?"確認委託":s)+'</li>';}).join("")+'</ol>';}
function notes(){var d=dbGet(),m=mem(),L=[];if(!m)return L;
  L.push({id:"join",ts:m.joinedAt||0,d:ymd(m.joinedAt||Date.now()),t:"歡迎加入杰初！AI 需求訪談與風格概念報告都免費。",go:"#consult"});
  if(d.report)L.push({id:"report",d:ymd((d.front&&d.front.at)||Date.now()),t:"您的風格概念報告已完成，可以分享給家人。",go:"#result"});
  var pl=(d.studio&&d.studio.plans)||[];pl.forEach(function(p,i){if(p.sent)L.push({id:"plan"+i,d:ymd(Date.now()),t:"設計師送來第 "+(i+1)+" 輪平面方案，請選一個最喜歡的。",go:"#result"});});
  if(d.final&&d.final.plan)L.push({id:"final",d:ymd(Date.now()),t:"平面定案已準備好，等您確認。",go:"#result"});
  if(d.s2&&d.s2.soft&&d.s2.soft.sent)L.push({id:"soft",d:ymd(Date.now()),t:"軟裝方案已啟動：藝術品、傢俱與飾品方向。",go:"#result"});
  if(d.case)L.push({id:"book",ts:d.case.at||0,d:ymd(d.case.at||Date.now()),t:"已收到您的深度設計諮詢預約，專人會盡快聯絡。",go:""});
  if(d.case)(d.case.hist||[]).forEach(function(h){var t=BOOK_MSG[h.st];if(t)L.push({id:"bk"+h.t,ts:h.t,d:ymd(h.t),t:t,go:"#member"});});
  NEWS.forEach(function(n,i){L.push({id:"news"+i,d:n.d,t:n.t,go:"",sys:true});});
  return L.sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:(b.ts||0)-(a.ts||0);});}
function unread(){var m=mem();if(!m)return 0;return notes().filter(function(n){return m.read.indexOf(n.id)<0;}).length;}

/* ---------- 右上角：頭像＋會員中心 ---------- */
window.renderWho=function(){var m=mem(),on=isMember();
  document.querySelectorAll(".who").forEach(function(w){w.classList.remove("open");
    if(!on||!m){w.innerHTML='<button class="avb guest" data-who="login" aria-label="登入或註冊" title="登入／註冊"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></button>';return;}
    var u=used(),k=streak(m),today=signedToday(m),n=unread();
    w.innerHTML='<button class="avb" data-who="toggle" aria-haspopup="true" aria-label="'+esc(m.name)+' 的會員選單">'+esc(short(m.name))+(n?'<i class="dot"></i>':'')+'</button>'
     +(w.closest("#member")||w.parentNode.querySelector("#mGo")?'':'<a class="mc" href="#member"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"/></svg>會員中心</a>')/* 會員中心頁本身不再放「會員中心」鈕 */
     +'<div class="pop" role="dialog" aria-label="會員選單">'
     +'<div class="ph"><span class="avb lg">'+esc(short(m.name))+'</span><div class="pn"><b>'+esc(m.name)+'</b><span>杰初會員</span></div></div>'
     +(function(){var S=window.__rvSummary&&window.__rvSummary();return S?'<a class="pcase" href="#member"><span>我的案子</span><b>'+esc(S.title)+'</b></a>':'';})()
     +'<div class="pl"><a href="#member">會員中心</a><a href="#result">我的風格報告</a><a href="#member-notice">通知'+(n?' <em>'+n+'</em>':'')+'</a></div>'
     +'<button class="out" data-who="logout"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>登出</button>'
     +'</div>';});};
(function(){var c=document.createElement("style");c.textContent=".who .pcase{display:flex;flex-direction:column;gap:2px;margin:4px 0 2px;padding:10px 12px;border-radius:12px;background:#F7F4EF;color:#1F1D1A;text-decoration:none;font-size:14px;line-height:1.5}.who .pcase span{font-size:12px;color:#6B655C}.who .pcase:hover{background:#F2EEE8}";document.head.appendChild(c);})();
function planName(k){var p=PLANS.filter(function(x){return x.key===k;})[0];return p?p.n:"免費體驗";}

function checkin(){var m=mem();if(!m||signedToday(m))return;var k=streak(m)%7;m.points+=CHECKIN[k];m.ck={streak:streak(m)+1,last:ymd(Date.now())};saveMem(m);toast("簽到成功，獲得 "+CHECKIN[k]+" 點！");refresh();}
function refresh(){var open=document.querySelector(".who.open");var idx=open?[].indexOf.call(document.querySelectorAll(".who"),open):-1;window.renderWho();if(idx>=0)document.querySelectorAll(".who")[idx].classList.add("open");if(location.hash.indexOf("#member")===0)window.__member();}

document.addEventListener("click",function(e){var b=e.target.closest("[data-who]");
  if(!b){if(!e.target.closest(".who .pop")||e.target.closest(".who .pop a"))document.querySelectorAll(".who.open").forEach(function(w){w.classList.remove("open");});return;}
  var k=b.getAttribute("data-who");
  if(k==="toggle"){var w=b.closest(".who"),o=w.classList.contains("open");window.renderWho();w=b.isConnected?b.closest(".who"):w;if(!o)w.classList.add("open");}
  else if(k==="login")openLogin(null);
  else if(k==="checkin")checkin();
  else if(k==="refer"){var u=location.href.split("#")[0]+"#home";if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast("推薦連結已複製。好友註冊後，您會得到 10 點（示範）。");},function(){toast("示範版：正式版會產生您的專屬推薦連結。");});else toast("示範版：正式版會產生您的專屬推薦連結。");}
  else if(k==="logout"){dbLogout();window.renderWho();saveState();toast("已登出。再次登入就能接著上次的對話。");if(/^#(consult|result|member)/.test(location.hash))location.hash="#home";}});
document.addEventListener("keydown",function(e){if(e.key==="Escape")document.querySelectorAll(".who.open").forEach(function(w){w.classList.remove("open");});});

/* ---------- 會員中心 ---------- */
var NAV=[["","首頁"],["account","我的資料與需求"],["login","登入方式"],["pay","付款與發票"],["notice","通知"]];
var ICON={account:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',login:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',pay:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/>',"":'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',notice:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/>'};
window.__member=function(){var box=$("mBody"),nav=$("mNav");if(!box)return;var m=mem();if(!m||!isMember()){box.innerHTML="";return;}
  /* 付費會員且已有報告：右上按鈕直接開報告，不用再回對話多按一步 */
  var go=$("mGo"),d=dbGet(),hasRep=!!(d.report||(d.front&&d.front.done));if(go){var paid=!!(d.review&&d.review.paid),toRep=paid||(m.plan&&m.plan!=="free"&&hasRep);/* 已付設計費：回到我的報告 */go.textContent=toRep?"回到我的報告":"繼續與 AI 大師對話";go.setAttribute("href",toRep?"#result":"#consult");}
  var sub=(location.hash.split("-")[1]||""),n=unread(),col=MCOL();nav.classList.toggle("col",col);
  var ic=function(k){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICON[k]+'</svg>';};
  nav.innerHTML='<button class="mtog" data-mtog aria-label="'+(col?"展開選單":"收合選單")+'" title="'+(col?"展開選單":"收合選單")+'" aria-expanded="'+(!col)+'"><svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="'+(col?"M7 4l6 6-6 6":"M13 4l-6 6 6 6")+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
   +'<a href="#member" data-tip="首頁" class="'+(sub===""?"on":"")+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICON[""]+'</svg><span class="lb">首頁</span></a>'
   +'<span class="grp"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"/></svg><span class="lb">個人中心</span></span>'
   +NAV.slice(1,4).map(function(x){return '<a class="s'+(sub===x[0]||(x[0]==="pay"&&sub==="invoice")?" on":"")+'" href="#member-'+x[0]+'" data-tip="'+x[1]+'">'+ic(x[0])+'<span class="lb">'+x[1]+'</span></a>';}).join("")
   +'<a href="#member-notice" data-tip="通知" class="'+(sub==="notice"?"on":"")+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICON.notice+'</svg><span class="lb">通知</span>'+(n?'<em>'+n+'</em>':'')+'</a>';
  if(col)nav.querySelectorAll("a").forEach(function(a){a.setAttribute("aria-label",a.dataset.tip+(a.querySelector("em")?"（"+a.querySelector("em").textContent+" 則未讀）":""));});
  box.innerHTML=({account:pAccount,login:pLogin,pay:pPayInv,invoice:pPayInv,notice:pNotice}[sub]||pHome)(m);
  if(/-house$/.test(location.hash)){var hc=$("mHouse");if(hc)setTimeout(function(){hc.scrollIntoView({behavior:"smooth",block:"start"})},60);}};

/* 左側選單收合：收成圖示列，記住狀態（只在這台瀏覽器）；手機版是橫向選單，不收合 */
function MCOL(){try{return localStorage.getItem("jc-mnav")==="col";}catch(x){return false;}}
document.addEventListener("click",function(e){var b=e.target.closest("[data-mtog]");if(!b)return;try{localStorage.setItem("jc-mnav",MCOL()?"open":"col");}catch(x){}window.__member();var t=document.querySelector("[data-mtog]");if(t)t.focus();});
(function(){var c=document.createElement("style");c.textContent="#mNav{position:relative;transition:width .18s}#mNav a.s svg{display:none}"
 +".mtog{position:absolute;top:30px;right:-13px;z-index:30;display:grid;place-items:center;width:26px;height:26px;padding:0;border:1px solid #E4DED4;border-radius:50%;background:#fff;color:#4A4540;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.12)}.mtog:hover{background:#F7F4EF}.mtog:focus-visible{outline:2px solid #C4521F;outline-offset:2px}"
 +"#mNav.col{width:68px;padding-left:10px;padding-right:10px}#mNav.col .grp{display:none}#mNav.col .lb{display:none}#mNav.col a,#mNav.col a.s{justify-content:center;padding:0;position:relative}#mNav.col a.s svg{display:block}"
 +"#mNav.col em{position:absolute;top:4px;right:6px;margin:0;min-width:18px;text-align:center;font-size:10px;line-height:16px;padding:0 4px}"
 +"#mNav.col a:hover::after,#mNav.col a:focus-visible::after{content:attr(data-tip);position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%);background:#1F1D1A;color:#fff;font-size:13px;font-weight:500;white-space:nowrap;padding:5px 10px;border-radius:8px;pointer-events:none;z-index:40}"
 +"#mNav.col a.s+a:not(.s){margin-top:0}#mNav.col a[href='#member-account']{margin-top:6px;border-top:0}"
 +"@media(max-width:760px){.mtog{display:none}#mNav.col{width:auto;padding:10px}#mNav.col .lb{display:inline}#mNav.col .grp{display:none}#mNav.col a,#mNav.col a.s{padding:0 14px;justify-content:flex-start}#mNav.col a.s svg{display:none}#mNav.col em{position:static;margin-left:4px}#mNav.col a:hover::after{display:none}}";document.head.appendChild(c);})();
function card(h,cls){return '<section class="mcard'+(cls?" "+cls:"")+'">'+h+'</section>';}
function planCards(m){return '<div class="cyc"><button data-m="cyc:m" class="'+(STATE.yearly?"":"on")+'">月繳</button><button data-m="cyc:y" class="'+(STATE.yearly?"on":"")+'">年繳 <em>更划算</em></button></div><p class="demo">方案內容與價格為示範，待杰初確認後替換。</p>'
  +'<div class="plans">'+PLANS.map(function(p){var cur=m.plan===p.key;
    var price=p.custom?'<b class="cp">客製價格</b>':p.m===0?'<b class="cp">免費</b>':'<span class="pr">NT$<b>'+(STATE.yearly?p.y:p.m).toLocaleString()+'</b>/月</span>';
    return '<div class="plan'+(p.hot?" hot":"")+(p.custom?" vip":"")+'">'+(p.hot?'<span class="rib">最受歡迎</span>':'')+'<h3>'+p.n+'</h3>'+(STATE.yearly&&p.m&&!p.custom?'<span class="save">月省 '+(p.m-p.y)+'</span>':'<span class="save ghost"></span>')+price
     +'<ul>'+p.f.map(function(f){return '<li>'+f+'</li>';}).join("")+'</ul>'
     +(cur?'<span class="curp">目前方案</span>':'<button class="ob" data-m="sub:'+p.key+'">'+(p.custom?"立即洽詢":"立即訂閱")+'</button>')+'</div>';}).join("")+'</div>';}

/* 會員中心只放精簡進度（第幾步＋進度條），完整 7 步進度在報告頁 */
function mini(cur,err){var N=window.__rvStepNames||[],t=N.length||7,done=cur>=t,i=Math.min(cur,t-1);
  return '<div class="mpg" role="group" aria-label="進度"><div class="mpt"><span>'+(done?'7 步都完成了':'第 '+(i+1)+' / '+t+' 步')+'</span><b'+(err?' class="err"':'')+'>'+esc(done?'已約好丈量':(N[i]||''))+(err?'・需要調整':'')+'</b></div>'
   +'<div class="mpb" aria-hidden="true"><i style="width:'+Math.round((done?t:i+(err?0:.5))/t*100)+'%"></i></div></div>';}
function pHome(m){var L=notes().slice(0,5),S=window.__rvSummary&&window.__rvSummary(),d=S&&S.d;
  var btn=function(c){return '<a class="ob'+(c[2]?'':' ghost')+'" href="'+c[1]+'">'+esc(c[0])+'</a>';};
  var main=S?card('<div class="ch"><h2>我的案子</h2>'+(S.idle?'':'<a href="#result">看報告 ›</a>')+'</div>'+(S.idle?'':mini(S.cur,S.err))
     +'<div class="mcs"><b>'+esc(S.title)+'</b>'+(S.desc?'<p>'+esc(S.desc)+'</p>':'')+'<div class="mcb">'+S.ctas.map(btn).join("")+'</div></div>'+(function(){var H=window.__homeFill&&window.__homeFill();if(S.idle||!H||H.filled>=H.all)return '';return '<a class="mhf" href="#member-account-house"><span>房屋資料已填 '+H.filled+' / '+H.all+' 項，補完整一點，設計師估價會更準 <b>去補充 ›</b></span><i><s style="width:'+Math.round(H.filled/H.all*100)+'%"></s></i></a>';})(),"mcase"):'';
  var dz=d?card('<div class="ch"><h2>負責設計師</h2></div><div class="mdz"><span class="mav">'+esc(d.name.slice(0,1))+'</span><div><b>'+esc(d.name)+'</b><span class="mute">'+esc(d.firm||"")+(d.yrs?'・'+d.yrs+' 年經驗':'')+'・杰初合作設計師</span>'+(d.intro?'<p>'+esc(d.intro)+'</p>':'')+'</div></div>'):'';
  var o=window.__rvOrder&&window.__rvOrder();
  var pay=card('<div class="ch"><h2>付款紀錄</h2><a href="#member-pay">全部紀錄 ›</a></div>'+(o?'<div class="mpy"><div><b>'+esc(o.item)+'</b><span class="mute">'+esc(o.at)+(o.no?'・訂單 '+esc(o.no):'')+'</span></div><div class="r"><b>NT$'+(+o.amt||0).toLocaleString()+'</b><span class="ok">已付款</span></div></div>'
     :'<p class="mute" style="margin:0">目前沒有付款紀錄。需求訪談和風格概念報告都是免費的；接受設計師報價後，才需要支付設計費用。</p>'));
  return '<p class="hi"><b>'+esc(m.name)+'</b>，歡迎回來。</p>'
   +'<div class="mgrid"><div class="mcol">'+main+dz+pay+'</div><div class="mcol side">'
   +card('<div class="ch"><h2>🔔 通知</h2><a href="#member-notice">前往通知中心 ›</a></div><ul class="nl">'+L.map(nItem).join("")+'</ul>')
   +card('<div class="ch"><h2>案例欣賞</h2><a href="#home-about">更多作品 ›</a></div><div class="cases">'+CASES.slice(0,2).map(function(c){return '<figure><img src="img/'+c[0]+'_real.jpg" alt="'+c[1]+' 完工實景"><figcaption>邱大師作品｜'+c[1]+'</figcaption></figure>';}).join("")+'</div>')
   +'</div></div>';}
(function(){var c=document.createElement("style");c.textContent=".mpg{display:grid;gap:8px}.mpt{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:13.5px;color:#6B655C}.mpt b{font-size:15px;color:#9E3F15}.mpt b.err{color:#B42318}.mpb{height:6px;border-radius:3px;background:#EFEAE2;overflow:hidden}.mpb i{display:block;height:100%;background:#C4521F;border-radius:3px}.mcase{gap:16px}.mcase .rv-steps{margin:6px 0 2px}.mcs{background:#F7F4EF;border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:8px}.mcs>b{font-size:17px}.mcs p{margin:0;color:#4A4540;font-size:14.5px;line-height:1.75}.mcb{display:flex;flex-wrap:wrap;gap:10px;margin-top:4px}.mcb .ob{min-height:42px;padding:0 18px}"
 +".mdz{display:flex;gap:14px;align-items:flex-start}.mav{width:52px;height:52px;flex:none;border-radius:50%;background:#1F1D1A;color:#F7F4EF;display:grid;place-items:center;font:700 21px 'Noto Serif TC',serif}.mdz b{display:block;font-size:17px}.mdz .mute{font-size:13px}.mdz p{margin:6px 0 0;font-size:14px;color:#4A4540}"
 +".mpy{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #EFEAE2}.mpy b{display:block}.mpy .mute{font-size:13px}.mpy .r{text-align:right;flex:none}.mpy .ok{display:inline-block;margin-top:2px;font-size:12px;font-weight:700;color:#2F7A4F;background:#E6F3EA;border-radius:999px;padding:2px 10px}";document.head.appendChild(c);})();
function progress(){var d=dbGet(),f=d.front||{},steps=[["需求訪談",f.done],["風格概念報告",!!d.report],["設計師平面方案",!!((d.studio&&d.studio.plans)||[]).some(function(p){return p.sent;})],["平面定案",!!(d.final&&d.final.confirmed)],["軟裝方向",!!(d.s2&&d.s2.soft&&d.s2.soft.confirmed)]];
  return '<ol class="prog">'+steps.map(function(s){return '<li class="'+(s[1]?"ok":"")+'"><i>'+(s[1]?"✓":"")+'</i>'+s[0]+'</li>';}).join("")+'</ol>';}
function nItem(n){var m=mem(),nw=m.read.indexOf(n.id)<0;return '<li><button data-m="read:'+n.id+'" data-go="'+n.go+'">'+(nw?'<em>New</em>':'<em class="old">已讀</em>')+'<span class="d">'+n.d+'</span><span class="t">'+esc(n.t)+'</span></button></li>';}

var CITY=["","台北市","新北市","基隆市","桃園市","新竹市","新竹縣","苗栗縣","台中市","彰化縣","南投縣","雲林縣","嘉義市","嘉義縣","台南市","高雄市","屏東縣","宜蘭縣","花蓮縣","台東縣","澎湖縣","金門縣","連江縣","海外"];
function sel(id,L,v){return '<select id="'+id+'">'+L.map(function(c){return '<option value="'+esc(c)+'"'+((v||"")===c?" selected":"")+'>'+(c||"請選擇")+'</option>';}).join("")+'</select>';}
/* 我的房子與需求：和邱大師數位學生聊出的回答（front.A），在這裡也能補充、修改；設計師看到的需求會一起更新 */
var HOME_RO=[["生活重心","生活重心"],["主要困擾","主要困擾"],["文化藝術","收藏與藝術品"],["喜歡的感覺","喜歡的感覺"],["風格偏好","心動的風格"]];
function hq(k){var Q=((window.getKB&&getKB().questions)||[]).filter(function(q){return q.key===k;})[0];return Q?Q.opts:[];}
function hv(A,k){return [].concat(A[k]||[]).join("、");}
function hsel(id,k,A){var v=hv(A,k),L=[""].concat(hq(k));if(v&&L.indexOf(v)<0)L.push(v);return sel(id,L,v);}
/* 買房常問的房屋資料：屋主和設計師都清楚。k=front.A 的 key；opts 空陣列代表沿用訪談題目的選項 */
var HOME_F=[["房屋基本資料",[["地點坪數","地點與坪數","text","例如：新北板橋，28 坪"],["地址","詳細地址（丈量用）","text","例如：新北市板橋區文化路一段 100 號"],["建物類型","建物類型","sel",["公寓（無電梯）","華廈","電梯大樓","透天厝","別墅","其他"]],["房屋","屋況／屋齡","sel",[]],
   ["室內實坪","室內實坪","num","扣掉公設，例如 26"],["格局","格局","gj"],["樓層","樓層（第幾樓／總樓層）","fl"],
   ["陽台","陽台","sel",["前後陽台","只有前陽台","只有後陽台","沒有陽台"]]]],
  ["現況與施工限制",[["裝修規定","大樓裝修規定","sel",["有限制施工時段","需繳裝修保證金","需送管委會審查","沒有特別規定","不確定"]]]],
  ["生活與預算",[["成員","居住成員","sel",[]],["預算","預算範圍","sel",[]],["時程","希望入住","sel",[]],["平面圖","平面圖／照片","ph"]]]];
/* 我的房子與需求：目前停在哪個分頁（存檔重畫後保留） */
var HTAB="0";
document.addEventListener("click",function(e){var b=e.target.closest("[data-htab]");if(!b)return;HTAB=b.getAttribute("data-htab");var w=b.closest("#mHouse");if(!w)return;
  w.querySelectorAll("[data-htab]").forEach(function(x){var on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-selected",on);});
  w.querySelectorAll("[data-hp]").forEach(function(p){p.hidden=p.getAttribute("data-hp")!==HTAB;});var sv=w.querySelector(".hsv");if(sv)sv.hidden=HTAB==="ro";});
/* 平面圖／現況照片：前台對話上傳的（front.photo）＋會員中心上傳的（front.photos），合併顯示 */
function hPhotos(F){return [].concat(F.photos||[]).concat(F.photo&&[].concat(F.photos||[]).indexOf(F.photo)<0?[F.photo]:[]).filter(Boolean);}
function hSavePhotos(P){var F=dbGet().front||{},A=F.A||{};F.photos=P;delete F.photo;if(P.length)A["平面圖"]=["已經上傳了"];else if(hv(A,"平面圖")==="已經上傳了")delete A["平面圖"];F.A=A;dbSet({front:F});if(window.__member)window.__member();}
function hShrink(f){return new Promise(function(ok){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,1024/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.75));};im.onerror=function(){ok(null);};im.src=r.result;};r.readAsDataURL(f);});}
document.addEventListener("change",function(e){var t=e.target;if(!t.hasAttribute||!t.hasAttribute("data-hup")||!t.files||!t.files.length)return;var fs=[].slice.call(t.files,0,6);
  Promise.all(fs.map(hShrink)).then(function(L){var P=hPhotos(dbGet().front||{}).concat(L.filter(Boolean));hSavePhotos(P);if(window.toast)toast("已上傳 "+L.filter(Boolean).length+" 張");});});
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-hdel]");if(!b)return;e.preventDefault();if(!confirm("刪除這張照片？"))return;var P=hPhotos(dbGet().front||{});P.splice(+b.getAttribute("data-hdel"),1);hSavePhotos(P);});
/* 平面圖放大看：點縮圖全螢幕顯示，左右鍵／箭頭切換，Esc 或點背景關閉 */
var HZ={i:0};
function hzShow(i){var P=hPhotos(dbGet().front||{});if(!P.length)return;HZ.i=(i+P.length)%P.length;var bx=document.getElementById("hzBox");
  if(!bx){bx=document.createElement("div");bx.id="hzBox";bx.setAttribute("role","dialog");bx.setAttribute("aria-modal","true");bx.setAttribute("aria-label","平面圖／照片");document.body.appendChild(bx);}
  bx.innerHTML='<button type="button" class="hz-x" data-hzx aria-label="關閉">×</button>'+(P.length>1?'<button type="button" class="hz-n hz-p" data-hzgo="-1" aria-label="上一張">‹</button><button type="button" class="hz-n hz-r" data-hzgo="1" aria-label="下一張">›</button>':'')
   +'<figure><img src="'+esc(P[HZ.i])+'" alt="平面圖／照片 '+(HZ.i+1)+'"><figcaption>'+(HZ.i+1)+' / '+P.length+'</figcaption></figure>';bx.hidden=false;document.body.style.overflow="hidden";}
function hzClose(){var bx=document.getElementById("hzBox");if(bx){bx.hidden=true;document.body.style.overflow="";}}
document.addEventListener("click",function(e){var t=e.target;if(!t.closest)return;var z=t.closest("[data-hzoom]");if(z){e.preventDefault();hzShow(+z.getAttribute("data-hzoom"));return;}
  var g=t.closest("[data-hzgo]");if(g){hzShow(HZ.i+ +g.getAttribute("data-hzgo"));return;}if(t.closest("[data-hzx]")||t.id==="hzBox"){hzClose();}});
document.addEventListener("keydown",function(e){var bx=document.getElementById("hzBox");if(!bx||bx.hidden)return;if(e.key==="Escape")hzClose();else if(e.key==="ArrowLeft")hzShow(HZ.i-1);else if(e.key==="ArrowRight")hzShow(HZ.i+1);});
/* 約丈量前一定要有的資料 */
var MEAS=["地址","樓層","格局","裝修規定"];
/* 按儲存後：丈量前必填沒填的欄位標紅框，儲存鈕上方列出缺哪幾項；改了欄位就取消標記 */
function homeMiss(ms){var fm=document.getElementById("mHome");if(!fm)return;var names=[],first=null;
  [].forEach.call(fm.querySelectorAll('.hreq[data-hk]'),function(em){if(ms.indexOf(em.getAttribute("data-hk"))<0)return;var lb=em.closest("label");if(!lb)return;lb.classList.add("hmiss");names.push(em.parentNode.firstChild.textContent.replace(/（.*$/,""));if(!first)first=lb;});
  var old=document.querySelector(".hmp");if(old)old.remove();
  if(names.length){var bg=document.createElement("div");bg.className="hmp";
    bg.innerHTML='<div class="hmp-d" role="dialog" aria-modal="true" aria-labelledby="hmpT"><h3 id="hmpT">已儲存，還有 '+names.length+' 項要補</h3><p>預約丈量前要補齊，設計師才能安排現場丈量：</p><ul>'+names.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul><div class="hmp-b"><button type="button" class="hmp-l">稍後再說</button><button type="button" class="hmp-go">現在補填</button></div></div>';
    document.body.appendChild(bg);var go=bg.querySelector(".hmp-go");go.focus();
    var close=function(fill){bg.remove();document.removeEventListener("keydown",esc1);if(fill&&first){first.scrollIntoView({behavior:"smooth",block:"center"});var c=first.querySelector("input,select");if(c)setTimeout(function(){c.focus({preventScroll:true});},350);}};
    var esc1=function(e){if(e.key==="Escape")close(false);};document.addEventListener("keydown",esc1);
    go.onclick=function(){close(true);};bg.querySelector(".hmp-l").onclick=function(){close(false);};bg.onclick=function(e){if(e.target===bg)close(false);};}
  fm.addEventListener("input",function(e){var lb=e.target.closest(".hmiss");if(lb&&e.target.value)lb.classList.remove("hmiss");});
  fm.addEventListener("change",function(e){var lb=e.target.closest(".hmiss");if(lb&&e.target.value)lb.classList.remove("hmiss");});}
/* 儲存成功後提示：是→前往我的報告的預約丈量；否→留在這一頁 */
function bookAsk(){var old=document.querySelector(".hmp");if(old)old.remove();var back=document.activeElement;
  var bg=document.createElement("div");bg.className="hmp";
  bg.innerHTML='<div class="hmp-d" role="dialog" aria-modal="true" aria-labelledby="hmpT"><h3 id="hmpT">儲存成功</h3><p>您的房屋資料已完整，可以預約設計師到府丈量。</p><div class="hmp-b"><button type="button" class="hmp-l">稍後預約</button><button type="button" class="hmp-go">立即預約丈量</button></div></div>';
  document.body.appendChild(bg);var go=bg.querySelector(".hmp-go");go.focus();
  var close=function(yes){bg.remove();document.removeEventListener("keydown",k1);
    if(!yes){if(back&&back.focus)back.focus();return;}
    location.hash="#result";setTimeout(function(){var b=document.querySelector("#rReview .rv-bk");if(!b)return;b.scrollIntoView({behavior:"smooth",block:"center"});var w=document.getElementById("rvWhen");if(w)setTimeout(function(){w.focus({preventScroll:true});},400);},150);};
  var k1=function(e){if(e.key==="Escape")close(false);};document.addEventListener("keydown",k1);
  go.onclick=function(){close(true);};bg.querySelector(".hmp-l").onclick=function(){close(false);};bg.onclick=function(e){if(e.target===bg)close(false);};}
window.__homeFill=function(){var A=((dbGet().front)||{}).A||{},f=0,a=0,lab={},miss=[];HOME_F.forEach(function(g){g[1].forEach(function(x){a++;lab[x[0]]=x[1].replace(/（.*$/,"");if(hv(A,x[0]))f++;});});
  MEAS.forEach(function(k){if(!hv(A,k))miss.push(lab[k]);});return {filled:f,all:a,miss:miss};};
function pHome2(){var F=dbGet().front||{},A=F.A||{},g=String(hv(A,"格局")).match(/(\d)\D*房?\D*(\d)?\D*廳?\D*(\d)?/)||[],fl=String(hv(A,"樓層")).match(/(-?\d+)\D*(\d+)?/)||[],n=function(x){return x?+x:"";};
  var num=function(id,L,v,u){return '<select id="'+id+'" aria-label="'+u+'"><option value="">-</option>'+L.map(function(x){return '<option value="'+x+'"'+(String(v)===String(x)?" selected":"")+'>'+x+(x===L[L.length-1]&&u==="房"?"+":"")+' '+u+'</option>';}).join("")+'</select>';};
  var fld=function(f){var o=fld0(f);return MEAS.indexOf(f[0])>=0?o.replace(f[1],'<span>'+f[1]+'<em class="hreq" data-hk="'+f[0]+'">丈量前必填</em></span>'):o;};
  var fld0=function(f){var k=f[0],id="h_"+k,v=hv(A,k);
    if(f[2]==="gj")return '<label>'+f[1]+'<span class="hgj">'+num("hR",[1,2,3,4,5],n(g[1]),"房")+num("hL",[0,1,2,3],n(g[2]),"廳")+num("hB",[1,2,3,4],n(g[3]),"衛")+'</span></label>';
    if(f[2]==="fl")return '<label>'+f[1]+'<span class="hgj"><input id="hF1" type="number" min="-5" inputmode="numeric" value="'+esc(fl[1]||"")+'" placeholder="第幾樓" aria-label="第幾樓"><input id="hF2" type="number" min="1" inputmode="numeric" value="'+esc(fl[2]||"")+'" placeholder="共幾樓" aria-label="總樓層"></span></label>';
    if(f[2]==="ph"){var P=hPhotos(F);return '<div class="hph-w" style="grid-column:1/-1"><span class="hph-l">'+f[1]+'</span><div class="hph">'+P.map(function(u,i){return '<figure><button type="button" class="hph-z" data-hzoom="'+i+'" title="點一下放大"><img src="'+esc(u)+'" alt="平面圖／照片 '+(i+1)+'"></button><button type="button" data-hdel="'+i+'" aria-label="刪除第 '+(i+1)+' 張">×</button></figure>';}).join("")+'<label class="hph-add"><input type="file" accept="image/*" multiple data-hup>＋ 上傳平面圖／照片</label></div><small class="hph-n">'+(P.length?'已上傳 '+P.length+' 張，設計師後台看得到。':'還沒上傳。有平面圖或現況照片的話，設計師丈量前就能先看。')+'</small></div>';}
    if(f[2]==="text")return '<label>'+f[1]+'<input id="'+id+'" value="'+esc(v)+'" placeholder="'+esc(f[3])+'"></label>';
    if(f[2]==="num")return '<label>'+f[1]+'<span class="hun"><input id="'+id+'" type="number" min="0" step="0.1" inputmode="decimal" value="'+esc(String(v).replace(/[^\d.]/g,""))+'" placeholder="'+esc(f[3])+'"><i>坪</i></span></label>';
    var L=[""].concat(f[3].length?f[3]:hq(k));if(v&&L.indexOf(v)<0)L.push(v);return '<label>'+f[1]+sel(id,L,v)+'</label>';};
  var filled=0,all=0;HOME_F.forEach(function(g){g[1].forEach(function(f){all++;if(hv(A,f[0]))filled++;});});
  var ro=HOME_RO.filter(function(k){return hv(A,k[0]);});
  return (card('<div class="ch"><h2>我的房子與需求</h2></div>'
   +(function(){var T=[["房子與需求",filled+' / '+all,"0"]];if(ro.length)T.push(["其他聊過的",ro.length+" 項","ro"]);
     var cur=T.some(function(t){return String(t[2])===String(HTAB);})?String(HTAB):"0";
     return '<div class="htb" role="tablist" aria-label="我的房子與需求分類">'+T.map(function(t){var on=String(t[2])===cur;return '<button type="button" role="tab" class="htb-b'+(on?' on':'')+'" aria-selected="'+on+'" data-htab="'+t[2]+'">'+t[0]+'<small>'+t[1]+'</small></button>';}).join("")+'</div>'
     +'<form id="mHome" class="hfm"><div class="hpw"><div class="hfs" data-hp="0"'+(cur==="0"?'':' hidden')+'>'+HOME_F.map(function(g){return '<fieldset><legend>'+g[0]+'</legend><div class="hgr">'+g[1].map(fld).join("")+'</div></fieldset>';}).join("")+'</div>'
     +(ro.length?'<div class="hro" data-hp="ro"'+(cur==="ro"?'':' hidden')+'>'+ro.map(function(k){return '<div><span>'+k[1]+'</span>'+esc(hv(A,k[0]))+'</div>';}).join("")+'<a href="#consult">想改這些，回去和邱大師的數位學生多聊幾題 ›</a></div>':'')+'</div>'
     +'<div class="hsv"'+(cur==="ro"?' hidden':'')+'><button class="ob">儲存</button></div></form>'
     +(!ro.length&&!F.done?'<p class="mute" style="margin:0">還沒和數位學生聊過？<a href="#consult">現在開始 ›</a></p>':'');})())).replace('<section class="mcard','<section id="mHouse" class="mcard');}
(function(){var c=document.createElement("style");c.textContent=".hmiss input,.hmiss select{border-color:#C4361F!important;box-shadow:0 0 0 3px rgba(196,54,31,.12)}.hmiss>span:first-child,.hmiss{color:#B03420}.hmiss .hreq{background:#FBE3DE;color:#B03420}.hmp{position:fixed;inset:0;z-index:999;background:rgba(31,29,26,.45);display:grid;place-items:center;padding:20px}.hmp-d{background:#fff;border-radius:18px;max-width:420px;width:100%;padding:26px 26px 22px;box-shadow:0 20px 60px rgba(0,0,0,.25)}.hmp-d h3{margin:0 0 8px;font:700 20px 'Noto Serif TC',serif}.hmp-d p{margin:0 0 10px;color:#4A4540;font-size:14.5px;line-height:1.7}.hmp-d ul{margin:0 0 20px;padding:12px 16px 12px 34px;background:#FBEDEA;border-radius:12px;color:#7A2414;font-size:15px;line-height:1.9}.hmp-b{display:flex;gap:10px;justify-content:flex-end}.hmp-b button{min-height:44px;padding:0 18px;border-radius:10px;font:inherit;font-weight:700;cursor:pointer}.hmp-l{border:1px solid #E4DED4;background:#fff;color:#4A4540}.hmp-go{border:0;background:#C4521F;color:#fff}.hreq{font-style:normal;font-size:11.5px;font-weight:700;color:#9A5B12;background:#FBF0E0;border-radius:999px;padding:1px 8px;margin-left:6px;vertical-align:1px}.mhf{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:#1F1D1A;font-size:14px;border-top:1px solid #EFEAE2;padding-top:12px}.mhf b{color:#C4521F}.mhf i{display:block;height:6px;border-radius:3px;background:#F2EEE8;overflow:hidden}.mhf i s{display:block;height:100%;background:#C4521F;text-decoration:none}.hfm{display:flex;flex-direction:column;gap:18px}.hfm fieldset{border:0;margin:0;padding:0;min-width:0}.hfm legend{font-weight:700;font-size:15px;padding:0;margin-bottom:10px}.hgr{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:14px 16px}.hgr label{display:flex;flex-direction:column;gap:6px;font-size:14px;min-width:0}.hgr input,.hgr select{height:44px;padding:0 12px;border:1px solid #CFC7BA;border-radius:8px;font:inherit;font-size:16px;background:#fff;width:100%;box-sizing:border-box;min-width:0}.hun{position:relative;display:block}.hun input{padding-right:36px}.hun i{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-style:normal;color:#6B655C;font-size:14px}.hgj{display:flex;gap:8px}.hgj select{flex:1;min-width:0}.hro{display:grid;gap:8px;font-size:14px;line-height:1.7}.hpw{display:grid}.hpw>*{grid-area:1/1;align-self:start}.hpw>[hidden]{display:flex;visibility:hidden}.hpw>.hro[hidden]{display:grid}.hsv[hidden]{display:block;visibility:hidden}.hfs{display:flex;flex-direction:column;gap:18px}.hfm .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.htb{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid #E4DED4;margin-top:4px}.htb-b{flex:none;border:0;background:none;font:inherit;font-size:14.5px;color:#6B655C;padding:10px 14px;border-bottom:2px solid transparent;margin-bottom:-1px;cursor:pointer;display:flex;align-items:center;gap:6px;min-height:44px}.htb-b small{font-size:12px;color:#9A938A}.htb-b.on{color:#1F1D1A;font-weight:700;border-bottom-color:#C4521F}.htb-b:hover{color:#1F1D1A}.htb-b:focus{outline:none}.htb-b:focus-visible{outline:2px solid #C4521F;outline-offset:-4px;border-radius:8px}.hro div{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px}.hro span{color:#6B655C}.hro a{color:#C4521F;font-weight:700;font-size:14px}@media(max-width:520px){.hro div{grid-template-columns:minmax(0,1fr);gap:0}}";document.head.appendChild(c);})();
function pAccount(m){return card('<h2>基本資料</h2><form id="mAcc" class="fm fm2"><label>姓名<input id="mName" value="'+esc(m.name)+'"></label><label>手機（設計師與顧問聯絡用）<input id="mPhone" type="tel" inputmode="numeric" value="'+esc(m.phone||"")+'" placeholder="09xxxxxxxx"></label><label>Email（選填）<input id="mMail" type="email" value="'+esc(m.email||"")+'" placeholder="name@example.com"></label><label>性別（選填）'+sel("mGender",["","女","男","不透露"],m.gender)+'</label><label>年齡層（選填）'+sel("mAge",["","25 歲以下","26–35 歲","36–45 歲","46–55 歲","56 歲以上"],m.age)+'</label><label>居住縣市（選填）'+sel("mCity",CITY.indexOf(m.city||"")<0&&m.city?CITY.concat([m.city]):CITY,m.city)+'</label><label class="ck"><input id="mMkt" type="checkbox"'+(m.mkt?" checked":"")+'>願意收到設計案例與活動消息</label><div><button class="ob">儲存</button></div></form><p class="mute">加入日期：'+ymd(m.joinedAt||Date.now())+'</p>')+pHome2();}
var SSO_N={phone:"手機號碼",line:"LINE",google:"Google",email:"Email"};
function links(m){var L=m.links||{};return Object.keys(SSO_N).filter(function(k){return L[k];});}
function pLogin(m){var L=m.links||{},on=links(m);
  return card('<h2>登入方式</h2><p>杰初可以用手機號碼、LINE、Google 或 Email 登入，手機和 Email 用簡訊／信件驗證碼登入，都不需要記密碼。綁定多種之後，用哪一種都能登入同一個會員。</p><ul class="lgl">'
   +Object.keys(SSO_N).map(function(k){var x=L[k];return '<li><span class="lgn"><b>'+SSO_N[k]+'</b><br><span class="mute">'+(x?'已綁定：'+((k==='phone'||k==='email')?esc(x.phone||x.email||''):esc(x.name||m.name)+(x.email?'（'+esc(x.email)+'）':'')):'尚未綁定')+'</span></span>'
     +(x?(on.length>1?'<button class="ob ghost" data-m="unbind:'+k+'">解除綁定</button>':'<span class="mute">目前的登入方式</span>'):'<button class="ob" data-m="bind:'+k+'">綁定 '+SSO_N[k]+'</button>')+'</li>';}).join("")
   +'</ul><p class="mute">至少要保留一種登入方式。示範版的綁定只在這台瀏覽器模擬；正式版 LINE／Google 會跳轉到官方授權頁，手機與 Email 會實際發送驗證碼。</p>');}
(function(){var c=document.createElement("style");c.textContent=".hph-w{display:flex;flex-direction:column;gap:8px}.hph-l{font-size:14px}.hph{display:flex;flex-wrap:wrap;gap:10px}.hph figure{position:relative;margin:0;width:120px;height:90px;border-radius:10px;overflow:hidden;border:1px solid #E4DED4;background:#F7F4EF}.hph img{width:100%;height:100%;object-fit:contain;display:block}.hph figure [data-hdel]{position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:15px;line-height:1;cursor:pointer}.hph-add{position:relative;width:140px;height:90px;border:2px dashed #CFC7BA;border-radius:10px;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;text-align:center;font-size:13px;color:#6B655C;cursor:pointer;padding:6px}.hph-add:hover{border-color:#C4521F;color:#C4521F}.hph-add input{position:absolute;inset:0;opacity:0;cursor:pointer}.hph-n{font-size:12.5px;color:#6B655C}.hph-z{all:unset;display:block;width:100%;height:100%;cursor:zoom-in}#hzBox{position:fixed;inset:0;z-index:200;background:rgba(20,18,16,.88);display:grid;place-items:center;padding:24px}#hzBox[hidden]{display:none}#hzBox figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:10px}#hzBox img{max-width:min(1200px,92vw);max-height:84vh;border-radius:10px;background:#fff;display:block}#hzBox figcaption{color:#fff;font-size:14px}.hz-x{position:fixed;top:16px;right:20px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:26px;cursor:pointer}.hz-n{position:fixed;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:30px;cursor:pointer}.hz-p{left:16px}.hz-r{right:16px}"+"@media(max-width:560px){.tb.ptb thead{display:none}.tb.ptb,.tb.ptb tbody,.tb.ptb tr,.tb.ptb td{display:block;width:100%}.tb.ptb tr{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 0;border-bottom:1px solid #E4DED4}.tb.ptb td{padding:0;border:0}.tb.ptb td:nth-child(1){grid-column:1/-1;font-size:12.5px;color:#6B655C;order:0}.tb.ptb td:nth-child(2){grid-column:1/-1;font-size:12.5px;color:#6B655C;order:2}.tb.ptb td:nth-child(3){font-weight:700;order:1}.tb.ptb td:nth-child(4){order:1;text-align:right;font-weight:700}.tb.ptb td:nth-child(5){grid-column:1/-1;order:3;display:flex;align-items:center;gap:10px}}"+".fm.fm2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;max-width:none}.fm.fm2>label.ck,.fm.fm2>div{grid-column:1/-1}@media(max-width:720px){.fm.fm2{grid-template-columns:1fr}}";document.head.appendChild(c);})();
(function(){var c=document.createElement("style");c.textContent=".lgl{margin:6px 0 0;padding:0;list-style:none}.lgl li{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid #EFEAE2}.lgl li:last-child{border-bottom:0}.lgn{flex:1;min-width:0;line-height:1.6;word-break:break-word}.lgn b{font-size:15px}.lgl .ob{flex:none}.lgl li>.mute{flex:none;font-size:13px}@media(max-width:520px){.lgl li{flex-wrap:wrap}}";document.head.appendChild(c);})();
function pPlan(m){return card('<h2>我的方案</h2><p>目前方案：<b>'+planName(m.plan)+'</b>　'+(m.plan==="free"?'':'當期渲染用量 '+used()+' / '+QQ()+' 張　')+'剩餘點數 '+m.points+' 點</p>')+planCards(m);}
function pPay(m){var o=window.__rvOrder&&window.__rvOrder(),L=(o?[{no:o.no,d:o.at,t:o.item,a:o.amt,s:"已付款（示範）"}]:[]).concat(m.pays||[]);
  return card('<h2>付款紀錄</h2>'+(L.length?'<table class="tb ptb"><thead><tr><th>訂單</th><th>日期</th><th>項目</th><th>金額</th><th>狀態</th></tr></thead><tbody>'+L.map(function(p,i){var od=o&&i===0;return '<tr'+(od?' class="odr" data-odr="1" title="點兩下看訂單明細"':'')+'><td>'+esc(p.no||'—')+'</td><td>'+esc(p.d)+'</td><td>'+esc(p.t)+'</td><td>NT$'+(+p.a||0).toLocaleString()+'</td><td>'+esc(p.s)+(od?' <button class="ob ghost odb" data-odr="1">明細</button>':'')+'</td></tr>';}).join("")+'</tbody></table>'+(o?'<p class="mute" style="margin-top:10px;font-size:13px">設計費訂單點兩下（或按「明細」）可以看報價與付款明細。</p>':''):'<div class="empty">目前沒有付款紀錄。第一階段完全免費。</div>'));}
/* 設計費訂單明細：點兩下（或「明細」鈕）用彈出視窗看 */
function odrOpen(){var o=window.__rvOrder&&window.__rvOrder();if(!o)return;var w=document.getElementById("odrPop");if(!w){w=document.createElement("div");w.id="odrPop";document.body.appendChild(w);}
  w._back=document.activeElement;w.innerHTML='<div class="odr-bg" data-odrx="1"></div><div class="odr-box" role="dialog" aria-modal="true" aria-label="設計費訂單明細"><button class="odr-x" data-odrx="1" aria-label="關閉">×</button>'+o.html+'</div>';w.classList.add("on");w.querySelector(".odr-x").focus();}
function odrClose(){var w=document.getElementById("odrPop");if(!w||!w.classList.contains("on"))return;w.classList.remove("on");w.innerHTML="";if(w._back&&w._back.focus)w._back.focus();}
(function(){var c=document.createElement("style");c.textContent="#odrPop{display:none;position:fixed;inset:0;z-index:95;align-items:center;justify-content:center;padding:20px}#odrPop.on{display:flex}#odrPop .odr-bg{position:absolute;inset:0;background:rgba(31,29,26,.45)}#odrPop .odr-box{position:relative;background:#fff;border-radius:16px;padding:26px 24px 22px;width:min(980px,100%);max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 20px 60px rgba(31,29,26,.3)}#odrPop .odr-box h2{font-size:20px}#odrPop .odr-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;background:none;font-size:26px;line-height:1;color:#6B655C;cursor:pointer;border-radius:8px}#odrPop .odr-x:hover{background:#F2EEE8}#odrPop .odr-box>.rv-row:first-of-type{padding-right:36px}tr.odr{cursor:pointer}tr.odr:hover td{background:#FBF7F1}.odb{min-height:28px!important;padding:0 10px!important;font-size:12.5px!important;margin-left:6px}";document.head.appendChild(c);})();
document.addEventListener("dblclick",function(e){if(e.target.closest("tr[data-odr]")){var sel=window.getSelection&&getSelection();if(sel)sel.removeAllRanges();odrOpen();}});
document.addEventListener("click",function(e){if(e.target.closest("button[data-odr]")){odrOpen();return;}if(e.target.closest("[data-odrx]"))odrClose();else if(e.target.closest("#odrPop a"))odrClose();});
document.addEventListener("keydown",function(e){if(e.key==="Escape")odrClose();});
addEventListener("hashchange",odrClose);
function pPayInv(m){return pInvoice(m)+pPay(m);}
function pInvoice(m){var v=m.inv||{type:"手機條碼",code:""};return card('<h2>發票／載具設定</h2><form id="mInv" class="fm fm2"><label>發票類型<select id="mInvT">'+["手機條碼","自然人憑證","公司統編","捐贈發票"].map(function(t){return '<option'+(v.type===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label><label>載具號碼／統編／捐贈碼<input id="mInvC" value="'+esc(v.code||"")+'" placeholder="例如 /ABC1234"></label><div><button class="ob">儲存</button></div></form><p class="mute">付款時，電子發票會預設用這裡的設定開立；付款頁也可以再改。</p>');}
function pNotice(m){var L=notes();return card('<div class="ch"><h2>通知中心</h2><button class="ob ghost" data-m="readall">全部標為已讀</button></div><ul class="nl big">'+L.map(nItem).join("")+'</ul>');}

document.addEventListener("click",function(e){var b=e.target.closest("[data-m]");if(!b)return;var k=b.getAttribute("data-m"),m=mem();if(!m)return;
  if(k.indexOf("cyc:")===0){STATE.yearly=k==="cyc:y";window.__member();return;}
  if(k.indexOf("read:")===0){var id=k.slice(5);if(m.read.indexOf(id)<0){m.read.push(id);saveMem(m);}var go=b.getAttribute("data-go");if(go)location.hash=go;else refresh();return;}
  if(k==="readall"){m.read=notes().map(function(n){return n.id;});saveMem(m);toast("已全部標為已讀。");refresh();return;}
  if(k.indexOf("sub:")===0){var p=k.slice(4);if(p==="vip"){$("modal").classList.add("on");return;}if(p==="free"){m.plan="free";saveMem(m);toast("已改回免費體驗（示範）。");refresh();return;}var pr=PLANS.filter(function(x){return x.key===p;})[0];m.plan=p;m.pays=m.pays||[];m.pays.unshift({d:ymd(Date.now()),t:planName(p)+"（"+(STATE.yearly?"年繳":"月繳")+"）",a:STATE.yearly?pr.y*12:pr.m,s:"示範・未實際扣款"});saveMem(m);var rp=dbGet().report;if(rp&&rp.renders&&rp.renders.length){rp.fresh=true;rp.gen=rp.renders.length;if(window.dbSet)dbSet({report:rp});}
    toast("已切換為「"+planName(p)+"」（示範，未實際付款）。AI 已用您的回答生成彩色渲染圖，到報告頁看看。");refresh();return;}
  if(k==="buy"){toast("示範版：正式版會前往付款頁購買點數。");return;}
  if(k.indexOf("bind:")===0){var p=k.slice(5);if((p==="phone"||p==="email")&&window.__bindOtp){window.__bindOtp(p);return;}m.links=m.links||{};m.links[p]={uid:p[0]+Date.now().toString(36),name:m.name,email:p==="google"?(m.email||""):"",at:Date.now()};saveMem(m);toast("已綁定 "+SSO_N[p]+"，之後也能用它登入（示範）。");refresh();return;}
  if(k.indexOf("unbind:")===0){var q=k.slice(7);if(links(m).length<2){toast("至少要保留一種登入方式。");return;}delete m.links[q];saveMem(m);toast("已解除 "+SSO_N[q]+" 綁定。");refresh();return;}
  if(k==="soon")toast("示範版：正式版開放帳號綁定。");});
document.addEventListener("submit",function(e){var m=mem();if(!m)return;
  if(e.target.id==="mAcc"){e.preventDefault();var nm=$("mName").value.trim();if(!nm){toast("姓名不能空白。");return;}var ph=$("mPhone").value.replace(/[\s-]/g,"");if(!/^09\d{8}$/.test(ph)){toast("手機請填 09 開頭的 10 碼。");return;}m.phone=ph;m.name=nm;m.email=$("mMail").value.trim();m.city=$("mCity").value;m.gender=$("mGender").value;m.age=$("mAge").value;m.mkt=$("mMkt").checked;saveMem(m);toast("已儲存個人資料。");refresh();}
  else if(e.target.id==="mHome"){e.preventDefault();var D=dbGet(),F=D.front||{},A=F.A||{},put=function(k,v){v=String(v||"").trim();if(v)A[k]=[v];else delete A[k];};
    HOME_F.forEach(function(g){g[1].forEach(function(f){var el=document.getElementById("h_"+f[0]);if(el)put(f[0],f[2]==="num"&&el.value?el.value+" 坪":el.value);});});
    var r=$("hR").value,l=$("hL").value,w=$("hB").value;put("格局",r?r+" 房"+(l!==""?" "+l+" 廳":"")+(w?" "+w+" 衛":""):"");
    var f1=$("hF1").value,f2=$("hF2").value;put("樓層",f1?(f1+" 樓"+(f2?"／共 "+f2+" 樓":"")):"");
    F.A=A;if(window.dbSet)dbSet({front:F});var rv=D.review;if(rv&&rv.status==="approved"){rv.log=rv.log||[];rv.log.push({at:new Date().toLocaleString("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}),t:"屋主在會員中心更新房子與需求"});dbSet({review:rv});}
    /* 只在付款後、丈量還沒確認前提醒（這時才要約丈量）；付款前照常儲存不提醒 */
    var needM=rv&&rv.paid&&!rv.bookOk,ms=needM?MEAS.filter(function(k){return !hv(A,k);}):[];
    /* 資料齊了、渲染圖已發佈、還沒送出丈量時間：問要不要順便去報告預約丈量 */
    var askB=!ms.length&&rv&&rv.paid&&rv.rend&&!rv.bookOk&&!rv.bookReq;
    if(!ms.length&&!askB)toast("已儲存，設計師看到的資料也更新了。");refresh();if(ms.length)setTimeout(function(){homeMiss(ms);},0);if(askB)setTimeout(bookAsk,0);}
  else if(e.target.id==="mInv"){e.preventDefault();m.inv={type:$("mInvT").value,code:$("mInvC").value.trim()};saveMem(m);toast("已儲存發票設定。");}});
addEventListener("storage",function(e){if(e.key===STORE)refresh();});
window.renderWho();
if(location.hash.indexOf("#member")===0)window.__member();
/* 業務後台在另一個分頁更新預約時，會員中心與右上角通知數即時更新 */
addEventListener("storage",function(e){if(e.key===window.STORE&&isMember())refresh();});
})();
