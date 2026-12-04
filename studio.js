/* 杰初 AI 設計師：設計師工作台（TK 設計流程 Step 1）。資料與屋主前台、業務後台共用（kb.js）。 */
(function(){
"use strict";

/* ---------- 共用資料：讀取屋主前台的資料 ---------- */
var esc=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
function toast(t){var e=document.getElementById("toast");e.textContent=t;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove("on");},2800);}
var DB={},A={},Q=[],qi=0;
function saveAll(){var d=dbGet();d.studio=DB.studio;d.final=DB.final;d.report=DB.report;d.s2=DB.s2;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(e){}}
function idea(){if(DB.report&&DB.report.idea)return DB.report.idea;var f=DB.front||{},an=(f.kind==="qiu"?[].concat.apply([],Object.values(f.A||{})):(f.answers||[])).join("|"),t=[];
  if(/收納|很多/.test(an))t.push("好收");if(/小孩|寵物|都有/.test(an))t.push("安心");if(/招待/.test(an))t.push("容得下朋友");if(/在家工作/.test(an))t.push("能專心");
  if(f.tone)t.push(f.tone);return t.length?"「"+t.slice(0,3).join("、")+"」":"（屋主尚未完成對話）";}
function b64Blob(u){var p=u.split(","),m=p[0].match(/:(.*?);/)[1],b=atob(p[1]),n=b.length,a=new Uint8Array(n);while(n--)a[n]=b.charCodeAt(n);return new Blob([a],{type:m});}
function load(){var d=dbGet();DB.front=d.member?(d.front||null):null;DB.case=d.case||null;DB.studio=d.studio||DB.studio;DB.final=d.final||null;DB.report=d.report||null;DB.s2=d.s2||null;
  var f=DB.front||{},p=f.profile||{},an=f.answers||[];A={};
  if(f.kind==="qiu"){Object.keys(f.A||{}).forEach(function(k){A[k]=f.A[k].slice();});
    var asked=(f.qa||[]).filter(function(m){return m.r==="me";}).map(function(m){return m.t;});if(asked.length)A["屋主提問"]=asked;
    Q=Object.keys(A).map(function(k){return {key:k};});qi=f.done?Q.length:0;
    window.__frontImg=null;if(f.photo&&String(f.photo).indexOf("data:")===0){try{window.__frontImg=b64Blob(f.photo);}catch(e){}}return;}
  var put=function(k,v){if(Array.isArray(v)){v=v.filter(Boolean);if(v.length)A[k]=v;}else if(v)A[k]=[v];};
  put("房屋",{"新成屋":"新成屋","中古屋":"10–30 年中古屋","老屋":"30 年以上老屋"}[p.house]);
  put("坪數",p.size);put("預算",p.budget);put("時程",p.movein);
  put("成員",an.filter(function(a){return ["有小孩","有寵物","都有"].indexOf(a)>=0;}).map(function(a){return a==="都有"?"有小孩和寵物":a;}));
  put("生活重心",an.filter(function(a){return ["看電視","陪小孩玩","在家工作","招待朋友"].indexOf(a)>=0;}));
  put("主要困擾",an.filter(function(a){return /收納|採光|動線|太小|很多/.test(a);}));
  put("風格偏好",(f.styles||[]).map(function(k){return STYLE_NAME[k];}));
  put("喜歡的感覺",[f.feel,f.tone&&f.tone+"色調"]);
  put("全部回答",an);
  put("屋主提問",(f.qa||[]).filter(function(m){return m.r==="me";}).map(function(m){return m.t;}));
  Q=Object.keys(A).map(function(k){return {key:k};});qi=(f.gens||[]).length?Q.length:0;
  window.__frontImg=null;if(f.photo&&String(f.photo).indexOf("data:")===0){try{window.__frontImg=b64Blob(f.photo);}catch(e){}}}
load();
window.__ai=null;
var SYS="你是杰初美學「邱大師」的 AI 設計助理，熟悉台灣住宅室內設計流程（TK 設計流程）。用繁體中文回答，具體、專業、溫暖、不浮誇。";
var escA=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var now=function(){return new Date().toLocaleString("zh-TW");};
var parseJSON=function(t){var a=t.indexOf("{"),b=t.lastIndexOf("}");return JSON.parse(t.slice(a,b+1));};

window.__askJSON=async function(prompt,shape){
  var r=await window.__ai(SYS+"\n\n"+window.twinAugment(prompt,JSON.stringify(A))+"\n\n只輸出一個 JSON 物件，不要其他文字，格式："+shape,{modelTier:"default"});
  return parseJSON(r.text);};

var planSVG=window.zoneSVG;

