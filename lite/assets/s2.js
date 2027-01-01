
"use strict";
/* =====================================================================
   REAL DATA LAYER — literal prototype port (customer app, clean /new/)
   Screens / style / motion above and below are the designed prototype
   as-is; only the data source changed. Contracts copied from the live
   customer app (root index.html, read-only):
     GET  /api/stores                      (457 real stores)
     GET  /api/stores/:id/menu  ->  GET /api/stores/:id/catalog (fallback)
     POST /api/auth/otp/request {phone}
     POST /api/auth/otp/verify  {phone,code} -> banana_customer_token
     POST /api/promos/validate  {code,subtotal,deliveryFee,storeId}
     POST /api/orders           (payload fields exactly as live app)
     POST /api/payments/paymob/init (card only, as live app)
     GET  /api/customer/me|favorites|addresses|notifications|orders?limit=20
     POST /api/customer/favorites/:id , POST /api/customer/addresses
     GET  /api/orders/:id/tracking (X-Order-Tracking-Key)
     POST /api/prescriptions {pharmacyId,customerName,customerPhone,zone,notes,fileName,image:dataURL} -> {id,has_image,accessToken}; GET /api/prescriptions/:id/image (X-RX-Token)
     GET  /api/search?q=
   localStorage keys: banana_customer_token / banana_customer_refresh /
     banana_customer_me / banana_cart_v1 / banana_customer_orders_v1 /
     banana_active_order_v1
   Store logos: /assets/logos/<CODE>.svg, designed-mark fallback on error.
   PENDING BACKEND (prototype demo behaviour kept, persisted locally):
     BANANA+, group orders, scheduled orders, wallet, loyalty
     points, gift cards, family account, voice order, captain chat.
   ===================================================================== */
const BN_IMG_PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
  '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
  '<stop offset="0" stop-color="#FFF1CF"/><stop offset="1" stop-color="#FFD94D"/></linearGradient></defs>' +
  '<rect width="200" height="200" fill="url(#g)"/>' +
  '<circle cx="168" cy="26" r="34" fill="#fff" opacity=".35"/>' +
  '<path d="M-10 158Q50 132 100 150T210 142V200H-10Z" fill="#FF7A00" opacity=".28"/>' +
  '<g transform="translate(64 58) scale(3)" fill="none" stroke="#5C2E0E" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8L4 9z"/><path d="M8.5 9l3.5-5 3.5 5"/></g></svg>');
const DATA = {platform:"بنانا", city:"الأقصر", total_stores:0, stores:[],
  promos:[{code:"BANANA20",discount_type:"FREE_DELIVERY",value:20,active:1},
          {code:"LUXOR15",discount_type:"FLAT",value:15,active:1}],
  categories:["الكل","مطعم","سوبر ماركت","كافيه","صيدلية","صيدلية 24 ساعة","هايبر ماركت"],
  areas:["الأقصر","البر الغربي","البر الغربي (القرنة)"]};
