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
  {n:"免費體驗",m:0,y:0,f:["AI 需求訪談與風格概念報告","依你的風格挑選預設線稿","設計師平面方案回覆"],key:"free"},
  {n:"進階方案",m:499,y:399,f:["AI 依你的回答生成彩色渲染圖，每期 100 張","多種風格與氛圍比較","報告可分享給家人"],hot:true,key:"plus"},
  {n:"專業方案",m:999,y:799,f:["每期渲染圖 300 張","局部修改與材質鎖定","優先預約設計師"],key:"pro"},
  {n:"深度設計委託",custom:true,f:["邱大師團隊到府丈量","完整設計與施工圖","軟裝與工程統籌"],key:"vip"}];
var STATE={yearly:true};

function ymd(t){var d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function short(n){n=String(n||"");return n.length>=3?n.slice(-2):n;}
function maskPhone(p){p=String(p||"");return p.length===10?p.slice(0,4)+"-***-"+p.slice(7):p;}
function mem(){var m=dbShared().member;if(!m)return null;
  if(m.points==null)m.points=3;if(!m.plan)m.plan="free";if(!m.ck)m.ck={streak:0,last:""};if(!m.read)m.read=[];if(!m.pays)m.pays=[];return m;}
function saveMem(m){var d=dbShared();d.member=m;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(e){}}
function used(){if(free())return 0;var r=dbGet().report;return Math.min(QQ(),(r&&(r.gen||(r.renders&&r.renders.length)))||0);}
function streak(m){var t=ymd(Date.now()),y=ymd(Date.now()-864e5);return (m.ck.last===t||m.ck.last===y)?m.ck.streak:0;}
function signedToday(m){return m.ck.last===ymd(Date.now());}

/* 會員通知：由真實進度產生，加上平台公告 */
/* 業務後台改預約狀態時，屋主會收到的通知 */
var BOOK_MSG={"已聯絡":"杰初專人已與你聯絡，確認深度設計諮詢的細節。","已安排丈量":"已為你安排現場丈量，專人會再跟你確認時間與地點。","成交":"感謝你的委託！案件已成立，接下來進入丈量與工程規劃。","取消":"你的深度設計諮詢預約已取消。需要的話，可以在報告頁重新預約。"};
var BOOK_STEP=["待聯絡","已聯絡","已安排丈量","成交"];
function bookCard(d){var c=d.case;if(!c)return '<p class="mute" style="margin:0 0 12px">還沒有預約深度設計諮詢。<a href="#result">去預約 ›</a></p>';var st=c.st||"待聯絡";
  if(st==="取消")return '<p style="margin:0 0 12px"><b>預約諮詢：</b>已取消　<a href="#result">重新預約 ›</a></p>';var i=BOOK_STEP.indexOf(st);
  return '<p style="margin:0 0 6px"><b>預約諮詢</b>（'+esc(c.slot||"")+'）</p><ol class="prog" style="margin-bottom:14px">'+BOOK_STEP.map(function(s,j){return '<li class="'+(j<=i?"ok":"")+'"><i>'+(j<=i?"✓":"")+'</i>'+(s==="成交"?"確認委託":s)+'</li>';}).join("")+'</ol>';}
function notes(){var d=dbGet(),m=mem(),L=[];if(!m)return L;
  L.push({id:"join",ts:m.joinedAt||0,d:ymd(m.joinedAt||Date.now()),t:"歡迎加入杰初！已送你 3 點，可以試生 3 張彩色渲染圖。第一階段完全免費。",go:"#consult"});
  if(d.report)L.push({id:"report",d:ymd((d.front&&d.front.at)||Date.now()),t:"你的風格概念報告已完成，可以分享給家人。",go:"#result"});
  var pl=(d.studio&&d.studio.plans)||[];pl.forEach(function(p,i){if(p.sent)L.push({id:"plan"+i,d:ymd(Date.now()),t:"設計師送來第 "+(i+1)+" 輪平面方案，請選一個最喜歡的。",go:"#result"});});
  if(d.final&&d.final.plan)L.push({id:"final",d:ymd(Date.now()),t:"平面定案已準備好，等你確認。",go:"#result"});
  if(d.s2&&d.s2.soft&&d.s2.soft.sent)L.push({id:"soft",d:ymd(Date.now()),t:"軟裝方案已啟動：藝術品、傢俱與飾品方向。",go:"#result"});
  if(d.case)L.push({id:"book",ts:d.case.at||0,d:ymd(d.case.at||Date.now()),t:"已收到你的深度設計諮詢預約，專人會盡快聯絡。",go:""});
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
     +'<a class="mc" href="#member"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"/></svg>會員中心</a>'
     +'<div class="pop" role="dialog" aria-label="會員選單">'
     +'<div class="ph"><span class="avb lg">'+esc(short(m.name))+'</span><div class="pn"><b>'+esc(m.name)+'</b><span>'+planName(m.plan)+' <em>'+(m.plan==="free"?"FREE":"PRO")+'</em></span></div><a class="ob" href="#member-plan">訂閱方案</a></div>'
     +(m.plan==="free"?'<div class="use"><span>渲染圖</span><span>預設線稿・升級後 AI 生成</span></div>':'<div class="use"><span>當期渲染用量</span><span><b>'+u+'</b> / '+QQ()+' 張</span></div><div class="bar"><i style="width:'+(u/QQ()*100)+'%"></i></div>')
     +'<div class="pts"><span>Ⓟ 剩餘點數：<b>'+m.points+'</b> 點</span><a class="ob sm" href="#member-plan">購買</a></div>'
     +'<div class="ckb"><div class="ckh"><span>連續簽到 <b>'+k+'</b> 天</span><button class="ob" data-who="checkin"'+(today?' disabled':'')+'>'+(today?'今天已簽到':'簽到領取點數')+'</button></div>'
     +'<div class="ckd">'+CHECKIN.map(function(p,i){var done=i<k,cls=done?"on":(i===6?"gold":"");return '<div><span>'+(done?"已簽":(i+1)+"天")+'</span><i class="'+cls+'">'+(done?"✓":"+"+p)+'</i></div>';}).join("")+'</div></div>'
     +'<button class="row1" data-who="refer">推薦好友 +10 點｜無上限</button>'
     +(m.plan==="free"?'<a class="promo" href="#member-plan"><b>想看你家的彩色渲染？</b><span>升級進階方案，AI 依你的回答生成，每期 100 張（示範價格）</span><span class="pc"><s>月繳 NT$499</s><em>年繳 NT$399／月</em></span></a>':'')
     +'<div class="pl"><a href="#member">會員中心</a><a href="#result">我的風格報告</a><a href="#member-notice">通知'+(n?' <em>'+n+'</em>':'')+'</a></div>'
     +'<button class="out" data-who="logout"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>登出</button>'
     +'</div>';});};