/* ---------- 設計師工作台 ---------- */
var sq=function(s){return document.querySelector(s);},sqa=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
var ul=function(a){return Array.isArray(a)&&a.length?'<ul>'+a.map(function(x){return '<li>'+esc(typeof x==="object"&&x?Object.values(x).join("｜"):x)+'</li>';}).join("")+'</ul>':"";};
var OPTS={DOCS:["建築平面圖","結構圖","暖通/空調圖","機電/給排水圖","現況照片","現場丈量"],
 ROOMS:["主臥套房","次臥","書房","佛堂/和室","中廚","西廚中島","更衣室","儲藏室","長輩房","兒童房","咖啡吧","寵物空間"],
 STYLES:["新極簡","侘寂","日式北歐","現代奢華","新裝飾主義","自然療癒","中古融合","混搭／輕法式"],
 MATS:["大理石","綠色石材","淺色木皮","深色木皮","金屬","皮革","布料","玻璃","礦物塗料","藤編"]};
/* 未來裝修圖說 AI 渲染的選項 */
var R_SPACE=["客廳","臥室","浴室","廁所","廚房","餐廳","書房","陽台","樓梯間","更衣室","儲藏室"];
var R_STYLE=["現代時尚","時尚質感","極簡風","輕奢自然風","日系無印風","侘寂美學","自訂風格"];
var R_LOCK=["無","低","中","高"];
var blank=function(){return {site:{docs:[]},needs:{rooms:[],styles:[]},plans:[],concept:{mats:[],mood:""},ai:{}};};
var DEMO={site:{name:"信義區 林宅",addr:"台北市信義區",form:"電梯大樓",type:"10–30 年中古屋",status:"已有裝潢（空屋）",ping:"68",deed:"92",layout:"4房2廳3衛",floor:"12F / 15F",move:"一年內",rules:"平日 9:00–17:00 施工，需向管委會申請電梯保護",
  family:"夫妻二人與一位成年子女，長輩不定期來住，需考量行動不便",docs:["建築平面圖","結構圖","暖通/空調圖"],survey:"客廳採光面寬，梁位集中在餐廚區；兩部電梯中有一部是無障礙電梯。"},
 needs:{rooms:["主臥套房","次臥","書房","佛堂/和室","中廚","西廚中島","更衣室","咖啡吧"],roomsNote:"冰箱希望內嵌在櫥櫃裡，咖啡區需要升降設備",likes:"常在家宴客，男主人每天早上手沖咖啡，全家都喜歡閱讀",culture:"收藏當代雕塑與畫作，想要一面可以說故事的記憶牆與陳列架",styles:["新裝飾主義","現代奢華"],budget:"250 萬以上"},
 plans:[],concept:{mats:["大理石","綠色石材","淺色木皮","金屬"],mood:"引進大自然、溫潤、安靜、可以宴客"},ai:{}};
if(!DB.studio)DB.studio=blank();
var S=function(){return DB.studio;};
var getP=function(p){return p.split(".").reduce(function(o,k){return o==null?o:o[k];},S());};
var setP=function(p,v){var k=p.split("."),last=k.pop();k.reduce(function(o,x){if(o[x]==null)o[x]={};return o[x];},S())[last]=v;};
var persist=function(){saveAll();status();};
var chosen=function(){return S().plans.map(function(r){return r.options&&r.options[r.pick];}).filter(Boolean);};
var lastChosen=function(){var c=chosen();return c.length?c[c.length-1]:null;};

/* 時間軸 */
var NODES=[{id:"client",t:"屋主諮詢",d:-9,f:1},{id:"site",t:"設計委託",d:0},{id:"needs",t:"概念文件",d:11},{id:"plans",t:"平面三輪",d:24},{id:"concept",t:"風格匯報",d:35},{id:"handoff",t:"平面定案",d:45},{id:"soft",t:"軟裝啟動",d:55}];
var pct=function(d){return (d+9)/66*100;};
sq("#stAxis").innerHTML=[0,15,30,50].map(function(d){return '<span class="st-tick" style="left:'+pct(d)+'%">'+d+' 天</span>';}).join("")
 +'<span class="st-gate" style="left:'+pct(35)+'%">◆ 概念與風格意象匯報</span>'
 +NODES.map(function(n,i){return '<button class="st-node'+(n.f?' front':'')+'" data-sn="'+n.id+'" style="left:'+pct(n.d)+'%"><span class="st-dot">'+(n.f?'前':i)+'</span><b>'+n.t+'</b></button>';}).join("");
sqa(".st-node").forEach(function(b){b.addEventListener("click",function(){location.hash="#studio-"+b.dataset.sn;});});

