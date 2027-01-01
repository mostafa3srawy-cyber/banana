
/* ===== home (marketplace) ===== */
function cuisineChips(){
  /* Chips come from the restaurants' real category values, top by count,
     so every chip matches stores and none empties the list. */
  const counts = {};
  STORES.filter(s => catMatch(s, "مطاعم")).forEach(s => { if (s.cuisine) counts[s.cuisine] = (counts[s.cuisine] || 0) + 1; });
  return Object.keys(counts).sort((a,b) => counts[b] - counts[a]).slice(0, 12);
}
const CAT_TYPES = {"مطاعم":["مطعم"],"ماركت":["سوبر ماركت","هايبر ماركت"],"كافيهات":["كافيه"],"صيدليات":["صيدلية","صيدلية 24 ساعة"]};
const BAKERY_NAME_IDS = new Set(["LUX-1148","LUX-1149","LUX-1153","LUX-1154","LUX-1156","LUX-1158","LUX-1159","LUX-1183"]);
const isBakeryShop = s => BAKERY_NAME_IDS.has(s.id) || (/مخبوز|مخبز|حلواني|حلويات شرقية|bakery|pastry/i.test(s.spec||"") && !/كشري/i.test(s.spec||""));
/* B-laban (LUX-1177) and the meat/poultry shops (LUX-1192/1193/1194) carry a
   سوبر ماركت spec, which listed them as sellers inside مخبوزات/خضروات/عناية وجمال.
   They stay in ماركت as specialty shops; they are not general-market sellers. */
const NON_SELLER_IDS = new Set(["LUX-1177","LUX-1192","LUX-1193","LUX-1194"]);
const isMarketShop = s => s.pillar === "supermarket" && !NON_SELLER_IDS.has(s.id) && /سوبر ماركت|هايبر ماركت|ميني ماركت/.test(s.spec||"");
const isPetKidsShop = s => /حيوانات أليفة|مستلزمات أطفال/.test(s.spec||"");
const isVegShop = s => /خضار وفاكهة/.test(s.spec||"");
const isPharmacyShop = s => s.pillar === "pharmacy" && /^صيدلية/.test(s.spec||"");
const isBeautyShop = s => /عناية|جمال|تجميل|عطور|مكياج|beauty|cosmetic|perfume/i.test(s.spec||"");
const isCafeShop = s => s.pillar === "cafe";
const isCafeFoodShop = s => /كافيه/.test(s.spec||"") && !isCafeShop(s);
/* pure medical-supply shops only: برستيج and دريم ميديكال carry a beauty menu with
   no medical section, so صيدليات must not promise a medical aisle they do not have */
