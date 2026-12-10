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
    return '<div class="sl">'+(s.img?'<div class="slimg"><img src="img/'+s.img+'.jpg" alt="'+s.n+' 風格示意" loading="lazy" style="filter:'+(s.fx||"none")+'">'+(s.tint?'<span class="sltag">示意照片・依風格調色</span>':'<span class="sltag">邱德光設計・實景</span>')+'</div>':'<div class="slsw">'+s.sw.map(function(c){return '<i style="background:'+c+'"></i>';}).join("")+'</div>')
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
  r.by="您的風格概念・由邱大師的數位學生整理";DB.report=r;dbSet({report:r});return r;};
window.__askJSON=async function(prompt,shape){
  var r=await window.__ai(KB.persona+"\n\n"+prompt+"\n\n只輸出一個 JSON 物件，不要其他文字，格式："+shape,{modelTier:"default"});
  return parseJSON(r.text);};
window.__report=function(){
  fresh();var r=DB.report,g=function(id){return document.getElementById(id);};
  if(r){
    if(r.title)g("rTitle").textContent=r.title;if(r.summary)g("rSum").textContent=r.summary;
    g("rIdea").textContent=r.idea||idea();g("rBy").textContent=String(r.by||"").replace(/（Demo[^）]*）/g,"");
    if((r.keywords||[]).length)g("rKw").innerHTML=r.keywords.map(function(k){return '<span style="padding: 6px 12px; border-radius: 999px; background: #F2EEE8">'+esc(k)+'</span>';}).join("");
    var pal=(r.palette||[]).filter(function(p){return p&&/^#[0-9a-f]{6}$/i.test(p.hex);});
    if(pal.length)g("rSw").innerHTML=pal.map(function(p){return '<div style="display:flex;flex-direction:column;gap:6px;align-items:center;font-size:12px;color:#4A4540"><div style="width:56px;height:56px;border-radius:12px;border:1px solid #E4DED4;background:'+p.hex+'"></div>'+esc(p.name)+'</div>';}).join("");
    if((r.tips||[]).length)g("rTips").innerHTML=r.tips.map(function(t){return "<li>"+esc(t)+"</li>";}).join("");
    if((r.renders||[]).length){var paid=isPaid(),again=false;
      g("rRenders").innerHTML=r.renders.map(function(x,i){var f=(paid||x.trial)&&(r.fresh||x.justGen);if(x.justGen){x.justGen=false;again=true;}return renderFig(x,i,f,r);}).join("");
      var up=g("rUp");if(up){up.hidden=paid;var st=r.renders[0].style,im=up.querySelector("img");if(im)im.style.filter=STYLE_FX[st]||"none";var sn=up.querySelector("[data-sty]");if(sn)sn.textContent=st;}
      if(r.fresh||again){r.fresh=false;dbSet({report:r});}}}
  window.__clientPlans();window.__clientS2();};


/* ---------- Demo 渲染：依回答挑選空間與風格，模擬 AI 生圖（正式版改接生圖服務） ---------- */
var SPACE_IMG={"客廳":"living","電視主牆":"green","餐廚":"dining","主臥":"bed"};
var STYLE_FX={"新極簡":"saturate(.78) brightness(1.06)","侘寂":"sepia(.28) saturate(.7) brightness(.98)","日式北歐":"brightness(1.08) saturate(.85) sepia(.12)",
  "現代奢華":"contrast(1.08) saturate(.92)","新裝飾主義":"contrast(1.1) saturate(1.08) sepia(.16)","自然療癒":"sepia(.2) saturate(1.05) brightness(1.03)"};
var TONES=[["明亮","brightness(1.1)"],["溫暖","sepia(.18) saturate(1.05)"],["沉穩","brightness(.9) contrast(1.06)"]];
var STYLE_KW={"新極簡":["暖灰白","俐落線條","隱藏收納"],"侘寂":["灰泥牆","原木","低飽和"],"日式北歐":["淺木","米色大地色","大量留白"],
  "現代奢華":["大理石","金屬細節","藝術吊燈"],"新裝飾主義":["木飾面","皮革與石材","藝術塗料"],"自然療癒":["溫潤木質","亞麻藤編","植栽"]};
var SW_NAME=["主色","輔色","木質","點綴","深色"];
function pick1(k){var v=(A[k]||[]).filter(function(x){return x!=="還沒想過";});return v;}
function demoSpaces(){var L=[],add=function(x){if(L.indexOf(x)<0)L.push(x);};
  var life=pick1("生活重心").join(""),art=pick1("文化藝術").join("");
  if(life.indexOf("客廳")>=0||life.indexOf("小孩")>=0)add("客廳");
  if(art.indexOf("畫作")>=0||art.indexOf("雕塑")>=0||life.indexOf("追劇")>=0)add("電視主牆");
  if(life.indexOf("餐桌")>=0||life.indexOf("廚房")>=0)add("餐廚");
  ["客廳","主臥","餐廚","電視主牆"].forEach(add);return L.slice(0,3);}
window.__demoReport=function(round){round=round||0;
  var sty=pick1("風格偏好")[0]||"新極簡",lib=STYLE_LIB.filter(function(x){return x.n===sty;})[0]||STYLE_LIB[2];
  var feel=(pick1("喜歡的感覺")[0]||"溫暖放鬆").replace("有質感的",""),who=pick1("成員")[0]||"",pain=pick1("主要困擾"),tone=TONES[round%TONES.length];
  var T=getKB().tips||{},tips=[].concat.apply([],Object.keys(A).map(function(k){return A[k];})).map(function(x){return T[x];}).filter(Boolean);
  tips=tips.filter(function(t,i){return tips.indexOf(t)===i;}).slice(0,5);if(!tips.length)tips=[KB.philosophy];
  var kw=(STYLE_KW[sty]||[]).concat([feel,tone[0]+"光感"]).slice(0,5);
  var titles=[feel+"・"+(pain[0]?pain[0].replace(/不足|雜亂|偏暗|卡卡|太小/,"")+"有解":"剛剛好")+"的家",lib.n+"・"+feel+"的家",tone[0]+"光線・"+(who.indexOf("一個人")>=0?"只屬於自己":"一家人自在")+"的家"];
  var sum="以「"+lib.n+"」為主軸，"+lib.d+"。"+(pain.length?"先處理"+pain.join("、")+"，":"")+"再用"+tone[0]+"的光線把整體收斂，讓"+(who||"住在這裡的人")+"每天回家都覺得"+feel+"。";
  var spaces=demoSpaces();
  var r={demo:true,round:round,title:titles[round%titles.length],summary:sum,idea:idea(),keywords:kw,
    palette:lib.sw.map(function(h,i){return {name:SW_NAME[i]||"色",hex:h};}),tips:tips,fresh:true,
    renders:spaces.map(function(sp){return {space:sp,style:lib.n,accuracy:0.65,lock:"無",count:1,tone:tone[0],img:SPACE_IMG[sp]+"_3d",fx:(STYLE_FX[sty]||"")+" "+tone[1],
      prompt:lib.n+"風格"+sp+"，"+kw.slice(0,3).join("、")+"，"+tone[0]+"自然光，"+(who||"")+"使用，攝影級室內渲染"};}),
    by:"您的風格概念・由邱大師的數位學生整理"};
  DB.report=r;dbSet({report:r});return r;};
/* 各方案每期 AI 渲染張數：免費 0（只看預設線稿，不打 AI）、進階 100、專業 300（與會員中心方案卡一致） */
window.planQuota=function(m){return ({plus:100,pro:300})[m&&!m.out&&m.plan]||0;};
window.__regen=function(){if(!isPaid()){toast("免費方案看的是預設範例圖。升級後，AI 才能幫您換一種氛圍重新生成。");return;}var r=DB.report||dbGet().report,m=(dbShared().member)||null,n=(r&&r.renders||[]).length||3,u=(r&&r.gen)||n;
  if(m){var Q=planQuota(m);if(u+n>Q){var need=u+n-Q;if((m.points||0)<need){toast("本期 "+Q+" 張已用完，點數也不夠了。可以到會員中心購買點數（示範）。");return;}
    m.points-=need;var d=dbShared();d.member=m;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(e){}toast("本期 "+Q+" 張已用完，這次使用 "+need+" 點。");}}
  var nr=window.__demoReport(((r&&r.round)||0)+1);nr.gen=u+n;dbSet({report:nr});window.__report();if(window.renderWho)window.renderWho();};
/* 免費會員：依「風格 × 空間」顯示預設線稿，不打 AI、不計用量。
   付費方案才由 AI 依屋主的回答生成彩色渲染圖；點數一律付費購買。 */
function isPaid(){var m=(window.dbShared&&dbShared().member)||null;if(!m||m.out)return false;if(m.plan&&m.plan!=="free")return true;
  /* 屋主付款、設計師確認交付後，報告頁才改看 AI 彩色渲染圖 */
  /* 付款後還要等設計師在後台確認、交付（review.rend）才看得到 */
  var d=window.dbGet&&dbGet();return !!(d&&d.review&&d.review.paid&&d.review.rend);}
window.__isPaid=isPaid;
/* 預設線稿庫：由業務後台「風格圖庫 › 預設線稿」管理，存在共用資料 sketch["風格|空間"]，只用已上架（live）的圖。
   上傳的是真正的線稿，直接顯示；AI 草稿（示範）與缺圖的佔位，都是作品圖加線條濾鏡（#jcSketch）。 */
function sketchOf(x){var o=((window.dbGet&&dbGet().sketch)||{})[x.style+"|"+x.space];
  if(o&&o.st==="live")return {src:o.src,fx:o.by==="upload"?"none":"url(#jcSketch)"};
  return {src:"img/"+(SPACE_IMG[x.space]||"living")+"_3d.jpg",fx:"url(#jcSketch)"};}
/* 設計師在後台修改過的彩色渲染圖（review.rendImg[i]）優先顯示 */
function rvImg(i){var d=window.dbGet&&dbGet(),rv=d&&d.review;return rv&&rv.rend&&rv.rendImg&&rv.rendImg[i]||"";}
function renderFig(x,i,fresh,r){
  if(!isPaid()&&!x.trial){var sk=sketchOf(x),pal=((r&&r.palette)||[]).filter(function(p){return p&&/^#[0-9a-f]{6}$/i.test(p.hex);}).slice(0,5);
    return '<figure class="rfig" style="margin:0;display:flex;flex-direction:column;gap:10px"><div class="rimgw lock"><img src="'+esc(sk.src)+'" alt="'+esc(x.style)+'・'+esc(x.space)+' 預設範例圖" style="filter:'+sk.fx+'"><span class="rlk">'+esc(x.style)+'預設範例圖</span><span class="rchip">'+esc(x.space)+'・'+esc(x.style)+'</span></div>'
     +'<figcaption class="rsk"><span><b>依您的回答挑選</b>　'+esc(x.style)+'・'+esc(x.space)+'</span>'
     +(pal.length?'<span class="rsw">'+pal.map(function(p){return '<i title="'+esc(p.name)+'" style="background:'+p.hex+'"></i>';}).join("")+'<small>您的色票</small></span>':'')
     +'</figcaption></figure>';}
  var fx=x.fx||"none",src=x.img||(SPACE_IMG[x.space]?SPACE_IMG[x.space]+"_3d":["living","dining","bed"][i%3]+"_3d");
  return '<figure class="rfig" style="margin:0;display:flex;flex-direction:column;gap:10px"><div class="rimgw'+(fresh?' gen':'')+'" style="--d:'+(i*900+1400)+'ms"><img src="'+(rvImg(i)?esc(rvImg(i)):'img/'+src+'.jpg')+'" alt="'+esc(x.space)+' 彩色渲染圖" style="--f:'+esc(rvImg(i)?'none':fx)+';filter:'+esc(rvImg(i)?'none':fx)+'">'+(x.trial&&!isPaid()?'<span class="rlk">點數試生</span>':'')+'<span class="rchip">'+esc(x.space)+'・'+esc(x.style)+(x.tone?'・'+esc(x.tone):'')+'</span><div class="rgen"><b>AI 依您的回答渲染中…</b><i></i><small>'+esc(x.space)+'・'+esc(x.style)+'</small></div></div>'
   +'<figcaption style="font-size:13px;line-height:1.7;color:#4A4540"><b style="color:#1F1D1A">提示詞</b>　'+esc(x.prompt)+'<br><span style="color:#6B655C">精準度 '+(Number(x.accuracy)||0.65).toFixed(2)+'・材質鎖定 '+esc(x.lock||"無")+'</span></figcaption></figure>';}
/* （已停用）免費會員用點數試生彩色：目前點數一律付費購買，報告頁已無試生按鈕 */
document.addEventListener("click",function(e){var b=e.target.closest("[data-trial]");if(!b)return;
  var k=+b.getAttribute("data-trial"),r=DB.report||dbGet().report,d=dbShared(),m=d.member;if(!r||!r.renders||!r.renders[k])return;
  if(!m||m.out){toast("請先登入。");return;}if(m.points==null)m.points=3;
  if(m.points<1){toast("點數不夠了。可以到會員中心購買點數，或直接升級方案。");return;}
  m.points-=1;d.member=m;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(err){}
  r.renders[k].trial=true;r.renders[k].justGen=true;r.gen=(r.gen||0)+1;DB.report=r;dbSet({report:r});window.__report();if(window.renderWho)window.renderWho();
  toast("已用 1 點，AI 依您的回答生成這張彩色渲染圖（示範）。剩 "+m.points+" 點。");});
/* ---------- 第一階段：設計師推送的平面方案與定案 ---------- */
var H2='<h2 style="margin:0;font-family:\'Noto Serif TC\',serif;font-size:26px">';
var btnP='min-height:48px;padding:0 22px;border-radius:10px;border:none;background:#C4521F;color:#fff;font:inherit;font-weight:700;cursor:pointer';
window.__clientPlans=function(){
  var box=document.getElementById("rPlans");if(!box)return;fresh();
  var rounds=(DB.studio&&DB.studio.plans)||[],f=DB.final,h="",i=-1,k;
  for(k=rounds.length-1;k>=0;k--){if(rounds[k].sent){i=k;break;}}
  if(f&&f.plan){
    h=H2+'平面定案確認</h2><div class="card2 two"><div>'+zoneSVG(f.plan)+'</div><div class="col"><b style="font-size:18px">'+esc(f.plan.name)+'</b><span class="mute">'+esc(f.plan.concept)+'</span><span class="mute">設計概念：'+esc(f.concept||"")+'</span>'
     +(f.confirmed?'<span class="okb">您已於 '+esc(f.confirmedAt)+' 確認定案，邱大師團隊接著展開深化設計，並啟動軟裝方案。</span>':'<button data-cfin="1" style="'+btnP+'">確認平面與概念，進入第二階段</button><span class="note">還想調整的話先不用按，直接和設計師討論。</span>')+'</div></div>';
  }else if(i>=0){
    var r=rounds[i];
    h=H2+'平面方案・第 '+(i+1)+' 輪</h2><p class="mute">設計師依您的需求提出幾種空間配置。選一個最喜歡的，也寫下想調整的地方，設計師會在下一輪修正。草圖下方是主要採光面。</p>'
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
   +(p.confirmed?'<span class="okb">您已於 '+esc(p.confirmedAt)+' 確認軟裝方向，團隊會在深化設計時一起提出效果圖、材料與軟裝細節。</span>'
     :'<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button data-s2ok="1" style="'+btnP+'">喜歡這個方向</button><span class="note">想調整的地方，可以直接和設計師討論。</span></div>');
  box.innerHTML=h;box.style.display="flex";};

document.addEventListener("input",function(e){if(e.target.id!=="rFb")return;var d=dbGet();var p=d.studio&&d.studio.plans[+e.target.dataset.i];if(p){p.clientFeedback=e.target.value;dbPut(d);}});
document.addEventListener("click",function(e){
  var t=e.target.closest("[data-cp],[data-cfb],[data-cfin],[data-s2ok]");if(!t)return;var d=dbGet();
  if(t.hasAttribute("data-cp")){var p=t.getAttribute("data-cp").split(",");if(!d.studio)return;d.studio.plans[+p[0]].clientPick=+p[1];}
  else if(t.hasAttribute("data-cfb")){if(!d.studio)return;var r=d.studio.plans[+t.getAttribute("data-cfb")];if(r.clientPick==null&&!(r.clientFeedback||"").trim()){toast("先選一個方案，或寫下想調整的地方。");return;}r.clientSent=now();toast("已送出給設計師。");}
  else if(t.hasAttribute("data-cfin")){if(!d.final)return;d.final.confirmed=true;d.final.confirmedAt=now();toast("已確認定案，邱大師團隊會開始第二階段。");}
  else{if(!(d.s2&&d.s2.soft))return;d.s2.soft.confirmed=true;d.s2.soft.confirmedAt=now();toast("已確認軟裝方向。");}
  dbPut(d);window.__clientPlans();window.__clientS2();});
addEventListener("storage",function(e){if(e.key===STORE&&location.hash.indexOf("#result")===0)window.__report();});

/* ---------- 問邱大師：併在對話裡 ---------- */
function renderAsk(){var box=document.getElementById("askBox");if(!box)return;
  box.innerHTML='<div style="display:flex;flex-direction:column;gap:4px"><span style="font-family:\'Noto Serif TC\',serif;font-size:18px;font-weight:700">有問題，隨時問邱大師</span><span style="font-size:13px;color:#6B655C">回答會出現在左邊的對話裡</span></div>'
   +'<div style="display:flex;flex-wrap:wrap;gap:6px">'+KB.faq.map(function(f,i){return '<button class="chip" style="min-height:36px;font-size:13px" data-faq="'+i+'">'+esc(f.q)+'</button>';}).join("")+'</div>'
   +'<form id="askF" style="display:flex;gap:8px"><input id="askQ" aria-label="輸入您的問題" placeholder="例如：牆面要選什麼顏色？" style="flex:1;min-width:0;height:44px;padding:0 12px;border-radius:10px;border:1px solid #CFC7BA;font:inherit;font-size:16px"><button style="flex:none;min-height:44px;padding:0 16px;border-radius:10px;border:none;background:#1F1D1A;color:#F7F4EF;font:inherit;font-weight:700;cursor:pointer">問</button></form>'
   +(window.__ai?'':'<span style="font-size:12px;color:#6B655C">目前未連線 AI，可以先點上面的常見問題，或預約設計師直接聊。</span>');
  document.getElementById("askF").addEventListener("submit",function(e){e.preventDefault();var q=document.getElementById("askQ").value.trim();if(q){document.getElementById("askQ").value="";ask(q);}});}
function logAsk(q,a){QA.push({r:"me",t:q},{r:"ai",t:a});var d=dbGet();d.asked=(d.asked||[]).concat([{q:q,t:Date.now()}]).slice(-50);dbPut(d);saveAll();}
document.addEventListener("click",function(e){var b=e.target.closest("[data-faq]");if(!b)return;var f=KB.faq[+b.dataset.faq];meSay(esc(f.q));aiSay(esc(f.a)+'<br><span style="font-size:12px;color:#6B655C">邱大師團隊整理的常見問題</span>');logAsk(f.q,f.a);});
/* 沒連線 AI 時：從常見問題找字面最接近的一題 */
function faqMatch(q){var best=null,bs=0;(KB.faq||[]).forEach(function(f){var s=0,t=f.q+f.a;for(var i=0;i<q.length-1;i++)if(t.indexOf(q.substr(i,2))>=0)s++;if(s>bs){bs=s;best=f;}});return bs>=2?best:null;}
async function ask(q){meSay(esc(q));
  var c=document.getElementById("chat"),r0=document.createElement("div");r0.className="row";r0.innerHTML='<div class="ava">邱</div><div class="typing">邱大師的數位學生正在想…</div>';c.appendChild(r0);c.scrollTop=c.scrollHeight;
  var a,src="";try{if(window.__ai){var r=await window.__ai(KB.persona+"\n邱大師的核心理念："+KB.philosophy+"\n【這位屋主的情況】"+JSON.stringify(A)+"\n\n屋主問："+q+"\n\n用繁體中文、150 字以內回答，不要用 Markdown；不報具體工程價格與工期，不保證結構、漏水或法規問題。",{modelTier:"default"});a=String(r.text||"").trim();}
    else{var f=faqMatch(q);if(f){a=f.a;src='<br><span style="font-size:12px;color:#6B655C">摘自常見問題《'+esc(f.q)+'》</span>';}else a="這題我先記下來了，建議預約設計師直接聊，會更準確。";}}
  catch(e){a=e&&e.code==="rate_limited"?"現在問的人比較多，請稍後再試。":"這題我暫時答不出來，建議預約設計師直接聊。";}
  r0.remove();aiSay(esc(a).replace(/\n/g,"<br>")+src);logAsk(q,a);}
renderAsk();

window.aiReady.then(function(s){window.__ai=s;renderAsk();});
if(location.hash.indexOf("#result")===0)window.__report();
})();
