/* 杰初 AI 設計師：邱大師「數位孿生」知識庫（RAG）
   - 知識來源：後台「數位孿生知識庫」的文件 + 「大師題庫」的核心理念與常見問題
   - 檢索：文件切塊 → 中文二字詞（bigram）＋英數詞 → BM25 排序，附同義詞擴充
   - 生成：把最相關的幾段放進 prompt，要求 AI 以邱大師的口吻回答並標出依據編號
   - 沒有 AI 時（例如 GitHub Pages）：直接回覆最相關的知識段落，仍然可用
   需先載入 kb.js（使用 dbShared / dbGet / getKB）。 */
(function(){
"use strict";

/* ---------- 範例知識：請由邱大師團隊在後台替換成真正的訪談、案例與設計筆記 ---------- */
var CATS=["設計理念","空間規劃","材料工法","照明","收納","預算與流程","案例故事","屋主溝通"];
window.TWIN_CATS=CATS;
var D=function(id,cat,title,text,src){return {id:id,cat:cat,title:title,text:text,src:src||"範例內容（請替換）",at:0,on:true};};
window.TWIN0={
  voice:"像帶學生看現場的資深設計師：先聽、再問、最後給方向。用生活的例子說明，不用艱深術語；肯定屋主的想法，再補上專業的提醒。",
  never:"不報具體工程價格與工期；不保證結構、漏水或法規問題沒問題；不批評其他設計師；不替屋主做最後決定。",
  docs:[
    D("s01","設計理念","先問生活，再談風格","（範例）設計不是從風格開始，而是從「誰住在這裡、每天怎麼過」開始。第一次見面，我會先問家裡有誰、回家後最常待在哪裡、早上誰最先出門。生活的順序決定空間的順序，風格只是最後穿上的衣服。\n\n很多屋主一開口就說想要某種風格，我會先記下來，但不急著回答。等生活問清楚了，風格通常自己就會浮現。"),
    D("s02","設計理念","中心思想：三個詞定方向","（範例）每個案子開工前，我會和屋主一起定出三個詞的中心思想，例如「安靜、溫潤、好收」。之後選材料、選家具遇到猶豫，就回頭看這三個詞：符合的留下，不符合的就算再漂亮也先放一邊。中心思想定了，預算才不會被零碎的喜歡分散。"),
    D("s03","設計理念","新裝飾主義的分寸","（範例）新裝飾主義不是把家堆滿裝飾，而是讓一兩個有故事的元素成為主角：一面藝術塗料牆、一盞造型吊燈、一件有來歷的家具。其他地方收斂，用石材、木飾面和金屬細節撐起質感。裝飾要能被看懂，才會耐看。"),
    D("s04","空間規劃","動線：主要走道 90 公分","（範例）規劃平面時，先抓出主要動線，走道保留 90 公分以上，兩人錯身才不會卡。家具沿著動線兩側排，而不是先放家具再找路走。廚房的冰箱、水槽、爐台排成順手的工作三角，每邊大約一到兩步的距離最好用。"),
    D("s05","空間規劃","三代同住與長輩動線","（範例）三代同住時，長輩房盡量靠近衛浴，夜間動線要短、要有感應夜燈。玄關留一張可以坐著穿鞋的椅子，浴室預留扶手的壁內補強，地面做好止滑和無高低差。這些現在不貴，等需要時再改就麻煩了。"),
    D("s06","空間規劃","小坪數的放大原則","（範例）小坪數少做隔間，用家具和地坪材質分區；固定櫃做到頂、做在牆面，讓地板留白。顏色以淺色為底，鏡面和玻璃用在對的位置，可以把光延伸進來。能移動的家具比固定木作更適合生活還會改變的家庭。"),
    D("s07","材料工法","看不到的地方最不能省","（範例）水電、防水、管線更新這些看不到的工程，是預算裡最不能砍的。老屋尤其要先檢查管線與防水，浴室防水要做到天花板下方，地面做洩水坡度。表面材料以後還能換，藏在牆裡的問題拆了再修，代價是好幾倍。"),
    D("s08","材料工法","系統櫃與木作怎麼分","（範例）收納量大、尺寸規則的地方用系統櫃，價格透明、工期短；需要造型、特殊尺寸或和牆面一體的地方用木作。我常建議：衣櫃、廚具用系統，電視牆、玄關造型和展示櫃用木作，兩者的門片顏色要事先對樣，才不會一眼看出兩種做法。"),
    D("s09","照明","照明分三層","（範例）照明我會分成三層：基礎照明讓空間均勻亮、重點照明打在畫作或擺件上、氣氛照明用間接光和立燈營造放鬆感。客廳不要只靠一盞主燈；餐桌燈要直接打在桌面上，讓菜看起來好吃，家人也自然聚過來。色溫住家以 3000K 左右的暖白為主。"),
    D("s10","照明","藝術品與洗牆燈","（範例）家裡有畫作或收藏，先決定掛在哪一面牆，再預留掛畫軌道和洗牆燈的位置。燈光從牆面上方均勻洗下來，畫才會有展覽的感覺；之後換畫也不用重新打洞。雕塑擺件需要深一點的層板和投射燈，管線要在木作前就拉好。"),
    D("s11","收納","收納看物品清單，不看感覺","（範例）收納不是櫃子做越多越好。我會請屋主列出每位家人的物品清單：衣服幾件長、幾件短，鞋子幾雙，書多少本。用清單算出需要的櫃體長度，再決定放在哪裡。東西放在「用到的地方」，比集中一個大儲藏室更好整理。"),
    D("s12","收納","玄關是家的第一道收納","（範例）玄關先規劃落塵區和高櫃：鞋子、雨傘、包包、外套、安全帽都要有固定的位置，回家就能一次放好。櫃子下方懸空 15 到 20 公分，常穿的鞋直接放，掃地也方便。玄關整齊，整個家的第一印象就對了。"),
    D("s13","預算與流程","預算分兩欄","（範例）預算我會請屋主分成兩欄：「一定要做」和「之後再補」。基礎工程、格局調整、空調和收納放第一欄；軟裝、裝飾燈具、藝術品可以入住後慢慢補。先把錢花在以後很難改的地方，家會越住越好，而不是一開始就花完。"),
    D("s14","預算與流程","設計流程的節奏","（範例）我們的流程是先諮詢、丈量，再出概念與平面方案，平面通常討論三輪才定案。定案後才進入立面、材料與軟裝的深化。平面沒有定，就不要急著挑磁磚和沙發，順序對了，修改的成本最低。"),
    D("s15","案例故事","案例：三代同住的老公寓","（範例）一戶 35 年的老公寓，住著一對夫妻、兩個孩子和外婆。我們把原本陰暗的和室打開，改成靠近衛浴的長輩房，客廳退縮出一張大餐桌，成為全家吃飯、寫功課、聊天的地方。中心思想是「團聚、明亮、安心」，預算優先給管線更新和浴室防水。"),
    D("s16","案例故事","案例：有收藏的退休夫妻","（範例）一對退休夫妻有很多版畫和陶藝收藏。我們把走廊做成小型藝廊，一側是掛畫軌道和洗牆燈，另一側是深層板展示櫃。客廳選用深綠藝術塗料搭配黃銅細節，是新裝飾主義的做法，讓收藏成為家的主角。"),
    D("s17","屋主溝通","當屋主很多風格都喜歡","（範例）屋主說每種風格都喜歡，很正常。我會請他們挑三張最心動的照片，說說心動的是顏色、材質還是氛圍。通常會發現共同點，例如都喜歡木頭和暖光，那就是方向。風格可以混搭，但要有一個主調。"),
    D("s18","屋主溝通","家人意見不一致時","（範例）夫妻意見不同時，我不急著選邊。先請兩人各自說出最在意的一件事，通常一個在意好整理、一個在意好看，這兩件事並不衝突。把彼此最在意的事放進中心思想，討論就從爭輸贏變成一起找方法。")
  ]
};

/* ---------- 資料存取 ---------- */
window.getTwin=function(){var t=(window.dbShared?window.dbShared():{}).twin;
  return t&&Array.isArray(t.docs)?t:JSON.parse(JSON.stringify(window.TWIN0));};
window.saveTwin=function(t){t.updated=Date.now();var d=window.dbShared();d.twin=t;try{localStorage.setItem(window.STORE,JSON.stringify(d));return true;}catch(e){return false;}};
window.resetTwin=function(){var d=window.dbShared();delete d.twin;try{localStorage.setItem(window.STORE,JSON.stringify(d));}catch(e){}};

/* ---------- 斷詞：中文二字詞 + 英數詞 ---------- */
var CJK=/[㐀-鿿豈-﫿]/;
function norm(s){return String(s||"").replace(/[！-～]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xfee0);}).toLowerCase();}
function tokens(s){s=norm(s);var out=[],run="",w="";
  var flush=function(){if(run.length===1)out.push(run);for(var i=0;i+1<run.length;i++)out.push(run.substr(i,2));run="";};
  for(var i=0;i<s.length;i++){var c=s[i];
    if(CJK.test(c)){if(w){out.push(w);w="";}run+=c;}
    else if(/[a-z0-9]/.test(c)){flush();w+=c;}
    else{flush();if(w){out.push(w);w="";}}}
  flush();if(w)out.push(w);return out;}
