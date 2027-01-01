
/* ===== profile ===== */
renderers.profile = el => {
  const initial = (S.user.name || "ب").trim().charAt(0);
  el.innerHTML = `
    <div class="profile-hero rise">
      <div class="avatar">${esc(initial)}</div>
      <h1>${esc(S.user.name)}</h1>
      <p>${S.user.phone ? "+20 " + esc(S.user.phone) : "الأقصر، مصر"}</p>
      <img class="cust" src="assets/proto-28fff5c2.png" alt="" loading="lazy">
    </div>
    <div class="wallet-row">
      <button class="wallet-card" onclick="go('wallet')" aria-label="شحن المحفظة"><span class="latin">المحفظة</span><b class="num" id="walletNum">0</b><span>في المحفظة · اشحن</span></button>
      <div class="wallet-card"><span class="latin">النقاط</span><b class="num" id="pointsNum">0</b><span>نقطة بنانا</span></div>
      <div class="wallet-card"><span class="latin">الطلبات</span><b class="num" id="ordersNum">0</b><span>طلبات</span></div>
    </div>
    ${loyaltyHtml()}
    <div class="menu-list">
      <button class="menu-item" id="mOrders"><span class="ic">${I.box}</span><span class="lbl">${t("orders")}</span><span class="val num">${S.orders.length}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mAddr"><span class="ic">${I.pin}</span><span class="lbl">عناويني في الأقصر</span><span class="val num">${S.addresses.length}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mEdit"><span class="ic">${I.edit}</span><span class="lbl">تعديل بياناتي</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mNotif"><span class="ic">${I.bell}</span><span class="lbl">الإشعارات والعروض</span><span class="val">${S.notifUnread ? S.notifUnread + " جديد" : (advActive("BANANA20") ? "BANANA20" : (advActive("LUXOR15") ? "LUXOR15" : ""))}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('rx')"><span class="ic">${I.rx}</span><span class="lbl">روشتة طبية</span><span class="val">${S.rx&&S.rx.status==="quoted"?"التسعيرة جاهزة":S.rx&&S.rx.status==="pricing"?"بيتسعّر":""}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('assistant')"><span class="ic">${I.mic}</span><span class="lbl">طلب صوتي</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('wallet')"><span class="ic">${I.wallet}</span><span class="lbl">شحن المحفظة</span><span class="val num">${money(S.wallet)} جنيه</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('invite')"><span class="ic">${I.gift}</span><span class="lbl">ادعُ صديقك</span><span class="val">قريبًا</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mOffers"><span class="ic">${I.tag}</span><span class="lbl">${t("offers")}</span><span class="chev">${I.chevR}</span></button>
    </div>
    <div class="menu-list">
      <div class="menu-item"><span class="ic">${I.moon}</span><span class="lbl">الوضع الليلي</span>
        <button class="switch ${S.dark?"on":""}" id="darkSwitch" aria-label="الوضع الليلي"></button></div>
      <button class="menu-item" id="mLang"><span class="ic">${I.globe}</span><span class="lbl">اللغة / Language</span>
        <span class="val">${S.lang==="ar" ? "العربية" : "English"}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('support')"><span class="ic">${I.chat}</span><span class="lbl">مركز الدعم</span><span class="val num">${S.tickets.filter(x=>x.status==="مفتوحة").length} مفتوحة</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mFaq"><span class="ic">${I.help}</span><span class="lbl">الأسئلة الشائعة</span><span class="chev">${I.chevR}</span></button>
    </div>
    <div class="menu-list">
      <button class="menu-item danger" id="mLogout"><span class="ic">${I.out}</span><span class="lbl">تسجيل الخروج</span></button>
    </div>
    <div style="text-align:center;padding:24px 0 6px">
      <img src="${logoSrc()}" alt="بنانا" style="width:130px;opacity:.9">
      <div class="latin" style="color:var(--muted);margin-top:8px">BANANA · ${DATA.total_stores} stores</div>
    </div>`;
  countUp(el.querySelector("#walletNum"), S.wallet);
  countUp(el.querySelector("#pointsNum"), S.points);
  countUp(el.querySelector("#ordersNum"), S.orders.length);
  el.querySelector("#mOrders").onclick = () => go("orders");
  el.querySelector("#mOffers").onclick = () => go("offers");
  el.querySelector("#mAddr").onclick = () => {
    const sh = openSheet(`<h2>عناويني في الأقصر</h2>
      ${S.addresses.length ? S.addresses.map(a => `
        <div class="addr-card ${S.selAddr===a.id?"sel":""}" style="margin-inline:0;width:100%" data-pickaddr="${esc(a.id)}" role="button" tabindex="0">
          <span class="ic">${I.pin}</span>
          <span style="flex:1;min-width:0"><h4>${esc(a.label)} · ${esc(a.area)}</h4><p>${esc(a.detail)}</p></span>
          <span class="radio-dot"></span>
        </div>`).join("")
      : `<div class="empty" style="padding:26px 10px"><img src="assets/inline-2.png" alt="">
          <h3>لسه مفيش عناوين</h3><p>ضيف عنوانك عشان الطلب يوصلك أسرع.</p></div>`}
      <div class="acts"><button class="btn-main" id="addrAdd">+ عنوان جديد</button></div>`);
    sh.querySelectorAll("[data-pickaddr]").forEach(c => c.onclick = () => {
      if (window.bnPickAddress) window.bnPickAddress(c.dataset.pickaddr);
      closeSheet(); toast("العنوان الافتراضي اتغيّر");
    });
    sh.querySelector("#addrAdd").onclick = () => addressFormSheet(() => go("profile",{replace:true}));
  };
  el.querySelector("#mEdit").onclick = () => {
    const sh = openSheet(`<h2>تعديل بياناتي</h2>
      <div class="field"><label>الاسم</label><input id="edName" value="${esc(S.user.name)}"></div>
      <div class="field"><label>رقم الموبايل</label>
        <div class="phone-field"><span class="cc">+20</span><input id="edPhone" inputmode="numeric" maxlength="11" value="${esc(S.user.phone)}" placeholder="01xxxxxxxxx"></div></div>
      <div class="acts"><button class="btn-main" id="edSave">حفظ التعديلات</button></div>`);
    sh.querySelector("#edSave").onclick = () => {
      const name = sh.querySelector("#edName").value.trim();
      const ph = sh.querySelector("#edPhone").value.replace(/\D/g,"");
      if (name) S.user.name = name;
      if (ph) S.user.phone = ph;
      closeSheet(); toast("بياناتك اتحدّثت"); go("profile",{replace:true});
    };
  };
  el.querySelector("#mNotif").onclick = () => notifSheet(() => go("profile",{replace:true}));
  el.querySelector("#darkSwitch").onclick = e => {
    S.dark = !S.dark;
    phone.classList.toggle("dark", S.dark);
    document.body.classList.toggle("dark", S.dark);
    e.currentTarget.classList.toggle("on", S.dark);
    setTimeout(() => go("profile",{replace:true}), 180);
  };
  el.querySelector("#mLang").onclick = () => {
    S.lang = S.lang === "ar" ? "en" : "ar";
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
    toast(S.lang === "ar" ? "اللغة: العربية" : "Language: English");
    go("profile",{replace:true});
  };
  el.querySelector("#mFaq").onclick = () => {
    const faqs = [
      ["بنانا بيغطي مناطق إيه؟","الأقصر والبر الغربي والقرنة، بـ" + DATA.total_stores + " متجر: مطاعم وسوبر ماركت وهايبر ماركت وكافيهات وصيدليات."],
      ["رسوم التوصيل كام؟","حسب المتجر والمنطقة، من 20 لـ 35 جنيه، وبتبقى مجانية لو طلبك عدّى 200 جنيه" + (advActive("BANANA20") ? " أو استخدمت كود BANANA20" : "") + "."],
      ["أقدر أطلب من أكتر من متجر؟","أيوه — تقدر تطلب من مكانين في نفس المشوار، ونفس الكابتن هيجيب من الاتنين، وبتاخد خصم 10% على مجموع رسوم التوصيل. أكتر من مكانين مش متاح في المشوار الواحد."],
      ["إزاي أستخدم كود الخصم؟", advAnyActive() ? "في السلة هتلاقي خانة «كود الخصم» — العروض الشغالة دلوقتي: " + advSummary() + "." : "في السلة هتلاقي خانة «كود الخصم» — مفيش عروض شغالة دلوقتي، والعروض الجديدة بتظهر في صفحة العروض."],
      ["طرق الدفع المتاحة؟","كاش عند الاستلام" + (window.__bnPaymob ? " أو كارت بنكي" : " — الدفع بالكارت والمحفظة لسه قيد التفعيل") + ". ونقاطك بتزيد مع كل طلب."]
    ];
    const sh = openSheet(`<h2>الأسئلة الشائعة</h2>
      ${faqs.map(([q,a]) => `<div class="faq-item"><button class="faq-q"><span style="flex:1">${q}</span>${I.chevD}</button>
        <div class="faq-a"><div>${a}</div></div></div>`).join("")}`);
    sh.querySelectorAll(".faq-item").forEach(item => {
      item.querySelector(".faq-q").onclick = () => {
        const open = item.classList.contains("open");
        sh.querySelectorAll(".faq-item").forEach(x => { x.classList.remove("open"); x.querySelector(".faq-a").style.maxHeight = "0"; });
        if (!open){
          item.classList.add("open");
          const a = item.querySelector(".faq-a");
          a.style.maxHeight = a.scrollHeight + "px";
        }
      };
    });
  };
  el.querySelector("#mLogout").onclick = () => {
    const sh = openSheet(`<h2>تسجيل الخروج؟</h2><p class="sub">هترجع لشاشة البداية، وبياناتك وطلباتك وعناوينك هتتمسح من الجهاز ده. سلتك هتفضل زي ما هي.</p>
      <div class="acts"><button class="btn-main" id="loYes">أيوه، سجّل خروج</button>
      <button class="btn-ghost" id="loNo">لا، خلّيني</button></div>`);
    sh.querySelector("#loYes").onclick = () => { closeSheet();S.user={name:"ضيف بنانا",phone:""}; S.addresses=[]; S.selAddr=null; S.orders=[]; S.lastOrder=null;S.favs=new Set(); S.saved=[]; S.wallet=0; S.points=0; S.giftCards=[]; S.giftApplied=null;S.family=null; S.scheduled=[]; S.tickets=[]; S.notifUnread=0;S.plus={active:false,paused:false,plan:null,renewAt:null,pausedAt:null,saved:0,orders:0};try{["banana_customer_orders_v1","banana_active_order_v1","bn_new_demo_v1","banana_rx_v1"].forEach(k=>localStorage.removeItem(k));}catch(e){}S.history = []; go("splash"); };
    sh.querySelector("#loNo").onclick = closeSheet;
  };
};