const STORES = DATA.stores, CATS = DATA.categories, AREAS = DATA.areas;
function bnPath(v){
  v = String(v || "").trim();
  if (!v) return "";
  if (/^data:image\/(jpeg|png|webp);/i.test(v)) return v;
  if (/^https:\/\//i.test(v)) return v;
  if (v.charAt(0) === "/" && v.charAt(1) !== "/") {
    if (/^\/assets\/(logos|covers|festive)\//.test(v)) return v.slice(1);
    return "https://banana-luxor-v4-uu0s.onrender.com" + v;
  }
  if (v.indexOf("/") >= 0) return "/" + v.replace(/^\.\//, "");
  return /\.(png|jpe?g|webp|svg)$/i.test(v) ? "https://banana-luxor-v4-uu0s.onrender.com/assets/catalog/" + v : "";
}
function bnCategory(st){
  /* Specialty (category) wins over the 4-value pillar type, otherwise
     beauty/bakery shops never leave their pillar and 4 of the 8 home
     categories stay empty forever. */
  const spec = String(st.category || st.cuisine || "");
  /* a koshary shop that also sells sweets is a restaurant first (الزعيم 1 LUX-1405
     was filed under مخبوزات and vanished from مطاعم) */
  if (/كشري/.test(spec)) return "مطعم";
  /* pet and kids supply shops sit in ماركت, never orphaned outside every category */
  if (/حيوانات أليفة|مستلزمات أطفال/.test(spec)) return "سوبر ماركت";
  if (/عناية|جمال|تجميل|عطور|مكياج|beauty|cosmetic|perfume/i.test(spec)) return "عناية وجمال";
  if (/مخبوز|مخبز|حلواني|حلويات شرقية|bakery|pastry/i.test(spec)) return "مخبوزات";
  if (/إلكترون|الكترون|مكتبات|مكتبة|قرطاسية|electronics|stationery/i.test(spec)) return "إلكترونيات ومكتبات";
  if (/أدوات منزلية|ادوات منزلية|مستلزمات منزل|houseware/i.test(spec)) return "أدوات منزلية";
  const raw = String(st.type || st.pillar || st.category || "");
  if (/صيدل|pharm/i.test(raw)) return "صيدلية";
  if (/هايبر|hyper/i.test(raw)) return "هايبر ماركت";
  if (/سوبر|بقال|ماركت|super|grocery|market/i.test(raw)) return "سوبر ماركت";
  if (/كافيه|قهوة|cafe|coffee/i.test(raw)) return "كافيه";
  if (/مطعم|مطاعم|أكل|restaurant|food/i.test(raw)) return "مطعم";
  return raw || "مطعم";
}
/* Logo choice, lightest honest first: the merchant's own uploaded logo, then the
   ~3 KB card webp, then the traced SVG; the server flags say which files exist,
   and when neither does the designed mark shows instead of a placeholder file. */
function bnUploadedLogo(st){
  const v = String(st.image || "");
  return (/^(data:image\/(jpeg|png|webp);|https:\/\/|\/api\/stores\/)/i.test(v)) ? bnPath(v) : "";
}
function bnStoreLogo(st){
  const up = bnUploadedLogo(st);
  if (up) return up;
  if (Number(st.logo_card) === 1) return (window.BN_LOGOS && window.BN_LOGOS[st.id]) || "assets/logos/card/" + st.id + "-112.webp";
  if (st.logo_svg === undefined || Number(st.logo_svg) === 1) return "https://banana-luxor-v4-uu0s.onrender.com/assets/logos/" + st.id + ".svg";
  return "";
}
function bnStoreLogoFallback(st){
  /* Full chain: uploaded -> card webp -> svg -> designed mark. */
  if (bnUploadedLogo(st))
    return Number(st.logo_card) === 1 ? (window.BN_LOGOS && window.BN_LOGOS[st.id]) || "assets/logos/card/" + st.id + "-112.webp"
      : (Number(st.logo_svg) === 1 ? "https://banana-luxor-v4-uu0s.onrender.com/assets/logos/" + st.id + ".svg" : "");
  return (Number(st.logo_card) === 1 && Number(st.logo_svg) === 1) ? "https://banana-luxor-v4-uu0s.onrender.com/assets/logos/" + st.id + ".svg" : "";
}
/* A rating only counts when real reviews stand behind it; a seeded/imported
   value with reviews 0 displays as a new store, never as customer proof. */
const effRating = s => (s && Number(s.reviews) > 0) ? Number(s.rating || 0) : 0;
function bnNormStore(st){
  const cat = bnCategory(st);
  const rawCat = String(st.type || st.category || "");
  const eta = st.eta || ((st.etaMin && st.etaMax) ? st.etaMin + "-" + st.etaMax + " دقيقة" : "");
  return {
    id: st.id, name: st.name || st.id,
    spec: String(st.category || st.cuisine || ""), pillar: String(st.pillar || ""),
    category: cat,
    typeLabel: cat === "صيدلية" ? (/24/.test(rawCat) ? "صيدلية 24 ساعة" : "صيدلية") : cat,
    cuisine: st.cuisine || rawCat || cat,
    area: st.area || "الأقصر", address: st.address || st.addr || "",
    phone: st.phone || "", rating: Number(st.rating || 0),
    reviews: Number(st.reviews_count != null ? st.reviews_count : (st.reviews || 0)),
    isDemo: !!(st.is_demo || st.isDemo),
    eta: eta,
    fee: Number(st.delivery_fee != null ? st.delivery_fee : (st.fee != null ? st.fee : 20)),
    min: st.min_order != null ? Number(st.min_order) : (st.min != null ? Number(st.min) : null),
    cover: bnPath(st.cover_image || st.cover || (/^\/img\//.test(String(st.image || "")) ? st.image : "")) || "assets/covers/store_cover_default_cream.jpg",
    coverStock: !(st.cover_image || st.cover || /^\/img\//.test(String(st.image || ""))),
    is_open: (st.openNow != null ? (st.openNow ? 1 : 0) : (st.is_open ? 1 : 0)),
    opensAt: st.opens_at || st.opensAt || "",
    logoTier: 0, logo: bnStoreLogo(st), logoFallback: bnStoreLogoFallback(st),
    products: [], _menuLoaded: false, _menuTried: false, _menuLoading: null
  };
}
function bnNormProduct(it, section){
  return {
    id: it.id, name: it.name || "", desc: it.desc || it.description || "",
    price: Number(it.price || 0), oldPrice: Number(it.oldPrice || it.old_price || 0),
    img: bnPath(it.image || it.img || (it.images && it.images[0]) || ""),
    section: section || it.section || it.cat || "الأصناف",
    tag: it.tag || "", attrs: it.attrs || null,
    available: it.available === 0 || it.available === false ? 0 : 1,
    rx: !!(it.rx || it.prescription),
    confirmed: it.confirmed === 0 ? 0 : 1
  };
}
async function bnApi(path, opts){
  opts = Object.assign({cache:"no-store"}, opts || {});
  let timer = null;
  if (!opts.signal && typeof AbortController !== "undefined"){
    const ctl = new AbortController(); opts.signal = ctl.signal;
    timer = setTimeout(() => { try { ctl.abort(); } catch(e){} }, opts.timeoutMs || 20000);
  }
  delete opts.timeoutMs;
  let r;
  try { r = await fetch(path, opts); } finally { if (timer) clearTimeout(timer); }
  let d = null; try { d = await r.json(); } catch(e) {}
  return {r, d};
}
function bnHeaders(){
  let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(e) {}
  return tok ? {Authorization:"Bearer " + tok, "Content-Type":"application/json"}
             : {"Content-Type":"application/json"};
}
/* Advertised promos (BANANA20 / LUXOR15) read live from the server:
   admin can deactivate/expire a code or change its value, and the app must
   stop promising it. Defaults match the seeded offers so first paint is
   correct; a failed fetch keeps the defaults (same rule as company site). */
const ADV_PROMOS = {
  BANANA20:{active:true, type:"FREE_DELIVERY", value:20},
  LUXOR15:{active:true, type:"FLAT", value:15}
};
const advPromo = c => ADV_PROMOS[String(c || "").toUpperCase()] || null;
const advActive = c => { const p = advPromo(c); return !!(p && p.active); };
const advValue = (c, fb) => { const p = advPromo(c);
  return p && Number(p.value) > 0 ? Number(p.value) : fb; };
const advAnyActive = () => Object.keys(ADV_PROMOS).some(advActive);
const advSummary = () => [
    advActive("BANANA20") ? "BANANA20 توصيل مجاني" : "",
    advActive("LUXOR15") ? "LUXOR15 خصم " + money(advValue("LUXOR15", 15)) + " جنيه" : ""
  ].filter(Boolean).join(" · ");
async function bnLoadAdvertisedPromos(){
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/promos/advertised");
    if (!r.ok || !d || !Array.isArray(d.promos)) return false;
    let changed = false;
    for (const p of d.promos){
      const code = String((p && p.code) || "").toUpperCase();
      if (!ADV_PROMOS[code]) continue; /* only the two advertised codes */
      const next = {active:!!p.active,
        type:String(p.type || ADV_PROMOS[code].type).toUpperCase(),
        value:Number(p.value) || 0};
      if (JSON.stringify(next) !== JSON.stringify(ADV_PROMOS[code])){
        ADV_PROMOS[code] = next; changed = true;
      }
    }
    /* a code the admin killed must leave the cart too, not just the ads */
    for (const code of Object.keys(ADV_PROMOS)){
      if (!ADV_PROMOS[code].active && typeof S !== "undefined" && S.promos && S.promos.has(code)){
        S.promos.delete(code);
        if (S.promoMeta) delete S.promoMeta[code];
        changed = true;
      }
    }
    if (changed && typeof S !== "undefined" && S.current &&
        ["home","offers","cart","checkout","profile"].includes(S.current) &&
        typeof go === "function") go(S.current, {replace:true});
    return true;
  } catch(e) { return false; }
}
function bnStoresXHR(timeoutMs){
  return new Promise(resolve => {
    try {
      const x = new XMLHttpRequest();
      x.open("GET", "https://banana-luxor-v4-uu0s.onrender.com/api/stores?limit=1000", true);
      x.timeout = timeoutMs || 20000;
      x.onload = () => { try { resolve({ok:x.status>=200&&x.status<300, d:JSON.parse(x.responseText)}); } catch(e){ resolve(null); } };
      x.onerror = x.ontimeout = () => resolve(null);
      x.send();
    } catch(e){ resolve(null); }
  });
}
async function bnLoadStores(timeoutMs){
  try {
    let r, d;
    try { ({r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/stores", {timeoutMs: timeoutMs || 20000})); }
    catch(e1) {
      /* some phone WebViews / old service workers break fetch with
         cache:"no-store" or AbortSignal: retry plain, then XHR */
      try { r = await fetch("https://banana-luxor-v4-uu0s.onrender.com/api/stores?limit=1000"); d = await r.json(); }
      catch(e2) { const x = await bnStoresXHR(timeoutMs); if (!x) throw e2; r = {ok:x.ok}; d = x.d; }
    }
    if (!r.ok || !((Array.isArray(d) ? d : (d && d.stores)) || []).length) {
      const x = await bnStoresXHR(timeoutMs);
      if (x && x.ok) { r = {ok:true}; d = x.d; }
    }
    const list = Array.isArray(d) ? d : (d && d.stores);
    if (!r.ok || !Array.isArray(list) || !list.length) return false;
    if (typeof bnSaveStoresCache === "function") bnSaveStoresCache(list);
    const prev = {}; STORES.forEach(s => { prev[s.id] = s; });
    STORES.length = 0;
    list.filter(s => s && s.id).forEach(s => {
      const n = bnNormStore(s), old = prev[n.id];
      if (old && old.products.length){ n.products = old.products; n._menuLoaded = old._menuLoaded; n._menuTried = old._menuTried; }
      STORES.push(n);
    });
    DATA.total_stores = STORES.length;
    return true;
  } catch(e) { return false; }
}
function bnMenuProducts(d){
  if (!d) return [];
  const secs = d.sections || d.categories || d.menu || [];
  let out = [];
  if (Array.isArray(secs)) secs.forEach(sec => {
    const items = sec.items || sec.products || [];
    items.forEach(it => out.push(bnNormProduct(it, sec.name || sec.tab || "")));
  });
  if (!out.length && Array.isArray(d.items)) out = d.items.map(it => bnNormProduct(it, it.section || it.cat || ""));
  return out.filter(p => p.name);
}
async function bnLoadMenu(store){
  if (!store || store._menuLoaded) return store;
  if (store._menuLoading) return store._menuLoading;
  store._menuLoading = (async () => {
    let products = [], menuOk = false;
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/stores/" + encodeURIComponent(store.id) + "/menu");
      if (r.ok && d){ menuOk = true;
        products = bnMenuProducts(d);
        if (d.store){ const n = bnNormStore(Object.assign({}, d.store, {id: store.id}));
          ["name","cuisine","area","address","phone","rating","reviews","eta","fee","min","cover","is_open","opensAt","logo","logoFallback","isDemo"]
            .forEach(k => { if (n[k] !== "" && n[k] != null) store[k] = n[k]; }); }
      }
    } catch(e) {}
    if (!products.length){
      try {
        const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/stores/" + encodeURIComponent(store.id) + "/catalog");
        if (r.ok && d){ menuOk = true; products = bnMenuProducts(d); }
      } catch(e) {}
    }
    if (products.length){
      const old = store.products || [];
      const inMenu = new Set(products.map(p => String(p.id)));
      /* search-appended items may already sit in the cart by index: keep
         them (appended after the real menu) instead of silently swapping
         the cart line to a different product */
      const _inCart = new Set();
      [S.cart, S.cart2].forEach(slot => { if (slot && String(slot.storeId) === String(store.id)) Object.keys(slot.items).forEach(i => { if (old[i]) _inCart.add(String(old[i].id)); }); });
      old.forEach(p => { if (p && p.id != null && !inMenu.has(String(p.id)) && _inCart.has(String(p.id))) products.push(p); });
      [S.cart, S.cart2].forEach(slot => {
        if (slot && String(slot.storeId) === String(store.id) && Object.keys(slot.items).length){
          const remapped = {};
          Object.entries(slot.items).forEach(([i, q]) => {
            const p = old[i]; if (!p) return;
            const ni = products.findIndex(x => String(x.id) === String(p.id));
            if (ni >= 0) remapped[ni] = Math.min(20, (remapped[ni] || 0) + q);
          });
          slot.items = remapped;
        }
      });
      store.products = products; store._menuLoaded = true; store._menuError = false;
    } else if (menuOk){
      /* a real empty menu is loaded, not loading forever */
      store._menuLoaded = true; store._menuError = false;
    } else {
      store._menuError = true;
    }
    store._menuTried = true; store._menuLoading = null;
    return store;
  })();
  return store._menuLoading;
}

const storeById = id => STORES.find(s => String(s.id) === String(id)) || null; /* hidden/demo/deleted store must vanish, never render as a ghost open shop */

const I = {
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.8"/></svg>',
  chevD:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>',
  chevR:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  tag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5v-9h9L21 12l-8.5 8.5z"/><circle cx="8" cy="8" r="1.8"/></svg>',
  cart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.4l2.2 11.2a1.8 1.8 0 0 0 1.8 1.4h7.9a1.8 1.8 0 0 0 1.8-1.4L20.5 8H6"/><circle cx="10" cy="20.4" r="1.5"/><circle cx="17.5" cy="20.4" r="1.5"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h4l1.8 4.8-2.4 1.9a13 13 0 0 0 5.4 5.4l1.9-2.4 4.8 1.8v4a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5z"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" stroke-width="1.8"/></svg>',
  cash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5h.01M18 14.5h.01" stroke-width="1.8"/></svg>',
  card:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/></svg>',
  wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19a1 1 0 0 1 1 1v2"/><path d="M3 7.5V18a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5.5A2.5 2.5 0 0 1 3 7.5z"/><circle cx="16.8" cy="15" r="1.3" fill="currentColor"/></svg>',
  gift:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3zm0 0a3 3 0 1 0-3-3c0 2 3 3 3 3z"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>',
  globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.7 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.7-3.9-9S9.4 5.6 12 3z"/></svg>',
  help:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12v1.2"/><path d="M12 17h.01" stroke-width="1.8"/></svg>',
  out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z"/></svg>',
  bike:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3.4"/><circle cx="18.5" cy="17" r="3.4"/><path d="M5.5 17 10 8h4.5l4 9M10 8 8.2 5H5.5M14.5 8l-2.6 9"/></svg>',
  store:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v10h16V10M3 6.5 5 3h14l2 3.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M9.5 20v-5h5v5"/></svg>',
  utensils:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a2 2 0 0 0 2 2v9M6 3v4M10 3v4a2 2 0 0 1-2 2M17 3c-1.8 1.6-2.6 4-2.6 6.4 0 2 .9 3.1 2.6 3.1V21M17 3v9.5"/></svg>',
  coffee:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h13V15a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a3 3 0 0 1 0 6H17M7.5 3.5c0 1.4-1.2 1.8-1.2 3.2M12 3.5c0 1.4-1.2 1.8-1.2 3.2"/></svg>',
  basket:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 9 3.6-5.4M19 9l-3.6-5.4M3.5 9h17l-1.6 9.2a2 2 0 0 1-2 1.8H7.1a2 2 0 0 1-2-1.8z"/><path d="M9 13.5v3M15 13.5v3"/></svg>',
  pill:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m10.5 3.5 10 10a4.95 4.95 0 0 1-7 7l-10-10a4.95 4.95 0 0 1 7-7z"/><path d="m7 7 10 10"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6A4.6 4.6 0 0 1 8.1 5c1.6 0 3.1.9 3.9 2.2C12.8 5.9 14.3 5 15.9 5a4.6 4.6 0 0 1 4.6 4.6c0 3.7-3.5 6.9-8.5 10.9z"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.5c4.4 0 7-2.9 7-6.8 0-3.4-2.1-5.6-3.9-7.7C13.6 5.3 12.4 3.6 12.3 2c-3 2-4.6 4.7-4.5 7.4-.9-.6-1.6-1.5-2-2.7C4.7 8.3 5 10.3 5 12.2c0 5 2.9 9.3 7 9.3z"/></svg>',
  settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  minus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l1 13a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1l1-13M10 11.5v5.5M14 11.5v5.5"/></svg>',
  filter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6.2 7.2V19l-3.6-2v-4.8Z"/></svg>',
  cloche:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="1.2"/><path d="M4 17.5a8 8 0 0 1 16 0M2.5 17.5h19M5 20.5h14"/></svg>',
  cross:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/></svg>',
  warehouse:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10.2L12 5l8 5.2V20M9.4 20v-5.6h5.2V20M4 20h16"/></svg>',
  percent:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
  ticket:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5Z"/><path d="M14.5 7v2M14.5 11v2M14.5 15v2"/></svg>',
  leaf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 11 10 5 20 4c-.6 10-5.5 15-13 15M5 19c2-6 6-10 11-12"/></svg>',
  route:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h.5"/></svg>',
  receipt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21Z"/><path d="M9 8h6M9 12h6"/></svg>',
  calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M4 11h16M8.5 3.5V7M15.5 3.5V7"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.5"/><path d="M3.5 20c.8-3.4 2.9-5 5.5-5s4.7 1.6 5.5 5M16 5.6a3.5 3.5 0 0 1 0 5.8M17.8 15.3c1.5.7 2.4 2.2 2.9 4.7"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7-4M8.2 13.2l7 4"/></svg>',
  camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="M8.5 16.5v-5M12.5 16.5v-8M16.5 16.5v-3.5"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 5 6v6c0 4.4 3 7.4 7 8.5 4-1.1 7-4.1 7-8.5V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 3.5 19.5h17Z"/><path d="M12 10v4.5"/><path d="M12 17.2h.01" stroke-width="2.6"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 8h.01" stroke-width="2.6"/></svg>',
  download:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/><path d="M12 15.2h.01" stroke-width="2.6"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12s3.2-5.5 9-5.5S21 12 21 12s-3.2 5.5-9 5.5S3 12 3 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  zap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 5 13.5h5L9.5 21 19 10h-5.5Z"/></svg>',
  award:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="6"/><path d="m9.8 10 1.6 1.6 3-3.2M9 15.5 7.5 21l4.5-2.4L16.5 21 15 15.5"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6"/></svg>',
  smile:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.8 9.5h.01M15.2 9.5h.01" stroke-width="2.6"/><path d="M8.5 14.5a5 5 0 0 0 7 0"/></svg>',
  sparkles:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4l1.7 4.8 4.8 1.7-4.8 1.7L11 17l-1.7-4.8L4.5 10.5l4.8-1.7Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/></svg>',
  bread:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5C4 7.5 7.6 5 12 5s8 2.5 8 5.5c0 1.8-1 3-2.4 3.7V19a1.5 1.5 0 0 1-1.5 1.5H7.9A1.5 1.5 0 0 1 6.4 19v-4.8C5 13.5 4 12.3 4 10.5Z"/><path d="m9 9.5 1.6 1.6M13 9.5l1.6 1.6"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7Z"/><path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H19v4H6.5A1.5 1.5 0 0 1 5 19.5Z"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 11 8-7 8 7"/><path d="M6 9.5V20a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5"/><path d="M10 21v-6h4v6"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>',
  crown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16M4 18 3 8l5.5 4L12 6l3.5 6L21 8l-1 10"/></svg>',
  starLine:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.5 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 17.2l-5.4 2.9 1.1-6L3.2 9.9l6.1-.8z"/></svg>'
};
const CAT_ICON = { "مطعم":I.cloche, "سوبر ماركت":I.basket, "هايبر ماركت":I.warehouse, "كافيه":I.coffee, "صيدلية":I.cross, "صيدلية 24 ساعة":I.cross };
const starRow = (n, total) => `<span class="rev-star-row">${Array.from({length: total||5}, (_,i) => i < n ? I.star : I.starLine.replace("<svg", '<svg class="off"')).join("")}</span>`;

const T = {
  ar:{home:"الرئيسية",search:"البحث",offers:"العروض",cart:"السلة",profile:"حسابي",egp:"جنيه",open:"مفتوح",closed:"مغلق",
    deliverTo:"التوصيل إلى",allAreas:"كل الأقصر",searchPh:"ابحث عن متجر أو أكلة…",featured:"متاجر مميزة",allStores:"كل المتاجر",
    sortNear:"الأقرب",sortRate:"الأعلى تقييمًا",sortFast:"الأسرع",sortFee:"أرخص توصيل",storesCount:"متجر",start:"ابدأ الآن",guest:"الدخول كضيف",
    add:"أضف",viewCart:"عرض السلة",subtotal:"المجموع الفرعي",delivery:"رسوم التوصيل",discount:"خصم",total:"الإجمالي",
    free:"مجاني",checkout:"إتمام الطلب",placeOrder:"تأكيد الطلب",track:"تتبع الطلب",reorder:"إعادة الطلب",orders:"طلباتي"},
  en:{home:"Home",search:"Search",offers:"Offers",cart:"Cart",profile:"Profile",egp:"EGP",open:"Open",closed:"Closed",
    deliverTo:"Deliver to",allAreas:"All Luxor",searchPh:"Search stores or dishes…",featured:"Featured stores",allStores:"All stores",
    sortNear:"Nearest",sortRate:"Top rated",sortFast:"Fastest",sortFee:"Lowest fee",storesCount:"stores",start:"Get started",guest:"Continue as guest",
    add:"Add",viewCart:"View cart",subtotal:"Subtotal",delivery:"Delivery fee",discount:"Discount",total:"Total",
    free:"Free",checkout:"Checkout",placeOrder:"Place order",track:"Track order",reorder:"Reorder",orders:"My orders"}
};

const S = {
  lang:"ar", dark:false, user:{name:"ضيف بنانا", phone:""},
  area:"الكل", cat:"الكل", cuisine:"الكل", sort:"rate", favs:new Set(), recentStores:[],
  cart:{storeId:null, items:{}}, cart2:{storeId:null, items:{}}, promos:new Set(), promoMeta:{},
  addresses:[],
  selAddr:null, slot:"في أسرع وقت", pay:"cash",
  points:0, wallet:0,
  orders:[],
  recent:[], lastOrder:null, trackTimer:null, current:"splash", history:[],
  saved:[], notifUnread:0, placed:0, splashTimer:null
};
const t = k => T[S.lang][k] || k;
/* Bilingual label helper. It lived only inside a later IIFE, so every screen
   using L() (prescription, assistant, wallet, support, invoice...) threw
   ReferenceError and rendered blank. Defined once, globally, here. */
const L = (ar, en) => S.lang === "ar" ? ar : en;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* ids inside inline onclick="...'ID'..." : entity-escaping is decoded back
   by the HTML parser before JS runs, so keep only id-safe characters */
const safeId = s => String(s == null ? "" : s).replace(/[^A-Za-z0-9_-]/g, "");
const money = n => (Math.round(n*100)/100).toLocaleString("en-US",{maximumFractionDigits:2});
const etaMin = s => parseInt(s.eta) || 99;
const logoSrc = () => S.dark ? "assets/banana-go-logo-reverse.svg?v=master28" : "assets/banana-go-logo-primary.svg?v=master28";
const MARK_PALETTES = [["#FFC400","#FF7A00"],["#FF7A00","#5C2E0E"],["#8A4B16","#5C2E0E"],
  ["#FFD94D","#FF7A00"],["#5C2E0E","#3E1D07"],["#FFB300","#8A4B16"],["#1F9D55","#14663A"],["#E5484D","#8F1D22"]];
const MARK_ICONS = {
  "مطعم":'<path d="M5 17.5a7 7 0 0 1 14 0"/><path d="M3.5 17.5h17"/><path d="M5.5 20.5h13"/><circle cx="12" cy="8.6" r="1.15"/>',
  "صيدلية":'<path d="M10.2 4.5h3.6v5.7h5.7v3.6h-5.7v5.7h-3.6v-5.7H4.5v-3.6h5.7z" fill="#fff" stroke="none"/>',
  "سوبر ماركت":'<path d="M3.5 4.5h2.2l2 10.6a1.7 1.7 0 0 0 1.7 1.3h7.4a1.7 1.7 0 0 0 1.7-1.3l1.3-6.6H6.2"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  "هايبر ماركت":'<path d="M4 20V10.2L12 5l8 5.2V20"/><path d="M9.4 20v-5.6h5.2V20"/><path d="M4 20h16"/>',
  "كافيه":'<path d="M5 10h11.5v4.6A5.4 5.4 0 0 1 11.1 20h-.7A5.4 5.4 0 0 1 5 14.6z"/><path d="M16.5 11.2h1.4a2.9 2.9 0 0 1 0 5.8h-1.6"/><path d="M8.2 4.2c-.9 1.2.9 1.9 0 3.1M12.4 4.2c-.9 1.2.9 1.9 0 3.1"/>'};
let markSeq = 0;
function designedMark(s){
  let h = 0; for (const ch of s.id) h = (h*31 + ch.charCodeAt(0)) >>> 0;
  const pal = MARK_PALETTES[h % MARK_PALETTES.length];
  const gid = "mg" + (++markSeq);
  const initial = esc((s.name.replace(/^ال(?=[\u0627-\u064A])/, "").trim()[0] || "ب").toUpperCase());
  return `<svg class="designed-mark" viewBox="0 0 96 96" role="img" aria-label="${esc(s.name)}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs>
    <rect width="96" height="96" fill="url(#${gid})"/>
    <circle cx="84" cy="10" r="26" fill="#fff" opacity=".14"/><circle cx="8" cy="90" r="20" fill="#fff" opacity=".12"/>
    <path d="M-6 74Q30 58 56 72T102 66V96H-6Z" fill="#fff" opacity=".13"/>
    <g transform="translate(24 14) scale(2)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${MARK_ICONS[s.category] || MARK_ICONS["مطعم"]}</g>
    <text x="80" y="86" text-anchor="middle" font-family="Cairo,sans-serif" font-weight="900" font-size="21" fill="#fff" opacity=".92">${initial}</text>
  </svg>`;
}
function storeLogo(s, cls){
  if (!s) s = {id:"",name:"بنانا",category:"مطعم",logo:"",logoTier:2};
  if (s.logoTier === 2 || !s.logo)
    return `<div class="store-logo is-mark ${cls||""}" data-logo-tier="2">${designedMark(s)}</div>`;
  return `<div class="store-logo ${s.logoTier===1?"is-photo":""} ${cls||""}" data-logo-tier="${s.logoTier}"><img src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy" decoding="async" onerror="logoImgError(this,'${safeId(s.id)}')"></div>`;
}
function logoImgError(img, id){
  const st = storeById(id), host = img.closest(".store-logo");
  if (!st || !host) return;
  if (st.logoFallback && img.dataset.fbStage !== "svg"){
    img.dataset.fbStage = "svg";
    const next = st.logoFallback; st.logoFallback = "";
    st.logo = next; img.src = next; return;
  }
  st.logoTier = 2; st.logo = ""; /* cache failure: never re-request the 404 */
  host.className = host.className.replace(/is-photo/g, "").trim() + " is-mark";
  host.dataset.logoTier = "2"; host.innerHTML = designedMark(st);
}
function starRowHtml(r){
  const full = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
  return I.star.repeat(full) + `<span style="opacity:.25">${I.star.repeat(5 - full)}</span>`;
}
function metaHtml(s){
  return `<div class="meta">${effRating(s)>0?`<span class="rate">${I.star}<span class="num">${Math.min(5, Math.max(0, Number(s.rating) || 0)).toFixed(1)}</span>${s.reviews?` <span class="num" style="color:var(--muted)">(${s.reviews})</span>`:""}</span>`:`<span class="rate">جديد</span>`}
    ${s.eta?`<span class="meta-ic">${I.clock}</span><span class="num" dir="ltr">${esc(s.eta)}</span>`:""}
    <span>توصيل <span class="num">${feeOf(s)}</span> ${t("egp")}</span>
    <span>${I.pin.replace("<svg",'<svg style="width:13px;height:13px;vertical-align:-2px"')} ${esc(s.area)}</span></div>`;
}
/* Dual-store cart: S.cart + S.cart2, max two stores, one captain brings both. */
function cartSlots(){
  if (!S.cart2) S.cart2 = {storeId:null, items:{}};
  return [S.cart, S.cart2].filter(sl => sl.storeId && Object.keys(sl.items).length);
}
function cartSlotOf(storeId){
  if (!S.cart2) S.cart2 = {storeId:null, items:{}};
  if (String(S.cart.storeId) === String(storeId)) return S.cart;
  if (String(S.cart2.storeId) === String(storeId)) return S.cart2;
  return null;
}
function cartQtyOf(storeId, idx){
  const sl = cartSlotOf(storeId);
  return sl ? (sl.items[idx] || 0) : 0;
}
function slotSubtotal(sl){
  const st = storeById(sl.storeId);
  if (!st) return 0;
  return Object.entries(sl.items).reduce((sum,[i,q]) => sum + ((st.products[i]||{}).price||0)*q, 0);
}
function cartCount(){ return cartSlots().reduce((a,sl) =>
  a + Object.values(sl.items).reduce((x,y)=>x+y,0), 0); }
function cartSubtotal(){ return cartSlots().reduce((a,sl) => a + slotSubtotal(sl), 0); }
function clearCartAll(){
  S.cart = {storeId:null, items:{}}; S.cart2 = {storeId:null, items:{}};
  S.promos.clear(); S.itemNotes = {};
}
const DELIVERY_FEE = 20, FREE_OVER = 200;
const feeOf = s => (s && s.fee != null) ? s.fee : DELIVERY_FEE;
function promoDiscCodes(){
  return [...S.promos].filter(c => (c === "LUXOR15" && advActive(c)) ||
    ["FLAT","PERCENT"].includes(String(((S.promoMeta || {})[c] || {}).discount_type || "").toUpperCase()));
}
function promoFlatDisc(sub){
  let d = 0;
  for (const c of S.promos){
    if (c === "LUXOR15") d += advActive(c) ? advValue(c, 15) : 0;
    else { const m = (S.promoMeta || {})[c];
      const ty = m ? String(m.discount_type).toUpperCase() : "";
      if (ty === "FLAT") d += Math.max(0, Number(m.value) || 0);
      /* same formula as server applyPromoCodes: round(subtotal*pct)/100, pct capped 90 */
      else if (ty === "PERCENT") d += Math.round(sub * Math.min(90, Math.max(0, Number(m.value) || 0))) / 100; }
  }
  return sub > 0 ? Math.min(d, sub) : 0;
}
function promoFreeDel(){
  for (const c of S.promos){
    if (c === "BANANA20") return advActive(c);
    const m = (S.promoMeta || {})[c];
    if (m && String(m.discount_type).toUpperCase() === "FREE_DELIVERY") return true;
  }
  return false;
}
function totals(){
  const slots = cartSlots();
  const sub = cartSubtotal();
  const disc = promoFlatDisc(sub);
  const freeDel = sub >= FREE_OVER || promoFreeDel();
  /* Dual fee (Mostafa): each store's own fee, summed, minus 10%:
     fee = round((fee1 + fee2) * 0.9). Free codes / free over 200 zero it. */
  const feeParts = slots.map(sl => feeOf(storeById(sl.storeId)));
  const rawFee = feeParts.reduce((a,b)=>a+b,0);
  const dualFee = slots.length === 2 ? Math.round(rawFee * 0.9) : rawFee;
  const del = sub===0 ? 0 : (freeDel ? 0 : dualFee);
  return {sub, disc, del, total: sub - disc + del, freeDel,
    dual: slots.length === 2, feeParts, rawFee,
    feeDisc: slots.length === 2 && !freeDel ? rawFee - dualFee : 0};
}
function totalsHtml(){
  const x = totals();
  const slots = cartSlots();
  const perStore = x.dual ? slots.map(sl => {
    const st = storeById(sl.storeId);
    return `<div class="row"><span>${esc(st ? st.name : "متجر")}</span><b class="num">${money(slotSubtotal(sl))} ${t("egp")}</b></div>`;
  }).join("") : "";
  const feeRows = x.dual
    ? slots.map((sl,i) => `<div class="row"><span>توصيل ${esc((storeById(sl.storeId)||{}).name || "متجر")}</span><b class="num">${money(x.feeParts[i])} ${t("egp")}</b></div>`).join("")
      + (x.del===0
        ? `<div class="row disc"><span>خصم الطلب المزدوج والتوصيل المجاني</span><b class="num">−${money(x.rawFee)} ${t("egp")}</b></div>`
        : `<div class="row disc"><span>خصم 10% طلب مزدوج — كابتن واحد للمكانين</span><b class="num">−${money(x.feeDisc)} ${t("egp")}</b></div>`)
      + `<div class="row"><span>${t("delivery")} (بعد الخصم)</span><b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>`:`${money(x.del)} ${t("egp")}`}</b></div>`
    : `<div class="row"><span>${t("delivery")}</span><b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>`:`${money(x.del)} ${t("egp")}`}</b></div>`;
  return `<div class="totals">
    ${perStore}
    <div class="row"><span>${t("subtotal")}</span><b class="num">${money(x.sub)} ${t("egp")}</b></div>
    ${x.disc?`<div class="row disc"><span>${t("discount")} ${promoDiscCodes().join(" + ")||"LUXOR15"}</span><b class="num">−${money(x.disc)} ${t("egp")}</b></div>`:""}
    ${feeRows}
    <div class="row grand"><span>${t("total")}</span><b class="num">${money(x.total)} ${t("egp")}</b></div>
  </div>`;
}
let toastTimer;
function toast(msg){
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.toggle("no-nav", ["splash","login","confirm"].includes(S.current));
  el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.remove("show"), 2600);
}
function countUp(el, to){
  const from = parseInt(el.dataset.v||"0"), t0 = performance.now();
  (function step(now){
    const p = Math.min(1,(now-t0)/600), e = 1-Math.pow(1-p,3);
    el.textContent = money(Math.round(from+(to-from)*e));
    if (p<1) requestAnimationFrame(step); else el.dataset.v = to;
  })(t0);
}