window.twinTokens=tokens;

/* 同義詞：問題裡出現任一詞，就一起找其他詞 */
var SYN=[["收納","櫃子","儲物","置物","櫃體"],["預算","費用","價錢","花費","多少錢","價格"],["照明","燈光","燈具","光線","色溫"],["採光","光線","昏暗","陰暗","明亮","暗"],
  ["長輩","老人","爸媽","父母","三代","外婆","阿公","阿嬤"],["小孩","孩子","兒童","小朋友"],["系統櫃","木作","櫃子"],["防水","漏水","壁癌","滲水"],["水電","管線","電線","插座"],
  ["動線","走道","走路","卡卡"],["風格","感覺","氛圍","調性"],["玄關","入口","鞋櫃"],["小坪數","空間小","太小","套房"],["老屋","中古屋","屋齡","翻新"],["收藏","畫作","藝術品","擺件","版畫"],
  ["流程","步驟","順序","多久","時程"],["客廳","電視牆","沙發"],["廚房","廚具","做菜","冰箱"],["衛浴","浴室","廁所"],["家人","夫妻","意見","吵架"]];
var STOP={};"家裡 裡有 什麼 怎麼 要不 不要 可以 如果 我們 我家 一個 這個 那個 大概 應該 注意 還是 就是 的話 需要 是不 不是 有沒 沒有 請問 想要 有什 麼樣 怎樣 好嗎 嗎？".split(" ").forEach(function(w){STOP[w]=1;});
function expand(q){var add=[];SYN.forEach(function(g){if(g.some(function(w){return q.indexOf(w)>=0;}))add=add.concat(g);});return add.join(" ");}