/* ===== v2 helpers: product photos, store info, skeleton, notifications, chat, loyalty ===== */
function prodImg(p, s){
  if (p && p.img) return bnPath(p.img) || BN_IMG_PLACEHOLDER;
  if (!p) return BN_IMG_PLACEHOLDER;
  const n = (p.name || "") + " " + (p.section || "");
  const has = (...ws) => ws.some(w => n.includes(w));
  let key = null;
  if (has("بيتزا","مارجريتا")) key = "pizza";
  else if (has("برجر")) key = "burger";
  else if (has("بطاطس مقلية")) key = "fries";
  else if (has("كشري","ملوخية","محشي","بامية","حمام")) key = "egyptian";
  else if (has("بلطي","دنيس","بوري","فسيخ","رنجة","ملوحة","سمك")) key = "fish";
  else if (has("شاورما","منسف","مجبوس","مقلوبة","كبة")) key = "shawarma";
  else if (has("ستيك","كوردن","فيليه")) key = "steak";
  else if (has("رول","سوشي")) key = "sushi";
  else if (has("نودلز","أرز مقلي","سمبوسة")) key = "noodles";
  else if (has("شوربة")) key = "soup";
  else if (has("كرواسون","فطيرة")) key = "pastry";
  else if (has("إسبريسو","أمريكانو","كابتشينو")) key = "coffee";
  else if (has("آيس","فرابيه")) key = "iced";
  else if (has("ميلك شيك")) key = "shake";
  else if (has("جبنة")) key = "cheese";
  else if (has("لبن")) key = "milk";
  else if (has("بيبسي")) key = "soda";
  else if (has("شاي")) key = "tea";
  else if (has("مولتو","تودو","باي بالشوكولاتة","كيك")) key = "snack";
  else if (has("بنادول","كونجيستال","بروفين")) key = "pharmacy";
  else if (has("فيتامين","أوميجا","سنترم")) key = "vitamins";
  else if (has("واقي شمس","غسول")) key = "skincare";
  else if (has("سلطة","طحينة","بابا غنوج","مخلل","بروسكيتا","أصابع موتزاريلا")) key = "salad";
  else if (has("كباب","كفتة","طرب","ريش")) key = "grill";
  else if (has("فراخ","فرخة","شيش طاووق")) key = "chicken";
  else if (has("أرز مصري")) key = "rice";
  else if (s && s.category === "كافيه") key = "coffee";
  else if (s && s.category === "صيدلية") key = "pharmacy";
  else if (s && (s.category === "سوبر ماركت" || s.category === "هايبر ماركت")) key = "rice";
  else key = "grill";
  return BN_IMG_PLACEHOLDER; /* designed cover fallback — no broken images */
}
const storeMin = s => (s && s.min != null) ? s.min : 0; /* no server minimum = no invented minimum */
const storeHours = s => s.is_open ? "مفتوح دلوقتي" : (s.opensAt ? "مغلق — بيفتح " + s.opensAt : "مغلق دلوقتي");
function storeInfoSheet(s){
  openSheet(`<div style="display:flex;gap:14px;align-items:center">${storeLogo(s)}
    <div style="flex:1;min-width:0"><h2>${esc(s.name)}</h2><p class="sub" style="margin-top:3px">${esc(s.cuisine)} · ${esc(s.area)}، الأقصر</p></div></div>
    <div class="steps" style="margin:18px 0 0">
      <div class="step done"><span class="ic">${I.pin}</span><div><h4>العنوان</h4><p>${esc(s.address||s.area)}${s.address?" — "+esc(s.area):""}</p></div></div>
      <div class="step done"><span class="ic">${I.clock}</span><div><h4>حالة المتجر</h4><p>${esc(storeHours(s))}${s.eta?" · التوصيل "+esc(s.eta):""}</p></div></div>
      <div class="step done"><span class="ic">${I.basket}</span><div><h4>الحد الأدنى للطلب</h4><p>${storeMin(s)>0?`<span class="num">${storeMin(s)}</span> ${t("egp")} — ولو طلبك أقل هننبّهك في السلة`:"مفيش حد أدنى معلن من المتجر"}</p></div></div>
      <div class="step done"><span class="ic">${I.bike}</span><div><h4>رسوم التوصيل</h4><p><span class="num">${feeOf(s)}</span> ${t("egp")}، ومجانية فوق <span class="num">200</span> ${t("egp")}${advActive("BANANA20") ? " أو بكود BANANA20" : ""}</p></div></div>
      ${s.phone?`<div class="step done"><span class="ic">${I.phone}</span><div><h4>رقم المتجر</h4><p><a href="tel:${esc(String(s.phone).replace(/[^0-9+]/g,""))}" dir="ltr" class="num" style="color:var(--orange);font-weight:900">${esc(s.phone)}</a></p></div></div>`:""}
      <div class="step done"><span class="ic">${I.star}</span><div><h4>تقييم العملاء</h4><p>${effRating(s)>0?`<span class="num">${s.rating}</span> من 5 في بنانا · ${s.reviews} تقييم`:"لسه مفيش تقييمات للمتجر ده"}</p></div></div>
    </div>
    <div class="acts"><button class="btn-main" id="infoClose">تمام، كمّل تصفّح</button></div>`)
    .querySelector("#infoClose").onclick = closeSheet;
}
function skeletonThen(cb){ cb(); }
function greetingHtml(){
  const h = new Date().getHours();
  const g = S.lang === "ar" ? (h < 12 ? "صباح الخير" : "مساء الخير") : (h < 12 ? "Good morning" : "Good evening");
  const name = S.user.name && S.user.name !== "ضيف بنانا" ? "، " + esc(S.user.name.split(" ")[0]) : "";
  const sub = S.lang === "ar" ? "طلبات الأقصر كلها توصلك لباب البيت" : "All of Luxor, delivered to your door";
  const charImg = h < 12 ? "assets/proto-2f1667d0.png" : "assets/proto-28fff5c2.png";
  return `<div class="greet rise"><div><h2>${g}${name}</h2><p>${sub}</p></div><img src="${charImg}" alt=""></div>`;
}

