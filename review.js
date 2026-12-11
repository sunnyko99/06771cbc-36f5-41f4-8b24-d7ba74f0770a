/* 杰初 AI 設計師：6. 設計師審核與前台呈現（內部試做）
   屋主在報告頁的「視覺美學渲染圖」（範例圖）確認風格 → 送交合作設計師審核 → 前台顯示「等待報價中」
   → 設計師在設計師工作台審核通過 → 前台才顯示負責設計師與報價。
   資料：共用資料庫的 review（跟 report、case 一樣屬於會員個人資料）。
   前台：#rReview（frontend.html 報告頁）；設計師端：#stReview（studio.html 屋主諮詢）。
   前後台沒有聊天對話：屋主付款後只能在報告頁預約丈量時間（rv.bookReq），設計師在設計師後台確認或請屋主改選。 */
(function(){
"use strict";
/* 設計師名單：設計師後台（designer.html）管理，存在共用資料 designers；還沒開過設計師後台時用預設三位 */
var DEF=[{id:"d1",name:"陳以安",firm:"以安空間設計",yrs:12,status:"active"},{id:"d2",name:"林知夏",firm:"夏木設計工作室",yrs:8,status:"active"},{id:"d3",name:"王澄",firm:"澄境室內設計",yrs:15,status:"active"}];
var DESIGNERS=DEF,DN={};
function loadDz(){var L=(window.dbShared&&dbShared().designers)||DEF;DN={};L.forEach(function(d){DN[d.id]=d;});DESIGNERS=L.filter(function(d){return d.status==="active";});}
loadDz();
var esc=function(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var money=function(n){return "NT$ "+Math.round(n||0).toLocaleString("zh-TW");};
var now=function(){return new Date().toLocaleString("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});};
var total=function(r){return (r&&r.items||[]).reduce(function(s,i){return s+(+i.q||0)*(+i.p||0);},0);};
var get=function(){var rv=(window.dbGet&&dbGet().review)||null;if(rv&&mig(rv)&&window.dbSet)dbSet({review:rv});return rv;};
/* 舊資料：丈量時間原本夾在對話訊息裡，轉成 bookReq:{at,when}，並移除對話紀錄 */
function mig(rv){var ch=false;if(typeof rv.bookReq==="string"){var m=(rv.msgs||[]).filter(function(x){return x.from!=="d"&&/想預約現場丈量/.test(x.t);}).pop(),k=m&&m.t.match(/方便的時間是：\s*([^\n]+)/);if(k)rv.bookReq={at:rv.bookReq,when:k[1].trim()};else delete rv.bookReq;ch=true;}if(rv.msgs){delete rv.msgs;ch=true;}return ch;}
var put=function(rv){if(window.dbSet)dbSet({review:rv});};
var styleOf=function(){var r=window.dbGet&&dbGet().report;return r&&r.renders&&r.renders[0]?r.renders[0].style:"";};
var toast=function(t){var e=document.getElementById("toast");if(!e){alert(t);return;}e.textContent=t;e.classList.add("on");e.style.opacity=1;clearTimeout(e._rv);e._rv=setTimeout(function(){e.classList.remove("on");e.style.opacity="";},2800);};
var logIt=function(rv,t){rv.log=rv.log||[];rv.log.push({at:now(),t:t});};
var ST={pending:["等待報價中","#9A5B12","#FBF0E0"],reviewing:["等待報價中・設計師審核中","#9A5B12","#FBF0E0"],approved:["設計師已審核・已報價","#2F7A4F","#E6F3EA"],returned:["設計師請您調整","#A23B2C","#F9E7E3"]};
var chip=function(s){var x=ST[s];return x?'<span class="rv-chip" style="color:'+x[1]+';background:'+x[2]+'">'+x[0]+'</span>':"";};
var css=document.createElement("style");
css.textContent=".rv-chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;padding:4px 12px;border-radius:999px;white-space:nowrap}.rv-chip::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor}"
 +".rv-card{border:1px solid #E4DED4;border-radius:16px;background:#fff;padding:22px;display:flex;flex-direction:column;gap:14px}"
 +".rv-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.rv-sp{justify-content:space-between}"
 +".rv-mute{color:#6B655C;font-size:14px;margin:0}.rv-h{margin:0;font-family:'Noto Serif TC',serif;font-size:21px}"
 +".rv-btn{min-height:46px;padding:0 20px;border-radius:10px;border:0;background:#C4521F;color:#fff;font:inherit;font-weight:700;cursor:pointer}.rv-btn.k{background:#1F1D1A;color:#fff}.rv-btn.k:hover{background:#3A3631}.rv-btn.g{background:#fff;color:#1F1D1A;border:1px solid #CFC7BA}.rv-btn.d{background:#fff;color:#A23B2C;border:1px solid #E5C2BB}"
 +".rv-ta{width:100%;min-height:70px;border:1px solid #CFC7BA;border-radius:10px;padding:10px 12px;font:inherit;font-size:14px;box-sizing:border-box;resize:vertical}"
 +".rv-lock{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.rv-lock div{border:1px dashed #CFC7BA;border-radius:12px;padding:14px;color:#6B655C;font-size:14px}.rv-lock b{display:block;color:#1F1D1A}"
 +".rv-wait{display:flex;gap:16px;align-items:center}.rv-hg svg{animation:rvhg 3s ease-in-out infinite;transform-origin:50% 50%}@keyframes rvhg{0%,80%{transform:rotate(0)}100%{transform:rotate(180deg)}}@media (prefers-reduced-motion:reduce){.rv-hg svg{animation:none}}.rv-bell{width:48px;height:48px;flex:none;border-radius:50%;background:#FBEDE5;color:#C4521F;display:flex;align-items:center;justify-content:center}.rv-bell svg{width:24px;height:24px}.rv-ring{width:40px;height:40px;flex:none;border-radius:50%;border:4px solid #F2EEE8;border-top-color:#C4521F;animation:rvsp 1.2s linear infinite}@keyframes rvsp{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.rv-ring{animation:none}}"
 +".rv-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:18px}"
 +".rv-av{width:54px;height:54px;flex:none;border-radius:50%;background:#1F1D1A;color:#F7F4EF;display:grid;place-items:center;font:700 22px 'Noto Serif TC',serif}"
 +".rv-q{width:100%;border-collapse:collapse;font-size:14.5px}.rv-q td,.rv-q th{padding:9px 6px;border-bottom:1px solid #E4DED4;text-align:left;vertical-align:top}.rv-q .n{text-align:right;white-space:nowrap}.rv-q tfoot td{font-weight:700;font-size:17px;border-bottom:0}"
 +".rv-ban{border-radius:12px;padding:12px 16px;font-size:14.5px}"
 +".rv-qi{display:grid;grid-template-columns:minmax(0,2fr) 110px 70px 70px 120px 30px;gap:8px;align-items:center}.rv-qi input{width:100%;box-sizing:border-box;border:1px solid #CFC7BA;border-radius:8px;padding:8px;font:inherit;font-size:14px}.rv-qi .s{text-align:right;font-weight:700;font-size:14px}.rv-qi.h{font-size:12px;color:#6B655C;font-weight:700}"
 +".rv-cx{margin-left:auto;flex:none;width:36px;height:36px;border:0;border-radius:50%;background:none;color:#6B655C;display:grid;place-items:center;cursor:pointer}.rv-cx:hover{background:#EFEAE2;color:#1F1D1A}.rv-cx:focus-visible{outline:2px solid #C4521F;outline-offset:2px}.rv-x{border:0;background:none;font-size:18px;color:#6B655C;cursor:pointer}.rv-log{font-size:12.5px;color:#6B655C;display:grid;gap:2px;border-left:2px solid #E4DED4;padding-left:10px}"
 +"#rReview:empty,#stReview:empty{display:none}"+".rv-steps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin:0;padding:0;list-style:none;counter-reset:st}.rv-steps li{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;color:#9A938A;text-align:center}.rv-steps li::before{counter-increment:st;content:counter(st);width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#F2EEE8;color:#9A938A;font-weight:700;font-size:13px;position:relative;z-index:1}.rv-steps li::after{content:'';position:absolute;top:14px;left:calc(50% + 18px);right:calc(-50% + 18px);height:2px;background:#E4DED4}.rv-steps li:last-child::after{display:none}.rv-steps li.done{color:#4A4540}.rv-steps li.done::before{content:'✓';background:#E6F3EA;color:#2F7A4F}.rv-steps li.done::after{background:#9CC7AC}.rv-steps li.cur{color:#1F1D1A;font-weight:700}.rv-steps li.cur::before{background:#C4521F;color:#fff}.rv-steps li.err::before{background:#A23B2C;color:#fff;content:'!'}"+".rv-info{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.rv-info div{background:#F7F4EF;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.6}.rv-info span{display:block;font-size:12.5px;color:#6B655C}"+".rv-next{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:14.5px;line-height:1.7;color:#4A4540}.rv-next li{display:flex;gap:10px}.rv-next i{flex:none;width:22px;height:22px;border-radius:50%;background:#FBF0E0;color:#9A5B12;font:700 12px/22px sans-serif;text-align:center;font-style:normal}"+".rv-more summary{cursor:pointer;color:#C4521F;font-weight:700;font-size:14px}.rv-more[open] summary{margin-bottom:10px}.rv-lnk{border:0;background:none;padding:0;color:#6B655C;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}"+"#rRenders.rv-mini{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))!important;gap:12px!important}#rRenders.rv-mini .rsk,#rRenders.rv-mini figcaption{display:none}#rRenders.rv-mini .rlk,#rRenders.rv-mini .rchip{font-size:11px}"
 +"@media(max-width:760px){.rv-info{grid-template-columns:minmax(0,1fr)}.rv-steps li{font-size:11.5px}.rv-steps li::after{left:calc(50% + 15px);right:calc(-50% + 15px)}.rv-two,.rv-lock{grid-template-columns:minmax(0,1fr)}.rv-qi{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 30px}.rv-qi .nm,.rv-qi .s{grid-column:1/3}.rv-qi .s{text-align:left}.rv-qi.h{display:none}}";
css.textContent+=".rv-bk{display:flex;flex-direction:column;gap:10px;background:#FBF0E0;border-radius:12px;padding:14px 16px}.rv-bk input[type=datetime-local]{height:46px;flex:1;min-width:0;max-width:280px;border:1px solid #CFC7BA;border-radius:10px;padding:0 10px;font:inherit;font-size:16px;background:#fff}";
document.head.appendChild(css);

function quote(r){return '<table class="rv-q"><thead><tr><th>項目</th><th class="n">數量</th><th class="n">小計</th></tr></thead><tbody>'+r.items.map(function(i){return '<tr><td>'+esc(i.n)+'<div class="rv-mute" style="font-size:12.5px">'+money(i.p)+' / '+esc(i.u)+'</div></td><td class="n">'+esc(i.q)+' '+esc(i.u)+'</td><td class="n">'+money(i.q*i.p)+'</td></tr>';}).join("")+'</tbody><tfoot><tr><td colspan="2">合計（含稅）</td><td class="n">'+money(total(r))+'</td></tr></tfoot></table>';}
function logs(rv){return rv.log&&rv.log.length?'<div class="rv-log">'+rv.log.slice().reverse().map(function(l){return '<span>'+esc(l.at)+'　'+esc(l.t)+'</span>';}).join("")+'</div>':"";}

/* ================= 屋主前台：範例圖下方 ================= */
/* 「接受報價，預約丈量」按鈕先隱藏（流程改為先付款）；要恢復改成 true */
var SHOW_BOOK=false;
/* 付款後：設計師在設計師後台先產生、確認彩色渲染圖與設計稿，再交給屋主（AI 用量含在屋主付的設計費）
   rv.rend：設計師交付彩色渲染圖；rv.draft：設計師交付設計稿；rv.wq：設計稿報價（工程報價），和設計稿一起交付 */
var STEPS=["確認風格","設計師審核","收到報價","付款","彩色渲染圖","預約丈量"];
var stepOf=function(rv){return rv.bookOk?6:rv.rend?5:4;};
function steps(cur,err){return '<ol class="rv-steps" aria-label="進度">'+STEPS.map(function(t,i){var c=i<cur?"done":i===cur?(err?"cur err":"cur"):"";return '<li class="'+c+'"'+(i===cur?' aria-current="step"':'')+'>'+t+'</li>';}).join("")+'</ol>';}
window.__clientReview=function(){var box=document.getElementById("rReview");if(!box)return;loadDz();
  var sty=styleOf(),rv=get(),h="",gal=document.getElementById("rRenders");if(!sty){box.innerHTML="";return;}
  var sent=rv&&rv.status!=="returned";if(gal)gal.classList.toggle("rv-mini",!!sent&&!rv.paid);
  if(!rv||rv.status==="returned"){
    h='<div class="rv-card">'+steps(0,!!rv)+(rv?'<div class="rv-ban" style="background:#F9E7E3;color:#6D2419"><b>設計師 '+esc(DN[rv.reviewer]?DN[rv.reviewer].name:"")+' 請您調整後再送一次</b><br>'+esc(rv.returnNote)+'</div>':"")
     +'<div class="rv-row rv-sp"><h3 class="rv-h">喜歡上面這組「'+esc(sty)+'」範例圖的方向嗎？</h3></div>'
     +'<p class="rv-mute">確認後會送交杰初合作設計師，設計師看過您的回答與範例圖，會給您意見和初步報價。通常 1–3 個工作天內回覆，回覆後會通知您。</p>'
     +(function(){var k=needs(null,sty);return '<details class="rv-more"><summary>您和邱大師數位學生聊出的需求（'+k.length+' 項）</summary><div class="rv-sum" style="font-size:13.5px">'+k.join("")+'</div><p class="rv-mute" style="font-size:12.5px;margin:6px 0 0">這些會和範例圖一起交給設計師。想補充的，寫在下面就好。</p></details>';})()
     +'<textarea class="rv-ta" id="rvNote" placeholder="想讓設計師知道的事（選填），例如：長輩偶爾來住、想保留舊餐桌">'+esc(rv?rv.note:"")+'</textarea>'
     +(function(){var H=window.__homeFill&&window.__homeFill();if(!H||H.filled>=H.all)return '';return '<p class="rv-mute" style="font-size:13.5px;margin:0">房屋資料已填 '+H.filled+' / '+H.all+' 項，補完整一點，設計師報價會更準。 <a href="#member-account-house" style="color:#C4521F;font-weight:700">去補充 ›</a>（不補也可以先送）</p>';})()
     +'<div class="rv-row"><button class="rv-btn" data-rv="submit">確認「'+esc(sty)+'」，送設計師報價</button><a class="rv-lnk" href="#consult">想換風格，先回去跟邱大師的數位學生多聊幾題</a></div></div>';
  }else if(rv.status==="pending"||rv.status==="reviewing"){var rd=rv.status==="reviewing",d=rd&&DN[rv.reviewer];
    h='<div class="rv-card">'+steps(1)
     +'<div class="rv-row rv-sp"><div class="rv-wait"><div class="rv-bell" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div><div><h3 class="rv-h">'+(rd?"設計師正在看您的需求":"已送出，等待設計師回報")+'</h3><p class="rv-mute">'+(rd?(d?esc(d.name)+"設計師已接下您的案子，":"設計師已接下您的案子，")+"正在整理給您的意見與初步報價":"杰初正在依您的風格與需求，安排合適的合作設計師")+'。您可以先離開這頁，有結果時我們會通知您。</p></div></div>'+chip(rv.status)+'</div>'
     +'<div class="rv-info"><div><span>送審風格</span><b>'+esc(rv.style)+'</b></div><div><span>送出時間</span><b>'+esc(rv.submittedAt)+'</b></div><div><span>預計回覆</span><b>1–3 個工作天內</b></div></div>'
     +'<div><b style="font-size:15px">接下來會發生什麼</b><ol class="rv-next" style="margin-top:8px">'
     +'<li><i>1</i><span>設計師看過您和邱大師數位學生的對話、範例圖與備註。</span></li>'
     +'<li><i>2</i><span>設計師給您意見，並附上初步報價（設計費與主要項目）。</span></li>'
     +'<li><i>3</i><span>我們用您註冊時的方式（簡訊、LINE 或 Email）通知您回來看結果。</span></li></ol></div>'
     +'<details class="rv-more"'+(rv.note?'':'')+'><summary>'+(rv.note?"您給設計師的備註（可補充）":"補充說明給設計師")+'</summary><textarea class="rv-ta" id="rvNote2" placeholder="例如：長輩偶爾來住、想保留舊餐桌">'+esc(rv.note)+'</textarea><div class="rv-row" style="margin-top:8px"><button class="rv-btn g" data-rv="note">更新備註</button></div></details>'
     +'</div>';
  }else{var r=rv.rv,d=DN[rv.reviewer];
    var two=twoCol(rv,d);
    if(rv.paid){var dn=esc(d.name);
      /* 付款後：依流程把「現在要做的事」（和設計師約丈量）放最上面，報價與付款收進明細 */
      var bk=rv.bookOk;h='<div class="rv-card">'+steps(stepOf(rv))+'<div class="rv-row rv-sp"><h3 class="rv-h">'+(bk?'已約好現場丈量：'+esc(bk.when):!rv.rend?'付款完成，'+dn+'設計師正在準備彩色渲染圖':rv.bookReq?'已送出丈量時間，等'+dn+'設計師確認':rv.bookNo?dn+'設計師請您改選丈量時間':'彩色渲染圖出來了，請預約丈量')+'</h3><span style="display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="rv-chip" style="background:#E6F3EA;color:#2F7A4F">'+(bk?'已約丈量':!rv.rend?'彩色渲染圖準備中':rv.bookReq?'等待確認丈量':'待約丈量')+'</span><a href="#member-pay" title="報價與付款明細'+(rv.order?'（訂單 '+esc(rv.order.no)+'）':'')+'" style="color:#C4521F;font-weight:700;font-size:13px;text-decoration:none;white-space:nowrap">付款明細 ›</a></span></div>'
       +handoff(rv,d)+'</div>';}
    else h='<div class="rv-card">'+steps(rv.accepted?3:2)+'<div class="rv-row rv-sp"><h3 class="rv-h">設計師回報了：審核結果與報價</h3>'+chip("approved")+'</div>'+rqStack(rv,d)+'</div>';}
  box.innerHTML=h;};
/* 會員中心「付款紀錄」：設計費訂單（報價與付款明細） */
window.__rvOrder=function(){loadDz();var rv=get();if(!rv||!rv.paid||!rv.rv||!DN[rv.reviewer])return null;var d=DN[rv.reviewer],o=rv.order||{};
  return {no:o.no||"",at:o.at||rv.paid,amt:o.amt||total(rv.rv),item:"設計費・"+d.name+"設計師",
    html:'<div class="rv-row rv-sp" style="margin-bottom:12px"><h2 style="margin:0">訂單'+(o.no?'　<span class="rv-mute" style="font-size:14px;font-weight:400">'+esc(o.no)+'</span>':'')+'</h2><a href="#result" style="color:#C4521F;font-weight:700;font-size:14px">回到報告 ›</a></div>'+twoCol(rv,d)};};
/* 會員中心首頁「我的案子」：依目前進度回傳標題、說明、按鈕（和報告頁同一套 7 步） */
window.__rvSteps=steps;window.__rvStepNames=STEPS;
window.__rvSummary=function(){loadDz();var D=(window.dbGet&&dbGet())||{},rv=get(),sty=styleOf(),d=rv&&rv.reviewer&&DN[rv.reviewer],S={d:null};
  if(!sty&&!D.report){S.cur=0;S.title="從和邱大師的數位學生聊聊開始";S.desc="回答幾題關於您的家和生活習慣，就能拿到風格概念報告和範例圖。";S.ctas=[["開始對話","#consult",1]];S.idle=1;return S;}
  if(!rv){S.cur=0;S.title="確認喜歡的風格，送設計師報價";S.desc="您的風格概念報告已經完成。確認風格後，杰初合作設計師會給您意見和初步報價。";S.ctas=[["去報告確認風格","#result",1]];return S;}
  if(rv.status==="returned"){S.cur=0;S.err=1;S.title="設計師請您調整後再送一次";S.desc=rv.returnNote||"";S.ctas=[["去報告調整","#result",1]];return S;}
  if(rv.status==="pending"||rv.status==="reviewing"){S.cur=1;S.title=rv.status==="reviewing"&&d?d.name+"設計師正在看您的需求":"已送出，等待設計師審核與報價";S.desc="送審風格「"+rv.style+"」，"+rv.submittedAt+" 送出。通常 1–3 個工作天內回覆，有回報會通知您。";S.ctas=[["看送審內容","#result",0]];return S;}
  S.d=d;var t=total(rv.rv);
  if(!rv.paid){S.cur=2;S.title="設計師回報了：初步報價 "+money(t);S.desc=d.name+"設計師已審核您的「"+rv.style+"」風格，報價 "+(rv.rv.valid||30)+" 天內有效。接受報價、付款後就能拿到彩色渲染圖，並和設計師約丈量。";
    S.ctas=[["看報價與付款","#result",1]];return S;}
  var bk=rv.bookOk;S.cur=stepOf(rv);
  if(!rv.rend){S.title="付款完成，"+d.name+"設計師正在準備彩色渲染圖";S.desc="設計師會先確認 AI 依您的需求產生的彩色渲染圖，再交給您，好了會通知您。";S.ctas=[["看進度","#result",0]];S.order=rv.order;return S;}
  S.title=bk?"已約好現場丈量："+bk.when:rv.bookReq?"已送出丈量時間，等"+d.name+"設計師確認":rv.bookNo?d.name+"設計師請您改選丈量時間":"彩色渲染圖出來了，請預約丈量";
  S.desc=bk?d.name+"設計師會在約好的時間到府丈量，約 1–2 小時。":rv.bookReq?"選的時間是 "+rv.bookReq.when+"，設計師確認後會通知您。確認前都可以改時間。":rv.bookNo?"原本選的 "+rv.bookNo.when+" 設計師不方便，請到報告頁再選一個時間。":"下一步：在報告頁選一個方便丈量的時間。";
  S.ctas=[[bk?"看彩色渲染圖":rv.bookReq?"看預約狀態":"看彩色渲染圖、預約丈量","#result",1]];S.order=rv.order;return S;};
/* 屋主付款後，彩色渲染圖由設計師確認後交付；屋主不能自己重新生成 */
window.__rvLock=function(){var rv=get();return !!(rv&&rv.paid);};
window.__rvRendOk=function(){var rv=get();return !!(rv&&rv.paid&&rv.rend);};
if(/^#member/.test(location.hash)&&window.__member)setTimeout(window.__member,0);
if(window.__report){var orig=window.__report;window.__report=function(){orig.apply(this,arguments);window.__clientReview();};}



/* 設計師＋報價（兩欄）：報告頁與會員中心「付款紀錄」共用 */
function twoCol(rv,d){var r=rv.rv;
    var dz='<div style="display:flex;flex-direction:column;gap:14px">'
     +'<div class="rv-row" style="flex-wrap:nowrap"><div class="rv-av">'+esc(d.name.slice(0,1))+'</div><div><span class="rv-mute" style="font-size:12.5px">負責設計師</span><div style="font:700 19px \'Noto Serif TC\',serif">'+esc(d.name)+'</div><span class="rv-mute" style="font-size:13px">'+esc(d.firm)+'・'+d.yrs+' 年經驗・杰初合作設計師</span>'+(d.intro?'<p style="margin:6px 0 0;font-size:14px;color:#4A4540">'+esc(d.intro)+'</p>':'')+'</div></div>'
     +'<div><b>確認風格</b>　'+esc(rv.style)+'</div><div><b>設計師意見</b><p style="margin:4px 0 0;font-size:15px;line-height:1.8">'+esc(r.note)+'</p></div>'
     +(r.adjust?'<div><b>建議調整</b><p style="margin:4px 0 0;font-size:15px;line-height:1.8">'+esc(r.adjust)+'</p></div>':"")+'</div>';
    var qb='<div>'+(rv.paid?'':'<div class="rv-row rv-sp"><b>報價</b>'+'<span class="rv-mute" style="font-size:13px">'+esc(r.at)+' 報價・'+r.valid+' 天內有效</span></div>')+quote(r)
     +(rv.paid?'':'<p class="rv-mute" style="font-size:12.5px;margin-top:8px">初步報價，實際金額以現場丈量後的正式報價單為準。</p>')
     +(rv.paid?''
 :rv.accepted?'<div class="rv-ban" style="background:#E6F3EA;color:#1C4D31;margin-top:12px"><b>您已於 '+esc(rv.accepted)+' 接受報價</b>，杰初業務會聯絡您安排現場丈量。</div>'
 :'<div class="rv-row" style="margin-top:12px">'+(SHOW_BOOK?'<button class="rv-btn g" data-rv="accept">接受報價，預約丈量</button>':'')+'<button class="rv-btn" data-rv="pay">接受報價，前往付款</button></div>')+'</div>';
    /* 已付款：報價放上面、設計師資料移到下面；未付款維持左右兩欄 */
    var lab=function(t){return '<div style="font-size:12.5px;color:#8A8378;letter-spacing:.04em;margin-bottom:6px">'+t+'</div>';};
    var dzP='<div style="display:flex;flex-direction:column;gap:12px"><b>負責設計師</b>'
     +'<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:20px;background:#F7F4EF;border-radius:14px;padding:20px 22px" class="rv-dzp">'
     +'<div style="display:flex;gap:14px;align-items:flex-start"><div class="rv-av" style="flex:none">'+esc(d.name.slice(0,1))+'</div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><div style="font:700 19px \'Noto Serif TC\',serif">'+esc(d.name)+'</div><span class="rv-mute" style="font-size:13px;line-height:1.6">'+esc(d.firm)+'<br>'+d.yrs+' 年經驗・杰初合作設計師</span>'+(d.intro?'<p style="margin:6px 0 0;font-size:14px;line-height:1.7;color:#4A4540">'+esc(d.intro)+'</p>':'')+'</div></div>'
     +'<div style="display:flex;flex-direction:column;gap:16px;border-left:1px solid #E4DED4;padding-left:20px" class="rv-dzr">'
     +'<div>'+lab('確認風格')+'<span style="display:inline-block;padding:3px 12px;border-radius:999px;background:#fff;border:1px solid #E4DED4;font-size:14px">'+esc(rv.style)+'</span></div>'
     +'<div>'+lab('設計師意見')+'<p style="margin:0;font-size:15px;line-height:1.8">'+esc(r.note)+'</p></div>'
     +(r.adjust?'<div>'+lab('建議調整')+'<p style="margin:0;font-size:15px;line-height:1.8">'+esc(r.adjust)+'</p></div>':'')
     +'</div></div></div>';
    var two=rv.paid?'<style>@media(max-width:640px){.rv-dzp{grid-template-columns:1fr!important}.rv-dzr{border-left:0!important;padding-left:0!important;border-top:1px solid #E4DED4;padding-top:16px}}</style><div style="display:flex;flex-direction:column;gap:32px">'+qb+dzP+'</div>':(function(u){return RQ_CSS+'<div class="rq">'+u.dz+u.q+'</div>';})(unpaid(rv,d));
    return two;}
/* 未付款：左邊設計師與意見、右邊報價卡（品項→合計→付款按鈕） */
var RQ_CSS='<style>.rq{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start}'
 +'.rq-lab{font-size:12.5px;color:#8A8378;letter-spacing:.06em;margin-bottom:8px}'
 +'.rq-dz{display:flex;flex-direction:column;gap:20px;padding:4px 0}'
 +'.rq-who{display:flex;gap:16px;align-items:center}.rq-who b{display:block;font:700 21px \'Noto Serif TC\',serif;margin-bottom:2px}'
 +'.rq-intro{margin:0;font-size:14.5px;line-height:1.8;color:#4A4540}'
 +'.rq-pill{display:inline-block;padding:4px 14px;border-radius:999px;background:#F7F4EF;border:1px solid #E4DED4;font-size:14px;font-weight:600}'
 +'.rq-note{margin:0;padding:14px 18px;border-left:3px solid #C4521F;background:#FBF8F3;border-radius:0 10px 10px 0;font-size:15px;line-height:1.85;white-space:pre-wrap}'
 +'.rq-q{background:#FAF7F2;border:1px solid #E4DED4;border-radius:16px;padding:22px 24px;display:flex;flex-direction:column;gap:14px}'
 +'.rq-qh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.rq-qh b{font:700 17px \'Noto Serif TC\',serif}'
 +'.rq-it{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}'
 +'.rq-it li{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-bottom:1px dashed #DDD5C8;font-size:15px}.rq-it li:first-child{border-top:1px solid #E4DED4}'
 +'.rq-it small{display:block;color:#8A8378;font-size:12.5px;margin-top:3px}.rq-it .v{text-align:right;white-space:nowrap}'
 +'.rq-tot{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.rq-tot span{font-weight:600}.rq-tot b{font:700 30px \'Noto Serif TC\',serif;color:#1F1D1A;letter-spacing:.01em}'
 +'.rq-q .rv-btn{width:100%;min-height:52px;font-size:16px}.rq-fine{margin:0;font-size:12.5px;color:#8A8378;line-height:1.7}'
 +'.rq-jump{align-self:flex-start;border:1px solid #E9C9B6;background:#FBF1EA;color:#9A3E14;border-radius:999px;padding:7px 16px;font:inherit;font-size:14px;cursor:pointer}.rq-jump b{font-weight:700}.rq-jump:hover{background:#F7E4D7}.rq .rq-jump{display:none}'+'.rq-l,.rq-r{display:flex;flex-direction:column;gap:20px;min-width:0}'
 +'.rq-st{display:flex;flex-direction:column;gap:26px}.rq-st .rq-dz{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:20px 36px;padding:0}'
 +'.rq-wk{margin-top:-8px}.rq-pay{border-top:1px solid #E4DED4;padding-top:24px}'
 +'.rq-pay .rq-q{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(280px,1fr);gap:14px 32px;align-items:start}.rq-pay .rq-qh,.rq-pay .rq-it{grid-column:1}.rq-pay .rq-tot,.rq-pay .rv-btn,.rq-pay .rv-ban,.rq-pay .rq-fine{grid-column:2}'
 +'.rq-pay .rq-qh{grid-row:1}.rq-pay .rq-it{grid-row:2 / span 3}.rq-pay .rq-tot{grid-row:1 / span 2;align-self:end}.rq-pay .rq-tot{flex-direction:column;align-items:flex-end;gap:2px}'
 +'@media(max-width:760px){.rq{grid-template-columns:1fr;gap:22px}.rq-q{padding:18px}.rq-st .rq-dz,.rq-pay .rq-q{display:flex;flex-direction:column;align-items:stretch}.rq-pay .rq-tot{flex-direction:row;align-items:baseline;justify-content:space-between;align-self:stretch}}</style>';
function unpaid(rv,d){var r=rv.rv;
  var dz='<div class="rq-dz"><div class="rq-l"><div class="rq-who"><div class="rv-av">'+esc(d.name.slice(0,1))+'</div><div><span class="rv-mute" style="font-size:12.5px">負責設計師</span><b>'+esc(d.name)+'</b><span class="rv-mute" style="font-size:13px">'+esc(d.firm)+'・'+d.yrs+' 年經驗・杰初合作設計師</span></div></div>'
   +(d.intro?'<p class="rq-intro">'+esc(d.intro)+'</p>':'')+'<button type="button" class="rq-jump" onclick="var e=document.querySelector(\'.rq-pay\');if(e)e.scrollIntoView({behavior:\'smooth\',block:\'center\'})">設計費 <b>'+money(total(r))+'</b>・看報價 ↓</button></div><div class="rq-r">'
   +'<div><div class="rq-lab">確認風格</div><span class="rq-pill">'+esc(rv.style)+'</span></div>'
   +'<div><div class="rq-lab">設計師意見</div><p class="rq-note">'+esc(r.note)+'</p></div>'
   +(r.adjust?'<div><div class="rq-lab">建議調整</div><p class="rq-note">'+esc(r.adjust)+'</p></div>':'')+'</div></div>';
  var act=rv.accepted?'<div class="rv-ban" style="background:#E6F3EA;color:#1C4D31"><b>您已於 '+esc(rv.accepted)+' 接受報價</b>，杰初業務會聯絡您安排現場丈量。</div>'
   :(SHOW_BOOK?'<button class="rv-btn g" data-rv="accept">接受報價，預約丈量</button>':'')+'<button class="rv-btn" data-rv="pay">接受報價，前往付款</button>';
  var q='<div class="rq-q"><div class="rq-qh"><b>設計費報價</b><span class="rv-mute" style="font-size:12.5px">'+esc(r.at)+' 報價・'+r.valid+' 天內有效</span></div>'
   +'<ul class="rq-it">'+r.items.map(function(i){return '<li><span>'+esc(i.n)+'<small>'+money(i.p)+' / '+esc(i.u)+'</small></span><span class="v">'+money(i.q*i.p)+'<small>'+esc(i.q)+' '+esc(i.u)+'</small></span></li>';}).join("")+'</ul>'
   +'<div class="rq-tot"><span>合計（含稅）</span><b>'+money(total(r))+'</b></div>'+act
   +'<p class="rq-fine">初步報價，實際金額以現場丈量後的正式報價單為準。付款後設計師開始製作彩色渲染圖。</p></div>';
  return {dz:dz,q:q};}
/* 報告頁：由上往下 設計師 → 設計師作品 → 報價與付款（先認識設計師，最後才引導付款） */
function rqStack(rv,d){var u=unpaid(rv,d);
  return RQ_CSS+'<div class="rq-st">'+u.dz+'<div class="rq-wk">'+works(d)+'</div><div class="rq-pay">'+u.q+'</div></div>';}
/* 設計師作品：3D 效果圖 ↔ 完工實景（設計師後台「我的公開資料」上傳 d.works；沒有時用示範圖）
   一次看一組，左右箭頭切換；至少 3 組讓屋主安心，設計師上傳不到 3 組時原型用示範圖補滿（正式版改為後台要求至少 3 組才公開） */
var DEMO_WORKS={d1:[["living","客廳・中古屋翻新"],["dining","餐廳・收納整合"],["bed","主臥・自然療癒"]],d2:[["bed","主臥・自然療癒"],["green","客廳・植物與木質"],["dining","餐廳・收納整合"]],d3:[["green","客廳・大理石主牆"],["living","客廳・老屋改造"],["bed","主臥・溫潤木質"]]},WK_MIN=3,WK_MAX=6;
var DEMO_POOL=[["living","客廳・中古屋翻新"],["dining","餐廳・收納整合"],["bed","主臥・自然療癒"],["green","客廳・植物與木質"]];
function works(d){var dm=function(w){return {b:"img/"+w[0]+"_3d.jpg",a:"img/"+w[0]+"_real.jpg",t:w[1],demo:true,k:w[0]};};
  var W=(d.works&&d.works.length)?d.works.map(function(w){return {b:w.img3d,a:w.real,t:w.title||"",ds:w.desc||""};}):(DEMO_WORKS[d.id]||DEMO_WORKS.d1).map(dm);
  var used=W.map(function(w){return w.k;});DEMO_POOL.forEach(function(x){if(W.length<WK_MIN&&used.indexOf(x[0])<0)W.push(dm(x));});
  W=W.slice(0,WK_MAX);var n=W.length,demo=W.some(function(w){return w.demo;});
  return '<div class="wkc" style="border-top:1px solid #E4DED4;padding-top:18px;display:flex;flex-direction:column;gap:12px"><div class="rv-row rv-sp"><h3 class="rv-h" style="font-size:19px">'+esc(d.name)+'設計師的作品：3D 效果圖 → 完工實景</h3><span class="rv-mute" style="font-size:13px">拖曳中間圓點比較'+(n>1?'・‹ › 切換作品':'')+'</span></div>'
   +'<div class="wkc-v">'+W.map(function(w,i){return '<figure class="wkc-s"'+(i?' hidden':'')+' data-wki="'+i+'"><div class="cmp"><div class="b"><img src="'+esc(w.b)+'" alt="'+esc(w.t)+' 3D 效果圖" loading="lazy"></div><div class="a"><img src="'+esc(w.a)+'" alt="'+esc(w.t)+' 完工實景" loading="lazy"></div><div class="h"></div><span class="tg l">3D 效果圖</span><span class="tg r">完工實景</span><input type="range" min="0" max="100" value="50" aria-label="拖曳比較 '+esc(w.t)+'"></div><figcaption style="font-size:14px;color:#4A4540"><b style="color:#1F1D1A">'+esc(w.t)+'</b>'+(w.ds?'<br><span style="font-size:13px;line-height:1.7">'+esc(w.ds)+'</span>':'')+'</figcaption></figure>';}).join("")
   +(n>1?'<button type="button" class="wkc-n p" data-wkn="-1" aria-label="上一組作品">‹</button><button type="button" class="wkc-n x" data-wkn="1" aria-label="下一組作品">›</button>':'')+'</div>'
   +(n>1?'<div class="wkc-d" role="tablist" aria-label="選擇作品">'+W.map(function(w,i){return '<button type="button" role="tab" data-wkd="'+i+'" aria-selected="'+(i?'false':'true')+'" aria-label="第 '+(i+1)+' 組：'+esc(w.t)+'"></button>';}).join("")+'<span class="wkc-c">1 / '+n+'</span></div>':'')
   +(demo?'<p class="rv-mute" style="font-size:12px">示範圖片；設計師在設計師後台「我的公開資料」上傳作品後，這裡會自動換成他的作品。</p>':'')+'</div>';}
(function(){var c=document.createElement("style");c.textContent=".wkc-v{position:relative}.wkc-s{margin:0;display:grid;gap:6px;animation:wkcIn .35s ease}.wkc-s[hidden]{display:none}@keyframes wkcIn{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}.wkc-n{position:absolute;top:calc((100% - 28px)/2);transform:translateY(-50%);z-index:3;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#1F1D1A;font-size:28px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);display:grid;place-items:center;padding-bottom:3px}.wkc-n:hover{background:#fff}.wkc-n:focus-visible{outline:3px solid #C4521F;outline-offset:2px}.wkc-n.p{left:12px}.wkc-n.x{right:12px}.wkc-d{display:flex;align-items:center;justify-content:center;gap:8px}.wkc-d button{width:9px;height:9px;padding:0;border-radius:50%;border:0;background:#D9D2C7;cursor:pointer}.wkc-d button[aria-selected=true]{background:#C4521F;width:22px;border-radius:5px}.wkc-c{font-size:12.5px;color:#8A847C;margin-left:6px;font-variant-numeric:tabular-nums}@media (prefers-reduced-motion:reduce){.wkc-s{animation:none}}";document.head.appendChild(c);
  var go=function(box,i){var S=box.querySelectorAll(".wkc-s"),n=S.length;i=(i+n)%n;[].forEach.call(S,function(s,k){s.hidden=k!==i;});[].forEach.call(box.querySelectorAll("[data-wkd]"),function(b,k){b.setAttribute("aria-selected",k===i?"true":"false");});var c2=box.querySelector(".wkc-c");if(c2)c2.textContent=(i+1)+" / "+n;box.setAttribute("data-cur",i);};
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-wkn],[data-wkd]");if(!b)return;var box=b.closest(".wkc");if(!box)return;var cur=+(box.getAttribute("data-cur")||0);go(box,b.hasAttribute("data-wkn")?cur+(+b.getAttribute("data-wkn")):+b.getAttribute("data-wkd"));});
  document.addEventListener("keydown",function(e){if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;var t=e.target;if(!t.closest||!t.closest(".wkc-n,.wkc-d"))return;var box=t.closest(".wkc");e.preventDefault();go(box,+(box.getAttribute("data-cur")||0)+(e.key==="ArrowLeft"?-1:1));});})();
/* 付款後：設計師已拿到屋主和邱大師數位學生聊出的需求，屋主不用重講，只補丈量前還缺的資訊 */
var KNOW=[["成員","居住成員"],["房屋","屋況"],["地點坪數","地點與坪數"],["地址","詳細地址"],["建物類型","建物類型"],["室內實坪","室內實坪"],["格局","格局"],["樓層","樓層"],["陽台","陽台"],["裝修規定","大樓裝修規定"],["主要困擾","主要困擾"],["生活重心","生活重心"],["預算","預算範圍"],["時程","希望入住"],["平面圖","平面圖／照片"]];
/* 屋主和邱大師數位學生聊出的需求（送審前、付款後共用） */
function needs(rv,sty){var F=(window.dbGet&&dbGet().front)||{},A=F.A||{};rv=rv||{style:sty};
  var known=KNOW.filter(function(k){return A[k[0]]&&A[k[0]].length;}).map(function(k){return '<div><span>'+k[1]+'</span><b>'+esc([].concat(A[k[0]]).join("、"))+'</b></div>';});
  var R=(window.dbGet&&dbGet().report)||{},kw=[].concat(R.keywords||[]).map(function(k){return typeof k==="string"?k:(k&&k.name)||"";}).filter(Boolean);
  if(kw.length)known.unshift('<div><span>風格關鍵字</span><b>'+esc(kw.join("、"))+'</b></div>');
  if(R.idea)known.unshift('<div><span>中心思想</span><b>'+esc(String(R.idea).replace(/^「|」$/g,""))+'</b></div>');
  known.unshift('<div><span>確認風格</span><b>'+esc(rv.style)+'</b></div>');if(F.photo)known.push('<div><span>已上傳照片</span><b>1 張</b></div>');if(rv.note)known.push('<div><span>您的備註</span><b>'+esc(rv.note)+'</b></div>');
  (rv.adj||[]).forEach(function(x){known.push('<div><span>彩色圖想調整</span><b>'+esc(x.t)+'</b></div>');});
  return known;}
/* 付款後：在報告頁直接選丈量時間（沒有聊天對話）；資料不齊時先列出要補的項目 */
var PICK_EDIT=false;
var fmtW=function(dt){var pad=function(n){return String(n).padStart(2,"0");};return dt.getFullYear()+"/"+pad(dt.getMonth()+1)+"/"+pad(dt.getDate())+" "+pad(dt.getHours())+":"+pad(dt.getMinutes());};
var isoW=function(dt){var pad=function(n){return String(n).padStart(2,"0");};return dt.getFullYear()+"-"+pad(dt.getMonth()+1)+"-"+pad(dt.getDate())+"T"+pad(dt.getHours())+":"+pad(dt.getMinutes());};
function picker(rv,nm){var H=window.__homeFill&&window.__homeFill();
  if(H&&H.miss&&H.miss.length)return '<div class="rv-bk"><b>預約丈量前，請先補上這幾項</b><span style="font-size:14px">'+esc(H.miss.join("、"))+'</span><span class="rv-mute" style="font-size:13px">設計師要知道地址、樓層、格局和大樓裝修規定，才能安排丈量。</span><div class="rv-row" style="gap:8px"><button class="rv-btn" data-rv="needgo">去補充 ›</button>'+(PICK_EDIT?'<button class="rv-lnk" data-rv="bookeditx">取消</button>':'')+'</div></div>';
  var d=new Date();d.setDate(d.getDate()+2);d.setHours(10,0,0,0);var cur=rv.bookReq&&rv.bookReq.when?rv.bookReq.when.replace(/\//g,"-").replace(" ","T"):isoW(d);
  return '<div class="rv-bk"><b>'+(PICK_EDIT?'改選丈量時間':'預約現場丈量時間')+'</b>'
   +(rv.bookNo&&!rv.bookReq?'<span style="font-size:14px;color:#6D2419">'+nm+'設計師 '+esc(rv.bookNo.when)+' 不方便，請再選一個時間。</span>':'')
   +'<div class="rv-row" style="gap:8px"><input type="datetime-local" id="rvWhen" step="1800" min="'+isoW(new Date())+'" value="'+esc(cur)+'" aria-label="丈量日期與時間"><button class="rv-btn" data-rv="booksend">送出丈量時間</button>'+(PICK_EDIT?'<button class="rv-lnk" data-rv="bookeditx">取消</button>':'')+'</div>'
   +'<span class="rv-mute" style="font-size:12.5px">丈量約 1–2 小時。送出後由'+nm+'設計師確認，確認後會通知您。</span></div>';}
function wait(t,x){return '<div class="rv-wait" style="background:#F7F4EF;border-radius:12px;padding:14px 16px"><div class="rv-bell rv-hg" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12M6 22h12"/><path d="M7 2v3.5a5 5 0 0 0 2.2 4.1L12 12l2.8-2.4A5 5 0 0 0 17 5.5V2"/><path d="M7 22v-3.5a5 5 0 0 1 2.2-4.1L12 12l2.8 2.4a5 5 0 0 1 2.2 4.1V22"/><path d="M9.5 19.5h5" stroke-width="2.4"/></svg></div><div><b style="font-size:15px">'+t+'</b><p class="rv-mute" style="margin-top:4px">'+x+'</p></div></div>';}
function draftBox(rv){var g=rv.draft,q=rv.wq;
  return '<div style="border:1px solid #E4DED4;border-radius:14px;padding:18px;display:grid;gap:14px"><div class="rv-row rv-sp"><h3 class="rv-h" style="font-size:19px">設計稿</h3><span class="rv-mute" style="font-size:13px">'+esc(g.at)+' 交付</span></div>'
   +[["設計概念",g.concept],["空間配置",g.plan],["材質與色彩",g.material]].filter(function(x){return x[1];}).map(function(x){return '<div><b>'+x[0]+'</b><p style="margin:4px 0 0;font-size:15px;line-height:1.8;white-space:pre-line">'+esc(x[1])+'</p></div>';}).join("")
   +(q?'<div><div class="rv-row rv-sp"><b>設計稿報價（工程報價）</b><span class="rv-mute" style="font-size:13px">'+q.valid+' 天內有效</span></div>'+quote(q)+(q.note?'<p class="rv-mute" style="font-size:13px;margin-top:8px">'+esc(q.note)+'</p>':'')+'<p class="rv-mute" style="font-size:12.5px;margin-top:6px">依設計稿估算，實際金額以現場丈量後的正式報價單為準。</p></div>':'')+'</div>';}
function handoff(rv,d){var nm=esc(d.name),known=needs(rv),bk=rv.bookOk,rq=rv.bookReq;
  if(!rv.rend){var know0='<details class="rv-more"><summary>設計師已經知道的事（'+known.length+' 項）</summary><div class="rv-sum" style="font-size:13.5px">'+known.join("")+'</div><p class="rv-mute" style="font-size:12.5px;margin-top:6px">有變動的話，到會員中心「<a href="#member-account-house" style="color:#C4521F">我的房子與需求</a>」更新，設計師看到的資料會一起更新。</p></details>';
    return '<div style="display:flex;flex-direction:column;gap:14px">'
     +wait("設計師正在準備您的彩色渲染圖",nm+"設計師會先確認並調整 AI 依您的需求產生的彩色渲染圖，沒問題才交給您。通常 1–3 個工作天，好了會通知您。")
     +know0+(rv.rend?'<div class="rv-ban" style="background:#F7F4EF;color:#1F1D1A;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>彩色圖有想調整的地方？</b><br><span class="rv-mute" style="font-size:13.5px">跟邱大師的數位學生說，它會依邱大師的理念整理好，交給設計師。</span></span><button class="rv-btn g" data-rv="adj">跟數位學生說 →</button></div>':'')+'</div>';}
  var book=bk?'<div class="rv-ban" style="background:#E6F3EA;color:#1C4D31"><b>已約好現場丈量：'+esc(bk.when)+'</b><br><span style="font-size:13.5px">'+nm+'設計師會在約好的時間到府丈量，約 1–2 小時。</span></div>'
   :rq&&!PICK_EDIT?'<div class="rv-ban" style="background:#FBF0E0;color:#1F1D1A;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>已送出丈量時間：'+esc(rq.when)+'</b><br><span class="rv-mute" style="font-size:13.5px">等'+nm+'設計師確認，確認後會通知您。確認前都可以改時間。</span></span><button class="rv-btn g" data-rv="bookedit">改時間</button></div>'
   :picker(rv,nm);
  return '<div style="display:flex;flex-direction:column;gap:14px">'
   +'<p class="rv-mute" style="margin:0;line-height:1.8">'+nm+'設計師依您和邱大師數位學生聊出的需求，完成了彩色渲染圖（在上方）。'+(bk?'接下來就等設計師到府丈量。':'下一步只要選好現場丈量的時間。')+'</p>'
   +book
   +'<details class="rv-more"><summary>設計師已經知道的事（'+known.length+' 項）</summary><div class="rv-sum" style="font-size:13.5px">'+known.join("")+'</div><p class="rv-mute" style="font-size:12.5px;margin-top:6px">有變動的話，到會員中心「<a href="#member-account-house" style="color:#C4521F">我的房子與需求</a>」更新，設計師看到的資料會一起更新。</p></details>'
   /* 丈量時間經設計師確認後就不能再留話給設計師 */
   +(bk?'':'<div class="rv-ban" style="background:#F7F4EF;color:#1F1D1A;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>彩色圖有想調整的地方？</b><br><span class="rv-mute" style="font-size:13.5px">跟邱大師的數位學生說，它會依邱大師的理念整理好，交給設計師。</span></span><button class="rv-btn g" data-rv="adj">跟數位學生說 →</button></div>')+'</div>';}
/* ================= 設計師工作台：屋主諮詢裡的審核與報價 ================= */
var who=function(){try{return localStorage.getItem("jc-rv-who")||"d1";}catch(e){return "d1";}};
function readEdit(rv){var b=document.getElementById("stReview"),r={note:b.querySelector("#rvRn").value.trim(),adjust:b.querySelector("#rvRa").value.trim(),valid:Math.max(1,+b.querySelector("#rvRv").value||30),items:[]};
  b.querySelectorAll(".rv-qi[data-i]").forEach(function(row){var o={};row.querySelectorAll("[data-k]").forEach(function(i){o[i.dataset.k]=i.type==="number"?(+i.value||0):i.value.trim();});r.items.push(o);});
  rv.edit=r;return r;}
window.__studioReview=function(){var box=document.getElementById("stReview");if(!box)return;loadDz();var rv=get(),me=who(),h;
  var sel='<label class="rv-row" style="gap:8px;font-size:14px">登入設計師（示範）<select id="rvWho" style="border:1px solid #CFC7BA;border-radius:8px;padding:6px 8px;font:inherit">'+DESIGNERS.map(function(d){return '<option value="'+d.id+'"'+(d.id===me?" selected":"")+'>'+d.name+'・'+d.firm+'</option>';}).join("")+'</select></label>';
  h='<div class="rv-card" style="margin-top:18px"><div class="rv-row rv-sp"><h3 class="rv-h">風格審核與報價</h3>'+(rv?chip(rv.status):"")+'</div>'+sel;
  if(!rv){box.innerHTML=h+'<p class="rv-mute">屋主還沒在報告頁的範例圖確認風格送審。送出後會出現在這裡。</p></div>';return;}
  var ppl=(window.dbGet&&dbGet().member)||{};
  h+='<p style="margin:0;font-size:15px">屋主 <b>'+esc(ppl.name||"")+'</b> 確認的風格：<b>'+esc(rv.style)+'</b>・'+esc(rv.submittedAt)+' 送出'+(rv.note?'<br><span class="rv-mute">屋主補充：'+esc(rv.note)+'</span>':"")+'</p>';
  if(rv.status==="pending")h+='<div class="rv-row"><button class="rv-btn" data-rv="start">開始審核</button><span class="rv-mute">屋主前台會顯示「等待報價中・設計師審核中」。</span></div>';
  else if(rv.status==="returned")h+='<div class="rv-ban" style="background:#F9E7E3;color:#6D2419">已退回屋主：'+esc(rv.returnNote)+'</div><p class="rv-mute">屋主調整後重新送審，會再回到這裡。</p>';
  else if(rv.status==="approved"){var r=rv.rv;h+='<div class="rv-ban" style="background:#E6F3EA;color:#1C4D31"><b>'+esc(DN[rv.reviewer].name)+' 已審核通過，屋主前台已顯示設計師與報價</b>　'+esc(r.at)+'</div><div><b>審核意見</b><p class="rv-mute" style="margin-top:4px">'+esc(r.note)+'</p></div>'+quote(r)
    +(rv.reviewer===me?'<div class="rv-row"><button class="rv-btn d" data-rv="revoke">撤回並重新報價</button><span class="rv-mute">撤回後屋主前台回到「等待報價中」。</span></div>':"");}
  else if(rv.reviewer!==me)h+='<div class="rv-ban" style="background:#FBF0E0;color:#5D380B">此案由 <b>'+esc(DN[rv.reviewer].name)+'</b> 審核中，只有審核人能通過或退回。</div>';
  else{var e=rv.edit||{note:"",adjust:"",valid:30,items:[{n:"室內設計費",q:30,u:"坪",p:6000},{n:"工程預估",q:1,u:"式",p:0}]};
    h+='<div class="rv-ban" style="background:#FBF0E0;color:#5D380B">審核人：<b>'+esc(DN[me].name)+'</b>。按「審核通過」後，屋主前台才會顯示您的姓名與以下報價。</div>'
     +'<label style="display:grid;gap:6px;font-size:14px;font-weight:700">審核意見（屋主看得到）<textarea class="rv-ta" id="rvRn" placeholder="這個風格放在屋主的房子可不可行、要注意什麼">'+esc(e.note)+'</textarea></label>'
     +'<label style="display:grid;gap:6px;font-size:14px;font-weight:700">建議調整（選填）<textarea class="rv-ta" id="rvRa" style="min-height:52px">'+esc(e.adjust)+'</textarea></label>'
     +'<div style="display:grid;gap:8px"><b style="font-size:14px">報價</b><div class="rv-qi h"><span>項目</span><span>單價</span><span>數量</span><span>單位</span><span style="text-align:right">小計</span><span></span></div>'
     +e.items.map(function(i,k){return '<div class="rv-qi" data-i="'+k+'"><input class="nm" data-k="n" value="'+esc(i.n)+'" aria-label="項目"><input type="number" min="0" data-k="p" value="'+esc(i.p)+'" aria-label="單價"><input type="number" min="0" data-k="q" value="'+esc(i.q)+'" aria-label="數量"><input data-k="u" value="'+esc(i.u)+'" aria-label="單位"><span class="s">'+money(i.q*i.p)+'</span><button class="rv-x" data-rvdel="'+k+'" aria-label="刪除">×</button></div>';}).join("")
     +'<div class="rv-row rv-sp"><button class="rv-btn g" data-rv="add" style="min-height:36px">＋ 新增項目</button><b>合計 <span id="rvTot">'+money(total(e))+'</span></b></div></div>'
     +'<label style="display:grid;gap:6px;font-size:14px;font-weight:700;max-width:200px">報價有效天數<input type="number" id="rvRv" min="1" value="'+esc(e.valid)+'" style="border:1px solid #CFC7BA;border-radius:8px;padding:8px;font:inherit"></label>'
     +'<div class="rv-row"><button class="rv-btn" data-rv="approve">審核通過，公開到屋主前台</button><button class="rv-btn d" data-rv="return">退回屋主修改</button></div>';}
  box.innerHTML=h+logs(rv)+'</div>';};

/* ================= 事件 ================= */
document.addEventListener("click",function(e){
  var t=e.target.closest("[data-rv],[data-rvdel]");if(!t)return;var a=t.dataset.rv,rv=get(),r;
  if(a==="submit"){var sty=styleOf();if(!sty)return;if(window.FRONT_DRAFT&&window.isMember&&!window.isMember()){toast("請先登入會員，再送交設計師。");return;}var n=document.getElementById("rvNote");
    rv={status:"pending",style:sty,note:n?n.value.trim():"",submittedAt:now(),log:(rv&&rv.log)||[]};logIt(rv,"屋主確認「"+sty+"」風格並送審");put(rv);var sv=window.dbShared&&dbShared().review;if(!sv||sv.submittedAt!==rv.submittedAt){toast("送審沒有存到，請看畫面上方的提示。");return;}window.__clientReview();toast("已送交設計師，等待報價中。");return;}
  if(a==="accept"){if(!rv||rv.status!=="approved")return;rv.accepted=now();logIt(rv,"屋主接受報價");put(rv);window.__clientReview();toast("已接受報價，杰初業務會聯絡您安排丈量。");return;}
  if(a==="adj"){try{sessionStorage.setItem("jc-adj","1");}catch(x){}location.hash="#consult";return;}
  if(a==="needgo"){location.hash="#member-account-house";return;}
  if(a==="bookedit"){if(!rv||!rv.paid||!rv.rend||rv.bookOk)return;PICK_EDIT=true;window.__clientReview();var w0=document.getElementById("rvWhen");if(w0)w0.focus();return;}
  if(a==="bookeditx"){PICK_EDIT=false;window.__clientReview();return;}
  if(a==="booksend"){if(!rv||!rv.paid||!rv.rend||rv.bookOk)return;var w=document.getElementById("rvWhen"),v=w&&w.value,dt=v&&new Date(v);
    if(!v||isNaN(dt)){toast("先選日期和時間。");if(w)w.focus();return;}if(dt<new Date()){toast("請選今天以後的時間。");w.focus();return;}
    var txt=fmtW(dt),chg=!!rv.bookReq;rv.bookReq={at:now(),when:txt};delete rv.bookNo;logIt(rv,(chg?"屋主改選丈量時間：":"屋主選了丈量時間：")+txt);put(rv);PICK_EDIT=false;window.__clientReview();toast("已送出 "+txt+"，設計師確認後會通知您。");return;}
  if(a==="pay"){if(!rv||rv.status!=="approved")return;payOpen(rv);return;}
  if(a==="note"){if(!rv)return;var n2=document.getElementById("rvNote2");rv.note=n2?n2.value.trim():"";logIt(rv,"屋主更新給設計師的備註");put(rv);window.__clientReview();toast("已更新備註，設計師會看到。");return;}
  if(a==="cancel"){if(!rv||rv.status!=="pending")return;put(null);window.__clientReview();toast("已取消送審，可以重新選擇風格。");return;}
  if(!rv)return;
  if(a==="start"){rv.status="reviewing";rv.reviewer=who();logIt(rv,DN[rv.reviewer].name+" 接案，開始審核");}
  else if(a==="add"){readEdit(rv).items.push({n:"",q:1,u:"式",p:0});}
  else if(t.dataset.rvdel!=null){readEdit(rv).items.splice(+t.dataset.rvdel,1);}
  else if(a==="approve"){r=readEdit(rv);r.items=r.items.filter(function(i){return i.n&&i.q*i.p>0;});
    if(!r.note){put(rv);toast("請填寫審核意見。");return;}if(!total(r)){put(rv);toast("請至少填一個有金額的報價項目。");return;}
    r.at=now();rv.rv=r;delete rv.edit;rv.status="approved";logIt(rv,DN[rv.reviewer].name+" 審核通過，公開報價 "+money(total(r)));toast("已公開到屋主前台。");}
  else if(a==="return"){r=readEdit(rv);var why=prompt("退回原因（屋主會看到）",r.adjust||"");if(why==null){put(rv);return;}why=why.trim();if(!why){toast("請填寫退回原因。");return;}
    rv.returnNote=why;rv.status="returned";logIt(rv,DN[rv.reviewer].name+" 退回屋主："+why);toast("已退回屋主。");}
  else if(a==="revoke"){if(!confirm("撤回後屋主前台會回到「等待報價中」，確定？"))return;rv.edit=rv.rv;delete rv.rv;rv.status="reviewing";logIt(rv,DN[rv.reviewer].name+" 撤回報價，重新審核");}
  put(rv);window.__studioReview();window.__clientReview();});
document.addEventListener("input",function(e){if(!e.target.closest(".rv-qi"))return;var rv=get(),r=readEdit(rv);
  document.querySelectorAll("#stReview .rv-qi[data-i]").forEach(function(row,k){row.querySelector(".s").textContent=money(r.items[k].q*r.items[k].p);});document.getElementById("rvTot").textContent=money(total(r));});
document.addEventListener("change",function(e){if(e.target.id==="rvWho"){try{localStorage.setItem("jc-rv-who",e.target.value);}catch(x){}window.__studioReview();}});

/* ================= 付款頁（示範）：一律回傳成功 =================
   正式版：後端建立訂單 → 導到藍新金流付款頁 → Notify 驗簽、金額、訂單號 → 標記已付款並開通彩色渲染。 */
var PAYM=[["card","信用卡","一次付清"],["atm","ATM 轉帳","取得虛擬帳號"],["cvs","超商代碼","7 天內至超商繳費"]];
css.textContent+=".rv-pm{position:fixed;inset:0;z-index:120;background:rgba(31,29,26,.5);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Noto Sans TC',sans-serif}.rv-pb{background:#fff;border-radius:18px;width:min(480px,100%);max-height:92vh;overflow:auto;padding:26px;display:flex;flex-direction:column;gap:16px;color:#1F1D1A}"
 +".rv-ph{display:flex;align-items:center;justify-content:space-between;gap:10px}.rv-ph small{font-size:12px;color:#6B655C;display:flex;align-items:center;gap:6px}.rv-sum{background:#F7F4EF;border-radius:12px;padding:14px 16px;display:grid;gap:6px;font-size:14px}.rv-sum div{display:flex;justify-content:space-between;gap:10px}.rv-sum div b{text-align:right}.rv-sum .t{border-top:1px solid #E4DED4;padding-top:8px;margin-top:2px;font-weight:700;font-size:18px}"
 +".rv-pms{display:grid;gap:8px}.rv-pms label{display:flex;align-items:center;gap:10px;border:1px solid #CFC7BA;border-radius:10px;padding:12px 14px;cursor:pointer;font-size:15px}.rv-pms label:has(input:checked){border-color:#C4521F;background:#FBF1EA}.rv-pms small{margin-left:auto;color:#6B655C;font-size:12.5px}.rv-pms input{accent-color:#C4521F;width:18px;height:18px}"
 +".rv-inv{display:grid;gap:10px}.rv-inv .seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.rv-inv .seg label{display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #CFC7BA;border-radius:10px;padding:10px 6px;font-size:14px;cursor:pointer;text-align:center}.rv-inv .seg label:has(input:checked){border-color:#C4521F;background:#FBF1EA;font-weight:700}.rv-inv .seg input{position:absolute;opacity:0;pointer-events:none}.rv-inv .f{display:flex;flex-direction:column;gap:6px;font-size:14px}.rv-inv .f input{height:44px;border:1px solid #CFC7BA;border-radius:8px;padding:0 12px;font:inherit;font-size:16px}.rv-inv [hidden]{display:none!important}.rv-perr{color:#A23B2C;font-size:14px;min-height:1em}"
 +".rv-chat{border:1px solid #E4DED4;border-radius:16px;overflow:hidden;background:#fff;display:flex;flex-direction:column}.rv-chd{display:flex;gap:10px;align-items:center;padding:12px 16px;border-bottom:1px solid #EFEAE2;background:#FBFAF7}.rv-chd b{display:block;font-size:15px}.rv-chd span{font-size:12.5px;color:#6B655C}.rv-av.sm{width:34px;height:34px;font-size:14px;flex:none}.rv-chb{display:flex;flex-direction:column;gap:12px;padding:16px;max-height:420px;overflow:auto;background:#F7F4EF}.rv-m{display:flex;gap:8px;max-width:82%}.rv-m>div:last-child{display:flex;flex-direction:column;gap:3px}.rv-m .bb{padding:10px 14px;font-size:14.5px;line-height:1.7;word-break:break-word}.rv-m .tm{font-size:11.5px;color:#9A938A}.rv-m.l{align-self:flex-start}.rv-m.l .bb{background:#fff;border:1px solid #E4DED4;border-radius:4px 14px 14px 14px;color:#1F1D1A}.rv-m.r{align-self:flex-end}.rv-m.r>div{align-items:flex-end}.rv-m.r .bb{background:#1F1D1A;color:#F7F4EF;border-radius:14px 4px 14px 14px}.rv-sys{align-self:center;font-size:12px;color:#2F7A4F;background:#E6F3EA;padding:4px 12px;border-radius:999px}.rv-chf{display:flex;flex-direction:column;gap:10px;padding:12px 16px;border-top:1px solid #EFEAE2}.rv-qk{min-height:34px;padding:0 12px;border-radius:999px;border:1px solid #CFC7BA;background:#fff;font:inherit;font-size:13px;color:#4A4540;cursor:pointer}.rv-qk:hover{background:#F7F4EF}.rv-chi{display:flex;gap:8px;align-items:flex-end}.rv-chi .rv-ta{min-height:48px;flex:1;margin:0}.rv-chi .rv-btn{min-height:48px;flex:none}"
 +".rv-ok{width:64px;height:64px;border-radius:50%;background:#E6F3EA;color:#2F7A4F;display:grid;place-items:center;font-size:32px;margin:6px auto 0}.rv-ctr{text-align:center}.rv-big{width:100%;min-height:50px;font-size:16px}";
function payOpen(rv){var d=DN[rv.reviewer]||{name:""},r=rv.rv,amt=total(r),box=document.createElement("div");box.className="rv-pm";box.id="rvPay";
  box.innerHTML='<div class="rv-pb" role="dialog" aria-modal="true" aria-labelledby="rvPt"><div class="rv-ph"><h3 class="rv-h" id="rvPt">確認付款</h3><small>🔒 安全付款・示範</small></div>'
   +'<div class="rv-sum"><div><span>設計師</span><b>'+esc(d.name)+'</b></div><div><span>風格</span><b>'+esc(rv.style)+'</b></div>'+r.items.map(function(i){return '<div><span>'+esc(i.n)+'　'+esc(i.q)+' '+esc(i.u)+'</span><span>'+money(i.q*i.p)+'</span></div>';}).join("")+'<div class="t"><span>應付金額</span><span>'+money(amt)+'</span></div></div>'
   +'<div><b style="font-size:15px">付款方式</b><div class="rv-pms" style="margin-top:8px">'+PAYM.map(function(m,k){return '<label><input type="radio" name="rvPm" value="'+m[0]+'"'+(k?'':' checked')+'>'+m[1]+'<small>'+m[2]+'</small></label>';}).join("")+'</div></div>'
   +cardBlock()
   +invBlock()
   +'<span class="rv-perr" id="rvPerr" role="alert"></span>'
   +'<p class="rv-mute" style="font-size:13px">示範版不會實際扣款，卡號格式正確就會付款成功（可用 4242 4242 4242 4242）。正式版卡號由藍新金流的付款頁收，杰初不會經手或保存卡號。</p>'
   +'<div class="rv-row" style="justify-content:flex-end"><button class="rv-btn g" data-pay="close">取消</button><button class="rv-btn" data-pay="go">確認付款 '+money(amt)+'</button></div></div>';
  document.body.appendChild(box);box.querySelector('[data-pay="go"]').focus();}

/* 信用卡：卡號、有效期限、安全碼（示範只檢查格式；正式版由藍新付款頁收卡號） */
function cardBlock(){return '<div class="rv-inv" data-card><b style="font-size:15px">信用卡資料</b>'
   +'<label class="f">卡號<input id="rvCN" inputmode="numeric" autocomplete="cc-number" maxlength="19" placeholder="0000 0000 0000 0000"></label>'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">有效期限<input id="rvCE" inputmode="numeric" autocomplete="cc-exp" maxlength="5" placeholder="MM/YY"></label><label class="f">安全碼<input id="rvCV" inputmode="numeric" autocomplete="cc-csc" maxlength="4" placeholder="卡片背面 3 碼"></label></div>'
   +'<label class="f">持卡人姓名（選填）<input id="rvCH" autocomplete="cc-name" placeholder="與卡片上相同"></label></div>';}
function cardRead(bx){var v=function(id){var e=bx.querySelector("#"+id);return e?e.value.trim():"";},n=v("rvCN").replace(/\D/g,""),e=v("rvCE"),c=v("rvCV").replace(/\D/g,""),m=e.match(/^(\d{2})\/?(\d{2})$/);
  if(n.length<15||n.length>16)return {err:"請輸入正確的卡號（15–16 碼）",f:"rvCN"};
  if(!m||+m[1]<1||+m[1]>12)return {err:"有效期限請用 MM/YY，例如 08/28",f:"rvCE"};
  var y=2000+ +m[2],mo=+m[1],now=new Date();if(y<now.getFullYear()||(y===now.getFullYear()&&mo<now.getMonth()+1))return {err:"這張卡已過期",f:"rvCE"};
  if(c.length<3)return {err:"請輸入卡片背面的安全碼",f:"rvCV"};
  return {last4:n.slice(-4)};}
document.addEventListener("input",function(e){var t=e.target;if(t.id==="rvCN"){var d=t.value.replace(/\D/g,"").slice(0,16);t.value=d.replace(/(\d{4})(?=\d)/g,"$1 ");}
  else if(t.id==="rvCE"){var x=t.value.replace(/\D/g,"").slice(0,4);t.value=x.length>2?x.slice(0,2)+"/"+x.slice(2):x;}else if(t.id==="rvCV"){t.value=t.value.replace(/\D/g,"").slice(0,4);}});
document.addEventListener("change",function(e){if(e.target.name!=="rvPm")return;var bx=document.getElementById("rvPay"),cb=bx&&bx.querySelector("[data-card]");if(cb)cb.hidden=e.target.value!=="card";});
/* 電子發票：付款前選擇（手機條碼載具／寄到 Email／公司統編），預設帶入會員中心的發票設定 */
var INVT=[["mobile","手機條碼"],["email","寄到 Email"],["biz","公司統編"]];
function invBlock(){var m=(window.dbShared&&dbShared().member)||{},v=m.inv||{},t=v.type==="公司統編"?"biz":v.type==="手機條碼"&&v.code?"mobile":"email";
  return '<div class="rv-inv"><b style="font-size:15px">電子發票</b><div class="seg">'+INVT.map(function(x){return '<label><input type="radio" name="rvInv" value="'+x[0]+'"'+(x[0]===t?' checked':'')+'>'+x[1]+'</label>';}).join("")+'</div>'
   +'<label class="f" data-inv="mobile"'+(t==="mobile"?'':' hidden')+'>手機條碼載具<input id="rvInvM" value="'+esc(v.type==="手機條碼"?v.code||"":"")+'" placeholder="/ABC1234" autocapitalize="characters"></label>'
   +'<label class="f" data-inv="email"'+(t==="email"?'':' hidden')+'>寄送 Email<input id="rvInvE" type="email" value="'+esc(m.email||"")+'" placeholder="name@example.com"></label>'
   +'<div data-inv="biz" style="display:grid;gap:10px"'+(t==="biz"?'':' hidden')+'><label class="f">統一編號<input id="rvInvB" inputmode="numeric" maxlength="8" value="'+esc(v.type==="公司統編"?v.code||"":"")+'" placeholder="8 碼數字"></label><label class="f">公司抬頭<input id="rvInvT" value="'+esc(v.title||"")+'" placeholder="例如：杰初美學科技股份有限公司"></label><label class="f">發票寄送 Email<input id="rvInvBE" type="email" value="'+esc(m.email||"")+'" placeholder="name@example.com"></label></div>'
   +'<label style="display:flex;gap:8px;align-items:center;font-size:13.5px;color:#4A4540"><input type="checkbox" id="rvInvSave" checked style="width:16px;height:16px;accent-color:#C4521F">記住這次的發票設定</label></div>';}
function invRead(bx){var t=(bx.querySelector('input[name="rvInv"]:checked')||{}).value,v=function(id){var e=bx.querySelector("#"+id);return e?e.value.trim():"";},em=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if(t==="mobile"){var c=v("rvInvM").toUpperCase();if(!/^\/[0-9A-Z.+\-]{7}$/.test(c))return {err:"手機條碼是「/」開頭共 8 碼，例如 /ABC1234。",f:"rvInvM"};return {type:"手機條碼",code:c,show:"手機條碼載具 "+c};}
  if(t==="email"){var e=v("rvInvE");if(!em.test(e))return {err:"請填寫收發票的 Email。",f:"rvInvE"};return {type:"Email",email:e,show:"電子發票寄到 "+e};}
  var b=v("rvInvB"),ti=v("rvInvT"),be=v("rvInvBE");if(!/^\d{8}$/.test(b))return {err:"統一編號是 8 碼數字。",f:"rvInvB"};if(!ti)return {err:"請填寫公司抬頭。",f:"rvInvT"};if(!em.test(be))return {err:"請填寫發票寄送 Email。",f:"rvInvBE"};
  return {type:"公司統編",code:b,title:ti,email:be,show:"公司統編 "+b+"（"+ti+"）・寄到 "+be};}
document.addEventListener("change",function(e){if(e.target.name!=="rvInv")return;var bx=document.getElementById("rvPay");if(!bx)return;bx.querySelectorAll("[data-inv]").forEach(function(x){x.hidden=x.dataset.inv!==e.target.value;});var f=bx.querySelector('[data-inv="'+e.target.value+'"] input');if(f)f.focus();});
function payClose(){var b=document.getElementById("rvPay");if(b)b.remove();}
document.addEventListener("click",function(e){var t=e.target.closest("[data-pay]");var bx=document.getElementById("rvPay");if(!bx)return;if(!t){if(e.target===bx)payClose();return;}var a=t.dataset.pay,rv=get();
  if(a==="close"){payClose();return;}
  if(a==="go"){if(!rv||rv.status!=="approved"){payClose();return;}var pm0=(bx.querySelector('input[name="rvPm"]:checked')||{}).value||"card",cd=pm0==="card"?cardRead(bx):{};if(cd.err){var pe0=bx.querySelector("#rvPerr");pe0.textContent=cd.err;var f0=bx.querySelector("#"+cd.f);if(f0)f0.focus();return;}var iv=invRead(bx);if(iv.err){var pe=bx.querySelector("#rvPerr");pe.textContent=iv.err;var ff=bx.querySelector("#"+iv.f);if(ff)ff.focus();return;}
    if(bx.querySelector("#rvInvSave")&&bx.querySelector("#rvInvSave").checked&&window.dbShared){var dd=dbShared(),mm=dd.member;if(mm){mm.inv=iv.type==="手機條碼"?{type:"手機條碼",code:iv.code}:iv.type==="公司統編"?{type:"公司統編",code:iv.code,title:iv.title}:(mm.inv||{type:"手機條碼",code:""});if(iv.email&&!mm.email)mm.email=iv.email;try{localStorage.setItem(window.STORE,JSON.stringify(dd));}catch(x){}}}
    var pm=(bx.querySelector('input[name="rvPm"]:checked')||{}).value||"card",pn=PAYM.filter(function(m){return m[0]===pm;})[0][1],amt=total(rv.rv);
    bx.querySelector(".rv-pb").innerHTML='<div class="rv-ctr" style="padding:30px 0"><div class="rv-ring" style="margin:0 auto 14px" aria-hidden="true"></div><h3 class="rv-h">付款處理中…</h3><p class="rv-mute">請不要關閉視窗</p></div>';
    setTimeout(function(){var no="JC"+new Date().toISOString().slice(2,10).replace(/-/g,"")+String(Math.floor(Math.random()*9000)+1000);
      rv.paid=now();rv.order={no:no,amt:amt,method:pn+(cd.last4?"（末四碼 "+cd.last4+"）":""),at:rv.paid,inv:{type:iv.type,code:iv.code||"",title:iv.title||"",email:iv.email||""}};logIt(rv,"屋主付款成功（示範）："+no+"・"+pn+"・"+money(amt));put(rv);
      bx.querySelector(".rv-pb").innerHTML='<div class="rv-ok" aria-hidden="true">✓</div><div class="rv-ctr"><h3 class="rv-h">付款成功</h3><p class="rv-mute" style="margin-top:6px">設計師會先確認並調整 AI 產生的彩色渲染圖，再交給您；收到後就能預約丈量。每一步都會通知您。</p></div>'
       +'<div class="rv-sum"><div><span>訂單編號</span><b>'+no+'</b></div><div><span>付款方式</span><b>'+pn+'</b></div><div><span>付款時間</span><b>'+esc(rv.paid)+'</b></div><div><span>電子發票</span><b style="text-align:right">'+esc(iv.show)+'</b></div><div class="t"><span>已付金額</span><span>'+money(amt)+'</span></div></div>'
       +'<button class="rv-btn rv-big" data-pay="done">回到報告看進度</button>';bx.querySelector('[data-pay="done"]').focus();},1400);return;}
  if(a==="done"){payClose();if(window.__report)window.__report();else window.__clientReview();var g=document.getElementById("rReview");if(g)g.scrollIntoView({behavior:"smooth",block:"start"});}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&document.getElementById("rvPay")&&!document.querySelector("#rvPay .rv-ring"))payClose();});
addEventListener("storage",function(e){if(e.key===window.STORE){window.__clientReview();window.__studioReview();}});
window.__clientReview();window.__studioReview();
})();