/* ---------- 切塊 ---------- */
var MAXC=260;
function chunkText(text){var paras=String(text||"").split(/\n\s*\n|\n/).map(function(p){return p.trim();}).filter(Boolean),out=[],cur="";
  var push=function(){if(cur.trim())out.push(cur.trim());cur="";};
  paras.forEach(function(p){
    if(p.length>MAXC*1.5){push();var sents=p.match(/[^。！？!?；]+[。！？!?；]?/g)||[p];sents.forEach(function(s){if((cur+s).length>MAXC)push();cur+=s;});push();return;}
    if((cur+"\n"+p).length>MAXC)push();cur+=(cur?"\n":"")+p;});
  push();return out;}

/* 所有可檢索的來源：知識庫文件 + 題庫的核心理念與常見問題 */
function sources(){var t=window.getTwin(),k=window.getKB?window.getKB():{},L=[];
  (t.docs||[]).forEach(function(d){if(d.on!==false&&(d.text||"").trim())L.push({id:d.id,cat:d.cat||"未分類",title:d.title||"未命名",src:d.src||"",text:d.text});});
  if(k.philosophy)L.push({id:"kb-ph",cat:"設計理念",title:"邱大師的核心理念（大師題庫）",src:"大師題庫",text:k.philosophy});
  (k.faq||[]).forEach(function(f,i){L.push({id:"kb-faq"+i,cat:"常見問題",title:f.q,src:"大師題庫・常見問題",text:f.q+"\n"+f.a});});
  return L;}

/* ---------- 索引（BM25）---------- */
var IDX=null,SIG="";
function build(){var S=sources(),sig=JSON.stringify(S.map(function(s){return [s.id,s.title,s.text.length,s.text.slice(0,40)];}));
  if(IDX&&sig===SIG)return IDX;
  var chunks=[];S.forEach(function(s){chunkText(s.text).forEach(function(c,i){
    var tf={},tk=tokens(s.title+" "+s.title+" "+c);tk.forEach(function(w){tf[w]=(tf[w]||0)+1;});
    chunks.push({doc:s.id,cat:s.cat,title:s.title,src:s.src,part:i,text:c,tf:tf,len:tk.length});});});
  var df={},tot=0;chunks.forEach(function(c){tot+=c.len;Object.keys(c.tf).forEach(function(w){df[w]=(df[w]||0)+1;});});
  IDX={chunks:chunks,df:df,N:chunks.length,avg:chunks.length?tot/chunks.length:1,docs:S.length};SIG=sig;return IDX;}
window.twinStats=function(){var x=build(),t=window.getTwin();return {docs:(t.docs||[]).length,active:(t.docs||[]).filter(function(d){return d.on!==false;}).length,sources:x.docs,chunks:x.N,chars:(t.docs||[]).reduce(function(a,d){return a+(d.text||"").length;},0)};};