async function reorderOrder(o){
  if(!o||!o.items||!o.items.length){toast("أصناف الطلب ده مش متاحة لإعادة الطلب");return false;}
  const storeIds=[...new Set(o.items.map(it=>it.storeId||o.storeId).filter(Boolean))].slice(0,2);
  if(cartCount()>0&&cartSlots().some(sl=>!storeIds.map(String).includes(String(sl.storeId)))){
    toast("سلتك فيها طلب من متجر تاني — فضّيها الأول");go("cart");return false;
  }
  for(const sid of storeIds){
    const rs=storeById(sid);
    if(rs&&rs.id&&!rs.is_open){toast(rs.name+" مقفول دلوقتي، جرّب لما يفتح");return false;}
  }
  let added=0;
  for(const sid of storeIds){
    const rs=storeById(sid);
    if(!rs||!rs.id) continue;
    if(!rs._menuLoaded&&typeof bnLoadMenu==="function") await bnLoadMenu(rs);
    o.items.filter(it=>String(it.storeId||o.storeId)===String(sid)).forEach(it=>{
      let idx=-1;
      if(it.id!=null) idx=rs.products.findIndex(pp=>String(pp.id)===String(it.id));
      if(idx<0&&it.name) idx=rs.products.findIndex(pp=>pp.name===it.name);
      if(idx<0&&it.i!=null&&rs.products[it.i]&&(!it.name||rs.products[it.i].name===it.name)) idx=it.i;
      if(idx<0) return;
      if(addToCart(sid,idx,it.q||1)){
        added++;
        if(it.note) S.itemNotes[sid+":"+idx]=it.note;
      }
    });
  }
  if(!added){toast("أصناف الطلب ده مش متاحة لإعادة الطلب");return false;}
  if(typeof persistCart==="function") persistCart();
  refreshBadge(true);updateSticky();
  toast(storeIds.length>1?"رجّعنا طلبك المزدوج للسلة من المكانين":"رجّعنا طلبك للسلة من "+(storeById(o.storeId)||{}).name);
  go("cart");return true;
}
function reorderHtml(){
  const o = S.orders.find(x => x.status === "done") || S.orders[0];
  if (!o) return "";
  const s = storeById(o.storeId);
  if (!s) return "";
  const label = S.lang === "ar" ? "اطلب تاني" : "Order again";
  return `<div class="reorder-strip rise" style="animation-delay:.08s">${storeLogo(s)}
    <div class="info"><h3>${label} من ${esc(s.name)}</h3>
    <p>${o.items.map(({i,q,name,price}) => esc(((s.products[i]||{}).name||name||"صنف")) + (q>1 ? " ×"+q : "")).join(" · ")}</p></div>
    <button id="reorderHome">${label}</button></div>`;
}
function bindHomeExtras(el){
  const rb = el.querySelector("#reorderHome");
  if (rb) rb.onclick = () => {
    const o = S.orders.find(x => x.status === "done") || S.orders[0];
    if (o) reorderOrder(o);
  };
  /* pull to refresh */
  const ptr = document.createElement("div");
  ptr.className = "ptr"; ptr.innerHTML = `<img src="assets/proto-631eff9f.png" alt="">`;
  el.prepend(ptr);
  let startY = null, pulling = false;
  el.addEventListener("touchstart", e => { if (el.scrollTop <= 0) startY = e.touches[0].clientY; }, {passive:true});
  el.addEventListener("touchmove", e => {
    if (startY === null) return;
    const dy = e.touches[0].clientY - startY;
    if (dy > 8 && el.scrollTop <= 0){
      pulling = true;
      ptr.style.height = Math.min(84, dy * 0.55) + "px";
      ptr.querySelector("img").style.transform = `rotate(${dy * 2.2}deg)`;
    }
  }, {passive:true});
  el.addEventListener("touchcancel", () => { ptr.style.height = "0"; startY = null; pulling = false; });
  el.addEventListener("touchend", () => {
    if (pulling && ptr.offsetHeight > 58){
      ptr.classList.add("spin"); ptr.style.height = "72px";
      setTimeout(() => { go("home",{replace:true}); toast("اتحدّثت متاجر الأقصر"); }, 650);
    } else { ptr.style.height = "0"; }
    startY = null; pulling = false;
  });
}
function notifSheet(onRead){
  const items = [
    ...(advActive("BANANA20") ? [[I.gift,"توصيل مجاني النهارده","استخدم كود BANANA20 في السلة والتوصيل علينا من أي متجر في الأقصر.","عرض حالي","BANANA20"]] : []),
    ...(advActive("LUXOR15") ? [[I.tag,"خصم " + money(advValue("LUXOR15",15)) + " جنيه","كود LUXOR15 شغال على كل الطلبات" + (advActive("BANANA20") ? "، وبيتجمع مع التوصيل المجاني" : "") + ".","عرض حالي","LUXOR15"]] : []),
    [I.store,(DATA.total_stores||STORES.length)+" متجر في الأقصر","مطاعم وسوبر ماركت وكافيهات وصيدليات — من الأقصر للبر الغربي والقرنة.","عرض حالي",null],
    [I.star,"نقاط بنانا","كل 10 جنيه في طلبك = نقطة بنانا.","عرض حالي",null]
  ];
  const sh = openSheet(`<h2>عروض بنانا</h2>
    ${items.map(([ic,h,p,when,code]) => `<div class="notif"><span class="ic">${ic}</span>
      <div style="flex:1;min-width:0"><h4>${h}</h4><p>${p}</p>
      <p style="font-size:11.5px;margin-top:4px">${when}</p>
      ${code ? `<button class="quick-chip" style="margin-top:8px" data-notifcopy="${code}">انسخ ${code}</button>` : ""}</div></div>`).join("")}
    <div class="acts"><button class="btn-ghost" id="notifRead">علّم الكل كمقروء</button></div>`);
  sh.querySelectorAll("[data-notifcopy]").forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.notifcopy); } catch(e){}
    toast("الكود " + b.dataset.notifcopy + " جاهز — الصقه في السلة");
  });
  sh.querySelector("#notifRead").onclick = () => {
    S.notifUnread = 0; closeSheet(); toast("مفيش إشعارات جديدة");
    if (onRead) onRead();
  };
}
function chatSheet(){
  const sh = openSheet(`<h2>الدعم والكابتن</h2><p class="sub">المحادثة المباشرة لسه قيد التفعيل على السيرفر</p>
    <div class="chat-msgs" id="chatMsgs">
      <div class="chat-msg cap">لسه ما فيش محادثة مباشرة مع الكابتن. اكتب ملاحظتك وهتتحفظ على جهازك، ولو طلبك متأخر كلّم المتجر من صفحة المتجر.</div>
    </div>
    <div class="chat-input"><input id="chatIn" placeholder="اكتب ملاحظتك…"><button id="chatSend">احفظ</button></div>`);
  const msgs = sh.querySelector("#chatMsgs");
  function send(text){
    if (!text.trim()) return;
    msgs.insertAdjacentHTML("beforeend", `<div class="chat-msg me">${esc(text)}</div>`);
    msgs.scrollTop = msgs.scrollHeight;
    toast("اتحفظت ملاحظتك على جهازك — المحادثة المباشرة قيد التفعيل");
  }
  const inp = sh.querySelector("#chatIn");
  sh.querySelector("#chatSend").onclick = () => { send(inp.value); inp.value = ""; };
  inp.onkeydown = e => { if (e.key === "Enter"){ send(inp.value); inp.value = ""; } };
}
async function shareTracking(o, s){
  const text = `طلب بنانا ${esc(o.no)} من ${s.name} في الطريق — تابع وصوله معايا.`;
  if (navigator.share){
    try { await navigator.share({title:"بنانا", text}); return; } catch(e){}
  }
  try { await navigator.clipboard.writeText(text); toast("اتنسخ نص تتبع الطلب — ابعته لأي حد"); }
  catch(e){ toast(text); }
}
function loyaltyHtml(){
  const tiers = [[0,"برونزي"],[300,"فضي"],[800,"ذهبي"]];
  let cur = tiers[0], next = null;
  tiers.forEach((tr,i) => { if (S.points >= tr[0]){ cur = tr; next = tiers[i+1] || null; } });
  const pct = next ? Math.min(1,(S.points - cur[0]) / (next[0] - cur[0])) : 1;
  const C = 2 * Math.PI * 40;
  return `<div class="loyalty rise">
    <div class="ring-wrap">
      <svg viewBox="0 0 92 92"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFC400"/><stop offset="1" stop-color="#FF7A00"/></linearGradient></defs>
        <circle class="ring-bg" cx="46" cy="46" r="40"/>
        <circle class="ring-fg" cx="46" cy="46" r="40" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/></svg>
      <div class="ring-num"><div><b class="num">${S.points}</b><span>نقطة</span></div></div>
    </div>
    <div style="flex:1;min-width:0"><span class="tier-badge">مستوى ${cur[1]}</span>
      <h3>نقاط بنانا</h3>
      <p>${next ? `فاضل <b class="num">${next[0]-S.points}</b> نقطة وتوصل لمستوى ${next[1]}. كل 10 جنيه في طلبك = نقطة.`
                : "وصلت لأعلى مستوى — استمتع بمزايا الذهبي في كل طلب."}</p></div>
  </div>`;
}
/* saved entries carry a snapshot (id/name/price/img) so they survive reload
   and menu reordering; adding resolves the live menu index by id/name */
