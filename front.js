/* 杰初 AI 設計師：屋主前台的 AI、報告、設計師提案、問邱大師、風格圖庫。
   依賴 frontend.html 內的全域：DB, A, Q, qi, saveAll, idea, esc, toast, aiSay, meSay；以及 kb.js */
(function(){
"use strict";
var KB=getKB();
window.__ai=null;
var parseJSON=function(t){var a=t.indexOf("{"),b=t.lastIndexOf("}");return JSON.parse(t.slice(a,b+1));};
var now=function(){return new Date().toLocaleString("zh-TW");};
var fresh=function(){var d=dbGet();DB.studio=d.studio||null;DB.final=d.final||null;DB.report=d.report||null;DB.case=d.case||null;DB.s2=d.s2||null;return d;};
var cmp=function(b,a,lb,la){return '<div class="cmp"><div class="b">'+b+'</div><div class="a">'+a+'</div><div class="h"></div><span class="tg l">'+lb+'</span><span class="tg r">'+la+'</span><input type="range" min="0" max="100" value="50" aria-label="拖曳比較"></div>';};
var caseCmp=function(k,t){return cmp('<img src="img/'+k+'_3d.jpg" alt="'+t+' 3D 效果圖">','<img src="img/'+k+'_real.jpg" alt="'+t+' 完工實景">','3D 效果圖','完工實景');};
document.addEventListener("input",function(e){if(e.target.matches(".cmp input"))e.target.closest(".cmp").style.setProperty("--x",e.target.value+"%");});

/* ---------- 首頁：風格圖庫與實際作品 ---------- */
function renderHome(){
  var lib=document.getElementById("styleLib");
  if(lib)lib.innerHTML=STYLE_LIB.map(function(s){
    return '<div class="sl">'+(s.img?'<div class="slimg"><img src="img/'+s.img+'.jpg" alt="'+s.n+' 實景"></div>':'<div class="slsw">'+s.sw.map(function(c){return '<i style="background:'+c+'"></i>';}).join("")+'</div>')
     +'<div class="slb"><span class="slen">'+s.en+(s.star?'　・　邱大師招牌':'')+'</span><b>'+s.n+'</b><span class="sld">'+s.d+'</span><p>'+s.t+'</p>'+(s.img?'<div class="slsw sm">'+s.sw.map(function(c){return '<i style="background:'+c+'"></i>';}).join("")+'</div>':'')+'</div></div>';}).join("");
  var cb=document.getElementById("caseBand");
  if(cb)cb.innerHTML=CASES.map(function(c){return '<figure>'+caseCmp(c[0],c[1])+'<figcaption>'+c[1]+'</figcaption></figure>';}).join("");
  var c2=document.getElementById("caseBand2");
  if(c2)c2.innerHTML=CASES.slice(0,2).map(function(c){return '<figure>'+caseCmp(c[0],c[1])+'<figcaption>'+c[1]+'</figcaption></figure>';}).join("");}
renderHome();

/* ---------- 風格概念報告（第一階段交付） ---------- */
window.__genReport=async function(extra){
  var c=DB.studio&&DB.studio.ai&&DB.studio.ai.concept;
  var r=await window.__askJSON("邱大師的核心理念："+KB.philosophy+"\n屋主在前台與邱大師數位學生的問答："+JSON.stringify(A)+"\n中心思想草稿："+idea()+(c?"\n設計師的概念提案："+JSON.stringify(c):"")
   +"\n\n任務：替屋主寫一份風格概念，語氣親切，讓沒有裝修經驗的人也看得懂。"+(extra||""),
   '{"title":"8到12字的標題","summary":"約80字說明","idea":"「三個短詞」形式的中心思想","keywords":["5個風格關鍵字"],"palette":[{"name":"色名","hex":"#RRGGBB"}],"tips":["5條開始裝修前要確認的大師提醒"],"renders":[{"space":"客廳","style":"輕奢自然風","accuracy":0.65,"lock":"無","count":2,"prompt":"60字內中文提示詞"}]}');
  r.renders=(r.renders||[]).filter(function(x){return x&&x.space;}).slice(0,3);
  r.by="你的風格概念・由邱大師的數位學生整理";DB.report=r;dbSet({report:r});return r;};
window.__askJSON=async function(prompt,shape){
  var r=await window.__ai(KB.persona+"\n\n"+prompt+"\n\n只輸出一個 JSON 物件，不要其他文字，格式："+shape,{modelTier:"default"});
  return parseJSON(r.text);};
window.__report=function(){
  fresh();var r=DB.report,g=function(id){return document.getElementById(id);};
  if(r){
    if(r.title)g("rTitle").textContent=r.title;if(r.summary)g("rSum").textContent=r.summary;
    g("rIdea").textContent=r.idea||idea();g("rBy").textContent=r.by||"";
    if((r.keywords||[]).length)g("rKw").innerHTML=r.keywords.map(function(k){return '<span style="padding: 6px 12px; border-radius: 999px; background: #F2EEE8">'+esc(k)+'</span>';}).join("");
    var pal=(r.palette||[]).filter(function(p){return p&&/^#[0-9a-f]{6}$/i.test(p.hex);});
    if(pal.length)g("rSw").innerHTML=pal.map(function(p){return '<div style="display:flex;flex-direction:column;gap:6px;align-items:center;font-size:12px;color:#4A4540"><div style="width:56px;height:56px;border-radius:12px;border:1px solid #E4DED4;background:'+p.hex+'"></div>'+esc(p.name)+'</div>';}).join("");
    if((r.tips||[]).length)g("rTips").innerHTML=r.tips.map(function(t){return "<li>"+esc(t)+"</li>";}).join("");
    if((r.renders||[]).length)g("rRenders").innerHTML=r.renders.map(function(x){
      return '<figure style="margin:0;display:flex;flex-direction:column;gap:10px"><div class="rph">'+esc(x.space)+'渲染圖・'+esc(x.style)+'<small>精準度 '+(Number(x.accuracy)||0.65).toFixed(2)+'・材質鎖定 '+esc(x.lock||"無")+'</small></div><figcaption style="font-size:14px;color:#4A4540">'+esc(x.space)+'｜'+esc(x.prompt)+'</figcaption></figure>';}).join("");}
  window.__clientPlans();window.__clientS2();};

/* ---------- 第一階段：設計師推送的平面方案與定案 ---------- */
var H2='<h2 style="margin:0;font-family:\'Noto Serif TC\',serif;font-size:26px">';
var btnP='min-height:48px;padding:0 22px;border-radius:10px;border:none;background:#C4521F;color:#fff;font:inherit;font-weight:700;cursor:pointer';
window.__clientPlans=function(){
  var box=document.getElementById("rPlans");if(!box)return;fresh();
  var rounds=(DB.studio&&DB.studio.plans)||[],f=DB.final,h="",i=-1,k;
  for(k=rounds.length-1;k>=0;k--){if(rounds[k].sent){i=k;break;}}
  if(f&&f.plan){
    h=H2+'平面定案確認</h2><div class="card2 two"><div>'+zoneSVG(f.plan)+'</div><div class="col"><b style="font-size:18px">'+esc(f.plan.name)+'</b><span class="mute">'+esc(f.plan.concept)+'</span><span class="mute">設計概念：'+esc(f.concept||"")+'</span>'
     +(f.confirmed?'<span class="okb">你已於 '+esc(f.confirmedAt)+' 確認定案，邱大師團隊接著展開深化設計，並啟動軟裝方案。</span>':'<button data-cfin="1" style="'+btnP+'">確認平面與概念，進入第二階段</button><span class="note">還想調整的話先不用按，直接和設計師討論。</span>')+'</div></div>';
  }else if(i>=0){
    var r=rounds[i];
    h=H2+'平面方案・第 '+(i+1)+' 輪</h2><p class="mute">設計師依你的需求提出幾種空間配置。選一個最喜歡的，也寫下想調整的地方，設計師會在下一輪修正。草圖下方是主要採光面。</p>'
     +'<div class="grid3">'+(r.options||[]).map(function(o,j){var on=r.clientPick===j;
       return '<div class="card2 col'+(on?' on':'')+'">'+zoneSVG(o)+'<b>'+esc(o.name)+'</b><span class="mute" style="font-size:14px">'+esc(o.concept)+'</span><button data-cp="'+i+','+j+'" class="pick'+(on?' on':'')+'">'+(on?'我選這個 ✓':'選這個方案')+'</button></div>';}).join("")+'</div>'
     +'<label class="col" style="font-size:15px">想調整的地方<textarea id="rFb" data-i="'+i+'" class="ta">'+esc(r.clientFeedback||"")+'</textarea></label>'
     +'<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button data-cfb="'+i+'" style="'+btnP.replace('#C4521F','#1F1D1A')+'">送出給設計師</button>'+(r.clientSent?'<span class="note">已於 '+esc(r.clientSent)+' 送出</span>':'')+'</div>';
  }
  box.innerHTML=h;box.style.display=h?"flex":"none";};

/* ---------- 軟裝方案啟動：藝術品、傢俱、飾品（平面定案後） ---------- */
window.__clientS2=function(){
  var box=document.getElementById("rS2");if(!box)return;fresh();
  var p=DB.s2&&DB.s2.soft;if(!p||!p.sent){box.innerHTML="";box.style.display="none";return;}
  var cats=["藝術品","傢俱","飾品"];
  var h=H2+'軟裝方案啟動</h2><p class="mute">平面定案後，邱大師團隊同步啟動軟裝：先定藝術品、傢俱與飾品的方向，之後再深化尺寸與選品。</p>'
   +cats.map(function(c){var L=(p.items||[]).filter(function(x){return x.cat===c;});if(!L.length)return "";
     return '<div class="card2"><b>'+c+'</b><div class="grid3">'+L.map(function(s){return '<div class="col sf"><span class="note">'+esc(s.space)+'</span><b>'+esc(s.item)+'</b><span class="mute" style="font-size:14px">'+esc(s.note||"")+'</span></div>';}).join("")+'</div></div>';}).join("")
   +(p.confirmed?'<span class="okb">你已於 '+esc(p.confirmedAt)+' 確認軟裝方向，團隊會在深化設計時一起提出效果圖、材料與軟裝細節。</span>'
     :'<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button data-s2ok="1" style="'+btnP+'">喜歡這個方向</button><span class="note">想調整的地方，可以直接和設計師討論。</span></div>');
  box.innerHTML=h;box.style.display="flex";};

document.addEventListener("input",function(e){if(e.target.id!=="rFb")return;var d=dbGet();var p=d.studio&&d.studio.plans[+e.target.dataset.i];if(p){p.clientFeedback=e.target.value;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(x){}}});
document.addEventListener("click",function(e){
  var t=e.target.closest("[data-cp],[data-cfb],[data-cfin],[data-s2ok]");if(!t)return;var d=dbGet();
  if(t.hasAttribute("data-cp")){var p=t.getAttribute("data-cp").split(",");if(!d.studio)return;d.studio.plans[+p[0]].clientPick=+p[1];}
  else if(t.hasAttribute("data-cfb")){if(!d.studio)return;var r=d.studio.plans[+t.getAttribute("data-cfb")];if(r.clientPick==null&&!(r.clientFeedback||"").trim()){toast("先選一個方案，或寫下想調整的地方。");return;}r.clientSent=now();toast("已送出給設計師。");}
  else if(t.hasAttribute("data-cfin")){if(!d.final)return;d.final.confirmed=true;d.final.confirmedAt=now();toast("已確認定案，邱大師團隊會開始第二階段。");}
  else{if(!(d.s2&&d.s2.soft))return;d.s2.soft.confirmed=true;d.s2.soft.confirmedAt=now();toast("已確認軟裝方向。");}
  try{localStorage.setItem(STORE,JSON.stringify(d));}catch(x){}window.__clientPlans();window.__clientS2();});
addEventListener("storage",function(e){if(e.key===STORE&&location.hash.indexOf("#result")===0)window.__report();});

/* ---------- 問邱大師：併在對話裡 ---------- */
function renderAsk(){var box=document.getElementById("askBox");if(!box)return;
  box.innerHTML='<div style="display:flex;flex-direction:column;gap:4px"><span style="font-family:\'Noto Serif TC\',serif;font-size:18px;font-weight:700">有問題，隨時問邱大師</span><span style="font-size:13px;color:#6B655C">回答會出現在左邊的對話裡</span></div>'
   +'<div style="display:flex;flex-wrap:wrap;gap:6px">'+KB.faq.map(function(f,i){return '<button class="chip" style="min-height:36px;font-size:13px" data-faq="'+i+'">'+esc(f.q)+'</button>';}).join("")+'</div>'
   +'<form id="askF" style="display:flex;gap:8px"><input id="askQ" aria-label="輸入你的問題" placeholder="例如：牆面要選什麼顏色？" style="flex:1;min-width:0;height:44px;padding:0 12px;border-radius:10px;border:1px solid #CFC7BA;font:inherit;font-size:16px"><button style="flex:none;min-height:44px;padding:0 16px;border-radius:10px;border:none;background:#1F1D1A;color:#F7F4EF;font:inherit;font-weight:700;cursor:pointer">問</button></form>'
   +(window.__ai?'':'<span style="font-size:12px;color:#6B655C">這個檢視無法連線 AI，自由提問暫時不能用，可以先點常見問題。</span>');
  document.getElementById("askF").addEventListener("submit",function(e){e.preventDefault();var q=document.getElementById("askQ").value.trim();if(q){document.getElementById("askQ").value="";ask(q);}});}
function logAsk(q,a){QA.push({r:"me",t:q},{r:"ai",t:a});var d=dbGet();d.asked=(d.asked||[]).concat([{q:q,t:Date.now()}]).slice(-50);try{localStorage.setItem(STORE,JSON.stringify(d));}catch(x){}saveAll();}
document.addEventListener("click",function(e){var b=e.target.closest("[data-faq]");if(!b)return;var f=KB.faq[+b.dataset.faq];meSay(esc(f.q));aiSay(esc(f.a)+'<br><span style="font-size:12px;color:#6B655C">邱大師團隊整理的常見問題</span>');logAsk(f.q,f.a);});
async function ask(q){meSay(esc(q));
  if(!window.__ai){var a0="目前無法連線 AI。可以先點常見問題，或預約設計師在電話中幫你解答。";aiSay(a0);logAsk(q,a0);return;}
  var c=document.getElementById("chat"),r0=document.createElement("div");r0.className="row";r0.innerHTML='<div class="ava">邱</div><div class="typing">邱大師的數位學生正在想…</div>';c.appendChild(r0);c.scrollTop=c.scrollHeight;
  var a;try{var r=await window.__ai(KB.persona+"\n邱大師的核心理念："+KB.philosophy+"\n邱大師團隊整理的常見問題："+JSON.stringify(KB.faq)+"\n這位屋主目前的回答："+JSON.stringify(A)+"\n\n屋主問："+q+"\n\n用繁體中文、像資深設計師一樣親切地回答，150 字以內，不要用 Markdown。先回答問題，再給一個具體提醒。需要看現場、涉及結構安全或法規時，建議預約真人設計師。不要編造價格或數字。",{modelTier:"default"});a=String(r.text||"").trim();}
  catch(e){a=e&&e.code==="rate_limited"?"現在問的人比較多，請稍後再試。":"這題我暫時答不出來，建議預約設計師直接聊。";}
  r0.remove();aiSay(esc(a));logAsk(q,a);}
renderAsk();

window.aiReady.then(function(s){window.__ai=s;renderAsk();});
if(location.hash.indexOf("#result")===0)window.__report();
})();