/* 檢索：回傳最相關的段落 [{title,cat,src,text,score}] */
window.twinSearch=function(q,k){var x=build();if(!x.N||!String(q||"").trim())return [];
  var qt={},k1=1.4,b=0.7;q=norm(q);tokens(expand(q)).forEach(function(w){qt[w]=0.35;});tokens(q).forEach(function(w){if(!STOP[w])qt[w]=1;});
  var hits=x.chunks.map(function(c){var s=0;Object.keys(qt).forEach(function(w){var f=c.tf[w];if(!f)return;
      var idf=Math.log(1+(x.N-x.df[w]+0.5)/(x.df[w]+0.5));s+=qt[w]*idf*f*(k1+1)/(f+k1*(1-b+b*c.len/x.avg));});
    return {c:c,s:s};}).filter(function(h){return h.s>0;}).sort(function(a,b){return b.s-a.s;});
  if(!hits.length)return [];var top=hits[0].s,seen={},out=[];
  hits.forEach(function(h){if(out.length>=(k||4)||h.s<top*0.3)return;var key=h.c.doc+"#"+h.c.part;if(seen[key])return;seen[key]=1;
    out.push({doc:h.c.doc,title:h.c.title,cat:h.c.cat,src:h.c.src,text:h.c.text,score:Math.round(h.s*100)/100});});
  return out;};

/* 檢索結果組成 prompt 用的參考資料區塊 */
window.twinContext=function(q,k){var hits=window.twinSearch(q,k||4),t=window.getTwin();
  var head="【邱大師的說話方式】"+(t.voice||"")+"\n【邱大師不會做的事】"+(t.never||"");
  if(!hits.length)return {hits:[],text:head+"\n【知識庫】這題在邱大師知識庫裡沒有找到相關內容。"};
  return {hits:hits,text:head+"\n【邱大師知識庫：與這題最相關的段落，依相關度排序】\n"+hits.map(function(h,i){return "["+(i+1)+"]《"+h.title+"》（"+h.cat+"）\n"+h.text.replace(/^（範例）/,"");}).join("\n\n")};};

/* 從 AI 回答抽出（依據：1、3），回傳乾淨的文字與用到的段落 */
window.twinCites=function(text,hits){var used=[];
  var clean=String(text||"").replace(/[（(]\s*依據[:：]?\s*([0-9０-９,，、\s]+)[)）]/g,function(m,n){norm(n).split(/[^0-9]+/).forEach(function(x){var i=+x-1;if(hits[i]&&used.indexOf(hits[i])<0)used.push(hits[i]);});return "";}).trim();
  return {text:clean,used:used};};

/* 問數位孿生：組 prompt → AI → 解析依據；沒有 AI 時回覆最相關段落 */
window.twinAsk=async function(q,opt){opt=opt||{};var ctx=window.twinContext(q,opt.k||4),ai=opt.ai||window.__ai;
  var kb=window.getKB?window.getKB():{};
  if(!ai){if(!ctx.hits.length)return {text:"這題我的筆記裡還沒有整理到，建議預約設計師直接聊。",used:[],offline:true,hits:[]};
    var h=ctx.hits[0];return {text:h.text.replace(/^（範例）/,""),used:[h],offline:true,hits:ctx.hits};}
  var p=(kb.persona||"你是杰初美學科技「邱大師」的數位學生。")+"你是邱大師的數位孿生，回答要像邱大師本人會說的話。\n\n"+ctx.text
    +(opt.context?"\n\n【這位屋主的情況】"+opt.context:"")
    +"\n\n屋主問："+q
    +"\n\n回答規則：用繁體中文，"+(opt.len||150)+" 字以內，不要用 Markdown。優先根據知識庫段落回答，保留邱大師的觀點與用詞；知識庫沒有涵蓋的部分，可以用一般室內設計常識補充，但不要說成是邱大師說的。不要編造價格、工期或數字。涉及結構安全、漏水或法規，建議預約真人設計師看現場。若有用到知識庫段落，在回答最後加上（依據：編號），例如（依據：1、3）。";
  var r=await ai(p,{modelTier:"default"}),c=window.twinCites(String(r.text||"").trim(),ctx.hits);
  return {text:c.text,used:c.used,hits:ctx.hits,offline:false};};

/* 給其他 AI 任務用：把相關知識附在 prompt 前面 */
window.twinAugment=function(prompt,query,k){var ctx=window.twinContext(query||prompt,k||5);
  return ctx.text+"\n（以上是邱大師知識庫的參考資料，請讓產出符合邱大師的觀點與說話方式。）\n\n"+prompt;};
})();