/* 表單 */
function fill(){
  sqa("[data-sk]").forEach(function(el){var v=getP(el.dataset.sk);el.value=v==null?"":v;});
  sqa("[data-sc]").forEach(function(box){var sel=getP(box.dataset.sc)||[];
    box.innerHTML=OPTS[box.dataset.so].map(function(o){return '<button type="button" class="st-chip" aria-pressed="'+(sel.indexOf(o)>=0)+'">'+esc(o)+'</button>';}).join("");});
  renderRead();renderBrief();renderPlans();renderConcept();renderSoft();status();}
var V=sq("#v-studio");
V.addEventListener("input",function(e){var k=e.target.dataset&&e.target.dataset.sk;if(k){setP(k,e.target.value);persist();}});
V.addEventListener("change",function(e){var k=e.target.dataset&&e.target.dataset.sk;if(k&&e.target.tagName==="SELECT"){setP(k,e.target.value);persist();}});
V.addEventListener("click",function(e){var c=e.target.closest(".st-chip");if(!c)return;
  var p=c.parentElement.dataset.sc,v=c.textContent,sel=getP(p)||[],i=sel.indexOf(v);
  if(i>=0)sel.splice(i,1);else sel.push(v);setP(p,sel.slice());c.setAttribute("aria-pressed",i<0);persist();});


/* 設計師判定：AI 產出被直接採用、小幅修改或推翻，用來追蹤真人改動率 */
var RV=["直接採用","小幅修改","推翻重做"];
function rvSel(key){var cur=(S().review||{})[key]||"";return '<label class="st-rv">設計師判定<select data-rv="'+key+'"><option value="">未判定</option>'+RV.map(function(x){return '<option'+(x===cur?' selected':'')+'>'+x+'</option>';}).join("")+'</select></label>';}
V.addEventListener("change",function(e){var k=e.target.dataset&&e.target.dataset.rv;if(!k)return;var s=S();s.review=s.review||{};s.review[k]=e.target.value;saveAll();toast("已記錄設計師判定");});