async function addSavedToCart(sv, btn){
  const st = STORES.find(x => String(x.id) === String(sv.storeId));
  if (!st){ toast("المتجر ده مش متاح دلوقتي"); return false; }
  if (!st._menuLoaded) await bnLoadMenu(st);
  let idx = sv.id != null ? st.products.findIndex(p => String(p.id) === String(sv.id)) : -1;
  if (idx < 0 && sv.name) idx = st.products.findIndex(p => p.name === sv.name);
  if (idx < 0 && st.products[sv.idx]) idx = sv.idx;
  if (idx < 0){ toast("الصنف المحفوظ مش موجود في منيو " + st.name + " دلوقتي"); return false; }
  return addToCart(st.id, idx, sv.q || 1, btn);
}
function savedHtml(){
  if (!S.saved.length) return "";
  return `<div class="saved-card"><h3>محفوظ لبعدين</h3>
    ${S.saved.map((sv,i) => { const st = STORES.find(x => String(x.id) === String(sv.storeId));
      const p = st && st.products[sv.idx];
      const name = (p && p.name) || sv.name || "صنف محفوظ";
      const price = p ? p.price : (sv.price || 0);
      const img = p ? prodImg(p, st) : (sv.img || BN_IMG_PLACEHOLDER);
      return `
      <div class="saved-line">
        <span class="item-thumb" style="width:48px;height:48px;border-radius:15px"><img src="${esc(img)}" alt="" loading="lazy"></span>
        <span class="info"><h4>${esc(name)}</h4><p>${esc((st && st.name) || sv.storeName || "")} · <span class="num">${money(price)} ${t("egp")}</span></p></span>
        <button data-unsave="${i}">ضيف للسلة</button>
      </div>`; }).join("")}</div>`;
}
function scheduleHtml(){
  const scheduled = S.slot !== "في أسرع وقت";
  return `<div class="schedule-card"><span class="ic">${I.clock}</span>
    <div><h4>${scheduled ? "طلبك مجدول: " + esc(S.slot) : "عايز الطلب يوصل في ميعاد معين؟"}</h4>
    <p>${scheduled ? "هنبلّغ المتجر قبل ميعادك بـ45 دقيقة عشان يجهّز على الوقت." : "جدول التوصيل من صفحة إتمام الطلب."}</p></div>
    <button id="schedBtn">${scheduled ? "غيّر" : "جدول"}</button></div>`;
}
function bindCartExtras(el){
  el.querySelectorAll("[data-save]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    const idx = +b.dataset.save;
    const sid = b.dataset.saveStore || S.cart.storeId;
    const st = storeById(sid), p = (st && st.products[idx]) || {};
    const q = cartQtyOf(sid, idx) || 1;
    const dup = S.saved.find(sv => String(sv.storeId) === String(sid) &&
      (p.id != null ? String(sv.id) === String(p.id) : sv.idx === idx));
    if (dup) dup.q = Math.min(20, (dup.q || 1) + q);
    else S.saved.push({storeId:sid, idx, id:p.id, name:p.name || "", price:p.price || 0,
      img:p.img || "", storeName:st.name, q});
    setQty(idx, 0, sid);
    if (window.persistDemo) window.persistDemo();
    toast("اتحفظ لبعدين");
    go("cart",{replace:true});
  });
  el.querySelectorAll("[data-unsave]").forEach(b => b.onclick = async () => {
    const i = +b.dataset.unsave, sv = S.saved[i];
    if (sv && await addSavedToCart(sv, b)){
      S.saved.splice(i, 1);
      if (window.persistDemo) window.persistDemo();
      setTimeout(() => go("cart",{replace:true}), 350);
    }
  });
  const sb = el.querySelector("#schedBtn");
  if (sb) sb.onclick = () => go("checkout");
  /* swipe to delete */
  el.querySelectorAll("[data-swipe]").forEach(line => {
    let x0 = null;
    line.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      x0 = e.clientX; line.classList.add("swiping");
    });
    line.addEventListener("pointermove", e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      const dir = document.documentElement.dir === "rtl" ? 1 : -1;
      const move = dir > 0 ? Math.max(0, Math.min(120, dx)) : Math.min(0, Math.max(-120, dx));
      line.style.transform = `translateX(${move}px)`;
      line.style.opacity = String(1 - Math.abs(move) / 220);
    });
    const end = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      const dir = document.documentElement.dir === "rtl" ? 1 : -1;
      line.classList.remove("swiping");
      if (dx * dir > 82){
        setQty(+line.dataset.swipe, 0, line.dataset.swipeStore || S.cart.storeId);
        toast("اتشال من السلة");
        go("cart",{replace:true});
      } else { line.style.transform = ""; line.style.opacity = ""; }
      x0 = null;
    };
    line.addEventListener("pointerup", end);
    line.addEventListener("pointercancel", end);
  });
}
function bindStoreExtras(el, s, sections){
  const info = el.querySelector("#storeInfo");
  if (info) info.onclick = () => storeInfoSheet(s);
  const tabs = [...el.querySelectorAll("[data-tab]")];
  const secs = [...el.querySelectorAll("[data-sec]")];
  tabs.forEach(tab => tab.onclick = () => {
    const target = secs[+tab.dataset.tab];
    if (target) el.scrollTo({top: target.offsetTop - 96, behavior:"smooth"});
  });
  el.addEventListener("scroll", () => {
    let cur = 0;
    secs.forEach((sec,i) => { if (sec.offsetTop - 110 <= el.scrollTop) cur = i; });
    tabs.forEach((tab,i) => tab.classList.toggle("on", i === cur));
  }, {passive:true});
}
function bindVoice(el, input, drawResults){
  const mic = el.querySelector("#micBtn");
  if (!mic) return;
  mic.onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    mic.classList.add("listening");
    if (!SR){
      setTimeout(() => { mic.classList.remove("listening"); toast("البحث الصوتي مش متاح في المتصفح ده — اكتب اللي بتدور عليه"); }, 1500);
      return;
    }
    const rec = new SR();
    rec.lang = S.lang === "ar" ? "ar-EG" : "en-US";
    rec.onresult = e => {
      const text = e.results[0][0].transcript;
      input.value = text; drawResults(text); input.dispatchEvent(new Event("input", {bubbles:true}));
    };
    rec.onend = () => mic.classList.remove("listening");
    rec.onerror = () => { mic.classList.remove("listening"); toast("مسمعناش كويس — جرّب تاني"); };
    try { rec.start(); } catch(e){ mic.classList.remove("listening"); }
  };
}

/* ===== init ===== */
/* light (day) mode is the default; dark only when the user toggles it */
S.dark = false; phone.classList.remove("dark"); document.body.classList.remove("dark");
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
go("splash", {replace:true});