function planName(k){var p=PLANS.filter(function(x){return x.key===k;})[0];return p?p.n:"免費體驗";}

function checkin(){var m=mem();if(!m||signedToday(m))return;var k=streak(m)%7;m.points+=CHECKIN[k];m.ck={streak:streak(m)+1,last:ymd(Date.now())};saveMem(m);toast("簽到成功，獲得 "+CHECKIN[k]+" 點！");refresh();}
function refresh(){var open=document.querySelector(".who.open");var idx=open?[].indexOf.call(document.querySelectorAll(".who"),open):-1;window.renderWho();if(idx>=0)document.querySelectorAll(".who")[idx].classList.add("open");if(location.hash.indexOf("#member")===0)window.__member();}

document.addEventListener("click",function(e){var b=e.target.closest("[data-who]");
  if(!b){if(!e.target.closest(".who .pop")||e.target.closest(".who .pop a"))document.querySelectorAll(".who.open").forEach(function(w){w.classList.remove("open");});return;}
  var k=b.getAttribute("data-who");
  if(k==="toggle"){var w=b.closest(".who"),o=w.classList.contains("open");window.renderWho();w=b.isConnected?b.closest(".who"):w;if(!o)w.classList.add("open");}
  else if(k==="login")openLogin(null);
  else if(k==="checkin")checkin();
  else if(k==="refer"){var u=location.href.split("#")[0]+"#home";if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast("推薦連結已複製。好友註冊後，你會得到 10 點（示範）。");},function(){toast("示範版：正式版會產生你的專屬推薦連結。");});else toast("示範版：正式版會產生你的專屬推薦連結。");}
  else if(k==="logout"){dbLogout();window.renderWho();saveState();toast("已登出。再次登入就能接著上次的對話。");if(/^#(consult|result|member)/.test(location.hash))location.hash="#home";}});
document.addEventListener("keydown",function(e){if(e.key==="Escape")document.querySelectorAll(".who.open").forEach(function(w){w.classList.remove("open");});});

/* ---------- 會員中心 ---------- */
var NAV=[["","首頁"],["account","個人帳號設置"],["login","登入方式"],["plan","我的方案"],["pay","付款紀錄"],["invoice","發票／載具設定"],["notice","通知"]];
var ICON={"":'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',notice:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/>'};
window.__member=function(){var box=$("mBody"),nav=$("mNav");if(!box)return;var m=mem();if(!m||!isMember()){box.innerHTML="";return;}
  /* 付費會員且已有報告：右上按鈕直接開報告，不用再回對話多按一步 */
  var go=$("mGo"),d=dbGet(),hasRep=!!(d.report||(d.front&&d.front.done));if(go){var toRep=m.plan&&m.plan!=="free"&&hasRep;go.textContent=toRep?"查看我的風格概念報告":"繼續與 AI 大師對話";go.setAttribute("href",toRep?"#result":"#consult");}
  var sub=(location.hash.split("-")[1]||""),n=unread();
  nav.innerHTML='<a href="#member" class="'+(sub===""?"on":"")+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICON[""]+'</svg>首頁</a>'
   +'<span class="grp"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"/></svg>個人中心</span>'
   +NAV.slice(1,6).map(function(x){return '<a class="s'+(sub===x[0]?" on":"")+'" href="#member-'+x[0]+'">'+x[1]+'</a>';}).join("")
   +'<a href="#member-notice" class="'+(sub==="notice"?"on":"")+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICON.notice+'</svg>通知'+(n?'<em>'+n+'</em>':'')+'</a>';
  box.innerHTML=({account:pAccount,login:pLogin,plan:pPlan,pay:pPay,invoice:pInvoice,notice:pNotice}[sub]||pHome)(m);};

function card(h,cls){return '<section class="mcard'+(cls?" "+cls:"")+'">'+h+'</section>';}
function planCards(m){return '<div class="cyc"><button data-m="cyc:m" class="'+(STATE.yearly?"":"on")+'">月繳</button><button data-m="cyc:y" class="'+(STATE.yearly?"on":"")+'">年繳 <em>更划算</em></button></div><p class="demo">方案內容與價格為示範，待杰初確認後替換。</p>'
  +'<div class="plans">'+PLANS.map(function(p){var cur=m.plan===p.key;
    var price=p.custom?'<b class="cp">客製價格</b>':p.m===0?'<b class="cp">免費</b>':'<span class="pr">NT$<b>'+(STATE.yearly?p.y:p.m).toLocaleString()+'</b>/月</span>';
    return '<div class="plan'+(p.hot?" hot":"")+(p.custom?" vip":"")+'">'+(p.hot?'<span class="rib">最受歡迎</span>':'')+'<h3>'+p.n+'</h3>'+(STATE.yearly&&p.m&&!p.custom?'<span class="save">月省 '+(p.m-p.y)+'</span>':'<span class="save ghost"></span>')+price
     +'<ul>'+p.f.map(function(f){return '<li>'+f+'</li>';}).join("")+'</ul>'
     +(cur?'<span class="curp">目前方案</span>':'<button class="ob" data-m="sub:'+p.key+'">'+(p.custom?"立即洽詢":"立即訂閱")+'</button>')+'</div>';}).join("")+'</div>';}

function pHome(m){var u=used(),L=notes().slice(0,5);
  var months=[],now=new Date();for(var i=5;i>=0;i--){var d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({l:(d.getMonth()+1)+"月",v:i===0?u:0,p:i===0?(m.points-3>0?m.points-3:0):0});}
  var mx=Math.max(10,QQ());
  return '<p class="hi"><b>'+esc(m.name)+'</b>，歡迎回來。選擇適合你的方案，享受更多專屬服務！</p>'
   +'<div class="mgrid"><div class="mcol">'
   +'<div class="two">'+card('<h2>'+planName(m.plan)+'</h2><span class="nm">◎ '+esc(m.name)+'</span>'+(m.plan==="free"?'<span class="lb">渲染圖</span><span class="ct">預設線稿，不計用量</span>':'<span class="lb">當期渲染用量</span><div class="bar"><i style="width:'+(u/QQ()*100)+'%"></i></div><span class="ct">'+u+' / '+QQ()+' 張</span>'),"pcard")
   +card('<h2>點數 <small>（1 點＝1 張 AI 彩色渲染圖）</small></h2><p class="mute">'+(m.plan==="free"?'免費方案可以用點數試生彩色渲染圖，先看看效果再決定要不要升級。':'當期張數用完後，可以用點數繼續生成。')+'點數無期限，靈感不中斷！</p><div class="pt"><span>Ⓟ <b>'+m.points+'</b> 點</span><button class="ob" data-m="buy">購買點數</button></div>')+'</div>'
   +planCards(m)
   +card('<div class="ch"><h2>每月使用量</h2><span class="lgd"><i class="c1"></i>渲染張數<i class="c2"></i>點數</span></div><div class="chart">'+months.map(function(x){return '<div class="cc"><div class="bars"><i class="c1" style="height:'+(x.v/mx*100)+'%" title="渲染 '+x.v+' 張"></i><i class="c2" style="height:'+(x.p/mx*100)+'%" title="點數 '+x.p+'"></i></div><span>'+x.l+'</span></div>';}).join("")+'</div>')
   +'</div><div class="mcol side">'
   +card('<div class="ch"><h2>🔔 通知</h2><a href="#member-notice">前往通知中心 ›</a></div><ul class="nl">'+L.map(nItem).join("")+'</ul>')
   +card('<div class="ch"><h2>我的設計進度</h2><a href="#result">看報告 ›</a></div>'+bookCard(dbGet())+progress())
   +card('<div class="ch"><h2>案例欣賞</h2><a href="#home-about">更多作品 ›</a></div><div class="cases">'+CASES.slice(0,2).map(function(c){return '<figure><img src="img/'+c[0]+'_real.jpg" alt="'+c[1]+' 完工實景"><figcaption>邱大師作品｜'+c[1]+'</figcaption></figure>';}).join("")+'</div>')
   +'</div></div>';}
function progress(){var d=dbGet(),f=d.front||{},steps=[["需求訪談",f.done],["風格概念報告",!!d.report],["設計師平面方案",!!((d.studio&&d.studio.plans)||[]).some(function(p){return p.sent;})],["平面定案",!!(d.final&&d.final.confirmed)],["軟裝方向",!!(d.s2&&d.s2.soft&&d.s2.soft.confirmed)]];
  return '<ol class="prog">'+steps.map(function(s){return '<li class="'+(s[1]?"ok":"")+'"><i>'+(s[1]?"✓":"")+'</i>'+s[0]+'</li>';}).join("")+'</ol>';}
function nItem(n){var m=mem(),nw=m.read.indexOf(n.id)<0;return '<li><button data-m="read:'+n.id+'" data-go="'+n.go+'">'+(nw?'<em>New</em>':'<em class="old">已讀</em>')+'<span class="d">'+n.d+'</span><span class="t">'+esc(n.t)+'</span></button></li>';}

function pAccount(m){return card('<h2>個人帳號設置</h2><form id="mAcc" class="fm"><label>姓名<input id="mName" value="'+esc(m.name)+'"></label><label>手機（選填，預約諮詢時聯絡用）<input id="mPhone" type="tel" inputmode="numeric" value="'+esc(m.phone||"")+'" placeholder="09xxxxxxxx"></label><label>Email（選填）<input id="mMail" type="email" value="'+esc(m.email||"")+'" placeholder="name@example.com"></label><label>居住縣市（選填）<select id="mCity">'+["","台北市","新北市","桃園市","新竹縣市","台中市","台南市","高雄市","其他"].map(function(c){return '<option'+(m.city===c?" selected":"")+'>'+c+'</option>';}).join("")+'</select></label><label class="ck"><input id="mMkt" type="checkbox"'+(m.mkt?" checked":"")+'>願意收到設計案例與活動消息</label><div><button class="ob">儲存</button></div></form><p class="mute">加入日期：'+ymd(m.joinedAt||Date.now())+'</p>');}
var SSO_N={line:"LINE",google:"Google"};
function links(m){var L=m.links||{};return Object.keys(SSO_N).filter(function(k){return L[k];});}
function pLogin(m){var L=m.links||{},on=links(m);
  return card('<h2>登入方式</h2><p>杰初使用 LINE 或 Google 帳號登入，不需要記密碼。綁定兩種之後，用哪一個都能登入同一個會員。</p><ul class="nl big">'
   +Object.keys(SSO_N).map(function(k){var x=L[k];return '<li style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0"><span><b>'+SSO_N[k]+'</b><br><span class="mute">'+(x?'已綁定：'+esc(x.name||m.name)+(x.email?'（'+esc(x.email)+'）':''):'尚未綁定')+'</span></span>'
     +(x?(on.length>1?'<button class="ob ghost" data-m="unbind:'+k+'">解除綁定</button>':'<span class="mute">目前的登入方式</span>'):'<button class="ob" data-m="bind:'+k+'">綁定 '+SSO_N[k]+'</button>')+'</li>';}).join("")
   +'</ul><p class="mute">至少要保留一種登入方式。示範版的綁定只在這台瀏覽器模擬；正式版會跳轉到 LINE／Google 授權。</p>');}
function pPlan(m){return card('<h2>我的方案</h2><p>目前方案：<b>'+planName(m.plan)+'</b>　'+(m.plan==="free"?'渲染圖：預設線稿（不計用量）':'當期渲染用量 '+used()+' / '+QQ()+' 張')+'　剩餘點數 '+m.points+' 點</p>')+planCards(m);}
function pPay(m){return card('<h2>付款紀錄</h2>'+(m.pays.length?'<table class="tb"><thead><tr><th>日期</th><th>項目</th><th>金額</th><th>狀態</th></tr></thead><tbody>'+m.pays.map(function(p){return '<tr><td>'+p.d+'</td><td>'+esc(p.t)+'</td><td>NT$'+p.a.toLocaleString()+'</td><td>'+p.s+'</td></tr>';}).join("")+'</tbody></table>':'<div class="empty">目前沒有付款紀錄。第一階段完全免費。</div>'));}
function pInvoice(m){var v=m.inv||{type:"手機條碼",code:""};return card('<h2>發票／載具設定</h2><form id="mInv" class="fm"><label>發票類型<select id="mInvT">'+["手機條碼","自然人憑證","公司統編","捐贈發票"].map(function(t){return '<option'+(v.type===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label><label>載具號碼／統編／捐贈碼<input id="mInvC" value="'+esc(v.code||"")+'" placeholder="例如 /ABC1234"></label><div><button class="ob">儲存</button></div></form><p class="mute">付費方案開通後，電子發票會依這裡的設定開立。</p>');}
function pNotice(m){var L=notes();return card('<div class="ch"><h2>通知中心</h2><button class="ob ghost" data-m="readall">全部標為已讀</button></div><ul class="nl big">'+L.map(nItem).join("")+'</ul>');}

document.addEventListener("click",function(e){var b=e.target.closest("[data-m]");if(!b)return;var k=b.getAttribute("data-m"),m=mem();if(!m)return;
  if(k.indexOf("cyc:")===0){STATE.yearly=k==="cyc:y";window.__member();return;}
  if(k.indexOf("read:")===0){var id=k.slice(5);if(m.read.indexOf(id)<0){m.read.push(id);saveMem(m);}var go=b.getAttribute("data-go");if(go)location.hash=go;else refresh();return;}
  if(k==="readall"){m.read=notes().map(function(n){return n.id;});saveMem(m);toast("已全部標為已讀。");refresh();return;}
  if(k.indexOf("sub:")===0){var p=k.slice(4);if(p==="vip"){$("modal").classList.add("on");return;}if(p==="free"){m.plan="free";saveMem(m);toast("已改回免費體驗（示範）。");refresh();return;}var pr=PLANS.filter(function(x){return x.key===p;})[0];m.plan=p;m.pays=m.pays||[];m.pays.unshift({d:ymd(Date.now()),t:planName(p)+"（"+(STATE.yearly?"年繳":"月繳")+"）",a:STATE.yearly?pr.y*12:pr.m,s:"示範・未實際扣款"});saveMem(m);var rp=dbGet().report;if(rp&&rp.renders&&rp.renders.length){rp.fresh=true;rp.gen=rp.renders.length;if(window.dbSet)dbSet({report:rp});}
    toast("已切換為「"+planName(p)+"」（示範，未實際付款）。AI 已用你的回答生成彩色渲染圖，到報告頁看看。");refresh();return;}
  if(k==="buy"){toast("示範版：正式版會前往付款頁購買點數。");return;}
  if(k.indexOf("bind:")===0){var p=k.slice(5);m.links=m.links||{};m.links[p]={uid:p[0]+Date.now().toString(36),name:m.name,email:p==="google"?(m.email||""):"",at:Date.now()};saveMem(m);toast("已綁定 "+SSO_N[p]+"，之後也能用它登入（示範）。");refresh();return;}
  if(k.indexOf("unbind:")===0){var q=k.slice(7);if(links(m).length<2){toast("至少要保留一種登入方式。");return;}delete m.links[q];saveMem(m);toast("已解除 "+SSO_N[q]+" 綁定。");refresh();return;}
  if(k==="soon")toast("示範版：正式版開放帳號綁定。");});
document.addEventListener("submit",function(e){var m=mem();if(!m)return;
  if(e.target.id==="mAcc"){e.preventDefault();var nm=$("mName").value.trim();if(!nm){toast("姓名不能空白。");return;}var ph=$("mPhone").value.replace(/[\s-]/g,"");if(ph&&!/^09\d{8}$/.test(ph)){toast("手機請填 09 開頭的 10 碼，或留白。");return;}m.phone=ph;m.name=nm;m.email=$("mMail").value.trim();m.city=$("mCity").value;m.mkt=$("mMkt").checked;saveMem(m);toast("已儲存個人資料。");refresh();}
  else if(e.target.id==="mInv"){e.preventDefault();m.inv={type:$("mInvT").value,code:$("mInvC").value.trim()};saveMem(m);toast("已儲存發票設定。");}});
addEventListener("storage",function(e){if(e.key===STORE)refresh();});
window.renderWho();
if(location.hash.indexOf("#member")===0)window.__member();
/* 業務後台在另一個分頁更新預約時，會員中心與右上角通知數即時更新 */
addEventListener("storage",function(e){if(e.key===window.STORE&&isMember())refresh();});
})();