const isMedicalShop = s => /مستلزمات طبية/.test(s.spec||"") && !/تجميل|مستحضرات/.test(s.spec||"") && !isPharmacyShop(s);
const isGeneralMarket = s => isMarketShop(s);
const isSpecialtyMarket = s => s.pillar === "supermarket" && !isMarketShop(s);
function catGroup(s, cat){
  if (cat === "مخبوزات") return isBakeryShop(s) ? 0 : 1;
  if (cat === "خضروات") return isVegShop(s) ? 0 : 1;
  if (cat === "عناية وجمال") return isBeautyShop(s) ? 0 : (isPharmacyShop(s) ? 1 : 2);
  if (cat === "كافيهات") return isCafeShop(s) ? 0 : 1;
  if (cat === "صيدليات") return isPharmacyShop(s) ? 0 : 1;
  if (cat === "ماركت") return isGeneralMarket(s) ? 0 : 1;
  return 0;
}
function catMatch(s, cat){
  if (cat === "الكل") return true;
  if (cat === "مخبوزات") return isBakeryShop(s) || isMarketShop(s);
  if (cat === "خضروات") return isVegShop(s) || isMarketShop(s);
  if (cat === "عناية وجمال") return isBeautyShop(s) || isPharmacyShop(s) || isMarketShop(s);
  if (cat === "كافيهات") return isCafeShop(s) || isCafeFoodShop(s);
  if (cat === "صيدليات") return isPharmacyShop(s) || isMedicalShop(s);
  if (cat === "ماركت") return s.pillar === "supermarket" || isPetKidsShop(s);
  const t = CAT_TYPES[cat];
  if (t) return t.includes(s.category) || t.includes(s.typeLabel);
  return s.category === cat || s.typeLabel === cat;
}
function filteredStores(){
  let list = STORES.filter(s =>
    catMatch(s, S.cat) &&
    (S.cat !== "مطاعم" || S.cuisine === "الكل" || s.cuisine === S.cuisine) &&
    (S.area === "الكل" || s.area === S.area));
  if (S.sort === "rate") list.sort((a,b) => effRating(b) - effRating(a) || etaMin(a)-etaMin(b));
  if (S.sort === "fast") list.sort((a,b) => etaMin(a)-etaMin(b) || effRating(b)-effRating(a));
  if (S.sort === "fee") list.sort((a,b) => feeOf(a)-feeOf(b) || effRating(b)-effRating(a));
  if (S.sort === "near") list.sort((a,b) => (a.area===S.area?0:1)-(b.area===S.area?0:1) || effRating(b)-effRating(a));
  list.sort((a,b) => (b.is_open||0) - (a.is_open||0));
  if (["مخبوزات","خضروات","عناية وجمال","كافيهات","صيدليات","ماركت"].includes(S.cat))
    list.sort((a,b) => catGroup(a,S.cat) - catGroup(b,S.cat) || (b.is_open||0) - (a.is_open||0));
  return list;
}
function storeCardHtml(s, i){
  return `<button class="store-card rise ${s.is_open?"":"is-closed"}" style="animation-delay:${Math.min((i%12)*0.05,0.5)}s" data-store="${esc(s.id)}">
    ${storeLogo(s)}
    <span class="info">
      <h3>${esc(s.name)}${S.favs.has(s.id)?`<span class="fav-mark" aria-label="في المفضلة">${I.heart}</span>`:""}</h3>
      <div class="cat">${esc(s.cuisine)} · ${s.is_open ? t("open") : t("closed")}${s.is_open?"":` · يفتح ${esc(s.opensAt||"قريبًا")}`}</div>
      ${s.busy&&s.is_open?`<div class="busy-chip">${I.clock} مشغول — تحضير أطول</div>`:""}
      <div class="addr">${esc(s.address)} — ${esc(s.area)}</div>
      ${metaHtml(s)}
    </span>
    <span class="go">${I.chevR}</span>
  </button>`;
}
function favRecentHtml(){
  const favs = STORES.filter(s => S.favs.has(s.id));
  const recent = S.recentStores.map(storeById).filter(Boolean).filter(s => !S.favs.has(s.id));
  const row = (title, latin, list) => list.length ? `
    <div class="pad"><div class="sec-head"><div><span class="latin">${latin}</span><h2>${title}</h2></div></div></div>
    <div class="feat-scroll">${list.map((s,i) => `<button class="feat-card rise" style="animation-delay:${i*0.06}s" data-store="${esc(s.id)}">
      <span class="open-badge ${s.is_open?"":"closed"}">${s.is_open?t("open"):t("closed")}</span>
      ${storeLogo(s)}<h3>${esc(s.name)}</h3><div class="cat" style="color:var(--orange);font-size:12px;font-weight:800;margin-top:2px">${esc(s.cuisine)}</div>${metaHtml(s)}
    </button>`).join("")}</div>` : "";
  return row("متاجرك المفضلة","Favorites",favs) + row("آخر متاجر زرتها","Recently viewed",recent.slice(0,8));
}
const CAT_META = [
  {cat:"عناية وجمال", ar:"عناية وجمال", en:"Beauty & care", img:"cat-beauty.png"},
  {cat:"مخبوزات", ar:"مخبوزات", en:"Bakery", img:"cat-bakery.png"},
  {cat:"مطاعم", ar:"مطاعم", en:"Restaurants", img:"cat-restaurants.png"},
  {cat:"ماركت", ar:"ماركت", en:"Market", img:"cat-market.png"},
  {cat:"إلكترونيات ومكتبات", ar:"إلكترونيات ومكتبات", en:"Electronics & stationery", img:"cat-electronics.png"},
  {cat:"كافيهات", ar:"كافيهات", en:"Cafes", img:"cat-cafes.png"},
  {cat:"صيدليات", ar:"صيدليات", en:"Pharmacies", img:"cat-pharmacies.png"},
  {cat:"أدوات منزلية", ar:"أدوات منزلية", en:"Home supplies", img:"cat-home.png"}
];
renderers.home = el => {
  const list = filteredStores();
  const featured = list.filter(s => effRating(s) >= 4.9).slice(0, 8);
  el.innerHTML = `
    <div class="home-head">
      <button class="loc-btn" id="areaBtn">
        <span class="loc-pin">${I.pin}</span>
        <span><small>${t("deliverTo")}</small><b>${S.area==="الكل" ? t("allAreas") : esc(S.area)} ${I.chevD}</b></span>
      </button>
      <img class="home-logo" src="${logoSrc()}" alt="بنانا">
      <button class="icon-btn" id="bellBtn" aria-label="الإشعارات">${I.bell}${S.notifUnread?`<span class="badge-dot num">${S.notifUnread}</span>`:""}</button>
    </div>
    <button class="search-bar" id="homeSearch">${I.search}<span>${t("searchPh")}</span></button>
    ${greetingHtml()}
    ${reorderHtml()}
    ${quickActionsHtml()}
    <div class="pad"><div class="sec-head"><div><span class="latin">Categories</span><h2>${S.lang==="ar"?"الأقسام":"Categories"}</h2></div></div></div>
    <div class="cat-list" id="catList">
      ${CAT_META.map((m,i) => { const n = STORES.filter(s=>catMatch(s,m.cat)).length; const on = S.cat===m.cat || (m.cat==="ماركت" && S.cat==="خضروات"); return `<button class="cat-row rise ${on?"on":""}" style="animation-delay:${i*0.06}s" data-cat="${esc(m.cat)}" aria-pressed="${on}">
        <span class="cat-ic"><img src="assets/${m.img}" alt="" loading="lazy"></span>
        <span class="cat-info"><h3>${S.lang==="ar"?m.ar:m.en}</h3><p>${n?`<span class="num">${n}</span> ${t("storesCount")}`:(S.lang==="ar"?"قريبًا":"Coming soon")}</p></span>
        <span class="cat-go">${I.chevR}</span>
      </button>`; }).join("")}
    </div>
    ${(S.cat==="ماركت"||S.cat==="خضروات")?`<div class="chips cuisine-chips" id="marketChips">
      <button class="chip small ${S.cat==="ماركت"?"on":""}" data-market-sub="ماركت">كل الماركت</button>
      <button class="chip small ${S.cat==="خضروات"?"on":""}" data-market-sub="خضروات">خضروات وفاكهة <span class="num chip-count">${STORES.filter(s=>catMatch(s,"خضروات")).length}</span></button>
    </div>`:""}
    ${S.cat==="مطاعم"?`<div class="chips cuisine-chips" id="cuisineChips">
      ${["الكل",...cuisineChips()].map(c => `<button class="chip small ${S.cuisine===c?"on":""}" data-cuisine="${esc(c)}">${esc(c)}${c==="الكل"?"":` <span class="num chip-count">${STORES.filter(s=>s.cuisine===c).length}</span>`}</button>`).join("")}
    </div>`:""}
    ${S.cat==="صيدليات"?`<div class="schedule-card" style="margin-top:16px"><img class="char-mini char-float" src="assets/proto-56fce613.png" alt="">
      <div><h4>عندك روشتة طبية؟</h4><p>ابعت صورتها وهنسعّرها لك من صيدلية شريكة قبل الدفع.</p></div>
      <button onclick="go('rx')">ابعت روشتة</button></div>`:""}
    ${advAnyActive() ? `<div class="promo-scroll">
      ${advActive("BANANA20") ? `<button class="promo-banner p1" data-promo="BANANA20">
        <span class="latin">Free delivery</span>
        <h3>توصيل مجاني على طلبك</h3>
        <p>استخدم الكود في السلة والتوصيل علينا، من أي متجر في الأقصر.</p>
        <span class="promo-code">BANANA20</span>
        <img class="promo-cart" src="assets/proto-631eff9f.png" alt="">
      </button>` : ""}
      ${advActive("LUXOR15") ? `<button class="promo-banner p2" data-promo="LUXOR15">
        <span class="latin">Luxor treat</span>
        <h3>خصم ${money(advValue("LUXOR15",15))} جنيه فورًا</h3>
        <p>خصم ثابت على أي طلب${advActive("BANANA20") ? "، ويتجمع مع التوصيل المجاني كمان" : ""}.</p>
        <span class="promo-code">LUXOR15</span>
        <img src="assets/proto-28fff5c2.png" alt="">
      </button>` : ""}
    </div>` : ""}
    ${favRecentHtml()}
    ${featured.length ? `<div class="pad"><div class="sec-head"><div><span class="latin">Top rated</span><h2>${t("featured")}</h2></div></div></div>
    <div class="feat-scroll">
      ${featured.map((s,i) => `<button class="feat-card rise" style="animation-delay:${i*0.07}s" data-store="${esc(s.id)}">
        <span class="open-badge ${s.is_open?"":"closed"}">${s.is_open?t("open"):t("closed")}</span>
        ${storeLogo(s)}<h3>${esc(s.name)}</h3><div class="cat" style="color:var(--orange);font-size:12px;font-weight:800;margin-top:2px">${esc(s.cuisine)}</div>${metaHtml(s)}
      </button>`).join("")}
    </div>` : ""}
    <div class="pad"><div class="sec-head"><div><span class="latin">Luxor · ${DATA.total_stores}</span><h2>${t("allStores")} <span class="num" style="color:var(--orange)">(${list.length})</span></h2></div></div></div>
    <div class="sort-row">
      <button class="sort-btn ${S.sort==="near"?"on":""}" data-sort="near">${t("sortNear")}</button>
      <button class="sort-btn ${S.sort==="rate"?"on":""}" data-sort="rate">${t("sortRate")}</button>
      <button class="sort-btn ${S.sort==="fast"?"on":""}" data-sort="fast">${t("sortFast")}</button>
      <button class="sort-btn ${S.sort==="fee"?"on":""}" data-sort="fee">${t("sortFee")}</button>
    </div>
    <div class="store-list" id="storeList"></div>
    <div class="list-sentinel" id="listSentinel" aria-hidden="true"></div>
    <div style="height:26px"></div>`;
  const listEl = el.querySelector("#storeList"), sentinel = el.querySelector("#listSentinel");
  let shown = 0;
  const CHUNK = 24;
  function renderChunk(){
    if (!list.length){
      listEl.innerHTML = `<div class="no-results"><img class="char-inline char-float" src="assets/proto-2d181e17.png" alt=""><br>مفيش متاجر ${S.cat!=="الكل"?"في قسم "+esc(S.cat):""} ${S.area!=="الكل"?"في "+esc(S.area):""} دلوقتي.<br>جرّب منطقة أو قسم تاني.</div>`;
      sentinel.remove(); return;
    }
    const next = list.slice(shown, shown + CHUNK);
    listEl.insertAdjacentHTML("beforeend", next.map((s,i) => storeCardHtml(s, shown + i)).join(""));
    shown += next.length;
    if (shown >= list.length){
      sentinel.innerHTML = `<span class="num">${list.length}</span> متجر · دي كل متاجر ${S.cat==="الكل"?"الأقصر":esc(S.cat)}${S.area!=="الكل"?" في "+esc(S.area):""}`;
      sentinel.classList.add("done");
      if (io) io.disconnect();
    } else {
      sentinel.innerHTML = `<span class="skel-dots"><i></i><i></i><i></i></span>`;
    }
  }
  let io = null;
  renderChunk();
  if (shown < list.length && "IntersectionObserver" in window){
    io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) renderChunk();
    }, {root: el, rootMargin: "600px"});
    io.observe(sentinel);
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-store]");
    if (!b || !el.contains(b)) return;
    const st = storeById(b.dataset.store);
    let focusSection = "";
    if (st && S.cat === "مخبوزات" && !isBakeryShop(st)) focusSection = "bakery";
    if (st && S.cat === "خضروات" && !isVegShop(st)) focusSection = "veg";
    if (st && S.cat === "عناية وجمال" && !isBeautyShop(st)) focusSection = "care";
    if (st && S.cat === "كافيهات" && !isCafeShop(st)) focusSection = "drinks";
    if (st && S.cat === "صيدليات" && !isPharmacyShop(st)) focusSection = "medical";
    if (st && S.cat === "ماركت" && isSpecialtyMarket(st)) focusSection = /خضار/.test(st.spec||"") ? "veg" : (/لحوم|دواجن/.test(st.spec||"") ? "meat" : "spices");
    go("store",{storeId:b.dataset.store, focusSection});
  });
  el.querySelectorAll("[data-market-sub]").forEach(b => b.onclick = () => {
    if (S.cat === b.dataset.marketSub) return;
    S.cat = b.dataset.marketSub;
    skeletonThen(() => go("home",{replace:true}));
  });
  el.querySelectorAll("#catList [data-cat]").forEach(b => b.onclick = () => {
    S.cat = (S.cat === b.dataset.cat) ? "الكل" : b.dataset.cat;
    if (S.cat !== "مطاعم") S.cuisine = "الكل";
    skeletonThen(() => {
      go("home",{replace:true});
      const home = document.querySelector("#scr-home"), listHead = home && home.querySelector("#storeList");
      if (home && listHead) requestAnimationFrame(() => home.scrollTo({top: Math.max(0, listHead.offsetTop - 140), behavior:"smooth"}));
    });
  });
  const cc = el.querySelector("#cuisineChips");
  if (cc) cc.querySelectorAll("[data-cuisine]").forEach(b => b.onclick = () => {
    if (S.cuisine === b.dataset.cuisine) return;
    S.cuisine = b.dataset.cuisine;
    skeletonThen(() => go("home",{replace:true}));
  });
  el.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { if (S.sort === b.dataset.sort) return; S.sort = b.dataset.sort; skeletonThen(() => go("home",{replace:true})); });
  el.querySelector("#homeSearch").onclick = () => go("search");
  el.querySelectorAll("[data-promo]").forEach(b => b.onclick = () => go("offers"));
  el.querySelector("#areaBtn").onclick = () => {
    const opts = ["الكل", ...AREAS];
    const sh = openSheet(`<h2>منطقة التوصيل</h2><p class="sub">اختار منطقتك في الأقصر وهنرتّب لك المتاجر الأقرب ليك.</p>
      ${opts.map(a => `<button class="area-opt ${S.area===a?"sel":""}" data-area="${esc(a)}">${I.pin.replace("<svg",'<svg style="width:19px;height:19px;color:var(--orange)"')}
        ${a==="الكل" ? t("allAreas") : esc(a)}
        <span class="cnt num">${a==="الكل" ? DATA.total_stores : STORES.filter(s=>s.area===a).length} ${t("storesCount")}</span></button>`).join("")}`);
    sh.querySelectorAll("[data-area]").forEach(b => b.onclick = () => {
      S.area = b.dataset.area; closeSheet(); skeletonThen(() => go("home",{replace:true}));
      toast(S.area==="الكل" ? "بنعرض متاجر الأقصر كلها" : "التوصيل إلى " + S.area);
    });
  };
  bindHomeExtras(el);
  el.querySelector("#bellBtn").onclick = () => notifSheet(() => go("home",{replace:true}));
};