/* 屋主端資料 */
var clean=function(v){return (v||[]).filter(function(x){return x!=="還沒想過";}).join("、");};
function renderClient(){
  var qs=Q.map(function(q){return [q.key,A[q.key]];}).filter(function(x){return x[1];});
  sq("#stClient").innerHTML=(DB.case?'<p><b>預約案件：</b>'+esc(DB.case.name)+'｜'+esc(DB.case.city||'')+'｜'+esc(DB.case.slot||'')+'（'+esc(new Date(DB.case.at).toLocaleString('zh-TW'))+'）'+(DB.case.note?'<br><span class="st-note">想先聊：'+esc(DB.case.note)+'</span>':'')+'</p>':'<p class="st-note">屋主尚未送出預約，以下是前台對話紀錄。</p>')
   +(qs.length?'<dl class="st-qa">'+qs.map(function(x){return '<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1].join("、"))+'</dd>';}).join("")+'</dl><p><b>中心思想：</b>'+esc((DB.report&&DB.report.idea)||idea())+'</p>'
     :'<p>屋主還沒開始前台對話。可以先到屋主前台體驗一次，或在右側載入示範資料。</p>')
   +(DB.report?'<p><b>屋主目前看到的報告：</b>'+esc(DB.report.title)+'　<span class="st-note">'+esc(DB.report.by||"")+'</span></p>':"")
   +(window.__frontImg?'<p class="st-note">屋主在對話中上傳了照片，可以在「設計委託」直接讓 AI 解讀。</p>':"")
   +(S().imported?'<p class="st-note">已於 '+esc(S().imported)+' 帶入工作台</p>':"");}
sq("#stImport").addEventListener("click",function(){var s=S();
  if(DB.case&&!s.site.name)s.site.name=DB.case.name+" 宅";
  if(clean(A["房屋"]))s.site.type=clean(A["房屋"]);
  if(clean(A["成員"]))s.site.family=clean(A["成員"]);
  if(clean(A["時程"]))s.site.move=clean(A["時程"]);
  if(clean(A["坪數"])&&!s.site.ping)s.site.ping=clean(A["坪數"]);
  var likes=[clean(A["生活重心"])&&"最常待："+clean(A["生活重心"]),clean(A["主要困擾"])&&"目前困擾："+clean(A["主要困擾"])].filter(Boolean);
  if(likes.length)s.needs.likes=likes.join("；");
  var st=(A["風格偏好"]||[]).filter(function(x){return OPTS.STYLES.indexOf(x)>=0;});if(st.length)s.needs.styles=st;
  if(clean(A["預算"]))s.needs.budget=clean(A["預算"]);
  var mood=[clean(A["喜歡的感覺"]),(DB.report&&DB.report.idea)||(qi>=Q.length?idea():"")].filter(Boolean);if(mood.length)s.concept.mood=mood.join("；");
  s.imported=now();persist();fill();renderClient();location.hash="#studio-site";});

/* 進度 */
var CHECK=[["client","屋主前台諮詢",function(){var f=DB.front;return !!(f&&(f.kind==="qiu"?f.done:(f.gens||[]).length));}],
 ["site","設計委託資料",function(){return S().site.name&&S().site.ping&&(S().site.docs||[]).length;}],
 ["needs","需求書（AI 整理）",function(){return !!S().ai.brief;}],
 ["plans","平面方案選定",function(){return chosen().length>0;}],
 ["concept","概念風格提案",function(){return !!S().ai.concept;}],
 ["handoff","屋主確認平面定案",function(){return !!(DB.final&&DB.final.confirmed);}],
 ["soft","軟裝方案啟動",function(){return !!(DB.s2&&DB.s2.soft&&DB.s2.soft.sent);}]];
function status(){var r=CHECK.map(function(c){return !!c[2]();});
  sq("#stCheck").innerHTML=CHECK.map(function(c,i){return '<li class="'+(r[i]?"ok":"")+'"><span>'+(r[i]?"✓":"○")+'</span><span>'+c[1]+'</span></li>';}).join("");
  sq("#stBarI").style.width=r.filter(Boolean).length/CHECK.length*100+"%";
  sqa(".st-node").forEach(function(b){var i=CHECK.map(function(c){return c[0];}).indexOf(b.dataset.sn);b.classList.toggle("done",i>=0&&r[i]);});
  sq("#stBtnPlans").textContent="AI 產生第 "+(S().plans.length+1)+" 輪配置方案";
  sq("#stWrite").disabled=!S().ai.concept;}

/* AI 執行 */
var imgOK=false,blob=null;
function aiReady(){var on=!!window.__ai;sq("#stAiState").textContent=on?"AI 已連線，可以使用橘色按鈕":"這個檢視無法連線 AI，表單仍可填寫與交付";
  sqa("[data-sai]").forEach(function(b){b.disabled=!on;});sq("#stReadNote").textContent=on&&!imgOK?"這個檢視無法傳送圖片，AI 只會依文字判讀":"";}
var ctx=function(){var s=S();return "【屋主前台問答】"+JSON.stringify(A)+"\n【案件與屋況】"+JSON.stringify(s.site)+"\n【需求】"+JSON.stringify(s.needs)
  +(s.ai.brief?"\n【需求書】"+JSON.stringify(s.ai.brief):"")+(s.ai.read?"\n【格局判讀】"+s.ai.read:"");};
async function run(btn,out,fn){var old=btn.textContent;btn.disabled=true;btn.textContent="AI 思考中…";
  try{await fn();persist();}catch(e){var c=e&&e.code;
    out.insertAdjacentHTML("beforeend",'<p class="st-err">'+(c==="rate_limited"?"AI 使用次數暫時達上限，請稍後再試。":c==="not_granted"?"未取得 AI 使用授權。":c==="empty"?"請先貼上 591 物件文字，或上傳格局圖截圖。":"AI 回覆無法解析，請再試一次。")+'</p>');}
  btn.disabled=!window.__ai;btn.textContent=old;status();}
sq("#stFile").addEventListener("change",function(e){blob=e.target.files[0]||null;var p=sq("#stPrev");if(blob){p.src=URL.createObjectURL(blob);p.style.display="block";}else p.style.display="none";});

function renderRead(){var o=sq("#so-read"),t=S().ai.read;o.innerHTML=t?'<h3>AI 格局判讀</h3><p class="st-rt"></p><p class="st-k">會帶進需求書與平面方案</p>':"";if(t)o.querySelector(".st-rt").textContent=t;}
function renderBrief(){var b=S().ai.brief,o=sq("#so-brief");if(!b){o.innerHTML="";return;}
  o.innerHTML='<h3>需求書</h3><p>'+esc(b.summary)+'</p><div class="st-k">機能需求</div>'+ul(b.functional)+'<div class="st-k">生活情境</div>'+ul(b.lifestyle)+'<div class="st-k">風格關鍵字</div>'+ul(b.style_keywords)+'<div class="st-k">限制條件</div>'+ul(b.constraints)+'<div class="st-k">下次會議待確認</div>'+ul(b.open_questions)+rvSel("brief");}
function renderPlans(){
  sq("#so-plans").innerHTML=S().plans.map(function(r,i){
    return '<div class="st-round"><h3>第 '+(i+1)+' 輪'+(r.sent?' <span class="st-tagc">已推送給屋主</span>':'')+'</h3><div class="st-opts">'+(r.options||[]).map(function(o,j){
      return '<label class="st-opt '+(r.pick===j?"pick":"")+'"><input type="radio" name="spk'+i+'" data-r="'+i+'" data-o="'+j+'" '+(r.pick===j?"checked":"")+' style="width:auto;min-height:0"> <b>'+esc(o.name)+'</b>'+(r.clientPick===j?' <span class="st-tagc">屋主選擇</span>':'')
       +planSVG(o)+'<p style="font-size:14px;margin:6px 0">'+esc(o.concept)+'</p><div class="st-k">分區</div>'+ul(o.zoning)+'<div class="st-k">優點</div>'+ul(o.pros)+'<div class="st-k">需取捨</div>'+ul(o.cons)+'</label>';}).join("")+'</div>'
     +'<label class="st-f" style="margin-top:12px"><span>設計師紀錄的業主回饋</span><textarea data-fb="'+i+'">'+esc(r.feedback||"")+'</textarea></label>'
     +(r.clientFeedback||r.clientSent?'<p><b>屋主在前台的回饋：</b>'+esc(r.clientFeedback||"（只選了方案）")+(r.clientSent?'<span class="st-note">　'+esc(r.clientSent)+'</span>':'')+'</p>':'')
     +rvSel("plan"+i)+'<div class="st-acts"><button class="st-btn" data-send="'+i+'">'+(r.sent?"重新推送給屋主":"推送本輪給屋主")+'</button></div></div>';}).join("");
  sqa("#so-plans [data-r]").forEach(function(x){x.addEventListener("change",function(){S().plans[x.dataset.r].pick=+x.dataset.o;persist();renderPlans();});});
  sqa("#so-plans [data-fb]").forEach(function(x){x.addEventListener("input",function(){S().plans[x.dataset.fb].feedback=x.value;saveAll();});});
  sqa("#so-plans [data-send]").forEach(function(x){x.addEventListener("click",function(){var n=+x.dataset.send;S().plans.forEach(function(r,k){r.sent=k===n;});persist();renderPlans();toast("已推送到屋主的報告頁。");});});}
function renderConcept(){var c=S().ai.concept,o=sq("#so-concept");renderRender();if(!c){o.innerHTML="";return;}
  var sw=(c.palette||[]).filter(function(p){return p&&/^#[0-9a-f]{6}$/i.test(p.hex);}).map(function(p){return '<figure><i style="background:'+p.hex+'"></i>'+esc(p.name)+'</figure>';}).join("");
  o.innerHTML='<h3>'+esc(c.title)+'</h3><p>'+esc(c.narrative)+'</p><div class="st-k">關鍵字</div>'+ul(c.keywords)+'<div class="st-k">色彩</div><div class="st-sw">'+sw+'</div><div class="st-k">材料與使用位置</div>'+ul(c.materials)+'<div class="st-k">家具與藝術品方向</div>'+ul(c.furniture)+'<div class="st-k">其他效果圖工具用的英文提示詞</div><pre class="st-pre"></pre>'+rvSel("concept");
  o.querySelector("pre").textContent=c.render_prompt||"";}
function renderRender(){var c=S().ai.concept,rs=(c&&c.render)||[],o=sq("#so-render");
  if(!rs.length){o.innerHTML="";return;}
  o.innerHTML='<div class="st-out"><h3>未來裝修圖說・AI 渲染設定</h3><p class="st-k" style="margin-top:0">到「AI 渲染 → 室內設計」上傳現況照片或平面圖，依下列設定選好後按「生成」，提示詞貼進「靈感助手」。</p><div class="st-rcards">'
   +rs.map(function(r,i){var acc=Number(r.accuracy);return '<div class="st-rcard"><b>'+esc(r.space)+'</b><dl><dt>類別</dt><dd>室內設計</dd><dt>空間</dt><dd>'+esc(r.space)+'</dd><dt>風格</dt><dd>'+esc(r.style)+'</dd><dt>精準度</dt><dd>'+(isFinite(acc)?acc.toFixed(2):"0.65")+'</dd><dt>材質鎖定</dt><dd>'+esc(r.lock||"無")+'</dd><dt>生成張數</dt><dd>'+esc(r.count||1)+'</dd></dl><p>'+esc(r.prompt)+'</p><button class="st-btn" data-cpy="'+i+'">複製提示詞</button></div>';}).join("")+'</div></div>';}
sq("#so-render").addEventListener("click",async function(e){var b=e.target.closest("[data-cpy]");if(!b)return;var r=S().ai.concept.render[+b.dataset.cpy];
  try{await navigator.clipboard.writeText(r.prompt||"");b.textContent="已複製";}catch(err){b.textContent="無法複製，請手動選取";}});

var AIF={
 import591:function(b){return run(b,sq("#so-read"),async function(){
  var txt=sq("#st591").value.trim(),img=blob;if(!txt&&!(img&&imgOK))throw {code:"empty"};
  var opt={modelTier:"default"};if(img&&imgOK)opt.images=[img];
  var r=await window.__ai(SYS+"\n\n以下是從 591 房屋交易網複製的物件資料"+(img&&imgOK?"，另附格局圖截圖":"")+"：\n"+txt
   +"\n\n任務：抽出屋況欄位。資料裡沒有的欄位填空字串，不要猜。只輸出一個 JSON 物件，格式："
   +'{"addr":"地址或社區名稱","form":"電梯大樓|華廈|公寓（無電梯）|透天厝|別墅","type":"新成屋|10 年內中古屋|10–30 年中古屋|30 年以上老屋|預售客變","status":"預售未交屋|毛胚屋|已有裝潢（空屋）|有人居住","ping":"室內坪數（主建物加附屬建物）數字","deed":"權狀坪數數字","layout":"例如 3房2廳2衛","floor":"例如 12F / 15F","survey":"其他對裝修有用的資訊，例如座向、採光、車位、屋況描述"}',opt);
  var j=parseJSON(r.text),s=S().site,n=0;
  ["addr","form","type","status","ping","deed","layout","floor"].forEach(function(k){if(j[k]){s[k]=String(j[k]);n++;}});
  if(j.survey)s.survey=(s.survey?s.survey+"\n":"")+"591："+j.survey;
  saveAll();fill();sq("#so-read").insertAdjacentHTML("afterbegin",'<p class="st-note">已從 591 資料帶入 '+n+' 個欄位，請核對。</p>');});},
 read:function(b){return run(b,sq("#so-read"),async function(){
  var img=blob||window.__frontImg||null,o=sq("#so-read");o.innerHTML='<h3>AI 格局判讀</h3><p class="st-rt">Thinking...</p>';
  var opt={modelTier:"default",onText:function(x){var p=o.querySelector(".st-rt");if(p)p.textContent=x.text;}};if(img&&imgOK)opt.images=[img];
  var r=await window.__ai(SYS+"\n\n"+ctx()+"\n\n任務："+(img&&imgOK?"解讀附上的現況平面圖或照片，":"依文字紀錄，")+"條列說明格局特性：採光面、梁柱與管道限制、出入口與動線、可調整與不可動的部分、平面規劃時需要注意的風險。300 字以內。",opt);
  S().ai.read=r.text;renderRead();});},
 brief:function(b){return run(b,sq("#so-brief"),async function(){
  S().ai.brief=await window.__askJSON(ctx()+"\n\n任務：把以上資料整理成設計需求書，給後續 AI 與設計團隊使用。",
   '{"summary":"一段話總結","functional":["空間與機能需求"],"lifestyle":["生活情境與動線"],"style_keywords":["風格關鍵字"],"constraints":["預算、結構、法規、社區規定、家人特殊需求等限制"],"open_questions":["下次會議要確認的問題"]}');renderBrief();});},
 plans:function(b){return run(b,sq("#so-plans"),async function(){var s=S();
  var prev=s.plans.map(function(r,i){var nm=function(k){return (r.options&&r.options[k]&&r.options[k].name)||"未選";};
    return "第"+(i+1)+"輪：設計師選了 "+nm(r.pick)+"；設計師紀錄的業主回饋："+(r.feedback||"無")+"；屋主自己選了 "+nm(r.clientPick)+"，屋主回饋："+(r.clientFeedback||"無");}).join("\n");
  var r=await window.__askJSON(ctx()+"\n\n任務：提出 3 個差異明確的平面配置策略（第 "+(s.plans.length+1)+" 輪）。"+(prev?"參考前幾輪的結果與回饋修正方向：\n"+prev+"\n":"")
   +"每個方案用 zones 畫出分區草圖：整個室內外框是寬 100、高 70 的座標，y=70 那一側是主要採光面；每個空間是一個矩形 {name,x,y,w,h}，彼此不重疊、盡量填滿外框；要包含客廳、餐廳、廚房、各臥室、衛浴、玄關、收納等主要空間；name 用 2 到 4 個字。",
   '{"options":[{"name":"方案名稱","concept":"一句話核心概念","zones":[{"name":"客廳","x":0,"y":40,"w":40,"h":30}],"zoning":["各區域位置安排"],"pros":["優點"],"cons":["需取捨之處"]}]}');
  s.plans.push({options:r.options||[],pick:null,feedback:""});renderPlans();});},
 soft:function(b){return run(b,sq("#so-soft"),async function(){var s=S(),pk=lastChosen(),c=s.ai.concept;
  var r=await window.__askJSON(ctx()+"\n\n任務：平面已定案，啟動軟裝方案。依概念風格"+(c?"「"+c.title+"」"+JSON.stringify({keywords:c.keywords,materials:c.materials,palette:c.palette}):"")+(pk?"與定案平面 "+JSON.stringify({name:pk.name,zones:(pk.zones||[]).map(function(z){return z.name;})}):"")+"，特別照顧屋主的收藏與文化藝術需求，列出藝術品、傢俱、飾品三類的方向，每類 3 到 5 項，寫出放在哪個空間、選什麼、為什麼。不要寫品牌和價格。",
   '{"items":[{"cat":"藝術品|傢俱|飾品","space":"空間","item":"品項與材質方向","note":"一句說明"}]}');
  DB.s2=DB.s2||{};DB.s2.soft={items:(r.items||[]).filter(function(x){return x&&["藝術品","傢俱","飾品"].indexOf(x.cat)>=0;}),sent:false};renderSoft();});},
 concept:function(b){return run(b,sq("#so-concept"),async function(){var s=S(),pk=lastChosen();
  var c=await window.__askJSON(ctx()+"\n\n任務：產出「概念與風格意象匯報」的內容。中心思想："+((DB.report&&DB.report.idea)||idea())+"；材質方向："+(s.concept.mats||[]).join("、")+"；氛圍："+(s.concept.mood||"")+"。"+(pk?"採用的平面方案："+JSON.stringify(pk):"")
   +"\nrender 是要填進「未來裝修圖說」AI 渲染的設定，挑 3 到 4 個最重要的空間。space 只能是："+R_SPACE.join("、")+"；style 只能是："+R_STYLE.join("、")+"；lock（材質鎖定）只能是："+R_LOCK.join("、")+"；accuracy（精準度）是 0.3 到 0.9 的小數；count 是 1 到 4；prompt 是 60 字內的中文提示詞，寫材質、色調、光線、家具。render_prompt 是給其他 AI 效果圖工具用的英文提示詞（客廳主視角）。",
   '{"title":"概念名稱","narrative":"約120字設計敘事","keywords":["關鍵字"],"palette":[{"name":"色名","hex":"#RRGGBB"}],"materials":["材料｜使用位置"],"furniture":["家具與藝術品方向"],"render":[{"space":"客廳","style":"輕奢自然風","accuracy":0.65,"lock":"中","count":2,"prompt":"中文提示詞"}],"render_prompt":"English prompt"}');
  c.render=(c.render||[]).filter(function(r){return r&&R_SPACE.indexOf(r.space)>=0;}).map(function(r){
    if(R_STYLE.indexOf(r.style)<0)r.style="自訂風格";if(R_LOCK.indexOf(r.lock)<0)r.lock="無";
    var a=Number(r.accuracy);r.accuracy=isFinite(a)?Math.max(0.3,Math.min(0.9,a)):0.65;var n=parseInt(r.count,10);r.count=n>=1&&n<=4?n:1;return r;});
  s.ai.concept=c;renderConcept();sq("#stWriteNote").textContent="";});}};
sqa("[data-sai]").forEach(function(b){b.addEventListener("click",function(){if(window.__ai)AIF[b.dataset.sai](b);});});
sq("#stSoftSend").addEventListener("click",function(){var p=DB.s2&&DB.s2.soft;if(!p)return;p.sent=true;p.confirmed=false;saveAll();renderSoft();status();toast("已推送到屋主的報告頁。");});


/* 軟裝方案啟動：藝術品、傢俱、飾品 */
function renderSoft(){var o=sq("#so-soft"),p=DB.s2&&DB.s2.soft;if(!p||!(p.items||[]).length){o.innerHTML="";return;}
  var cats=["藝術品","傢俱","飾品"];
  o.innerHTML='<h3>軟裝方案</h3>'+cats.map(function(c){var L=p.items.filter(function(x){return x.cat===c;});return L.length?'<div class="st-k">'+c+'</div><ul>'+L.map(function(x){return '<li><b>'+esc(x.space)+'</b>｜'+esc(x.item)+(x.note?'：'+esc(x.note):'')+'</li>';}).join("")+'</ul>':"";}).join("")
   +rvSel("soft")+(p.sent?'<p class="st-note">'+(p.confirmed?'屋主已於 '+esc(p.confirmedAt)+' 確認這個方向。':'已推送給屋主，等待回覆。')+'</p>':'');
  sq("#stSoftSend").disabled=false;sq("#stSoftSend").textContent=p.sent?"重新推送給屋主":"推送給屋主";}

/* 回寫屋主報告 */
sq("#stWrite").addEventListener("click",function(){var c=S().ai.concept;if(!c)return;var r=DB.report||{};
  DB.report=Object.assign({},r,{title:c.title,summary:c.narrative,keywords:(c.keywords||[]).slice(0,6),palette:c.palette,idea:r.idea||idea(),tips:r.tips||[],
   render_prompt:c.render_prompt,renders:c.render||[],by:"你的風格概念・邱大師團隊設計師確認版",k:r.k,tone:r.tone});
  saveAll();sq("#stWriteNote").textContent="已更新，屋主的報告頁會顯示設計師確認版。";});

/* 定案與交付 */
function renderFinal(){var pk=lastChosen(),c=S().ai.concept,f=DB.final,o=sq("#stFinal");
  o.innerHTML='<div class="st-out" style="margin:0 0 20px"><h3>平面定案</h3>'
   +(pk?planSVG(pk)+'<p><b>'+esc(pk.name)+'</b>｜'+esc(pk.concept)+'</p>':'<p>尚未選定平面方案，請先到「平面繪製」選一個方案。</p>')
   +'<p><b>概念：</b>'+(c?esc(c.title):"尚未產出概念風格提案")+'</p>'
   +(f?(f.confirmed?'<p><b>屋主已於 '+esc(f.confirmedAt)+' 確認定案，Step 1 完成。</b></p>':'<p>已於 '+esc(f.at)+' 送出，等待屋主在報告頁確認。</p>'):"")
   +'<div class="st-acts"><button class="st-btn go" id="stSendFinal" '+(pk&&c?"":"disabled")+'>'+(f?"重新送出定案":"送出定案，請屋主確認")+'</button></div></div>';
  var b=sq("#stSendFinal");b.addEventListener("click",function(){DB.final={plan:pk,concept:c.title,at:now(),confirmed:false};persist();renderFinal();toast("已送到屋主的報告頁，等待確認。");});}
var handoff=function(){return {project:"杰初美學 × AI 大師設計師",stage:"前 50 天：前期作業 → 平面定案與深化設計展開、軟裝方案啟動",
  client:{case:DB.case||null,answers:A,idea:(DB.report&&DB.report.idea)||idea(),report:DB.report||null},
  site:S().site,needs:S().needs,site_reading:S().ai.read||null,brief:S().ai.brief||null,
  plan_rounds:S().plans.map(function(r){return {options:(r.options||[]).map(function(o){return o.name;}),designer_pick:r.pick,client_pick:r.clientPick==null?null:r.clientPick,feedback:r.feedback||"",client_feedback:r.clientFeedback||""};}),
  plan_final:lastChosen(),final:DB.final||null,concept:S().ai.concept||null,soft:(DB.s2&&DB.s2.soft)||null,
  next:["各專業深化設計（機電、空調、燈光、智能、設備）","櫥具與潔具方案選配","深化設計方案匯報：3D 效果圖（未來裝修圖說，使用 concept.render）、材料、軟裝概念"]};};
sq("#stCopy").addEventListener("click",async function(){var t=JSON.stringify(handoff(),null,2);
  try{await navigator.clipboard.writeText(t);sq("#stCopyNote").textContent="已複製";}
  catch(e){var r=document.createRange();r.selectNodeContents(sq("#so-json"));getSelection().removeAllRanges();getSelection().addRange(r);sq("#stCopyNote").textContent="已選取，請按 Ctrl/⌘+C";}});
sq("#stSample").addEventListener("click",function(){DB.studio=JSON.parse(JSON.stringify(DEMO));DB.final=null;DB.s2=null;persist();fill();window.__studio(location.hash.slice(1));});
var armed=false;sq("#stClear").addEventListener("click",function(e){var b=e.currentTarget;
  if(!armed){armed=true;b.textContent="再按一次確認清空";setTimeout(function(){armed=false;b.textContent="清空工作台";},3000);return;}
  DB.studio=blank();DB.final=null;DB.s2=null;persist();fill();window.__studio(location.hash.slice(1));armed=false;b.textContent="清空工作台";});

/* 路由 */
window.__studio=function(h){if(h.split("-")[0]!=="studio")return;var p=h.split("-")[1],id=NODES.some(function(n){return n.id===p;})?p:"client";
  sqa(".st-pane").forEach(function(x){x.classList.toggle("on",x.id==="sp-"+id);});sqa(".st-node").forEach(function(b){b.classList.toggle("on",b.dataset.sn===id);});
  if(id==="client")renderClient();if(id==="handoff"){renderFinal();sq("#so-json").textContent=JSON.stringify(handoff(),null,2);}
  if(id==="plans")renderPlans();status();};

(async function(){try{var s=await window.aiReady;
  if(s){window.__ai=s;try{var l=await s.limits();imgOK=!!(l&&l.images);}catch(e){}}}catch(e){}aiReady();})();
fill();aiReady();
function go(){var h=location.hash.slice(1);window.__studio(h.indexOf("studio")===0?h:"studio-client");}
addEventListener("hashchange",go);
addEventListener("storage",function(e){if(e.key!==STORE)return;load();fill();go();});
addEventListener("focus",function(){load();fill();go();});
go();
})();
