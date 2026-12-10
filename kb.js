/* 杰初 AI 設計師：三端共用的資料存取與邱大師內建題目。
   屋主前台、業務後台、設計師工作台都讀寫同一份資料（目前存在這台瀏覽器）。 */
(function(){
"use strict";
var STORE="jc-ai-v2";
window.STORE=STORE;
/* 會員註冊後才開始收集：屋主前台（FRONT_DRAFT）在註冊前只把對話暫存在這個分頁（sessionStorage），
   後台與設計師工作台看不到；註冊時才把暫存資料併入共用資料庫。 */
var DRAFT=STORE+"-draft";
/* 寫入共用資料：瀏覽器儲存空間（約 5MB）滿了時不再默默失敗，畫面上方顯示提示，可一鍵清掉上傳的大圖片後重存 */
var BIG=40000;
function slim(d){var n=0,cut=function(o,k){if(o&&typeof o[k]==="string"&&o[k].length>BIG&&o[k].indexOf("data:")===0){o[k]="";n++;}};
  (d.designers||[]).forEach(function(x){(x.works||[]).forEach(function(w){cut(w,"img3d");cut(w,"real");});});
  [].concat(d.dcases||[],d.review?[d.review]:[]).forEach(function(c){(c.rendImg||[]).forEach(function(_,i){cut(c.rendImg,i);});});
  var F=d.front||{};cut(F,"photo");(F.photos||[]).forEach(function(_,i){cut(F.photos,i);});
  return n;}
function warnFull(str){if(typeof document==="undefined")return;var id="jcFull",b=document.getElementById(id);if(!b){b=document.createElement("div");b.id=id;
  b.style.cssText="position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;max-width:560px;width:calc(100% - 24px);background:#FBEAE6;color:#6D2419;border:1px solid #E3A99B;border-radius:12px;padding:12px 14px;font:14px/1.6 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.15)";
  (document.body||document.documentElement).appendChild(b);}
  b.innerHTML='<b>這次的資料沒有存到：瀏覽器的儲存空間滿了</b><br>原型把資料和上傳的圖片都存在這台瀏覽器（約 5MB）。可以清掉之前上傳的大圖片（作品集、修改後的渲染圖、屋主照片），再重存一次。<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="jcSlim" style="padding:6px 12px;border-radius:8px;border:0;background:#6D2419;color:#fff;cursor:pointer">清掉大圖片並重存</button><button type="button" id="jcFullX" style="padding:6px 12px;border-radius:8px;border:1px solid #6D2419;background:none;color:#6D2419;cursor:pointer">關閉</button></div>';
  document.getElementById("jcFullX").onclick=function(){b.remove();};
  document.getElementById("jcSlim").onclick=function(){var d;try{d=JSON.parse(str);}catch(e){d=shared();}var n=slim(d);var cur=shared();slim(cur);
    try{localStorage.setItem(STORE,JSON.stringify(cur));}catch(e){}
    try{localStorage.setItem(STORE,JSON.stringify(d));b.innerHTML="<b>已清掉 "+n+" 張大圖片並重存成功。</b>請重新整理頁面。";}catch(e){b.innerHTML="<b>清掉 "+n+" 張大圖片後還是存不下。</b>請到瀏覽器清除這個網站的資料，或換一個瀏覽器測試。";}};}
window.dbSave=function(str){try{localStorage.setItem(STORE,str);return true;}catch(e){warnFull(str);return false;}};
var shared=function(){try{return JSON.parse(localStorage.getItem(STORE))||{};}catch(e){return {};}};
window.dbShared=shared;
window.isMember=function(){var m=shared().member;return !!(m&&!m.out);};
window.dbLogout=function(){var d=shared();if(d.member){d.member.out=true;try{localStorage.setItem(STORE,JSON.stringify(d));}catch(e){}}};
/* 以 LINE／Google 登入：provider 為 "line" 或 "google"，prof.uid 為該服務的使用者 ID。
   尚未綁定任何服務的舊會員（手機註冊）第一次登入時自動綁定。 */
window.dbLogin=function(provider,prof){var d=shared(),m=d.member;if(!m||!prof||!prof.uid)return false;var L=m.links||{};
  if(L[provider]){if(L[provider].uid!==prof.uid)return false;}
  else if(!Object.keys(L).length){L[provider]={uid:prof.uid,name:prof.name||m.name,email:prof.email||"",at:Date.now()};m.links=L;if(!m.email&&prof.email)m.email=prof.email;}
  else return false;
  delete m.out;m.lastLogin=Date.now();m.lastVia=provider;try{localStorage.setItem(STORE,JSON.stringify(d));sessionStorage.removeItem(DRAFT);}catch(e){}return true;};
var draftMode=function(){return !!window.FRONT_DRAFT&&!window.isMember();};
window.dbGet=function(){if(draftMode()){try{return JSON.parse(sessionStorage.getItem(DRAFT))||{};}catch(e){return {};}}return shared();};
window.dbPut=function(d){try{if(draftMode())sessionStorage.setItem(DRAFT,JSON.stringify(d));else window.dbSave(JSON.stringify(d));}catch(e){}};
window.dbSet=function(patch){var d=window.dbGet();Object.keys(patch).forEach(function(k){d[k]=patch[k];});window.dbPut(d);return d;};
/* 新會員註冊：先清掉這台瀏覽器上前一個會員的個人資料（對話、報告、預約、設計與施工紀錄），
   後台共用的資料（題庫、線稿、工班、CRM 等）保留。 */
var MEMBER_KEYS=["front","report","case","studio","final","s2","asked","review"];
window.dbJoin=function(member){var dr={};try{dr=JSON.parse(sessionStorage.getItem(DRAFT))||{};}catch(e){}
  var d=shared();MEMBER_KEYS.forEach(function(k){delete d[k];});Object.keys(dr).forEach(function(k){d[k]=dr[k];});d.member=member;delete d.member.out;
  if(window.dbSave(JSON.stringify(d))){try{sessionStorage.removeItem(DRAFT);}catch(e){}}return d;};

/* 內建題目：前台需求訪談的提問、大師提醒與常見問題（後台已不提供編輯，需修改請直接改這裡） */
window.KB0={
  persona:"你是杰初美學科技「邱大師」的數位學生，熟悉台灣住宅室內設計，說話親切、具體、不浮誇。稱呼使用者一律用「您」，不用「你」。",
  philosophy:"（範例，請由邱大師團隊替換）先問生活，再談風格；先定中心思想，再花錢。收納量看物品清單，不看感覺。看不到的水電與防水最不能省。",
  questions:[
    {key:"成員",q:"您好，我是邱大師的數位學生。我先不問預算，想先認識住在這裡的人：家裡會有誰一起住？",opts:["一個人住","兩人小家庭","有小孩的家庭","三代同住"],multi:false},
    {key:"生活重心",q:"平常回到家，您最常待在哪裡？在那裡做什麼？",opts:["客廳追劇","餐桌吃飯聊天","書房工作","陪小孩玩","廚房做菜"],multi:true},
    {key:"主要困擾",q:"現在住起來，最讓您困擾的是什麼？可以多選，也可以上傳現況照片。",opts:["收納不足","玄關雜亂","採光偏暗","動線卡卡","空間太小"],multi:true},
    {key:"文化藝術",q:"家裡有想好好安排的收藏、藝術品，或有紀念意義的物件嗎？",opts:["畫作或版畫","雕塑擺件","大量藏書","佛堂或祖先牌位","旅行紀念品","沒有特別的"],multi:true},
    {key:"房屋",q:"房子是新成屋、中古屋，還是老屋翻新？",opts:["新成屋","10 年內中古屋","10–30 年中古屋","30 年以上老屋"],multi:false},
    {key:"喜歡的感覺",q:"想像理想的家，走進門的第一個感覺是？",opts:["溫暖放鬆","乾淨俐落","有質感的精緻","自然療癒","有個性"],multi:true},
    {key:"風格偏好",q:"下面哪些風格您看了會心動？選直覺喜歡的就好。",opts:["新極簡","侘寂","日式北歐","現代奢華","新裝飾主義","自然療癒"],multi:true},
    {key:"預算",q:"這次裝修大概的預算範圍？還沒想好也沒關係。",opts:["100 萬以下","101–150 萬","151–200 萬","201–250 萬","250 萬以上","還不確定"],multi:false},
    {key:"時程",q:"希望什麼時候入住？",opts:["3 個月內","半年內","一年內","不急"],multi:false},
    {key:"地點坪數",q:"最後兩題，之後設計師丈量和估價會用到：房子在哪裡？室內大約幾坪、幾房幾廳？可以直接打字，例如「新北板橋，28 坪，3 房 2 廳」。",opts:["20 坪以下","20–30 坪","30–40 坪","40–50 坪","50 坪以上"],multi:false},
    {key:"平面圖",q:"手邊有平面圖或現況照片嗎？按輸入框旁的上傳鈕傳給我，設計師丈量前就能先看。",opts:["已經上傳了","之後再補","沒有平面圖"],multi:false}
  ],
  tips:{
    "三代同住":"三代同住，先想好長輩的動線：玄關能坐著穿鞋，浴室預留扶手和夜燈。",
    "有小孩的家庭":"有小孩，茶几和櫃子避開尖角，插座做高一點或加安全蓋。",
    "一個人住":"一個人住，空間可以更大膽地打開，少做隔間，用家具來分區。",
    "客廳追劇":"先決定電視尺寸，再定沙發位置，觀看距離和螢幕大小要一起想。",
    "餐桌吃飯聊天":"餐桌常是全家的中心，桌子選大一點，燈直接打在桌面上。",
    "書房工作":"在家工作先想好插座和網路的位置，桌子側對窗戶，螢幕比較不會反光。",
    "陪小孩玩":"有小孩的客廳，動線與收納比造型更重要，先把「玩具回家的位置」想好。",
    "廚房做菜":"常做菜，先排好冰箱、水槽、爐台的工作動線，再談櫃子造型。",
    "收納不足":"收納量用「每位家人的物品清單」來估，比憑感覺做滿櫃子更實際。",
    "玄關雜亂":"玄關先規劃落塵區和高櫃，鞋子、雨具、包包都有固定位置。",
    "採光偏暗":"採光偏暗時先別選深色木皮，牆面與地板用淺色把光放大，再用多點間接照明補足。",
    "動線卡卡":"先把主要走道抓出 90 公分以上，家具再往兩側排。",
    "空間太小":"空間小就少做固定櫃，多用可移動的家具，之後生活改變也好調整。",
    "10–30 年中古屋":"屋齡較高時，水電與防水要先預留預算，看不到的地方最不能省。",
    "30 年以上老屋":"老屋先預留水電與防水的預算，看不到的地方最不能省。",
    "有個性":"想要有個性，選一面牆或一件家具當主角就好，其他地方收斂，才不會亂。",
    "畫作或版畫":"有畫作的牆，先留好掛畫軌道和洗牆燈的位置，之後換畫也方便。",
    "雕塑擺件":"雕塑和擺件需要深一點的層板和重點照明，展示櫃先預留燈光管線。",
    "大量藏書":"書很多就先算書的總長度，書牆的層板要選不會變形的厚度。",
    "佛堂或祖先牌位":"佛堂或祖先牌位要先定好位置和方向，再排其他空間，避免之後動格局。",
    "旅行紀念品":"旅行紀念品適合集中在一面展示牆，比分散在各處更好看也好整理。",
    "還不確定":"預算還不確定沒關係，先分成「一定要做」和「之後再補」兩欄，帶去和設計師討論。"
  },
  faq:[
    {q:"裝修預算怎麼抓？",a:"（範例）先分成「一定要做」和「之後再補」兩欄。水電、防水、空調這些基礎工程放第一欄，家具和軟裝可以之後再補。"},
    {q:"新成屋要不要做客變？",a:"（範例）如果確定要改格局，或移動衛浴、廚房的位置，趁客變做最省；只是換風格，就不一定需要。"},
    {q:"設計費怎麼算？",a:"（範例）常見有按坪數計價和按工程總價比例計價兩種。簽約前先問清楚包含哪些圖面、幾次修改，以及有沒有監工。"},
    {q:"系統櫃和木作怎麼選？",a:"（範例）系統櫃價格透明、工期短；木作造型彈性大。常見做法是收納用系統櫃，造型牆和特殊尺寸用木作。"},
    {q:"裝修大概要多久？",a:"（範例）要看工程範圍和屋況，差異很大。預約設計諮詢時，設計師會依您的實際屋況估算。"}
  ]
};
window.getKB=function(){var k=shared().kb;return k&&k.questions&&k.questions.length&&k.questions[0].key?k:window.KB0;};


/* 風格圖庫：依 2026 台灣住宅風格趨勢與邱德光的新裝飾主義整理 */
window.STYLE_LIB=[
  {n:"新裝飾主義",en:"Neo Art Deco",star:true,d:"木飾面、皮革、石材、不鏽鋼、藝術塗料、藝術玻璃",t:"邱德光的招牌風格：把裝飾元素融進當代設計，華麗又帶東方韻味。適合想讓家有藝術感與故事的人。",sw:["#2f3d37","#cbb89c","#b8955a","#6d5848","#f3e6c8"],img:"green_real",fx:"contrast(1.06) saturate(1.05)"},
  {n:"現代奢華",en:"Modern Luxe",d:"灰色基調、鍍鈦金屬、大理石、原色木皮",t:"用藝術吊燈和間接光做出層次，精緻但不浮誇。適合重視質感、常招待客人的家。",sw:["#ece7e1","#8f9396","#b9b2a6","#6d5848","#3f4448"],img:"dining_real",fx:"contrast(1.05)"},
  {n:"新極簡",en:"New Minimal",d:"暖灰白、俐落線條、自然材質",t:"從冷灰的現代簡約走向更溫暖的極簡，加入木質與柔和中性色。好整理，適合不想要太多裝飾的人。",sw:["#ffffff","#e7e2da","#c9b79c","#8e8a84","#2f2e2c"],img:"living_3d",fx:"saturate(.8) brightness(1.06)",tint:1},
  {n:"日式北歐",en:"Japandi",d:"米色大地色、淺木、大量留白",t:"北歐的簡潔實用加上日式的天然材質。特別適合小坪數和開放式格局。",sw:["#f4efe7","#e6dccb","#d2b48c","#a89a86","#6f6659"],img:"bed_3d",fx:"brightness(1.1) saturate(.85) sepia(.18)",tint:1},
  {n:"侘寂",en:"Wabi-Sabi",d:"灰泥牆、原木、石材、手作陶",t:"低飽和的灰與泥土色，保留自然老化的痕跡。用減法少做隔間，讓空間安靜下來。",sw:["#dcd6cc","#b8895a","#a89a8a","#6b6258","#3d3a37"],img:"bed_real",fx:"sepia(.32) saturate(.7) brightness(.97)",tint:1},
  {n:"自然療癒",en:"Biophilic",d:"溫潤木質、亞麻、藤編、植栽",t:"把度假感帶回家。適合喜歡在家放鬆、會養植物的人。",sw:["#e5e1d2","#b48a5e","#e6dccb","#c79a6b","#6f7f5a"],img:"living_real",fx:"sepia(.22) saturate(1.08) brightness(1.04)",tint:1}
];
window.CASES=[["living","客廳"],["green","電視主牆"],["dining","餐廚"],["bed","主臥"]];

/* 風格對照：前台風格 → 名稱；前台風格 → 「未來裝修圖說」的風格選項 */
window.STYLE_KEY={"新極簡":"modern","侘寂":"japandi","日式北歐":"nordic","現代奢華":"hotel","新裝飾主義":"deco","自然療癒":"natural"};
window.STYLE_NAME={modern:"新極簡",japandi:"侘寂",nordic:"日式北歐",hotel:"現代奢華",deco:"新裝飾主義",natural:"自然療癒"};
window.RENDER_STYLE={modern:"極簡風",japandi:"侘寂美學",nordic:"日系無印風",hotel:"時尚質感",deco:"自訂風格",natural:"輕奢自然風"};

/* 全室分區草圖（外框寬 100、高 70，下方為採光面），前台與設計師工作台共用 */
window.zoneSVG=function(o){
  var z=(o&&o.zones)||[];if(!z.length)return "";
  var e=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
  var col=function(n){if(/衛|浴|廁|儲|工作陽台|玄關|機/.test(n))return "#E4DED4";if(/臥|孝親|長輩|兒童|更衣/.test(n))return "#DCE3D8";return "#F4E3D9";};
  var nb=function(v,d,lo,hi){v=Number(v);if(!isFinite(v))v=d;return Math.max(lo,Math.min(hi,v));};
  return '<svg viewBox="-2 -2 104 80" role="img" aria-label="'+e(o.name)+' 分區草圖" style="width:100%;height:auto;display:block;background:#FBFAF7;border-radius:10px">'
   +z.map(function(r){var x=nb(r.x,0,0,95),y=nb(r.y,0,0,65),w=nb(r.w,10,3,100-x),h=nb(r.h,10,3,70-y),n=String(r.name||"");
     var fs=Math.max(2,Math.min(3.6,w/Math.max(n.length,1)*0.9,h*0.45));
     return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+col(n)+'" stroke="#8C857A" stroke-width=".35"/>'
      +'<text x="'+(x+w/2)+'" y="'+(y+h/2)+'" font-size="'+fs.toFixed(1)+'" text-anchor="middle" dominant-baseline="central" fill="#1F1D1A" font-family="Noto Sans TC,sans-serif">'+e(n)+'</text>';}).join("")
   +'<rect x="0" y="0" width="100" height="70" fill="none" stroke="#1F1D1A" stroke-width="1"/>'
   +'<line x1="8" y1="72.5" x2="92" y2="72.5" stroke="#a8823f" stroke-width=".8" stroke-dasharray="2 1.5"/>'
   +'<text x="50" y="76.5" font-size="2.6" text-anchor="middle" fill="#8a6a30" font-family="Noto Sans TC,sans-serif">採光面</text></svg>';};

/* 連到 claude.ai 的 AI（在 claude.ai 打開時可用） */
window.aiReady=(async function(){try{return window.claude&&window.claude.use?await window.claude.use("sample"):null;}catch(e){return null;}})();
})();