function ownerHtml(s){
  const role = {"سوبر ماركت":["assets/proto-69136b40.png","Your grocer","بنجهّز طلبك طازة وبعناية من الرف لباب البيت."],
    "هايبر ماركت":["assets/proto-69136b40.png","Your grocer","بنجهّز طلبك طازة وبعناية من الرف لباب البيت."],
    "كافيه":["assets/proto-a5d307a9.png","Your host","طلبك بيتجهّز بحب ويوصلك سخن وطازة لباب البيت."],
    "مطعم":["assets/proto-2d181e17.png","Your chef","الشيف بيجهّز طلبك سخن وطازة، ويوصلك لباب البيت."],
    "صيدلية":["assets/proto-56fce613.png","Your pharmacist","الصيدلانية بتراجع طلبك وروشتتك بعناية قبل التوصيل."]}[s.category];
  if (!role) return "";
  return `<div class="owner-card rise"><img class="char-float" src="${role[0]}" alt="" loading="lazy"><div><span class="latin">${role[1]}</span><h3>أهلًا بيك عندنا!</h3><p>${role[2]}</p></div></div>`;
}

/* ===== store page ===== */
let currentStoreId = null;
function itemRowHtml(s, p, i){
  return `<div class="item-row rise" data-prod="${i}" role="button" tabindex="0">
    <span class="item-thumb"><img src="${esc(prodImg(p,s))}" alt="${esc(p.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=BN_IMG_PLACEHOLDER"></span>
    <span class="item-info"><h3>${esc(p.name)}${p.tag?`<span class="pop-badge">${esc(p.tag)}</span>`:""}</h3>${p.desc?`<p>${esc(p.desc)}</p>`:""}
      <div class="item-price num">${money(p.price)} <small>${t("egp")}</small></div></span>
    <span data-stepper="${i}">${stepperHtml(s.id, i)}</span>
  </div>`;
}
renderers.store = (el, opts) => {
  const s = storeById(opts.storeId || currentStoreId) || STORES[0];
  currentStoreId = s.id;
  S.recentStores = [s.id, ...S.recentStores.filter(id => id !== s.id)].slice(0, 10);
  const sections = [...new Set(s.products.map(p => p.section))];
  const bySection = sections.map(sec => s.products.map((p,i) => ({p,i})).filter(x => x.p.section === sec));
  el.innerHTML = `
    <div class="store-hero">
      <img class="cover" src="${esc(s.cover)}" alt="${esc(s.name)}" onerror="this.onerror=null;this.src=BN_IMG_PLACEHOLDER">${s.coverStock?`<span class="cover-stock-chip">${L("صورة توضيحية","Illustrative photo")}</span>`:""}
      <div class="shade"></div>
      ${backBtn()}
      <button class="icon-btn fav-btn ${S.favs.has(s.id)?"on":""}" id="favBtn" aria-label="المفضلة">${I.heart}</button>
      <button class="icon-btn info-btn" id="storeInfo" aria-label="معلومات المتجر">${I.help}</button>
    </div>
    <div class="store-head-card rise">
      ${storeLogo(s)}
      <div style="flex:1;min-width:0">
        <h1>${esc(s.name)}</h1>
        <div class="cat">${esc(s.cuisine)} · ${s.is_open ? t("open")+" الآن" : t("closed")}</div>
        <div class="addr">${esc(s.address||s.area)}${s.address?" — "+esc(s.area):""}، الأقصر</div>
        ${metaHtml(s)}
        <div class="info-chips">
          ${s.eta?`<span class="info-chip">تحضير <span dir="ltr">${esc(s.eta)}</span></span>`:""}
          ${storeMin(s)>0?`<span class="info-chip">حد أدنى <span class="num">${storeMin(s)}</span> ${t("egp")}</span>`:""}
          <span class="info-chip">توصيل <span class="num">${feeOf(s)}</span> ${t("egp")}</span>
          ${s._menuLoaded || s.products.length ? `<span class="info-chip"><span class="num">${s.products.length}</span> صنف</span>` : ""}
          ${s.busy&&s.is_open?`<span class="info-chip busy">${I.clock} مشغول — تحضير أطول</span>`:""}
        </div>
      </div>
    </div>
    ${s.is_open ? "" : `<div class="closed-banner"><div>المتجر مغلق دلوقتي — بيفتح ${esc(s.opensAt||"قريبًا")}. تقدر تتصفح المنيو، بس الطلب هيتفعّل وقت ما يفتح.</div>
      <button class="notify-open-btn ${S.notifyOpen&&S.notifyOpen.has(s.id)?"done":""}" onclick="notifyOpen('${safeId(s.id)}',this)">${S.notifyOpen&&S.notifyOpen.has(s.id)?"اتسجّل التذكير":"ذكّرني عند الفتح"}</button></div>`}
    ${ownerHtml(s)}
    <div class="store-filterbar">
      <div class="store-search">${I.search}<input id="storeSearch" type="search" placeholder="دوّر في منتجات ${esc(s.name)}..." aria-label="بحث في منتجات المتجر" autocomplete="off"><button id="storeSearchClear" class="ss-clear" aria-label="مسح البحث" hidden>${I.x}</button></div>
      <div class="store-tabs" role="tablist">${sections.map((sec,si) =>
        `<button class="store-tab ${si===0?"on":""}" data-tab="${si}" role="tab">${esc(sec)}<span class="tab-count num">${bySection[si].length}</span></button>`).join("")}</div>
    </div>
    <div id="menuNoResults" class="no-results" hidden></div>
    <div id="menuBody">${s.products.length?"":`<div class="empty" style="padding-top:26px"><h3>${s._menuError?"مش قادرين نحمّل المنيو":s._menuLoaded?"المنيو لسه فاضي":"بنحمّل المنيو…"}</h3><p>${s._menuError?"الاتصال وقع واحنا بنجيب أصناف المتجر. جرّب تاني.":s._menuLoaded?"المتجر ده لسه ما ضافش أصناف. جرّب متجر تاني من نفس القسم.":"استنى ثواني والأصناف هتظهر هنا."}</p>${s._menuError?`<button class="btn-main" id="menuRetry" style="max-width:240px;margin:14px auto 0">جرّب تحميل المنيو تاني</button>`:""}</div>`}</div>
    <div class="list-sentinel" id="menuSentinel" aria-hidden="true"></div>
    <div id="menuTail"></div>`;
  bindBack(el);
  el.querySelector("#favBtn").onclick = e => {
    const btn = e.currentTarget;
    if (S.favs.has(s.id)){ S.favs.delete(s.id); btn.classList.remove("on"); toast("اتشال من المفضلة"); }
    else { S.favs.add(s.id); btn.classList.add("on"); toast("اتضاف للمفضلة"); }
  };
  const menuBody = el.querySelector("#menuBody"), sentinel = el.querySelector("#menuSentinel");
  let loadedSecs = 0, io = null, tailDone = false;
  function refreshSteppers(){
    el.querySelectorAll("[data-stepper]").forEach(span => {
      span.innerHTML = stepperHtml(s.id, +span.dataset.stepper);
    });
    bindSteppers(el, refreshSteppers);
    updateSticky();
  }
  function bindRows(root){
    root.querySelectorAll("[data-prod]").forEach(row => row.onclick = () =>
      productSheet(s, +row.dataset.prod, refreshSteppers));
  }
  function renderTail(){
    if (tailDone) return; tailDone = true;
    el.querySelector("#menuTail").innerHTML = `
      ${s.category==="صيدلية"?`<div class="schedule-card"><img class="char-mini char-float" src="assets/proto-56fce613.png" alt="">
        <div><h4>ابعت روشتتك الطبية</h4><p>هنسعّرها صنف صنف ونبعت لك الموافقة قبل الدفع.</p></div>
        <button onclick="go('rx')">ابعت روشتة</button></div>`:""}
      ${reviewsHtml(s)}
      <div style="height:${cartCount()>0?86:26}px"></div>`;
    loadStoreReviews(el, s);
  }
  function loadSections(until){
    const target = Math.min(sections.length, until);
    while (loadedSecs < target){
      const si = loadedSecs;
      const div = document.createElement("div");
      div.className = "menu-sec"; div.dataset.sec = si;
      div.innerHTML = `<h2>${esc(sections[si])}<span class="sec-count num">${bySection[si].length} صنف</span></h2>` +
        bySection[si].map(({p,i}) => itemRowHtml(s, p, i)).join("");
      menuBody.appendChild(div);
      bindRows(div);
      loadedSecs++;
    }
    bindSteppers(el, refreshSteppers);
    if (loadedSecs >= sections.length){
      sentinel.remove(); renderTail();
      if (io) io.disconnect();
    } else {
      sentinel.innerHTML = `<span class="skel-dots"><i></i><i></i><i></i></span>`;
    }
  }
  /* first paint: sections covering ~30 items, rest on scroll */
  let budget = 30, first = 0;
  while (first < sections.length && budget > 0){ budget -= bySection[first].length; first++; }
  loadSections(Math.max(1, first));
  if (loadedSecs < sections.length && "IntersectionObserver" in window){
    io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) loadSections(loadedSecs + 3);
    }, {root: el, rootMargin: "700px"});
    io.observe(sentinel);
  }
  /* section tabs: load through the target section, then scroll to it */
  const tabs = [...el.querySelectorAll("[data-tab]")];
  const tabsBar = el.querySelector(".store-filterbar");
  const tabsRow = el.querySelector(".store-tabs");
  let curTab = 0, spyLock = 0;
  function setTab(si){
    if (si === curTab && tabs[si] && tabs[si].classList.contains("on")) return;
    curTab = si;
    tabs.forEach((tab,i) => tab.classList.toggle("on", i === si));
    const on = tabs[si];
    if (on && tabsRow) on.scrollIntoView({behavior:"smooth", block:"nearest", inline:"center"});
  }
  tabs.forEach(tab => tab.onclick = () => {
    const si = +tab.dataset.tab;
    if (si >= loadedSecs) loadSections(si + 1);
    const target = el.querySelector(`[data-sec="${si}"]`);
    if (!target) return;
    spyLock = Date.now() + 900;
    setTab(si);
    const barH = tabsBar ? tabsBar.offsetHeight : 72;
    const top = el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top - barH - 4;
    el.scrollTo({top: Math.max(0, top), behavior:"smooth"});
  });
  el.addEventListener("scroll", () => {
    if (Date.now() < spyLock) return;
    const barH = tabsBar ? tabsBar.offsetHeight : 72;
    const line = el.getBoundingClientRect().top + barH + 24;
    let cur = 0;
    el.querySelectorAll("[data-sec]").forEach(sec => {
      if (sec.hidden) return;
      if (sec.getBoundingClientRect().top <= line) cur = +sec.dataset.sec;
    });
    setTab(cur);
  }, {passive:true});
  if (opts && opts.focusSection){
    const pats = {bakery:/مخبوزات وعيش|مخبوزات|معجنات/, veg:/خضار|فاكهة/, care:/عناية شخصية|العناية الشخصية|عناية وتجميل|عناية بالبشرة|عناية/, drinks:/كافيه|مشروبات|قهوة|كوفي|عصائر|عصير|شاي|كومبو|سموذي|لاتيه|كابتشينو|موهيتو|فرابيه|هوت شوكليت|ميلك شيك|ليمون|coffee|cafe|drinks/i, medical:/مستلزمات طبية|أجهزة قياس|إسعافات/, meat:/لحوم|دواجن/, spices:/بهارات|توابل|عطارة|بقول/};
    const si = sections.findIndex(sec => pats[opts.focusSection].test(sec));
    if (si >= 0) requestAnimationFrame(() => { if (tabs[si]) tabs[si].click(); });
  }
  const searchInp = el.querySelector("#storeSearch"), clearBtn = el.querySelector("#storeSearchClear");
  function applyStoreFilter(){
    const q = normAr(searchInp.value || "");
    clearBtn.hidden = !q;
    if (q && loadedSecs < sections.length) loadSections(sections.length);
    let totalVisible = 0, firstVisible = -1;
    el.querySelectorAll("[data-sec]").forEach(secEl => {
      const si = +secEl.dataset.sec; let vis = 0;
      secEl.querySelectorAll("[data-prod]").forEach(row => {
        const prod = s.products[+row.dataset.prod];
        const hit = !q || (prod && normAr(prod.name + " " + (prod.desc || "") + " " + (prod.section || "")).includes(q));
        row.hidden = !hit; if (hit) vis++;
      });
      secEl.hidden = vis === 0;
      const cnt = secEl.querySelector(".sec-count");
      if (cnt) cnt.textContent = vis + " صنف";
      const tab = tabs[si];
      if (tab){
        tab.hidden = vis === 0;
        const tc = tab.querySelector(".tab-count");
        if (tc) tc.textContent = vis;
      }
      totalVisible += vis;
      if (vis && firstVisible < 0) firstVisible = si;
    });
    const nr = el.querySelector("#menuNoResults");
    if (nr){
      nr.hidden = !(q && totalVisible === 0);
      if (q && totalVisible === 0) nr.innerHTML = `مفيش منتج بيطابق «${esc(q)}» في ${esc(s.name)}.<br>جرّب كلمة تانية أو امسح البحث.`;
    }
    if (q && firstVisible >= 0) setTab(firstVisible);
  }
  if (searchInp){
    searchInp.addEventListener("input", applyStoreFilter);
    clearBtn.onclick = () => { searchInp.value = ""; applyStoreFilter(); searchInp.focus(); };
  }
  const info = el.querySelector("#storeInfo");
  if (info) info.onclick = () => storeInfoSheet(s);
  updateSticky();
};
function addonPicks(s, idx){
  if (s.category === "صيدلية" || s.category === "سوبر ماركت" || s.category === "هايبر ماركت") return [];
  const keys = s.category === "كافيه"
    ? ["كرواسون","كيك","تشيز كيك","كوكيز","مياه"]
    : ["بطاطس","بيبسي","كوكاكولا","مشروب","صوص","سلطة","طحينة","عيش"];
  const picks = [];
  for (const k of keys){
    const i = s.products.findIndex((p,j) => j !== idx && p.name.includes(k) && !picks.includes(j));
    if (i >= 0) picks.push(i);
    if (picks.length >= 3) break;
  }
  return picks;
}
function productSheet(s, idx, rerender){
  const p = s.products[idx];
  let q = cartQtyOf(s.id, idx) || 1;
  const addons = addonPicks(s, idx);
  const picked = new Set();
  const sh = openSheet(`
    <div class="prod-sheet-img"><img class="photo" src="${esc(prodImg(p,s))}" alt="${esc(p.name)}">${storeLogo(s)}</div>
    <h2 style="margin-top:18px">${esc(p.name)}${p.tag?`<span class="pop-badge">${esc(p.tag)}</span>`:""}</h2>
    ${p.desc?`<p class="sub">${esc(p.desc)}</p>`:""}
    <p class="sub" style="margin-top:6px">من <b style="color:var(--head)">${esc(s.name)}</b> · ${esc(p.section)} · ${esc(s.area)}</p>
    ${addons.length?`<div class="addon-label">زوّد طلبك</div>
    <div class="addon-row">${addons.map(i => { const a = s.products[i]; return `
      <button class="addon-chip" data-addon="${i}" aria-pressed="false">
        <img src="${esc(prodImg(a,s))}" alt="" loading="lazy">
        <span>${esc(a.name)}</span><b class="num">+${money(a.price)} ${t("egp")}</b>
      </button>`; }).join("")}</div>`:""}
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:20px">
      <div class="item-price num" style="font-size:22px;margin:0">${money(p.price)} <small>${t("egp")}</small></div>
      <div class="stepper">
        <button id="pqDec" aria-label="−">−</button><b class="num" id="pqVal">${q}</b><button id="pqInc" aria-label="+">+</button>
      </div>
    </div>
    <div class="acts"><button class="btn-main" id="pqAdd"></button></div>`);
  const val = sh.querySelector("#pqVal"), add = sh.querySelector("#pqAdd");
  const addonTotal = () => [...picked].reduce((sum,i) => sum + s.products[i].price, 0);
  function draw(){ val.textContent = q; const delta=q-cartQtyOf(s.id, idx);
    add.innerHTML = s.is_open ? (delta<0 ? `قلّل الكمية إلى <span class="num">${q}</span>`
      : `${t("add")}${delta>0?" ×"+delta:""} · <span class="num">${money(p.price*Math.max(0,delta) + addonTotal())} ${t("egp")}</span>`)
      : `المتجر مغلق — بيفتح ${esc(s.opensAt||"قريبًا")}`; }
  if (!s.is_open){ add.disabled = true; sh.querySelector("#pqInc").disabled = true; sh.querySelector("#pqDec").disabled = true; }
  draw();
  sh.querySelectorAll("[data-addon]").forEach(b => b.onclick = () => {
    const i = +b.dataset.addon;
    if (picked.has(i)){ picked.delete(i); b.classList.remove("on"); b.setAttribute("aria-pressed","false"); }
    else { picked.add(i); b.classList.add("on"); b.setAttribute("aria-pressed","true"); }
    draw();
  });
  sh.querySelector("#pqInc").onclick = () => { q = Math.min(20, q+1); draw(); };
  sh.querySelector("#pqDec").onclick = () => { q = Math.max(1, q-1); draw(); };
  add.onclick = () => {
    const existing = cartQtyOf(s.id, idx);
    closeSheet();
    if (addToCart(s.id, idx, q - existing, add)){
      picked.forEach(i => addToCart(s.id, i, 1, null));
      if (rerender) rerender();
    }
  };
}
