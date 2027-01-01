
/* =====================================================================
   WIRING — connects the prototype screens to the real backend.
   No style/layout changes: handlers are re-bound to API calls only.
   PENDING BACKEND features keep prototype demo behaviour on
   localStorage: BANANA+, group, scheduled, wallet, points,
   gift cards, family, voice order, captain chat.
   ===================================================================== */
(function(){
"use strict";
const LS = {
  get(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch(e){ return fb; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
let pendingCart = null;   /* cart entries waiting for their store menu */

/* ---------- persistence: cart (banana_cart_v1, live-app entry shape) ---------- */
function persistCart(){
  const out = {};
  cartSlots().forEach(sl => {
    const st = storeById(sl.storeId);
    Object.entries(sl.items).forEach(([i, q]) => {
      const p = st && st.products[i]; if (!p) return;
      const key = sl.storeId + ":" + (p.id != null ? String(p.id) : i);
      out[key] = {id:p.id, name:p.name, price:p.price, qty:q, storeName:st.name,
        note:(S.itemNotes || {})[sl.storeId+":"+i] || "", img:p.img || "mart", storeId:sl.storeId,
        unconfirmed:p.confirmed === 0, idx:+i};
    });
  });
  LS.set("banana_cart_v1", out);
}
function restoreCart(){
  const v = LS.get("banana_cart_v1", null);
  if (!v || typeof v !== "object") return;
  if (v.storeId && v.items){ S.cart = {storeId:v.storeId, items:v.items}; return; }
  const entries = Object.values(v).filter(e => e && e.storeId && e.qty > 0);
  if (!entries.length) return;
  pendingCart = entries;
  const storeIds = [...new Set(entries.map(e => e.storeId))].slice(0, 2);
  S.cart = {storeId:storeIds[0], items:{}};
  S.cart2 = {storeId:storeIds[1] || null, items:{}};
  entries.forEach(e => {
    const slot = String(e.storeId) === String(S.cart.storeId) ? S.cart
      : (String(e.storeId) === String(S.cart2.storeId) ? S.cart2 : null);
    if (slot && e.idx != null) slot.items[e.idx] = e.qty;
  });
}
async function remapPendingCart(){
  if (!pendingCart) return;
  const entries = pendingCart;
  let allLoaded = true;
  for (const sl of [S.cart, S.cart2]){
    if (!sl || !sl.storeId) continue;
    const st = storeById(sl.storeId);
    if (!st) continue;
    await bnLoadMenu(st);
    if (!st._menuLoaded){ allLoaded = false; continue; }
    const items = {};
    entries.filter(e => String(e.storeId) === String(sl.storeId)).forEach(e => {
      const idx = st.products.findIndex(p => String(p.id) === String(e.id));
      if (idx >= 0){ items[idx] = e.qty; if (e.note) S.itemNotes[sl.storeId + ":" + idx] = e.note; }
    });
    sl.items = items;
    if (!Object.keys(items).length) sl.storeId = null;
  }
  if (!allLoaded) return; /* keep pendingCart; retry on next boot/load */
  if ((!S.cart.storeId || !Object.keys(S.cart.items).length) && S.cart2.storeId){
    S.cart = S.cart2; S.cart2 = {storeId:null, items:{}};
  }
  pendingCart = null;
  persistCart(); refreshBadge(false); updateSticky();
}

/* ---------- persistence: orders + PENDING-BACKEND demo state ---------- */
function persistOrders(){
  LS.set("banana_customer_orders_v1", S.orders.map(o => ({
    id:o.no, no:o.no, store:o.storeName || "", storeName:o.storeName || "",
    storeId:o.storeId, total:o.total, status:o.realStatus || (o.status === "live" ? "PENDING" : "DELIVERED"),
    trackToken:o.trackToken || "", address:o.address || o.addr || "", groupId:o.groupId || "", groupOrders:o.groupOrders || null,
    items:o.items, when:o.when, pay:o.pay, points:o.points, pointsAwarded:o.pointsAwarded !== false, slot:o.slot, addr:o.addr, rating:(o.rating != null ? o.rating : null)
  })));
  const live = S.orders.find(o => o.status === "live");
  if (live) LS.set("banana_active_order_v1", {id:live.no, store:live.storeName || "",
    storeId:live.storeId, total:live.total, status:live.realStatus || "PENDING",
    token:live.trackToken || "", trackToken:live.trackToken || "", address:live.address || ""});
  else LS.del("banana_active_order_v1");
}
function restoreOrders(){
  const rows = LS.get("banana_customer_orders_v1", []);
  if (!Array.isArray(rows)) return;
  S.orders = rows.filter(o => o && (o.no || o.id)).map(o => ({
    no:o.no || o.id, storeId:o.storeId || "", storeName:o.storeName || o.store || "",
    items:Array.isArray(o.items) ? o.items : [], total:Number(o.total || 0),
    status:String(o.status).toUpperCase() === "DELIVERED" ? "done" : ["CANCELLED","REJECTED"].includes(String(o.status).toUpperCase()) ? "cancelled" : "live",
    realStatus:o.status || "", when:o.when || "", addr:o.addr || o.address || "",
    slot:o.slot || "في أسرع وقت", pay:o.pay || "كاش عند الاستلام",
    points:o.points || Math.floor(Number(o.total || 0) / 10),
    pointsAwarded:o.pointsAwarded === false ? false : true,
    rating:(o.rating != null ? o.rating : null),
    groupId:o.groupId || "", groupOrders:Array.isArray(o.groupOrders) ? o.groupOrders : null,
    trackToken:o.trackToken || o.token || "", address:o.address || ""
  }));
  const live = S.orders.find(o => o.status === "live");
  if (live) S.lastOrder = live;
}
function persistDemo(){
  LS.set("bn_new_demo_v1", {wallet:S.wallet, points:S.points, plus:S.plus || null,
    giftCards:S.giftCards || [], family:S.family || null, scheduled:S.scheduled || [],
    addresses:S.addresses, selAddr:S.selAddr, favs:[...S.favs], recent:S.recent,
    recentStores:S.recentStores, lang:S.lang, dark:S.dark,
    saved:S.saved || [], notifUnread:S.notifUnread, tickets:S.tickets || [],
    seedPurged:true, seedPurged2:true});
}
/* earlier screens (favorites/saved/notifications) call these by name */
window.persistDemo = persistDemo;
window.persistCart = persistCart;
function restoreDemo(){
  const d = LS.get("bn_new_demo_v1", null);
  if (!d || typeof d !== "object" || Array.isArray(d)) return;
  const obj = x => x && typeof x === "object" && !Array.isArray(x);
  const fin = x => typeof x === "number" && isFinite(x) && x >= 0;
  if (fin(d.wallet)) S.wallet = d.wallet;
  if (fin(d.points)) S.points = Math.floor(d.points);
  if (obj(d.plus) && S.plus) S.plus = d.plus;
  if (Array.isArray(d.giftCards)){
    const cards = d.giftCards.filter(c => obj(c) && typeof c.code === "string" && fin(c.balance));
    if (cards.length) S.giftCards = cards;
  }
  if (obj(d.family) && S.family && Array.isArray(d.family.members) && d.family.members.length
      && d.family.members.every(m => obj(m) && typeof m.name === "string")){
    S.family = d.family;
    if (!fin(S.family.wallet)) S.family.wallet = 0;
    if (!Array.isArray(S.family.approvals)) S.family.approvals = [];
    if (!Array.isArray(S.family.history)) S.family.history = [];
    if (!obj(S.family.settings)) S.family.settings = {approval:true, notify:true};
  }
  if (Array.isArray(d.scheduled))
    S.scheduled = d.scheduled.filter(e => obj(e) && e.storeId && Array.isArray(e.items) &&
      e.items.every(it => obj(it) && isFinite(it.i) && isFinite(it.q)));
  if (Array.isArray(d.addresses)){
    const addrs = d.addresses.filter(a => obj(a) && a.id != null);
    if (addrs.length){ S.addresses = addrs;
      S.selAddr = addrs.some(a => a.id === d.selAddr) ? d.selAddr : addrs[0].id; }
  }
  if (Array.isArray(d.favs)) S.favs = new Set(d.favs.filter(x => typeof x === "string" || typeof x === "number"));
  if (Array.isArray(d.recent)){
    const rec = d.recent.filter(x => typeof x === "string");
    if (rec.length) S.recent = rec;
  }
  if (Array.isArray(d.recentStores))
    S.recentStores = d.recentStores.filter(x => typeof x === "string" || typeof x === "number");
  if (Array.isArray(d.saved))
    S.saved = d.saved.filter(e => obj(e) && e.storeId &&
      (e.id != null || isFinite(e.idx))).map(e => ({storeId:e.storeId, idx:e.idx,
        id:e.id, name:typeof e.name === "string" ? e.name : "",
        price:fin(e.price) ? e.price : 0, img:typeof e.img === "string" ? e.img : "",
        storeName:typeof e.storeName === "string" ? e.storeName : "",
        q:Math.min(20, Math.max(1, Math.floor(e.q) || 1))}));
  if (fin(d.notifUnread)) S.notifUnread = Math.floor(d.notifUnread);
  if (!d.seedPurged){
    /* one-time purge of prototype seed numbers (wallet 120 / points 340 /
       GIFT-BANANA100 / 3 unread / seeded searches) so a guest with no
       orders starts from honest zeros; points re-derive from real orders */
    S.wallet = 0;
    const rows = LS.get("banana_customer_orders_v1", []);
    S.points = Array.isArray(rows) ? rows.reduce((a,o) => a + (o && String(o.status).toUpperCase() === "DELIVERED" ? Math.floor(Number(o.points != null ? o.points : Number(o.total || 0) / 10)) : 0), 0) : 0;
    S.giftCards = (S.giftCards || []).filter(c => c.code !== "GIFT-BANANA100");
    S.notifUnread = 0;
    if (JSON.stringify(S.recent) === JSON.stringify(["كشري","بيتزا","قهوة"])) S.recent = [];
  }
  if (!d.seedPurged2){
    /* purge the seeded family (350 wallet, invented members/approval/history)
       and the seeded empty "home" address persisted by earlier builds */
    const names = (S.family && Array.isArray(S.family.members)) ? S.family.members.map(m => m.name) : [];
    if (["سارة","ليلى","يوسف"].every(n => names.includes(n)) && S.family.wallet === 350){
      S.family = {wallet:0, members:[{id:1,name:"انت",role:"ولي الأمر",child:false,limit:null,
        color:(typeof AV_COLORS !== "undefined" ? AV_COLORS[0] : "#FF7A00"),canOrder:true,useWallet:true}],
        approvals:[], history:[], settings:{approval:true,notify:true}};
    }
    S.addresses = (S.addresses || []).filter(a => !(String(a.id) === "1" && a.label === "البيت" && !a.detail));
    if (!S.addresses.some(a => a.id === S.selAddr)) S.selAddr = S.addresses.length ? S.addresses[0].id : null;
  }
  if (Array.isArray(d.tickets)){
    S.tickets = d.tickets.filter(tk => obj(tk) && tk.id != null &&
      typeof tk.title === "string" && Array.isArray(tk.msgs) && tk.msgs.length);
  }
  if (d.dark === true){
    /* light is the first-run default; a manual dark choice survives reload */
    S.dark = true;
    try { phone.classList.add("dark"); document.body.classList.add("dark"); } catch(e){}
  }
  if (d.lang === "en" || d.lang === "ar"){
    S.lang = d.lang;
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
  }
}
function restoreSession(){
  const me = LS.get("banana_customer_me", null);
  if (me){ if (me.name) S.user.name = me.name; if (me.phone) S.user.phone = me.phone; }
}

/* ---------- customer data from API (when signed in) ---------- */
async function loadCustomerData(){
  let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(e){}
  if (!tok) return;
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/me", {headers:bnHeaders()});
    if (r.status === 401){ LS.del("banana_customer_token"); LS.del("banana_customer_refresh"); LS.del("banana_customer_me"); return; }
    if (d && d.customer){ LS.set("banana_customer_me", d.customer);
      if (d.customer.name) S.user.name = d.customer.name;
      if (d.customer.phone) S.user.phone = d.customer.phone; }
  } catch(e){}
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/favorites", {headers:bnHeaders()});
    if (r.ok && d && Array.isArray(d.stores)) S.favs = new Set(d.stores.map(s => s.id));
  } catch(e){}
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/addresses", {headers:bnHeaders()});
    if (r.ok && Array.isArray(d) && d.length){
      S.addresses = d.map(a => ({id:a.id, label:a.label || "عنوان", area:a.zone || "الأقصر",
        detail:a.street || a.detail || "", lat:a.lat, lng:a.lng}));
      const def = d.find(a => Number(a.is_default) === 1);
      S.selAddr = (def || d[0]).id;
    }
  } catch(e){}
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/notifications", {headers:bnHeaders()});
    if (r.ok && d && Array.isArray(d.notifications))
      S.notifUnread = d.notifications.filter(n => !n.read).length;
  } catch(e){}
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/orders?limit=20", {headers:bnHeaders()});
    if (r.ok && Array.isArray(d) && d.length){
      const local = {}; S.orders.forEach(o => { local[o.no] = o; });
      /* a dual order is two server rows sharing group_id: show it once,
         combined total and both store names, like placeRealOrder does */
      const grouped = [], byGroup = {};
      d.forEach(o => {
        if (o.group_id && byGroup[o.group_id]){ byGroup[o.group_id].push(o); return; }
        const rows = [o];
        if (o.group_id) byGroup[o.group_id] = rows;
        grouped.push(rows);
      });
      S.orders = grouped.map(rows => {
        rows = rows.slice().sort((a, b) => Number(a.group_seq || 0) - Number(b.group_seq || 0));
        const o = rows[0];
        const prev = rows.map(r => local[r.id]).find(Boolean) || {};
        const dual = rows.length > 1;
        const total = Math.round(rows.reduce((a, r) => a + Number(r.total || 0), 0) * 100) / 100;
        const srvItems = rows.reduce((a, r) => a.concat((Array.isArray(r.items) ? r.items : [])
          .map(it => ({i:null, id:it.id, q:Number(it.qty || 1), name:it.name || "",
            price:Number(it.price || 0), storeId:r.store_id}))), []);
        const up = String(o.status).toUpperCase();
        const allDone = rows.every(r => String(r.status).toUpperCase() === "DELIVERED");
        const allCancelled = rows.every(r => ["CANCELLED","REJECTED"].includes(String(r.status).toUpperCase()));
        return {no:o.id, storeId:o.store_id || prev.storeId || "",
          storeName:dual ? rows.map(r => r.store_name).join(" + ") : (o.store_name || prev.storeName || ""),
          groupId:o.group_id || prev.groupId || "",
          groupOrders:dual ? rows.map(r => ({id:r.id, storeId:r.store_id, storeName:r.store_name,
            status:r.status, total:Number(r.total || 0), subtotal:Number(r.subtotal || 0),
            deliveryFee:Number(r.delivery_fee || 0)})) : (prev.groupOrders || null),
          items:(prev.items && prev.items.length) ? prev.items : srvItems, total:total,
          status:allDone ? "done" : allCancelled ? "cancelled" : "live", realStatus:o.status || "",
          when:prev.when || "", addr:prev.addr || o.address || "",
          slot:prev.slot || "في أسرع وقت", pay:prev.pay || "كاش عند الاستلام",
          points:prev.points || Math.floor(total / 10),pointsAwarded:prev.pointsAwarded === false ? false : (prev.pointsAwarded === true || allCancelled),
          rating:(o.rating != null ? o.rating : (prev.rating != null ? prev.rating : null)),
          trackToken:prev.trackToken || "", address:o.address || ""};
      });
      const live = S.orders.find(o => o.status === "live");
      if (live) S.lastOrder = live;
      persistOrders();
    }
  } catch(e){}
  if (["home","profile","orders"].includes(S.current))
    go(S.current, {replace:true});
}

/* ---------- broken-image guard (logo/cover keep their own fallbacks) ---------- */
document.addEventListener("error", e => {
  const img = e.target;
  if (!img || img.tagName !== "IMG" || img.dataset.fb) return;
  if (img.closest && img.closest(".store-logo")) return;
  img.dataset.fb = "1"; img.src = BN_IMG_PLACEHOLDER;
}, true);

/* ---------- persist on every navigation / cart mutation ---------- */
const _go = go;
go = function(id, opts){ persistCart(); persistDemo(); return _go(id, opts); };
const _addToCart = addToCart;
addToCart = function(storeId, idx, qty, fromEl){
  const ok = _addToCart(storeId, idx, qty, fromEl);
  persistCart(); return ok;
};
const _setQty = setQty;
setQty = function(idx, q, storeId){ _setQty(idx, q, storeId); persistCart(); };
window.addEventListener("beforeunload", () => { persistCart(); persistDemo(); });

/* ---------- store page: load real menu, favourite sync ---------- */
const _store = renderers.store;
renderers.store = function(el, opts){
  _store(el, opts);
  const s = storeById((opts && opts.storeId) || currentStoreId);
  if (!s) return;
  const fav = el.querySelector("#favBtn");
  if (fav) fav.addEventListener("click", async () => {
    persistDemo();
    let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(e){}
    if (!tok) return;
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/favorites/" + encodeURIComponent(s.id),
        {method:"POST", headers:bnHeaders()});
      if (r.ok && d && typeof d.favorite === "boolean"){
        if (d.favorite) S.favs.add(s.id); else S.favs.delete(s.id);
        fav.classList.toggle("on", d.favorite);
      }
    } catch(e){}
  });
  const menuRetry = el.querySelector("#menuRetry");
  if (menuRetry) menuRetry.onclick = () => {
    s._menuTried = false; s._menuError = false;
    go("store", {replace:true, storeId:s.id});
  };
  if (!s._menuLoaded && !s._menuTried){
    bnLoadMenu(s).then(() => {
      if (S.current === "store" && String(currentStoreId) === String(s.id))
        go("store", {replace:true, storeId:s.id, focusSection:(opts && opts.focusSection) || ""});
    });
  }
};

/* ---------- login: real OTP ---------- */
const _login = renderers.login;
renderers.login = function(el){
  _login(el);
  const sendBtn = el.querySelector("#sendOtp");
  if (!sendBtn) return;
  const origSend = sendBtn.onclick;
  sendBtn.onclick = async () => {
    const v = el.querySelector("#phoneInput").value.replace(/\D/g, "");
    if (!/^01\d{9}$/.test(v)){ origSend(); return; }   /* prototype shake/validation */
    sendBtn.disabled = true;
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/auth/otp/request", {method:"POST",
        headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone:v})});
      if (!r.ok){ toast((d && d.error) || "مش قادرين نبعت الكود دلوقتي — جرّب تاني"); sendBtn.disabled = false; return; }
      origSend();                                       /* prototype draws OTP step */
      if (d && d.devCode) toast("كود التجربة: " + d.devCode);
      bindOtp(el, v);
    } catch(e){ toast("مفيش اتصال — جرّب تاني"); sendBtn.disabled = false; }
  };
  function bindOtp(root, phone){
    const inputs = [...root.querySelectorAll("[data-otp]")];
    if (!inputs.length) return;
    let busy = false;
    async function verify(){
      if (busy) return;
      const code = inputs.map(x => x.value).join("");
      if (code.length < 4){ toast("دخّل كود التأكيد"); return; }
      busy = true;
      try {
        const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/auth/otp/verify", {method:"POST",
          headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone, code})});
        if (!r.ok || !d || !d.token){
          const row = root.querySelector("#otpRow");
          if (row){ row.classList.add("shake"); setTimeout(() => row.classList.remove("shake"), 500); }
          toast((d && d.error) || "الكود غلط — جرّب تاني");
          inputs.forEach(x => x.value = ""); inputs[0].focus(); busy = false; return;
        }
        try {
          localStorage.setItem("banana_customer_token", d.token);
          localStorage.setItem("banana_customer_refresh", d.refreshToken || "");
          localStorage.setItem("banana_customer_me", JSON.stringify(d.customer || null));
        } catch(e){}
        S.user.phone = phone;
        if (d.customer && d.customer.name) S.user.name = d.customer.name;
        else if (S.user.name === "ضيف بنانا") S.user.name = "عميل بنانا";
        toast("أهلًا بيك في بنانا");
        S.history = []; go("home");
        loadCustomerData();
      } catch(e){ toast("مفيش اتصال — جرّب تاني"); busy = false; }
    }
    inputs.forEach((inp, i) => {
      inp.oninput = () => {
        inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
        if (inp.value && i < inputs.length - 1) inputs[i + 1].focus();
        if (inputs.every(x => x.value)) verify();
      };
      inp.onkeydown = e => { if (e.key === "Backspace" && !inp.value && i > 0) inputs[i - 1].focus(); };
    });
    const vb = root.querySelector("#verifyOtp"); if (vb) vb.onclick = verify;
    const rb = root.querySelector("#resendOtp");
    if (rb) rb.onclick = async () => {
      try {
        const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/auth/otp/request", {method:"POST",
          headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone})});
        toast(r.ok ? (d && d.devCode ? "كود التجربة: " + d.devCode : "بعتنا كود جديد على " + phone)
                   : ((d && d.error) || "مش قادرين نبعت الكود دلوقتي"));
      } catch(e){ toast("مفيش اتصال — جرّب تاني"); }
    };
  }
};
/* logout clears the real session too */
document.addEventListener("click", e => {
  if (e.target && e.target.id === "loYes"){
    bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/auth/logout", {method:"POST", headers:bnHeaders()}).catch(() => {});
    LS.del("banana_customer_token"); LS.del("banana_customer_refresh"); LS.del("banana_customer_me");
  }
}, true);

/* ---------- cart: real promo validation ---------- */
const _cart = renderers.cart;
renderers.cart = function(el){
  _cart(el);
  const btn = el.querySelector("#promoApply"), inp = el.querySelector("#promoInput");
  if (!btn || !inp) return;
  const apply = async () => {
    const code = inp.value.trim().toUpperCase();
    if (!code) return;
    if (S.promos.has(code)){ toast("الكود ده مطبّق بالفعل"); return; }
    const x = totals();
    let ok = false, serverError = "", meta = null;
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/promos/validate", {method:"POST", headers:bnHeaders(),
        body:JSON.stringify({code, subtotal:x.sub,
          deliveryFee:x.dual ? Math.round(x.rawFee * 0.9) : feeOf(storeById(S.cart.storeId)),
          storeId:S.cart.storeId || undefined})});
      if (r.ok && d && (d.valid || d.ok || d.code)){ ok = true; meta = d.promo || null; }
      else if ((r.status === 400 || r.status === 404) && d && d.error) serverError = d.error; /* 404: unknown/disabled/expired — never accept locally */
    } catch(e){}
    /* fail closed: a network/5xx/429 answer never accepts a code locally,
       it may be admin-disabled or expired on the server */
    if (ok){
      S.promos.add(code);
      if (meta){ S.promoMeta = S.promoMeta || {}; S.promoMeta[code] = meta; }
      const free = code === "BANANA20" || (meta && String(meta.discount_type).toUpperCase() === "FREE_DELIVERY");
      toast(free ? "التوصيل بقى مجاني"
        : (meta && String(meta.discount_type).toUpperCase() === "PERCENT"
            ? "اتخصم " + money(meta.value) + "% من طلبك"
            : "اتخصم " + money(code === "LUXOR15" ? advValue(code,15) : ((meta && meta.value) || 0)) + " جنيه من طلبك"));
      go("cart", {replace:true});
    } else {
      const w = el.querySelector("#promoInputWrap");
      if (w){ w.classList.add("shake"); setTimeout(() => w.classList.remove("shake"), 500); }
      toast(serverError || "مش قادرين نتحقق من الكود دلوقتي — جرّب تاني بعد لحظة");
    }
  };
  btn.onclick = apply;
  inp.onkeydown = e => { if (e.key === "Enter") apply(); };
};

/* ---------- checkout: real order creation (live payload) ---------- */
const _checkout = renderers.checkout;
renderers.checkout = function(el){
  _checkout(el);
  /* local balances are experimental until a server ledger exists: say so
     at checkout, where the payable total is decided */
  try {
    const x0 = totals();
    if (x0.giftUse > 0 || x0.plusFree || S.pay === "wallet" || S.pay === "family"){
      const cta = el.querySelector(".cta-wrap");
      if (cta) cta.insertAdjacentHTML("beforebegin",
        '<div class="closed-banner" style="margin:12px 20px 0">المحفظة وكروت الهدايا وBANANA+ تجريبي غير مفعّل ولسه مش مربوط بالسيرفر — مش هيتخصم أي مبلغ محلي، والكابتن هيحصّل الإجمالي المؤكد من السيرفر كاش عند الاستلام.</div>');
    }
  } catch(e){}
  /* Electronic methods are disabled until /api/health confirms Paymob is enabled:
     before the answer lands, and if it fails, card / Apple Pay / Google Pay cannot
     be selected and no electronic order can slip through. */
  const setElectronic = enabled => {
    ["card","applepay","googlepay"].forEach(k => {
      const b = el.querySelector('[data-pay="' + k + '"]');
      if (!b) return;
      b.disabled = !enabled;
      b.setAttribute("aria-disabled", String(!enabled));
      b.style.opacity = enabled ? "" : "0.55";
      const p = b.querySelector(".info p");
      if (p) p.textContent = enabled
        ? (k === "card" ? "فيزا / ماستركارد عند تأكيد الطلب"
          : k === "applepay" ? "ادفع بمحفظة آبل عند تأكيد الطلب" : "ادفع بمحفظة جوجل عند تأكيد الطلب")
        : (k === "card" ? "قيد التفعيل — ادفع كاش عند الاستلام دلوقتي" : "قريبًا — ادفع كاش عند الاستلام دلوقتي");
    });
  };
  setElectronic(window.__bnPaymob === true);
  bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/health").then(({r, d}) => {
    window.__bnPaymob = !!(r.ok && d && d.integrations && d.integrations.paymobEnabled);
    if (S.current !== "checkout") return;
    setElectronic(window.__bnPaymob === true);
    if (window.__bnPaymob !== true && ["card","applepay","googlepay"].includes(S.pay)){
      S.pay = "cash"; go("checkout", {replace:true});
    }
  }).catch(() => {
    window.__bnPaymob = false;
    if (S.current !== "checkout") return;
    setElectronic(false);
    if (["card","applepay","googlepay"].includes(S.pay)){ S.pay = "cash"; go("checkout", {replace:true}); }
  });
  const btn = el.querySelector("#placeOrder");
  if (!btn) return;
  btn.onclick = () => {
    const phone = String(S.user.phone || "").replace(/[^0-9+]/g, "").replace(/^\+20/, "0");
    if (/^01\d{9}$/.test(phone)){ placeRealOrder(btn, phone); return; }
    const sh = openSheet('<h2>رقم موبايلك</h2>' +
      '<p class="sub">محتاجين رقمك عشان الكابتن يوصلك ويكلّمك عند التسليم.</p>' +
      '<div class="field"><label>رقم الموبايل</label>' +
      '<input id="coPhone" inputmode="tel" dir="ltr" style="text-align:end" placeholder="01xxxxxxxxx" maxlength="11"></div>' +
      '<div class="acts"><button class="btn-main" id="coPhoneGo">تأكيد الطلب</button></div>');
    sh.querySelector("#coPhoneGo").onclick = () => {
      const v = sh.querySelector("#coPhone").value.replace(/\D/g, "");
      if (!/^01\d{9}$/.test(v)){ toast("دخّل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)"); return; }
      S.user.phone = v; closeSheet(); placeRealOrder(btn, v);
    };
  };
};
let placing = false;
/* One idempotency key per checkout attempt: if the response is lost (tunnel,
   timeout) and the customer taps again with the same cart, the server hands
   back the order it already made instead of creating a twin. Any change to
   cart/phone/address/total mints a fresh key. */
let orderReqKey = "", orderReqSig = "";
function checkoutRequestKey(sig){
  if (sig !== orderReqSig || !orderReqKey){
    orderReqSig = sig;
    orderReqKey = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : "bn-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
  }
  return orderReqKey;
}
async function placeRealOrder(btn, phone){
  if (placing || cartCount() === 0) return;
  const slots = cartSlots();
  const store = storeById(S.cart.storeId);
  if (!store){ toast("المتجر مش متاح دلوقتي"); return; }
  const slotHeldClient = S.slot === "بعد ساعة" || S.slot === "بكرة 12 ظ"
    || (S.slot === "النهارده 6 م" && new Date().getHours() < 17)
    || (S.slot === "النهارده 8 م" && new Date().getHours() < 19);
  for (const sl of slots){
    const st = storeById(sl.storeId);
    if (!st.is_open && !slotHeldClient){ toast("متجر " + st.name + " مغلق دلوقتي — بيفتح " + (st.opensAt || "قريبًا")); return; }
    if (slotSubtotal(sl) < storeMin(st)){ toast("الحد الأدنى لطلب " + st.name + " هو " + storeMin(st) + " جنيه"); return; }
  }
  if (["card","applepay","googlepay"].includes(S.pay) && window.__bnPaymob !== true){
    toast("طريقة الدفع دي قريبًا — اختار كاش عند الاستلام"); return;
  }
  const x = totals();
  const addr = S.addresses.find(a => String(a.id) === String(S.selAddr));
  if (!addr){ toast(S.addresses.length ? "اختار عنوان التوصيل الأول" : "ضيف عنوان توصيل بالتفصيل الأول"); return; }
  if (!String(addr.detail || "").trim()){ toast("ضيف عنوان توصيل بالتفصيل الأول"); return; }
  /* Experimental local balances (wallet / family / gift / Plus) never
     deduct against the server total: the captain collects it in cash. */
  if (S.pay === "wallet" || S.pay === "family"){
    toast("المحفظة تجريبية ولسه غير مفعّلة — الدفع كاش عند الاستلام");
    S.pay = "cash";
  }
  let payLabel = (PAYS.find(p => p[0] === S.pay) || PAYS[0])[1];
  let walletUsed = 0;
  const slotItems = sl => {
    const st = storeById(sl.storeId);
    return Object.entries(sl.items).map(([i, q]) => {
      const p = st.products[i];
      return {id:p.id, name:p.name, price:p.price, qty:q, storeName:st.name,
        note:(S.itemNotes || {})[st.id+":"+i] || "", img:p.img || "mart", storeId:st.id,
        unconfirmed:p.confirmed === 0};
    });
  };
  const items = slots.reduce((a, sl) => a.concat(slotItems(sl)), []);
  const notesEl = document.querySelector("#orderNotes");
  const payload = {
    storeId: store.id,
    customerName: S.user.name && S.user.name !== "ضيف بنانا" ? S.user.name : "عميل بنانا",
    customerPhone: phone,
    zone: addr.area, address: addr.detail, lat: addr.lat, lng: addr.lng,
    items: items, subtotal: x.sub, deliveryFee: x.del,
    promoCode: S.promos.has("LUXOR15") ? "LUXOR15" : (S.promos.has("BANANA20") ? "BANANA20" : ""),
    promoCodes: [...S.promos], /* server stacks all codes + free delivery over 200 (program-3) */
    paymentMethod: S.pay === "card" ? "CARD" : S.pay === "applepay" ? "APPLE_PAY" : S.pay === "googlepay" ? "GOOGLE_PAY" : "COD",
    walletUsed: walletUsed, total: x.total
  };
  if (slots.length === 2){
    payload.dualStores = slots.map(sl => ({storeId: sl.storeId, items: slotItems(sl)}));
  }
  if (notesEl && notesEl.value.trim()) payload.notes = notesEl.value.trim();
  if (S.slot && S.slot !== "في أسرع وقت") payload.slot = S.slot;
  S.orderNotes = "";
  payload.clientRequestId = checkoutRequestKey(JSON.stringify(
    [slots.map(sl => sl.storeId).join("+"), phone, addr.detail, x.total,
     items.map(i => i.id + "x" + i.qty + (i.note ? ":" + i.note : "")).join(","),
     payload.notes || "", payload.slot || "", [...S.promos].sort().join("+")]));
  placing = true; btn.disabled = true;
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/orders", {method:"POST", headers:bnHeaders(),
      body:JSON.stringify(payload)});
    if (!r.ok || !d || !d.id || !d.track_token){
      toast((d && d.error) || "مش قادرين نأكد الطلب دلوقتي — جرّب تاني");
      return;
    }
    /* a duplicate answer means the first attempt already landed (and already
       deducted locally when its response was lost is impossible to know), so
       never deduct the local balances twice for one order */
    /* no local balance deduction: wallet/family/gift/Plus are experimental
       until a server ledger exists, cash total is the server total */
    const order = {no:d.id, storeId:store.id,
      storeName:(d.dual && Array.isArray(d.orders))
        ? d.orders.map(o => o.store_name).join(" + ")
        : (d.store_name || store.name),
      groupId:d.group_id || "", groupOrders:(d.dual && Array.isArray(d.orders))
        ? d.orders.map(o => ({id:o.id, storeId:o.store_id, storeName:o.store_name,
            status:o.status, total:o.total, subtotal:o.subtotal, deliveryFee:o.delivery_fee}))
        : null,
      items:slots.reduce((a, sl) => {
        const st = storeById(sl.storeId);
        return a.concat(Object.entries(sl.items).map(([i, q]) => ({i:+i, q,
          name:st.products[i].name, price:st.products[i].price, storeId:st.id})));
      }, []),
      total:d.total, status:"live", realStatus:d.status || "PENDING", when:"الآن",
      addr:addr.label + " · " + addr.area, address:d.address || addr.detail,
      slot:S.slot, pay:payLabel, points:Math.floor(d.total / 10), pointsAwarded:false,
      trackToken:d.track_token};
    const existingOrder = S.orders.find(o => String(o.no) === String(d.id));
    if (existingOrder){
      /* lost-response retry: the order is already here, never double it
         or its points */
      S.lastOrder = existingOrder;
    } else {
      S.orders.unshift(order); S.placed++; S.lastOrder = order;
      /* points land on delivery (tracking poll), not on placement: a cancelled
         order used to keep points it never earned */
      if (!d.duplicate && x.plusFree && S.plus){
        S.plus.saved = (S.plus.saved || 0) + (x.plusSaved || 0);
        S.plus.orders = (S.plus.orders || 0) + 1;
      }
    }
    if (S.slot !== "في أسرع وقت" && !S.scheduled.some(e => e.orderNo === d.id)){
      /* PENDING BACKEND: scheduled slot kept locally, once per real order */
      const sig = store.id + "|" + S.slot + "|" + order.items.map(x => x.i + "x" + x.q).join(",");
      S.scheduled.unshift({id:Date.now(), sig, storeId:store.id, storeName:store.name,
        items:order.items, slot:S.slot, total:d.total, status:"مجدول",
        addr:order.addr, orderNo:d.id});
    }
    orderReqKey = ""; orderReqSig = "";
    S.slot = "في أسرع وقت";
    clearCartAll();
    persistCart(); persistOrders(); persistDemo();
    refreshBadge(false); updateSticky();
    if (["CARD","APPLE_PAY","GOOGLE_PAY"].includes(payload.paymentMethod)){
      try {
        const pay = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/payments/paymob/init", {method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({orderId:d.id, method:payload.paymentMethod, amountEgp:d.total,
            customerPhone:phone, customerName:payload.customerName})});
        if (pay.d && /^https:\/\//.test(pay.d.checkoutUrl || "")) window.open(pay.d.checkoutUrl, "_blank");
        else toast((pay.d && (pay.d.error || pay.d.message)) ||
          "الدفع بالكارت ما اكتملش — ادفع كاش عند الاستلام");
      } catch(e){ toast("مش قادرين نفتح صفحة الدفع — الطلب اتسجل، ادفع كاش عند الاستلام"); }
    }
    S.history = []; go("confirm");
    if (Array.isArray(d.rejected_codes) && d.rejected_codes.length)
      toast("كود " + d.rejected_codes.join("، ") + " ما اتطبقش على الطلب ده");
    if (Math.abs(Number(d.total) - x.total) > 0.01)
      toast("الإجمالي النهائي المؤكد من السيرفر: " + money(d.total) + " جنيه");
  } catch(e){
    toast("مفيش اتصال — الطلب ما اتبعتش، جرّب تاني");
  } finally { placing = false; btn.disabled = false; }
}

/* ---------- tracking: poll real status ---------- */
const _tracking = renderers.tracking;
renderers.tracking = function(el, opts){
  _tracking(el, opts);
  const o = S.lastOrder || S.orders.find(x => x.status === "live") || S.orders[0];
  if (!o || !o.no) return;
  if (o.groupOrders && o.groupOrders.length && !el.querySelector(".dual-track")){
    const stAr = st => ({PENDING:"اتأكد",ACCEPTED:"اتقبل",PREPARING:"بيتجهّز",READY:"جاهز للاستلام",
      ON_THE_WAY:"الكابتن استلمه",OUT_FOR_DELIVERY:"الكابتن استلمه",DELIVERED:"اتسلّم",CANCELLED:"اتلغى"})[st] || st;
    const box = document.createElement("div");
    box.className = "dual-track rise";
    box.style.cssText = "margin:14px 16px 0;padding:14px 16px;border-radius:18px;background:var(--card);box-shadow:var(--shadow)";
    box.innerHTML = "<h3 style=\"margin:0 0 8px\">طلب مزدوج — كابتن واحد للمكانين</h3>" +
      o.groupOrders.map(g => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
        <span><b>${esc(g.storeName)}</b> <small class="num" dir="ltr">${esc(g.id)}</small></span>
        <span>${esc(stAr(g.status))} · <b class="num">${money(g.total)} ${t("egp")}</b></span></div>`).join("");
    const map = el.querySelector(".track-map");
    if (map) map.before(box); else el.appendChild(box);
  }
  const poll = async () => {
    if (S.current !== "tracking"){ clearInterval(S.trackTimer); return; }
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/orders/" + encodeURIComponent(o.no) + "/tracking",
        {headers:o.trackToken ? {"X-Order-Tracking-Key":o.trackToken} : {}});
      if (r.ok && d && d.status){
        o.realStatus = d.status;
        o._capName = d.captain && d.captain.name ? d.captain.name : "";
        o._capPhone = d.captain && d.captain.phone ? d.captain.phone : "";
        o._etaMinutes = (typeof d.etaMinutes === "number") ? d.etaMinutes : null;
        o._canCancel = !!d.canCancel;
        if(window.__bnTrackMap)window.__bnTrackMap(d);
        const capNameEl = el.querySelector("#capName"), capMetaEl = el.querySelector("#capMeta");
        if (capNameEl && o._capName) capNameEl.textContent = o._capName;
        if (capMetaEl) capMetaEl.textContent = o._capPhone
          ? "رقمه: " + o._capPhone
          : (o._capName ? "الكابتن قبل طلبك وفي طريقه للمتجر" : "اسم الكابتن ورقمه هيظهروا لما يقبل الطلب");
        const etaNote = el.querySelector("#etaNote");
        if (etaNote){
          if (d.scheduledHeld) etaNote.textContent = "طلب مجدول (" + (d.scheduledSlot || o.slot || "") + ") — هنبلّغ المتجر قبل ميعادك بـ45 دقيقة عشان يجهّز على الوقت";
          else if (d.live && typeof d.distanceKm === "number")
            etaNote.textContent = "الكابتن على بعد " + d.distanceKm + " كم — الوقت محسوب من موقعه الحقيقي";
          else if (d.lastKnown && typeof d.positionAgeSeconds === "number")
            etaNote.textContent = "آخر موقع معروف للكابتن من " + Math.max(1, Math.round(d.positionAgeSeconds / 60)) + " دقيقة — بنحدّث أول ما يوصل موقع جديد";
          else if (["ON_THE_WAY","OUT_FOR_DELIVERY"].includes(String(d.status).toUpperCase()))
            etaNote.textContent = "الكابتن في الطريق — الوقت بيظهر لما يوصلنا موقعه";
          else etaNote.textContent = "الوقت بيظهر لما الكابتن يتحرك بموقعه الحقيقي";
        }
        const cancelWrap = el.querySelector("#cancelWrap");
        if (cancelWrap){
          cancelWrap.style.display = o._canCancel ? "" : "none";
          const cancelBtn = el.querySelector("#cancelOrder");
          if (cancelBtn && !cancelBtn.dataset.bound){
            cancelBtn.dataset.bound = "1";
            cancelBtn.onclick = () => {
              const sh = openSheet(`<h2>إلغاء الطلب؟</h2><p class="sub">الطلب لسه ما خرجش مع كابتن، فتقدر تلغيه دلوقتي. الإلغاء نهائي.</p>
                <div class="acts"><button class="btn-main" id="coYes">أيوه، إلغاء الطلب</button>
                <button class="btn-ghost" id="coNo">لا، خلّيه</button></div>`);
              sh.querySelector("#coNo").onclick = closeSheet;
              sh.querySelector("#coYes").onclick = async () => {
                closeSheet();
                try {
                  const res = o.trackToken
                    ? await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/orders/" + encodeURIComponent(o.no) + "/cancel",
                        {method:"POST", headers:{"Content-Type":"application/json","X-Order-Tracking-Key":o.trackToken}, body:"{}"})
                    : await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/orders/" + encodeURIComponent(o.no) + "/cancel",
                        {method:"POST", headers:bnHeaders(), body:"{}"});
                  if (res.r.ok){
                    o.realStatus = "CANCELLED"; o.status = "cancelled"; persistOrders();
                    toast("اتلغى الطلب");
                    if (S.current === "tracking") go("tracking", {replace:true});
                  } else toast((res.d && res.d.error) || "مش قادرين نلغي الطلب دلوقتي — كلم المتجر");
                } catch(e){ toast("مفيش اتصال — جرّب تاني"); }
              };
            };
          }
        }
        if (d.group && Array.isArray(d.group.orders)){
          const before = JSON.stringify(o.groupOrders || []);
          o.groupOrders = d.group.orders;
          if (JSON.stringify(o.groupOrders) !== before){ persistOrders(); go("tracking", {replace:true}); return; }
        }
        const up = String(d.status).toUpperCase();
        if (up === "DELIVERED" && o.pointsAwarded === false){
          o.pointsAwarded = true;
          S.points += o.points || 0;
          if (Array.isArray(S.pointsHistory))
            S.pointsHistory.unshift({pts:o.points || 0, why:"طلب " + o.no + " من " + (o.storeName || ""), when:"الآن", ic:"box"});
          persistOrders(); persistDemo();
        }
        const next = up === "DELIVERED" ? "done" : (up === "CANCELLED" || up === "REJECTED") ? "cancelled" : "live";
        if (next !== o.status){ o.status = next; persistOrders(); go("tracking", {replace:true}); }
      }
    } catch(e){}
  };
  poll();
  clearInterval(S.trackTimer);
  S.trackTimer = setInterval(poll, 15000);
};

/* ---------- prescriptions: submit to the real endpoint, photo included ---------- */
// The picked file is kept here, outside S.rx: the prototype's own send handler
// replaces S.rx wholesale, which used to drop the photo and send a file name only.
let bnRxFile = null, bnRxImagePromise = null, bnRxSending = false;
function bnRxPrepareImage(file){
  // Downscale to a readable-but-light JPEG (max 1600px) so a phone photo uploads
  // fast and stays under the server ceiling; fall back to the raw file when the
  // browser cannot decode it but it is already a supported raster.
  return new Promise((resolve, reject) => {
    const raw = () => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type || "")) return reject(new Error("الصورة لازم تكون JPG أو PNG أو WebP"));
      if (file.size > 2500000) return reject(new Error("صورة الروشتة كبيرة، صغّرها وجرب تاني"));
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ""));
      fr.onerror = () => reject(new Error("مش قادرين نقرا الصورة، جرّب تاني"));
      fr.readAsDataURL(file);
    };
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.85));
      } catch(e){ URL.revokeObjectURL(url); raw(); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); raw(); };
    img.src = url;
  });
}
function bnRxRestore(){
  if (S.rx && S.rx.no) return;
  try {
    const saved = JSON.parse(localStorage.getItem("banana_rx_v1") || "null");
    if (saved && /^RX-[0-9A-F]{8}$/.test(saved.id || ""))
      S.rx = {img:"", status:"pricing", no:saved.id, token:saved.token || "", pharmacyName:saved.pharmacyName || ""};
  } catch(e){}
}
bnRxRestore();
const _rx = renderers.rx;
if (_rx) renderers.rx = function(el, opts){
  bnRxRestore();
  _rx(el, opts);
  // Same pharmacy the screen shows (PHARM prefers an open one); the submit used to
  // go to the first pharmacy in the list even when another was on screen.
  const ph = (typeof PHARM === "function" ? PHARM() : null) || STORES.find(s => s.category === "صيدلية");
  if (ph && !ph._menuLoaded) bnLoadMenu(ph);
  const fileEl = el.querySelector("#rxFile");
  if (fileEl) fileEl.addEventListener("change", () => {
    const file = fileEl.files && fileEl.files[0];
    if (!file) return;
    if (file.size > 15000000){ toast("صورة الروشتة كبيرة قوي، صوّرها تاني"); return; }
    bnRxFile = file;
    bnRxImagePromise = bnRxPrepareImage(file);
    bnRxImagePromise.catch(err => toast(err.message || "مش قادرين نقرا الصورة، جرّب تاني"));
  }, true);
  const send = el.querySelector("#rxSend");
  if (send) send.addEventListener("click", async () => {
    if (bnRxSending) return;
    const addr = S.addresses.find(a => a.id === S.selAddr) || S.addresses[0] || {};
    const notesEl = el.querySelector("#rxNotes");
    const notes = notesEl ? notesEl.value.trim() : "";
    bnRxSending = true;
    try {
      let image = "";
      if (bnRxImagePromise) image = await bnRxImagePromise;
      if (!image) throw new Error("اختار صورة الروشتة الأول");
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/prescriptions", {method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({pharmacyId:ph ? ph.id : "",
          customerName:S.user.name && S.user.name !== "ضيف بنانا" ? S.user.name : "عميل بنانا",
          customerPhone:S.user.phone || "", zone:addr.area || "الأقصر",
          notes, fileName:bnRxFile ? bnRxFile.name : "", image})});
      if ((r.ok || r.status === 409) && d && d.id){
        if (S.rx){ S.rx.no = d.id; S.rx.status = "pricing"; if (d.accessToken) S.rx.token = d.accessToken;
          if (ph){ S.rx.pharmacyId = ph.id; S.rx.pharmacyName = ph.name; } }
        try {
          const prev = JSON.parse(localStorage.getItem("banana_rx_v1") || "null");
          localStorage.setItem("banana_rx_v1", JSON.stringify({
            id:d.id, token:d.accessToken || (prev && prev.id === d.id ? prev.token : "") || "",
            pharmacyName:ph ? ph.name : ""}));
        } catch(e){}
        toast(r.status === 409 ? "روشتتك وصلت الصيدلية خلاص — بنتابع التسعير" : "الروشتة وصلت الصيدلية بصورتها — بنسعّرها دلوقتي");
        if (S.current === "rxStatus") go("rxStatus", {replace:true});
      } else {
        if (S.rx) S.rx.status = "new";
        toast((d && d.error) || "مش قادرين نبعت الروشتة — جرّب تاني");
        if (S.current === "rxStatus") go("rx", {replace:true});
      }
    } catch(e){
      if (S.rx) S.rx.status = "new";
      toast(e && e.message ? e.message : "مفيش اتصال — الروشتة ما اتبعتش، جرّب تاني");
      if (S.current === "rxStatus") go("rx", {replace:true});
    } finally { bnRxSending = false; }
  }, true);
};

/* ---------- prescription status: real quote polling ---------- */
const _rxStatus = renderers.rxStatus;
if (_rxStatus) renderers.rxStatus = function(el, opts){
  bnRxRestore();
  _rxStatus(el, opts);
  const rx = S.rx;
  if (rx && rx.no && rx.token && !rx.img && !rx._imgTried){
    rx._imgTried = true;
    fetch("https://banana-luxor-v4-uu0s.onrender.com/api/prescriptions/" + encodeURIComponent(rx.no) + "/image", {headers:{"X-RX-Token":rx.token}})
      .then(r => r.ok ? r.blob() : null)
      .then(b => { if (b && S.rx === rx){ rx.img = URL.createObjectURL(b);
        if (S.current === "rxStatus") go("rxStatus", {replace:true}); } })
      .catch(()=>{});
  }
  if (!rx || !/^RX-[0-9A-F]{8}$/.test(rx.no || "")) return;
  const poll = async () => {
    if (S.current !== "rxStatus" || S.rx !== rx){ clearInterval(rx._poll); return; }
    try {
      const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/prescriptions/" + encodeURIComponent(rx.no),
        {headers:{"X-RX-Token":rx.token||""}});
      if (!r.ok || !d) return;
      const map = {PENDING_REVIEW:"pricing", QUOTED:"quoted", ACCEPTED:"accepted",
                   DONE:"accepted", REJECTED:"rejected", CANCELLED:"rejected"};
      const next = map[d.status];
      const changed = next && next !== rx.status;
      if (d.quoted_total != null) rx.quotedTotal = Number(d.quoted_total);
      const qi = Array.isArray(d.quote_items) ? d.quote_items : [];
      const qiChanged = JSON.stringify(qi) !== JSON.stringify(rx.quoteItems || []);
      rx.quoteItems = qi;
      if (qiChanged && next === "quoted" && !changed && S.current === "rxStatus") go("rxStatus", {replace:true});
      if (changed){
        rx.status = next;
        if (next === "quoted") toast("تسعيرة روشتتك جاهزة");
        if (S.current === "rxStatus") go("rxStatus", {replace:true});
      }
    } catch(e){}
  };
  clearInterval(rx._poll);
  poll();
  rx._poll = setInterval(poll, 15000);
};

/* ---------- search: merge real product results ---------- */
const _search = renderers.search;
if (_search) renderers.search = function(el, opts){
  _search(el, opts);
  const input = el.querySelector("#q");
  if (!input) return;
  let timer = null, lastQ = "";
  input.addEventListener("input", () => {
    const q = input.value.trim();
    clearTimeout(timer);
    if (q.length < 2 || q === lastQ) return;
    timer = setTimeout(async () => {
      lastQ = q;
      try {
        const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/search?q=" + encodeURIComponent(q));
        if (!r.ok || !d || !Array.isArray(d.items)){ if (lastQ === q) lastQ = ""; return; }
        if (input.value.trim() !== q) return;
        let added = false;
        d.items.forEach(it => {
          const sid = it.storeId || it.store_id;
          const st = sid && storeById(sid);
          if (!st) return;
          if (!st.products.some(p => String(p.id) === String(it.id))){
            const _np = bnNormProduct(it, it.section || "نتائج البحث"); _np._fromSearch = 1; st.products.push(_np);
            added = true;
          }
        });
        input.dispatchEvent(new Event("input", {bubbles:true}));
      } catch(e){ if (lastQ === q) lastQ = ""; }
    }, 200);
  });
};

/* ---------- addresses: server ids are strings (ADR-...), never coerce ---------- */
window.bnPickAddress = function(rawId){
  const a = S.addresses.find(x => String(x.id) === String(rawId));
  if (!a) return null;
  S.selAddr = a.id;
  persistDemo();
  let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(err){}
  if (tok && typeof a.id === "string")
    bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/addresses/" + encodeURIComponent(a.id),
      {method:"PATCH", headers:bnHeaders(), body:JSON.stringify({isDefault:true})}).catch(() => {});
  return a;
};
window.bnDeleteAddress = function(rawId){
  const a = S.addresses.find(x => String(x.id) === String(rawId));
  if (!a) return false;
  S.addresses = S.addresses.filter(x => String(x.id) !== String(a.id));
  if (String(S.selAddr) === String(a.id))
    S.selAddr = S.addresses.length ? S.addresses[0].id : null;
  persistDemo();
  let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(err){}
  if (tok && typeof a.id === "string")
    bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/addresses/" + encodeURIComponent(a.id),
      {method:"DELETE", headers:bnHeaders()}).catch(() => {});
  return true;
};

/* ---------- address form: save to account when signed in ---------- */
const _addressFormSheet = addressFormSheet;
addressFormSheet = function(onDone){
  const sh = _addressFormSheet(onDone);
  if (sh) sh.addEventListener("click", e => {
    if (!e.target || e.target.id !== "afSave") return;
    let tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(err){}
    if (!tok) return;
    const label = ((sh.querySelector("#afLabel") || {}).value || "").trim() || "عنواني";
    const zone = (sh.querySelector("#afArea") || {}).value || "الأقصر";
    const street = ((sh.querySelector("#afDetail") || {}).value || "").trim();
    if (!street) return; /* local validation will reject it: no junk on the account */
    if (S.addresses.some(a => a.area === zone && String(a.detail || "").trim() === street)) return;
    bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/addresses", {method:"POST", headers:bnHeaders(),
      body:JSON.stringify({label, zone, street, isDefault:true,
        lat:(window.__bnMapPick && window.__bnMapPick.area === zone) ? window.__bnMapPick.lat : undefined,
        lng:(window.__bnMapPick && window.__bnMapPick.area === zone) ? window.__bnMapPick.lng : undefined})}).then(({r, d}) => {
      if (!r.ok || !d || !d.id) return;
      /* swap the local temp id for the server ADR id so pick/delete sync */
      const local = S.addresses.find(a => typeof a.id === "number" &&
        a.area === zone && String(a.detail || "").trim() === street);
      if (local){
        if (String(S.selAddr) === String(local.id)) S.selAddr = d.id;
        local.id = d.id;
        persistDemo();
      }
    }).catch(() => {});
  }, true);
  return sh;
};

/* ---------- boot ---------- */
restoreSession(); restoreDemo(); restoreOrders(); restoreCart();
refreshBadge(false); updateSticky();
window.__bnRetryStores = function(){ bnBootLoadStores(0); };
/* Server wake-up (free Render sleeps): last good stores paint instantly from
   local cache, then refresh in background. Without cache we retry with
   growing timeouts/backoff for ~90s before any error banner, showing an
   honest "server is waking" wait meanwhile. */
const BN_STORES_CACHE = "bn_stores_cache_v1";
function bnRestoreStoresCache(){
  try {
    const raw = localStorage.getItem(BN_STORES_CACHE); if (!raw) return false;
    const saved = JSON.parse(raw), list = saved && saved.list;
    if (!Array.isArray(list) || !list.length) return false;
    STORES.length = 0;
    list.filter(s => s && s.id).forEach(s => STORES.push(bnNormStore(s)));
    DATA.total_stores = STORES.length;
    return STORES.length > 0;
  } catch(e){ return false; }
}
function bnSaveStoresCache(list){
  try { localStorage.setItem(BN_STORES_CACHE, JSON.stringify({at:Date.now(), list})); } catch(e){}
}
function bnNetBanner(state){
  let b = document.getElementById("bnNetBanner");
  if (!state){ if (b) b.remove(); return; }
  if (!b){
    b = document.createElement("div"); b.id = "bnNetBanner";
    b.setAttribute("style","position:absolute;top:0;left:0;right:0;z-index:400;background:#5C2E0E;color:#FFF3D6;padding:12px 16px;display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:700");
    phone.appendChild(b);
  }
  if (b.dataset.state === state) return;
  b.dataset.state = state;
  b.innerHTML = state === "waiting"
    ? '<span style="flex:1">السيرفر بيصحى دلوقتي — بنحمّل المتاجر، ثواني…</span>'
    : '<span style="flex:1">مش قادرين نحمّل المتاجر دلوقتي — السيرفر بيصحى أو الاتصال ضعيف.</span>'
      + '<button onclick="window.__bnRetryStores()" style="background:#FFC400;color:#5C2E0E;border:0;border-radius:10px;padding:9px 16px;font-weight:800;cursor:pointer">حاول تاني</button>';
}
let bnStoresLoading = false;
async function bnBootLoadStores(attempt){
  if (bnStoresLoading) return;
  bnStoresLoading = true;
  const hadCache = STORES.length > 0;
  bnLoadAdvertisedPromos();
  try { fetch("https://banana-luxor-v4-uu0s.onrender.com/api/health", {cache:"no-store"}).catch(() => {}); } catch(e){}
  const waitTimer = setTimeout(() => { if (!STORES.length) bnNetBanner("waiting"); }, 2500);
  const timeouts = [15000, 20000, 25000, 30000];
  const delays = [1500, 3000, 6000];
  let ok = false;
  for (let i = 0; i < timeouts.length && !ok; i++){
    ok = await bnLoadStores(timeouts[i]);
    if (!ok && i < delays.length){
      if (!STORES.length) bnNetBanner("waiting");
      await new Promise(r => setTimeout(r, delays[i]));
    }
  }
  clearTimeout(waitTimer);
  bnStoresLoading = false;
  if (!ok){
    if (!hadCache) bnNetBanner("error");
    else bnNetBanner(false); /* cached stores stay usable; next open retries */
    if (!STORES.length) setTimeout(() => bnBootLoadStores(0), 20000);
    return;
  }
  bnNetBanner(false);
  await (async () => {
  await remapPendingCart();
  const preload = new Set();
  S.orders.slice(0, 5).forEach(o => { if (o.storeId) preload.add(o.storeId); });
  (S.scheduled || []).forEach(e => { if (e.storeId) preload.add(e.storeId); });
  preload.forEach(id => { const s = storeById(id); if (s && !s._menuLoaded) bnLoadMenu(s); });
  if (["home","search","offers","cart","profile","orders","favorites"].includes(S.current))
    go(S.current, {replace:true});
  else if (S.current === "store")
    go("store", {replace:true, storeId:currentStoreId});
  loadCustomerData();
  })();
}
/* Embedded stores snapshot (2027-01-01): home paints all 335 stores from
   the page itself even if every API request fails on the phone network.
   Live API refresh replaces it whenever it succeeds. */
const BN_STORES_SNAPSHOT = [{"id":"LUX-1116","name":"كشري الاسكندراني","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"الأقصر - شارع التليفزيون- بجوار فودافون, شرق السكة - أمام مزلقان القراري, Luxor City, Luxor, Luxor Governorate 1362266, Egypt","phone":"01159096605","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1117","name":"باب شرق - Bab Sharq","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Street, behind, The Conference Center, El Kornish, Karnak, Luxor, Luxor Governorate 1362602, Egypt","phone":"01050223223","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1118","name":"Shams El Nile","type":"مطعم","pillar":"restaurant","area":"البر الغربي","category":"مطعم","address":"QM3C+X5P, AZ Zeineyah Qebli, Tiba, Luxor Governorate 1370016, Egypt","phone":"01126593129","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1120","name":"هاواي كافيه_Hawaii_Cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"PJ7X+J4, Karnak, Luxor, Luxor Governorate 1363002, Egypt","phone":"01006176006","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1121","name":"Stitch Cafe - كافيه ستيتش","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"امام بزار الباب الاخضر سوق مرحبا السياحي، El-Mansheya, Luxor City, Luxor, Luxor Governorate 84712, Egypt","phone":"01095292876","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1122","name":"Breeze & Beans","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","phone":"01090266772","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1124","name":"مطعم توت عنخ امون Tout Ankh Amoun Restaurant","type":"مطعم","pillar":"restaurant","area":"البر الغربي","category":"مطعم","address":"PJ3M+3FM على النيل, البر الغربى, Al Bairat, Al Qarna, Luxor Governorate 1345179, Egypt","phone":"01005668614","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1125","name":"Lighthouse Restaurant","type":"مطعم","pillar":"restaurant","area":"البر الغربي","category":"مطعم","address":"Ramla, West Bank, Al Bairat, Al Qarna, Luxor Governorate 1345174, Egypt","phone":"01001928251","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1126","name":"Temple View Restaurant & Cafe","type":"مطعم","pillar":"restaurant","area":"البر الغربي","category":"مطعم","address":"PJ2M+G3W, Al Bairat, Al Qarna, Luxor Governorate 1345176, Egypt","phone":"01091880430","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1127","name":"بديعة كافية Badia Cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJPH+JR8 فندق إيزيس، Luxor City, Luxor, Luxor Governorate 1362002, Egypt","phone":"01002694689","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1128","name":"رمالة - Rmallah cafe - coffee & cookies","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJQP+543, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362104, Egypt","phone":"01030400120","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1129","name":"White Coffee & Restaraunt","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"Karnak temple، Next to the entrance gate of Karnak Temple، Karnak, Luxor, Luxor Governorate 1363024, Egypt","phone":"01013150318","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1130","name":"Aboudi Coffee Break","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"أمام مسجد سيدي ابوالحجاج، Mabad Al Karnak, Luxor City, Luxor, Luxor Governorate 1362410, Egypt","phone":"01010607702","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1148","name":"Twinky Patisserie","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"مركز فاقوس, Station St, Luxor City, Luxor, Luxor Governorate 44641, Egypt","phone":"0952375887","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1149","name":"Clare Luxor Pastry","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"الكعبة .مدينة الأقصر،، شارع El-Madina El-Monawwara, Luxor City, Luxor, Luxor Governorate 1362137, Egypt","phone":"01008252117","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1150","name":"Milla Desserts & Coffee – Luxor","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Luxor City, Luxor, Luxor Governorate 1362430, Egypt","phone":"01277818047","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1151","name":"إسمه إيه","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"MJWQ+2VX, Luxor City, Luxor, Luxor Governorate 1362404, Egypt","phone":"01067975138","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1152","name":"حلوانى لافوش pastry La Voche","type":"مطعم","pillar":"restaurant","area":"البر الغربي","category":"مطعم","address":"طريق القاهرة إلى أسوان الغربية، القرنة، قسم الواحات الخارجة، الأقصر،،،, PJMM+4FF، القرنة، الأقصر،, القرنة، محافظة الأقصر 1341857, Egypt","phone":"01020560509","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1153","name":"Dessert House Luxor","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Eltayeb St, branched from TV st, جزيرة العوامية، الأقصر، محافظة الأقصر 1362252, Egypt","phone":"01505238522","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1154","name":"توينكي شارع التلفزيون","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"الاقصر شارع التلفزيون تقاطع مع، شارع Abd El-Hameed El-Omda, Gazirat Al Awameyah, Luxor, Luxor Governorate 85951, Egypt","phone":"0952281000","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1156","name":"Bero Cake","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"MJRQ+8CM, Madinet Al Bayadeyah, Luxor, Luxor Governorate 1362262, Egypt","phone":"01010474919","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1157","name":"صانع السعادة ( الأقصر )","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"شارع شركة احمد عصمت متفرع من شارع التلفزيون أمام الحواكمي فون الأقصر، Gazirat Al Awameyah, Luxor, Luxor Governorate 85951, Egypt","phone":"01282090797","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1158","name":"حلواني الجزايري","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"El-Nozha, Luxor City, Luxor, Luxor Governorate 1364144, Egypt","phone":"01002548969","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1159","name":"حلواني لافيندو","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"شارع، كيلو باترا، Luxor City, Luxor, Luxor Governorate 1362431, Egypt","phone":"01027053448","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1160","name":"شوكولاند - Chocoland","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"شارع رمسيس، أمام مبنى الرعاية الصحية، سور المحطة، Luxor City, Luxor, Luxor Governorate 1362340, Egypt","phone":"01202328098","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1161","name":"Munesh Juice Centre","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJWV+VWG, Luxor City, Luxor, Luxor Governorate 1362367, Egypt","phone":"01006208392","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1162","name":"City Drink Luxor سيتي درينك الأقصر","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJVR+843, Television, Luxor City, Luxor, Luxor Governorate 1362331, Egypt","phone":"01000435158","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1163","name":"King Sugar Aladdin","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"El-Mansheya, Luxor City, Luxor, Luxor Governorate 85864, Egypt","phone":"01062237804","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1164","name":"الهرم درينك","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJWR+6WH, Luxor City, Luxor, Luxor Governorate 1362363, Egypt","phone":"01142746571","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1165","name":"Almakan Cafe كافية المكان","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJ9Q+XHR, Madinet Al Bayadeyah, Luxor, Luxor Governorate 1351216, Egypt","phone":"01114988660","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1166","name":"أم كلثوم كوفى","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"PJ2R+FRP, Abd El-Hameed Taha, Luxor City, Luxor, Luxor Governorate 1362511, Egypt","phone":"01289099909","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1167","name":"Coffee Time","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJXP+6W3, Luxor City, Luxor, Luxor Governorate 1362404, Egypt","phone":"01015556778","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1168","name":"Hamada Market","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"MJXJ+XQJ, Al Bairat, Luxor, Luxor Governorate 1345173, Egypt","phone":"01118578771","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1169","name":"ALANDALAS MARKET","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"Kornish Al Nile, Luxor City, Luxor, Luxor Governorate 1362502, Egypt","phone":"01090846832","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1170","name":"سوبر ماركت آل البيت","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"Luxor City, Luxor, Luxor Governorate 1364223, Egypt","phone":"01007248488","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1171","name":"Al Bait Baitak Supermarket","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شرق السكة شارع النزهة،، Luxor City, Luxor, Luxor Governorate 1364132, Egypt","phone":"01553303526","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1172","name":"سوبر ماركت ليالى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJHR+XX3, Luxor City, Luxor, Luxor Governorate 1362307, Egypt","phone":"01007168896","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1173","name":"سوبر ماركت الحاج شعيب","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شارع التلفزيون - أمام المستشفى الدولى الأقصر، الأقصر،، Gazirat Al Awameyah, Luxor, Luxor Governorate 1362312, Egypt","phone":"01005103225","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1174","name":"ماركت نجمةالأقصر ابوحران","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"Al Qarnah, Al Qarna, Luxor Governorate 1341722, Egypt","phone":"01020414819","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1175","name":"سوبر ماركت الشهيد للمواد الغذائية","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"PJ4M+J45, Al Qarna Rd, Al Bairat, Al Qarna, Luxor Governorate 1345260, Egypt","phone":"01000718582","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1176","name":"Super Club Supermarket","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJ8P+QHJ, Luxor City, Luxor, Luxor Governorate 1351211, Egypt","phone":"01028708009","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1177","name":"B-laban","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","phone":"01274948594","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1178","name":"Monalisa Boat Cafe & Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Luxor","phone":"01010314184","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1179","name":"Kaya Restoz","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"كورنيش النيل -بالقرب من بنك اسكندرية, مدينة الأقصر، الأقصر، محافظة الأقصر 85951, Egypt","phone":"01557153168","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1180","name":"Metro Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Kornish Al Nile, Luxor City, Luxor, Luxor Governorate 1362404, Egypt","phone":"01008269398","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1181","name":"Abydos Nile View","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"Nile corniche, Luxor City, Luxor, Luxor Governorate 85951, Egypt","phone":"01028841848","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1182","name":"AMATORY","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"El-Horeya, Street, Luxor, Luxor Governorate 1362112, Egypt","phone":"01002781083","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1183","name":"Waffle king","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم","address":"El-Tayeb, street, Luxor, Luxor Governorate 1362252, Egypt","phone":"01025421170","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1184","name":"عصير الصاوى","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"Al Tahona, Luxor, Luxor Governorate 1362533, Egypt","phone":"01095363308","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1185","name":"مطعم و كافيه السلطان","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MMJV+95J، Unnamed Road، Monshaat Al Amari, Luxor, Luxor Governorate 1367118, Egypt","phone":"01096967979","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1186","name":"فريشات","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه","address":"MJQQ+RG3, El-Tayeb, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362256, Egypt","phone":"01030030980","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1187","name":"Omar Market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJRP+4RJ, El-Madina El-Monawwara, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362107, Egypt","phone":"01022512820","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1188","name":"Yarra Market","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"PJ4M+59W, Al Bairat, Luxor, Luxor Governorate 1345261, Egypt","phone":"01154736547","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1189","name":"هايبر ماركت الزهراء","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"قسم، Al Qarnah, قسم الواحات الخارجة،، Luxor Governorate 1342142, Egypt","phone":"01093991287","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1190","name":"Habuo Market","type":"سوبر ماركت","pillar":"supermarket","area":"البر الغربي","category":"سوبر ماركت","address":"Habuo Street, Al Bairat, Al Qarna, Luxor Governorate 1351201, Egypt","phone":"01006070919","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1191","name":"Abo salah market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJVP+MW3, El-Qobba, Luxor City, Luxor, Luxor Governorate 1362140, Egypt","phone":"01092410045","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1192","name":"جزارة آل البيت","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شارع الهلتون امام بريد، Karnak, Luxor, Luxor Governorate 1363302, Egypt","phone":"01005278232","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1193","name":"ثلاجة العقبى منفذ بيع لحوم ودواجن","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJVW+VJQ, El-Nozha, Luxor City, Luxor, Luxor Governorate 1364133, Egypt","phone":"01129462854","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1194","name":"المصريه للدواجن","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJVR+88W, Luxor City, Luxor, Luxor Governorate 1362331, Egypt","phone":"01000064948","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1195","name":"مطعم كبدة وصدقتها","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كبدة ومشويات","address":"PMH5+66G، الكرنك الجديد، الأقصر، محافظة الأقصر 1363440","phone":"+201063346326","is_open":1,"rating":5,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1196","name":"قهوة بلدينا الاقصر","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"منطقة المعبد، مدينة الأقصر 1362404","phone":"+201022491889","is_open":1,"rating":5,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1197","name":"سنابل","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز وحلويات","address":"تلفزيون، مدينة الأقصر، الأقصر، محافظة الأقصر 85951","phone":"01111125853","is_open":1,"rating":5,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1198","name":"عطارة ولي النعم","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"مدرسة الصنايع، شارع دندرة متفرع من السوق، الأقصر، محافظة الأقصر 85111","phone":"+201013121230","is_open":1,"rating":5,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1199","name":"العوامى للتجارة والتوزيع","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJWV+74R، المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362363","phone":"+201060994182","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1200","name":"مخبوزات عروس النيل بالأقصر","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبوزات","address":"شارع خالد إبن الوليد، العوامية، الأقصر، محافظة الأقصر 1360177","phone":"01157229644","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1201","name":"فاكهة و خضروات المعلم حجاج","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"ش مستشفى الأقصر الدولي، جزيرة العوامية، الأقصر، محافظة الأقصر 1362250","phone":"+201023704732","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1206","name":"Swot burger","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"برجر","address":"MJMH+MQJ، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1360136","phone":"01036404015","is_open":1,"rating":4.8,"reviews_count":23,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1208","name":"مطعم أم هاشم القديم","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات ومأكولات مصرية","address":"الثمانية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362520","phone":"01010102542","is_open":1,"rating":4.5,"reviews_count":176,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1210","name":"Om Kalfthoum Café","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"السوق السياحي، مدينة الأقصر 1362513","phone":"+201210008384","is_open":1,"rating":4.4,"reviews_count":47,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1213","name":"اتفضلوس كريب","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كريب","address":"شارع عبد الحميد العمدة، جزيرة العوامية، الأقصر، محافظة الأقصر 85951","phone":"+201111141142","is_open":1,"rating":4.3,"reviews_count":87,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1215","name":"بداية ماركت bedaya market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"مصطفى كامل، مدينة الأقصر، قسم، محافظة الأقصر 1364203","phone":"+201031315168","is_open":1,"rating":4.3,"reviews_count":52,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1216","name":"تيك اواي سوريانو","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"شاورما سوري","address":"الفيروز بدل من تقاطع، الفيروز كافيه مورجانه، الطيب، الأقصر، محافظة الأقصر 85951","phone":"+201008064994","is_open":1,"rating":4.3,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1217","name":"كافيه ميلانو ـ Milano cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJJM+5R8، جزيرة العوامية بجوار حمام السباحة، الأقصر 1362201","phone":"+201055369063","is_open":1,"rating":4.3,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1218","name":"El Sokaria Cafe السكرية كافية","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"نزلة الزناتي، شارع خالد بن الوليد، جزيرة العوامية، الأقصر 85951","phone":"+201008886019","is_open":1,"rating":4.2,"reviews_count":783,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1219","name":"كازوزة","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJRM+JVQ، شارع خالد بن الوليد، نزلة الزناتي، الأقصر","phone":"+201007018705","is_open":1,"rating":4.2,"reviews_count":219,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1220","name":"المدينة المنورة للخضروات والفاكهة","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"شارع المدينة المنورة، جزيرة العوامية، الأقصر، محافظة الأقصر 1362264","phone":"+201004071633","is_open":1,"rating":4.2,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1221","name":"Morgana Cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"حي الفيروز، خلف المستشفى الدولي، مدينة الأقصر","phone":"+201003653167","is_open":1,"rating":4.1,"reviews_count":358,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1222","name":"مطعم البلدى يوكل","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وأكل مصري","address":"MJRQ+72X، مدينة الأقصر، الأقصر، محافظة الأقصر 1362262","phone":"01155540048","is_open":1,"rating":4.1,"reviews_count":123,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1223","name":"مقهى المصطبه","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"PJ4W+WM7، شارع الكرنك الجديد، الكرنك، الأقصر 1362610","phone":"+20952374933","is_open":1,"rating":4.1,"reviews_count":98,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1225","name":"Blend cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJRR+F32، شارع عمر علي، جزيرة العوامية، الأقصر 1362263","phone":"+201065441117","is_open":1,"rating":4.1,"reviews_count":47,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1226","name":"tut's House","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"منطقة معبد الأقصر، الأقصر 1351205","phone":"+201026117697","is_open":1,"rating":4.1,"reviews_count":42,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1227","name":"mini market sun set","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"امام مسجد احمد نجم، ميدان أبو الحجاج، مدينة الأقصر، الأقصر، محافظة الأقصر 85952","phone":"+201021683951","is_open":1,"rating":4.1,"reviews_count":29,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1228","name":"2 مخبز حلواني سنابل","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز وحلواني","address":"MJVW+WJ7، النزهة، مدينة الأقصر، الأقصر، محافظة الأقصر 1364131","phone":"01150233100","is_open":1,"rating":4,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1229","name":"نادي وسط البلد","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"جزيرة العوامية، الأقصر 1362105","phone":"+201009479777","is_open":1,"rating":3.9,"reviews_count":311,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1230","name":"Areeka café","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJQR+X9X، شارع التليفزيون، جزيرة العوامية، الأقصر 1362323","phone":"+201018818018","is_open":1,"rating":3.9,"reviews_count":93,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1231","name":"Bondok Resturant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري وفول وطعمية وشاورما","address":"MJXR+CHG، المحطة، مدينة الأقصر، شارع المحطه، محافظة الأقصر 1362411","phone":"+201141040075","is_open":1,"rating":3.8,"reviews_count":245,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1232","name":"مطعم أم هاشم الاساسى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وأكل بيتي","address":"بجوار السوق السياحي، مدينة الأقصر، الأقصر، محافظة الأقصر 85955","phone":"01013191968","is_open":1,"rating":3.8,"reviews_count":186,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1233","name":"كشري الخديوي","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري","address":"MJVQ+3F5، المدينة المنورة، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1362133","phone":"+201069928353","is_open":1,"rating":3.8,"reviews_count":77,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1234","name":"Karnak Stuff Cafee","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"PM92+CXJ، مدينة الأقصر 1363018","phone":"+201090923131","is_open":1,"rating":3.8,"reviews_count":58,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1235","name":"سوبر ماركت الحبيب","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"الكرنك بارك، شارع الكرنك، الأقصر","phone":"+201096939782","is_open":1,"rating":3.8,"reviews_count":30,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1236","name":"City drink سيتي درينك","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"عصائر فريش","address":"MJVR+843، شارع التليفزيون، مدينة الأقصر 1362331","phone":"+201000435158","is_open":1,"rating":3.8,"reviews_count":18,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1237","name":"مطعم المدهش","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري وشاورما ومأكولات سريعة","address":"MJRP+8W6، جزيرة العوامية، ش المدينة المنورة بجوار أحمد هاشم للسيراميك، الأقصر، محافظة الأقصر","phone":"01000651502","is_open":1,"rating":3.5,"reviews_count":561,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1238","name":"Luna chic","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ولاونج","address":"كورنيش النيل، مدينة الأقصر 1362601","phone":"+201068062216","is_open":1,"rating":3.4,"reviews_count":14,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1239","name":"Mr Crispy","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فرايد تشيكن وبرجر","address":"Below Karnak International Hospital، كورنيش النيل، الكرنك، الأقصر، محافظة الأقصر 85111","phone":"+201273604444","is_open":1,"rating":3,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1241","name":"العالميه للدواجن (شارع التلفزيون)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"محو الاميه متفرع من التلفزيون، الأقصر، محافظة الأقصر","phone":"+201000064948","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1242","name":"Bedouin spices","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"شارع البطالسه، مدينة الأقصر، الأقصر، محافظة الأقصر 85836","is_open":1,"rating":5,"reviews_count":150,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1248","name":"Ampoka work space","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومساحة عمل","address":"PJ3V+XG، مدينة الأقصر 1362502","phone":"+201272300292","is_open":1,"rating":5,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1252","name":"Diwan","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"PMJ4+4H7، الكرنك، الأقصر 1363307","is_open":1,"rating":5,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1253","name":"مسمط هذا من فضل ربي","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مسمط ومأكولات شعبية","address":"MJWV+FCF، المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362366","is_open":1,"rating":5,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1254","name":"Kazyon Market (فرع مدينة الأقصر 3)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJWR+RGC، مدينة الأقصر، الأقصر، محافظة الأقصر 1362412","is_open":1,"rating":5,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1255","name":"عطارة الصالح","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"كورنيش النيل، مدينة الأقصر، الأقصر، محافظة الأقصر 1362502","phone":"+201066116096","is_open":1,"rating":5,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1256","name":"اسيا كافيه Asia bakery &Cafe","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز وكافيه","address":"MJRR+835، جزيرة العوامية، الأقصر، محافظة الأقصر 1362262","phone":"+201013555519","is_open":1,"rating":5,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1257","name":"قهوة المملكة","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"MJRP+8PF، امتداد أحمد عصمت، جزيرة العوامية، الأقصر 1362111","is_open":1,"rating":5,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1258","name":"جزاره شيخ البلد","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"بجوار حمو سبايسي، المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362401","phone":"+201211611501","is_open":1,"rating":5,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1259","name":"focaccia bakery","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبوزات","address":"T.V, street etislate street, جزيرة العوامية، الأقصر، محافظة الأقصر 85951","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1260","name":"شركة ايس كريم","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"آيس كريم وحلويات","address":"PMH6+8X3، الكرنك نجع بدران، الأقصر 1363508","phone":"+201060798792","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1261","name":"فاتحة خير","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"منى، جزيرة العوامية، الأقصر، محافظة الأقصر 1362135","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1262","name":"خيراتنا للخضروات والفاكهة","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"الفيروز بجوار عيادات الكوثر، جزيرة العوامية، الأقصر، محافظة الأقصر 85511","phone":"+201069127766","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1263","name":"حلوانى باسترى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"حلواني","address":"MJWV+73V, El-Mansheya, Luxor City, الأقصر","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1265","name":"كازيون ماركت (فرع مدينة الأقصر 4)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJWX+WJ2، مدينة الأقصر، الأقصر، محافظة الأقصر 1364233","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1266","name":"الشركه المصريه","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"MMV2+94R، مدينة الأقصر، الأقصر، محافظة الأقصر 1364224","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1267","name":"مطعم اورينتال هاوس","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات شرقية ومشويات","address":"AL GAWAZAT ST، جزيرة العوامية، الأقصر، محافظة الأقصر 85951","is_open":1,"rating":4.9,"reviews_count":763,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1269","name":"Vegetarian Restaurant/Wannas Art Cafe","type":"كافيه","pillar":"cafe","area":"البر الغربي (القرنة)","category":"كافيه ومطعم","address":"البر الغربي، شارع فندق الجزيرة بجوار فندق الجزيرة، القرنة البعيرات، الأقصر","phone":"+201067367161","is_open":1,"rating":4.9,"reviews_count":438,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1271","name":"Chef Grill","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وحواوشي","address":"next to Steigenberger Hotel، جزيرة العوامية، الأقصر، محافظة الأقصر 1360132","phone":"+201066994638","is_open":1,"rating":4.9,"reviews_count":317,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1273","name":"SAAD EL AWAMY Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فول وطعمية ومأكولات شعبية","address":"العوامية مدخل كنتاكي بجوار فندق الشيراتون، جزيرة العوامية، الأقصر، محافظة الأقصر 1360134","phone":"+201068342127","is_open":1,"rating":4.9,"reviews_count":230,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1274","name":"Star lounge elegant","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ولاونج","address":"شارع خالد بن الوليد، جزيرة العوامية، مركز الأقصر 85951","phone":"+201022282871","is_open":1,"rating":4.9,"reviews_count":100,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1277","name":"AURA","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ولاونج","address":"PJ5W+X58 بجوار تراك بلص، كورنيش النيل، مدينة الأقصر 1362601","is_open":1,"rating":4.9,"reviews_count":32,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1278","name":"إبن النوبة","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"ش السوق السياحي، مدينة الأقصر، الأقصر، محافظة الأقصر 1362430","phone":"+201063158894","is_open":1,"rating":4.9,"reviews_count":9,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1279","name":"El badawy market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"Near the station, مدينة الأقصر، الأقصر، محافظة الأقصر 85959","is_open":1,"rating":4.9,"reviews_count":7,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1280","name":"Snobs Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية وعالمية","address":"الروضة الشريفة، جزيرة العوامية، الأقصر، محافظة الأقصر 1362103","phone":"+201002802880","is_open":1,"rating":4.8,"reviews_count":1330,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1281","name":"Fish House","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"أسماك ومأكولات بحرية","address":"Corniche el Nile, مدينة الأقصر، الأقصر، محافظة الأقصر 85111","phone":"01003396632","is_open":1,"rating":4.8,"reviews_count":1009,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1282","name":"Nubian House restaurant","type":"مطعم","pillar":"restaurant","area":"البر الغربي (القرنة)","category":"مأكولات نوبية ومصرية","address":"البعيرات، القرنة، محافظة الأقصر 1345173","phone":"+201009090849","is_open":1,"rating":4.8,"reviews_count":666,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1283","name":"Al White Garden Restaurant & Coffee","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية وبيتي","address":"Next to the entrance gate of Karnak Temple، Karnak temple، الأقصر، محافظة الأقصر","phone":"+201013150318","is_open":1,"rating":4.8,"reviews_count":635,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1284","name":"Nile Freedom Restaurant","type":"مطعم","pillar":"restaurant","area":"البر الغربي (القرنة)","category":"مأكولات مصرية","address":"Unnamed Road, البعيرات، الأقصر، محافظة الأقصر 1345173","phone":"01064842725","is_open":1,"rating":4.8,"reviews_count":471,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1286","name":"NINE ONE ONE 911","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"قهوة مختصة ومخبوزات","address":"بمدخل فندق شيراتون، شارع خالد بن الوليد، جزيرة العوامية، الأقصر 85951","phone":"+201044223929","is_open":1,"rating":4.8,"reviews_count":188,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1287","name":"Karnak temple restaurant &cafe مطعم وكوفي شوب معبد الكرنك","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات شرقية وغربية","address":"معبد الكرنك، الكرنك، الأقصر، محافظة الأقصر 1363018","phone":"+201003888765","is_open":1,"rating":4.8,"reviews_count":159,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1289","name":"Mini market مينى ميركاتو","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"كورنيش النيل، مدينة الأقصر، الأقصر، محافظة الأقصر 1362501","is_open":1,"rating":4.8,"reviews_count":126,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1291","name":"HOT MOOD","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"برجر ومشويات","address":"Passports street, جزيرة العوامية، الأقصر، محافظة الأقصر 85511","phone":"01006294004","is_open":1,"rating":4.8,"reviews_count":33,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1292","name":"SVN CAFE","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"قهوة مختصة","address":"MJQP+543، المدينة المنورة، جزيرة العوامية، مركز الأقصر 1362220","phone":"+201039348700","is_open":1,"rating":4.8,"reviews_count":33,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1294","name":"Dragon","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فرايد تشيكن ووجبات سريعة","address":"كورنيش النيل، الكرنك، الأقصر، محافظة الأقصر 85951","phone":"01044200944","is_open":1,"rating":4.8,"reviews_count":16,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1295","name":"Tex Mex","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"برجر ووجبات سريعة","address":"علي إبن أبي طالب، جزيرة العوامية، الأقصر، محافظة الأقصر 1362120","phone":"+201100112266","is_open":1,"rating":4.7,"reviews_count":672,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1298","name":"Temple View Restaurant & Cafe","type":"كافيه","pillar":"cafe","area":"البر الغربي (القرنة)","category":"كافيه ومطعم","address":"PJ2M+G3W، البعيرات، القرنة، البر الغربي، محافظة الأقصر 1345176","phone":"+201091880430","is_open":1,"rating":4.7,"reviews_count":342,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1301","name":"Varanda Cafe Luxor - فراندا كافيه الاقصر","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"شارع المنشية، مدينة الأقصر 85951","phone":"+201012111165","is_open":1,"rating":4.7,"reviews_count":126,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1302","name":"Harry's Shop","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"كورنيش النيل، مدينة الأقصر، الأقصر، محافظة الأقصر 1362502","phone":"+201009040230","is_open":1,"rating":4.7,"reviews_count":91,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1303","name":"911 Specialty Coffee & Bakery","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"قهوة مختصة ومخبوزات","address":"MJMH+PHW، جزيرة العوامية، الأقصر 1360136","is_open":1,"rating":4.7,"reviews_count":53,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1305","name":"Kazyon (فرع العوامية)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJPM+VV8، جزيرة العوامية، الأقصر، محافظة الأقصر 1362103","phone":"+20221287500","is_open":1,"rating":4.7,"reviews_count":44,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1307","name":"Jockey Cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"PM72+XRX، منطقة معبد الكرنك، الأقصر 1363021","phone":"+201025659825","is_open":1,"rating":4.7,"reviews_count":27,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1308","name":"Shrimp king sea food","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"أسماك ومأكولات بحرية","address":"الرمله كورنيش النيل الغربي, البر الغربي، البعيرات، 85958","phone":"01147480326","is_open":1,"rating":4.7,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1309","name":"Thutmose II for Spices & Medicinal Herbs","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"طريق الكباش، مدينة الأقصر، الأقصر، محافظة الأقصر 1362514","phone":"+201017488150","is_open":1,"rating":4.7,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1310","name":"عطارة ال البيت","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"المنشيه، عبد المنعم العديسي، مدينة الأقصر، الأقصر، محافظة الأقصر 85951","is_open":1,"rating":4.7,"reviews_count":16,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1313","name":"ماهر العطار","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"PJ2R+6Q3، عبد الحميد طه، مدينة الأقصر، الأقصر، محافظة الأقصر 1362331","phone":"+201229793377","is_open":1,"rating":4.7,"reviews_count":14,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1314","name":"Ryan spice shop","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"MJHG+4MC، الجزيرة، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1360141","is_open":1,"rating":4.7,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1315","name":"عطارة وأعشاب شيخ العرب","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"عبد الحميد طه، مدينة الأقصر، الأقصر، محافظة الأقصر 1362460","phone":"+201000095618","is_open":1,"rating":4.7,"reviews_count":10,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1316","name":"حارة الصحابى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية ومشويات","address":"Al-Sahaby Street, مدينة الأقصر، الأقصر، محافظة الأقصر 85951","phone":"+201507371111","is_open":1,"rating":4.6,"reviews_count":4826,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1317","name":"مطعم ابو رشدي اكل مصرى بيتي Abo Roshdy Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"أكل بيتي","address":"الأقصر، مدينة الأقصر، مركز الأقصر، الأقصر، محافظة الأقصر","phone":"+201025923202","is_open":1,"rating":4.6,"reviews_count":175,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1318","name":"واحد شاورما","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"شاورما","address":"امام مسجد صلاح الدين, اول المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 85951","phone":"+201004871536","is_open":1,"rating":4.6,"reviews_count":136,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1319","name":"Al Sahaby roof cafe كافيه الصحابي","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"روف توب كافيه","address":"PJ2R+MR9، منطقة معبد الأقصر والكرنك، مدينة الأقصر 1362511","phone":"+201142131017","is_open":1,"rating":4.6,"reviews_count":106,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1321","name":"مجموعه مارينا الاقصر marine Luxor","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJMH+33J، جزيرة العوامية، الأقصر 1360133","phone":"+201006927774","is_open":1,"rating":4.6,"reviews_count":64,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1322","name":"عطارة وادى الملوك","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362352","phone":"+201002970884","is_open":1,"rating":4.6,"reviews_count":42,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1323","name":"بتول لمستلزمات الجاتوه والحلويات","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مستلزمات حلويات وجاتوه","address":"شارع عبد الحميد العمدة، مدينة الأقصر","phone":"01060355681","is_open":1,"rating":4.6,"reviews_count":14,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1325","name":"Maxime's El Saltana café","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"مدينة الأقصر، الأقصر 1362001","is_open":1,"rating":4.5,"reviews_count":759,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1326","name":"مطعم قصر الواحة","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية ومشويات","address":"مدينة الأقصر، الأقصر، محافظة الأقصر 1362502","phone":"+201279416951","is_open":1,"rating":4.5,"reviews_count":531,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1327","name":"درب العمده","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات ومأكولات مصرية","address":"of tv st، Abdel Hamid، العمدة، محافظة الأقصر","phone":"+201050570333","is_open":1,"rating":4.5,"reviews_count":361,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1328","name":"حلوانى توينكى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"حلواني شرقي وغربي","address":"Station St, مدينة الأقصر، الأقصر، محافظة الأقصر","phone":"+20952375887","is_open":1,"rating":4.5,"reviews_count":270,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1329","name":"el Tarboush","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات لبنانية ومشويات","address":"خالد إبن الوليد، جزيرة العوامية، الأقصر، محافظة الأقصر 85111","is_open":1,"rating":4.5,"reviews_count":184,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1330","name":"Mamma mia! luxor","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"إيطالي وبيتزا","address":"شارع سان جوزيف، جزيرة العوامية، الأقصر، محافظة الأقصر 85951","phone":"01062328636","is_open":1,"rating":4.5,"reviews_count":175,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1331","name":"عطارة أحباب المصطفى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"MJWR+3M9، مدينة الأقصر، المنشية، محافظة الأقصر 1362352","phone":"+201004403515","is_open":1,"rating":4.5,"reviews_count":16,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1332","name":"Wael","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فرايد تشيكن وبرجر يدوي","address":"المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362335","phone":"01020009766","is_open":1,"rating":4.5,"reviews_count":12,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1333","name":"Opera cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"شارع نزلة الزناتي، شارع الكعبة 53، الأقصر 85951","is_open":1,"rating":4.5,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1334","name":"عطارة الحسين","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"شارع التليفزيون، جزيرة العوامية، الأقصر، محافظة الأقصر 1362243","phone":"+201068281957","is_open":1,"rating":4.5,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1335","name":"شاتوو - Château","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"حلواني شرقي وغربي وفطائر","address":"TV street, جزيرة العوامية، الأقصر، محافظة الأقصر 85951","phone":"01013001565","is_open":1,"rating":4.5,"reviews_count":10,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1336","name":"أكاديمية و عطارة سيدنا الحسين","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"شارع عبد الحميد طه، مدينة الأقصر، الأقصر، محافظة الأقصر 1362511","phone":"+201002513615","is_open":1,"rating":4.5,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1337","name":"عطارة المتوكل","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"عطارة وتوابل","address":"بجوار مسجد محسب، شارع عبدالحميد طه، الأقصر","phone":"+201009906136","is_open":1,"rating":4.5,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1338","name":"Bonjour Café","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"شارع مستشفى الأقصر الدولي، جزيرة العوامية، الأقصر 1362221","phone":"+201000174158","is_open":1,"rating":4.4,"reviews_count":361,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1339","name":"Sajway-صاجواي","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"شاورما ومأكولات سريعة","address":"مضرب الرز، علي إبن أبي طالب، جزيرة العوامية، الأقصر، محافظة الأقصر 85951","phone":"+201032660909","is_open":1,"rating":4.4,"reviews_count":192,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1340","name":"ستي شلتوته","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فطائر شرقية","address":"شارع الجولي فيل, جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1361006","phone":"+201055996017","is_open":1,"rating":4.4,"reviews_count":188,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1341","name":"روماني رمزي عجايبي","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"MJMR+6GX، تلفزيون، مدينة البياضية، مركز الأقصر، محافظة الأقصر 1362306","phone":"+20952282644","is_open":1,"rating":4.4,"reviews_count":163,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1342","name":"كافية حارة المعز","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"شارع المهدي، جزيرة العوامية، الأقصر 1362104","phone":"+201003906888","is_open":1,"rating":4.4,"reviews_count":127,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1345","name":"كشري الإسكندراني فرع الكرنك","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري وكريب وحواوشي","address":"PMH5+9H، الأقصر، محافظة الأقصر 1363441","phone":"+201065216694","is_open":1,"rating":4.4,"reviews_count":50,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1348","name":"Nile Bar & Lounge","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ولاونج","address":"MJPJ+R9V، فندق شتايجنبرجر نايل بالاس، جزيرة العوامية، الأقصر 1362002","is_open":1,"rating":4.4,"reviews_count":23,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1349","name":"محمد ومصطفى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362333","phone":"+201009392391","is_open":1,"rating":4.4,"reviews_count":23,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1351","name":"مطعم البيك مصر","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فرايد تشيكن ووجبات سريعة","address":"MJRQ+CX8، عمر علي، جزيرة العوامية، الأقصر، محافظة الأقصر 1362262","phone":"01020697678","is_open":1,"rating":4.4,"reviews_count":17,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1352","name":"البكري","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شارع المدينة المنورة، مدينة الأقصر، الأقصر، محافظة الأقصر 1362141","phone":"+201091660707","is_open":1,"rating":4.4,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1353","name":"مخبز وحلواني الاندلس","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز وحلواني","address":"MJWR+6WH، مدينة الأقصر، الأقصر، محافظة الأقصر 1362363","is_open":1,"rating":4.4,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1355","name":"Beyt Ward Restaurant & Cafe sho","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم وكافيه","address":"الكرنك، مركز الأقصر، محافظة الأقصر 1363401","phone":"+201002800448","is_open":1,"rating":4.3,"reviews_count":546,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1356","name":"Host House","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"PJ5W+V75، الكرنك، الأقصر 1362601","is_open":1,"rating":4.3,"reviews_count":313,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1357","name":"ثلاجة حسنى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"MJRQ+J42، المدينة المنورة، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1362130","phone":"+201022742127","is_open":1,"rating":4.3,"reviews_count":85,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1358","name":"تشيكن بروست","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فرايد تشيكن وبرجر","address":"المحطة، مدينة الأقصر، الأقصر، محافظة الأقصر 85951","phone":"+201003877136","is_open":1,"rating":4.2,"reviews_count":759,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1359","name":"ALdewaneya","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"جزيرة العوامية، الأقصر 1361001","phone":"+201000533369","is_open":1,"rating":4.2,"reviews_count":605,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1360","name":"Local Market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"PJ3W+6MG، عبد الحميد طه، مدينة الأقصر، مركز الأقصر، محافظة الأقصر 1362527","is_open":1,"rating":4.2,"reviews_count":409,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1361","name":"مطعم وكافيه الواحة بالأقصر Elwaha restaurant&cafe","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية وطواجن","address":"مدينة الأقصر، الأقصر،","is_open":1,"rating":4.2,"reviews_count":312,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1362","name":"كافيه وادى الملوك التومى ام كلثوم","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"مقهى شعبي","address":"أمام بوابة شارع معبد الكرنك، معبد الأقصر","phone":"+201142585557","is_open":1,"rating":4.2,"reviews_count":251,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1365","name":"Relax caffe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJQP+M9P، المدينة المنورة، جزيرة العوامية، الأقصر 1362105","is_open":1,"rating":4.2,"reviews_count":156,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1366","name":"واحد فول wahed foul","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فول وطعمية","address":"65 علي إبن أبي طالب، جزيرة العوامية، الأقصر، محافظة الأقصر 1362264","phone":"+201112180145","is_open":1,"rating":4.2,"reviews_count":129,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1369","name":"Luxor Market","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"ش عبد الحميد العمدة متفرع من ش التلفزيون، الأقصر","phone":"+201003035443","is_open":1,"rating":4.2,"reviews_count":48,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1370","name":"كافيه بوخاريست","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"أسفل متحف الأقصر، كورنيش النيل، جزيرة العوامية 1362107","is_open":1,"rating":4.2,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1371","name":"Kazyon (فرع مدينة الأقصر 2)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"7GQJPJ2V+X8، مدينة الأقصر، الأقصر، محافظة الأقصر 1362514","is_open":1,"rating":4.2,"reviews_count":18,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1372","name":"Veranda cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJWV+73V، المنشية، مدينة الأقصر 1362363","is_open":1,"rating":4.2,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1373","name":"Hessein Souhagi Fresh Juices","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"عصائر فريش","address":"MJQP+WH9، المدينة المنورة، جزيرة العوامية، الأقصر 1362106","is_open":1,"rating":4.2,"reviews_count":9,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1374","name":"أوكازيون","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"الطاحونة، مدينة الأقصر، الأقصر، محافظة الأقصر 1362538","phone":"+201227622032","is_open":1,"rating":4.2,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1375","name":"Flavor Source Chinese Restaurant","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم صيني","address":"MJRM+JJV, Khaled ibn AI Walid, Gazirat AI Awameyah, الأقصر، محافظة الأقصر 1362003","phone":"01275406379","is_open":1,"rating":4.1,"reviews_count":223,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1377","name":"سوبرماركت البيت بيتك","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شرق السكة شارع النزهة، مدينة الأقصر","phone":"+201553303526","is_open":1,"rating":4.1,"reviews_count":147,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1378","name":"ف رغيف","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"سندوتشات مشوية وحواوشي","address":"شارع سان جوزيف, جزيرة العوامية، الأقصر، محافظة الأقصر 85951","phone":"+201040145657","is_open":1,"rating":4.1,"reviews_count":93,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1379","name":"قصر الشام","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"شاورما ومطعم سوري","address":"MJVR+843، تلفزيون، مدينة الأقصر، الأقصر، محافظة الأقصر 1362331","is_open":1,"rating":4.1,"reviews_count":83,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1382","name":"سوبر ماركت السودانى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"شارع الهلتون، الأقصر، محافظة الأقصر 1363445","phone":"+201008782086","is_open":1,"rating":4.1,"reviews_count":7,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1383","name":"سوق الاقصر","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJWW+RFW، السوق، مدينة الأقصر, قسم، محافظة الأقصر 1364202","is_open":1,"rating":4,"reviews_count":1237,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1384","name":"عرابيا كافيه","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"كوبري الأقصر، جزيرة العوامية، الأقصر 1362201","phone":"+201008931866","is_open":1,"rating":4,"reviews_count":651,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1385","name":"المالكى كافية العواميه","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJMM+95V، كوبري الأقصر، جزيرة العوامية، الأقصر 1360176","phone":"+201120960095","is_open":1,"rating":4,"reviews_count":317,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1386","name":"مطعم مستر سلطع برجر","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"برجر وبيتزا","address":"اول شارع وليد متفرع من، تلفزيون، الأقصر، محافظة الأقصر 85951","phone":"01033639990","is_open":1,"rating":4,"reviews_count":231,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1387","name":"مطعم المحمدى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وشاورما","address":"النزهة، مدينة الأقصر، الأقصر، محافظة الأقصر 85951","phone":"01060333745","is_open":1,"rating":4,"reviews_count":80,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1388","name":"سوبر ماركت المدينة المنورة الأقالتة","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"الشارع الرئيسي، الأقالتة، الأقصر","is_open":1,"rating":4,"reviews_count":62,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1389","name":"هايبر الفيروز","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"هايبر ماركت","address":"MJPQ+J4V، مدينة الأقصر، مركز الأقصر، محافظة الأقصر 1362240","phone":"+201024001999","is_open":1,"rating":4,"reviews_count":47,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1390","name":"فواكه وخضروات الصالحين","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"شارع الهلتون، الكرنك، مركز الأقصر، محافظة الأقصر 1363412","phone":"+201068120500","is_open":1,"rating":4,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1391","name":"عمر ماركت","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"سوبر ماركت","address":"MJRP+4RJ، المدينة المنورة، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1362107","phone":"+201022512820","is_open":1,"rating":3.9,"reviews_count":577,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1392","name":"مطعم خير و بركة","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية ومشويات","address":"شارع يوسف حسن, مدينة الأقصر، الأقصر، محافظة الأقصر 1362451","phone":"01000037744","is_open":1,"rating":3.9,"reviews_count":244,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1393","name":"miss burger","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"برجر","address":"MJQR+XCP، مدينة الأقصر، الأقصر، محافظة الأقصر 1362323","phone":"+201111960533","is_open":1,"rating":3.9,"reviews_count":74,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1394","name":"الجمعيه الاستهلاكيه بالكرنك","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"ميني ماركت وبقالة","address":"PMJ6+G27، الكرنك الجديد، الأقصر، محافظة الأقصر 1363312","is_open":1,"rating":3.9,"reviews_count":40,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1395","name":"مطعم اولاد سعد","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"فول وطعمية","address":"17 الروضة الشريفة، جزيرة العوامية، الأقصر، محافظة الأقصر 1362103","phone":"+201003187202","is_open":1,"rating":3.9,"reviews_count":35,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1396","name":"مطعم تمن كبدة ( كبده ومخ الشرقاوى )","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كبدة ومخ ومأكولات شعبية","address":"خلف المستشفي الدولي بجوار كافيه البيت الريفي ومرجانه, جزيرة العوامية، الأقصر، محافظة الأقصر 1362222","phone":"+201050935969","is_open":1,"rating":3.9,"reviews_count":14,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1397","name":"مطعم ام هاشم الاصلي","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات ومأكولات شعبية","address":"عبد الحميد طه، مدينة الأقصر، الأقصر، محافظة الأقصر 1362520","phone":"01019000081","is_open":1,"rating":3.8,"reviews_count":2623,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1399","name":"مطعم حاتى الحريف الاقصر امام المحطه","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وحاتي","address":"Al Mahata - شارع المحطة - شارع المنشية أمام المحطة، مدينة الأقصر، الأقصر، محافظة الأقصر","phone":"01122661666","is_open":1,"rating":3.8,"reviews_count":388,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1400","name":"Bab Sharq Luxor","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ولاونج","address":"قاعة المؤتمرات، كورنيش النيل، الكرنك، الأقصر 1362602","phone":"+201050223223","is_open":1,"rating":3.8,"reviews_count":121,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1401","name":"Sky Roof Luxor","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"روف توب كافيه","address":"MJVR+H2M، مدينة الأقصر 1362331","is_open":1,"rating":3.8,"reviews_count":86,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1402","name":"ليالي زمان","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJQM+33V، الروضة الشريفة، جزيرة العوامية، مركز الأقصر","phone":"+201227845190","is_open":1,"rating":3.8,"reviews_count":22,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1405","name":"الزعيم 1","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري وحلواني","address":"شارع يوسف حسن، المساكن الشعبية، مدينة الأقصر، محافظة الأقصر","phone":"+201156996666","is_open":1,"rating":3.7,"reviews_count":801,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1406","name":"ابو جاد","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وبيتزا وطواجن","address":"MJXV+722، شارع المحطة، مدينة الأقصر، الأقصر، محافظة الأقصر","phone":"01111141350","is_open":1,"rating":3.7,"reviews_count":419,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1407","name":"مخبز وحلواني المرتضى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز وحلواني","address":"MMGR+97V، منشأة العماري، الأقصر، محافظة الأقصر 1366227","is_open":1,"rating":3.7,"reviews_count":84,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1408","name":"Al Karnak Restaurant مطعم الكرنك","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مأكولات مصرية ومشويات","address":"ش خالد إبن الوليد، جزيرة العوامية، الأقصر، محافظة الأقصر 1360130","phone":"+20952274955","is_open":1,"rating":3.7,"reviews_count":35,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1409","name":"كشرى السلطان بالاقصر","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كشري وكريب وحواوشي","address":"أمام توينكي، المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362417","phone":"+201149987879","is_open":1,"rating":3.7,"reviews_count":35,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1410","name":"قشطه بلبن الأقصر Qeshta_B.Laban","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"آيس كريم وحلويات","address":"MJVR+447 شارع التليفزيون، أمام كويك بيتزا، الأقصر 85951","phone":"+201122559522","is_open":1,"rating":3.7,"reviews_count":35,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1411","name":"مارينا كافيه Marina cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"MJMH+PHW، جزيرة العوامية، الأقصر 1360136","is_open":1,"rating":3.7,"reviews_count":17,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1412","name":"Crepe House","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كريب","address":"46 علي إبن أبي طالب، جزيرة العوامية، مركز الأقصر، محافظة الأقصر 1362131","phone":"+201004824594","is_open":1,"rating":3.6,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1414","name":"Mecca refreshments and juices","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"عصائر فريش","address":"MJXR+HH2، مدينة الأقصر، بجوار مكتب البريد، الأقصر","is_open":1,"rating":3.5,"reviews_count":20,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1415","name":"كافيه ع الروف الاقصر","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"روف توب كافيه","address":"أمام خير زمان، شارع التليفزيون، جزيرة العوامية، الأقصر 1362263","is_open":1,"rating":3.5,"reviews_count":19,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1416","name":"مطعم الصيني","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مطعم صيني","address":"MJMH+JRF فندق شيراتون, جزيرة العوامية، الأقصر، محافظة الأقصر 1360134","phone":"01000976746","is_open":1,"rating":3.4,"reviews_count":115,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1417","name":"Hawaii Cafe","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"كافيه ومقهى","address":"PJ7X+J4، الكرنك، الأقصر 1363002","is_open":1,"rating":3.3,"reviews_count":118,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1418","name":"الفرن الألي","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مخبز","address":"MJXX+8P4، أخناتون، مدينة الأقصر، الأقصر، محافظة الأقصر 1364241","is_open":1,"rating":3.3,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1420","name":"كبده","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"كبدة وكشري","address":"MJXW+JQR، السكة الحديد، مدينة الأقصر، الأقصر، محافظة الأقصر 1364230","phone":"+201000233183","is_open":1,"rating":3.2,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1421","name":"البركة فكهانى و خضروات","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"المنشية، مدينة الأقصر، الأقصر، محافظة الأقصر 1362331","phone":"+201005260848","is_open":1,"rating":3,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1422","name":"بلبن الاقصر","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"آيس كريم وحلويات","address":"شارع المحطة باتجاه معبد الأقصر وسيدي أبو الحجاج، الأقصر 85951","phone":"+201070986282","is_open":1,"rating":2.9,"reviews_count":7,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1423","name":"مطعم وكبابجى الركن المصرى","type":"مطعم","pillar":"restaurant","area":"الأقصر","category":"مشويات وكباب","address":"شارع يوسف حسن، مدينة الأقصر، الأقصر، محافظة الأقصر 1362514","phone":"+201022645440","is_open":1,"rating":2.1,"reviews_count":192,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1425","name":"بن الكييف - Bon elkiyyf","type":"كافيه","pillar":"cafe","area":"الأقصر","category":"بن وقهوة مختصة","address":"بجوار المطافى، شارع النزهة، مدينة الأقصر 85951","phone":"+201279917665","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1426","name":"جزارة الكرنك لجميع أنواع اللحوم البلدى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"شارع الهلتون، الأقصر، محافظة الأقصر 1363305","phone":"+201017365030","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1428","name":"شركة طيبه للدواجن","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"MJVQ+GQ3، شارع المدينة المنورة، مدينة الأقصر، الأقصر، محافظة الأقصر 1362137","phone":"+201017915248","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1429","name":"دواجن أحباب المصطفى","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"التكوين المهني، جزيرة العوامية، الأقصر، محافظة الأقصر 1362260","phone":"+201013630141","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1430","name":"الفارس للدواجن","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"MJVQ+CCF، الحجاز، مدينة الأقصر، الأقصر، محافظة الأقصر","phone":"+201159403634","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1431","name":"العالميه للدواجن (العوامية)","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"MJPR+G7R، جزيرة العوامية، الأقصر، محافظة الأقصر 1362243","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1432","name":"الديك","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"لحوم ودواجن","address":"شارع المدينة المنورة، جزيرة العوامية، الأقصر، محافظة الأقصر 1362265","phone":"+201004692135","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"LUX-1433","name":"فكهاني شيخ العرب همام لتجارة الخضار والفاكهة","type":"سوبر ماركت","pillar":"supermarket","area":"الأقصر","category":"خضار وفاكهة","address":"سوق الخضار والفاكهة، مدينة الأقصر، الأقصر، محافظة الأقصر 1364202","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2007","name":"صيدلية الدكتورة مريم الأقصر DR Mariam Pharmacy Luxor","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع نفرتيتي من طريق الكباش، Luxor City, Luxor, Luxor Governorate 1362523, Egypt","phone":"01273100420","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2008","name":"Delmar & Attallah Pharmacies","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Luxor City, Luxor, Luxor Governorate 1362420, Egypt","phone":"01002199551","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2009","name":"صيدلية دكتور العادلى. Eladly pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"El-Madina El-Monawwara, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362251, Egypt","phone":"01005590065","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2010","name":"صيدليه د. مارينا ابراهيم","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"PJ4W+6X8 شارع عبدو مراد . متفرع من، بجوار مكتبه الصحافه، Al Mathan, Luxor City, Luxor, Luxor Governorate 85956, Egypt","phone":"01098204026","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2011","name":"صيدلية الناصح","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Television, Madinet Al Bayadeyah, Luxor, Luxor Governorate 1362231, Egypt","phone":"01050055511","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2012","name":"national pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Luxor City, Luxor, Luxor Governorate 1362510, Egypt","phone":"01001842052","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2013","name":"Pharmacy bassam","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Khaled Ibn Al Walid, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362105, Egypt","phone":"01002238270","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2014","name":"صيدلية دكتور سلام Dr Sallam Pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Abou Bakr El-Sedeek, Madinet Al Bayadeyah, Luxor, Luxor Governorate 1351272, Egypt","phone":"01011077102","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2015","name":"Pharmacy Yosr","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"PMF4+X2F فندق النيل هيلتون، Karnak, Luxor, Luxor Governorate 1363411, Egypt","phone":"01151885447","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2016","name":"Khaled New Pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJVQ+WPV, Salah El-Deen, Luxor City, Luxor, Luxor Governorate 1362142, Egypt","phone":"01140881317","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2017","name":"صيدلية الفردوس د/سهري","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع فندق الهيلتون، Luxor, Luxor Governorate 85844, Egypt","phone":"01091992891","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2018","name":"Dr. Hany Nader Pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Abou Bakr El-Sedeek, Luxor City, Luxor, Luxor Governorate 1364213, Egypt","phone":"0952321833","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2019","name":"صيدلية د / أفنان حسن محجوب","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"٢٤ ساعه شارع النيل هلتون، Karnak, Luxor, Luxor Governorate 1363405, Egypt","phone":"01063303232","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2020","name":"صيدلية د. أمل عبد الرافع","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJWR+V9G, Madraset Al Banat, Luxor City, Luxor, Luxor Governorate 1362403, Egypt","phone":"0952381619","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2021","name":"صيدلية الزلفي","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJWR+3GJ, El-Mansheya, Luxor City, Luxor, Luxor Governorate 1362401, Egypt","phone":"01093979743","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2022","name":"Abdin Pharmacies","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"العواميه، بجوار بنك ناصر، ميدان الشيراتون، Gazirat Al Awameyah, Luxor, Luxor Governorate 85951, Egypt","phone":"01065641592","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2023","name":"الدولي ميديكال للمستلزمات الطبية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المستشفي الدولي امام بوابه الزياره، Gazirat Al Awameyah, Luxor, Luxor Governorate 85952, Egypt","phone":"01003310717","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2024","name":"Ibn Sina Medical supplies store.luxor","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Al Takween Al Mehani, Gazirat Al Awameyah, Luxor, Luxor Governorate 1362257, Egypt","phone":"01001948141","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2025","name":"شركة الحكمة للمستلزمات الطبية والأجهزة المعملية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع عمر بن عبدالعزيز، Gazirat Al Awameyah, Luxor, Luxor Governorate 85951, Egypt","phone":"01021141996","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2026","name":"الاقصر ميديكال ( Lm)luxor medical","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع، نادي الملعمين امام صيدليه د امل عبد الرافع، Luxor City, Luxor, Luxor Governorate 1362404, Egypt","phone":"01006430815","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2027","name":"شركة الرحمة للمستلزمات والأجهزة الطبية والرياضية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"Mohaned Farid, Luxor City, المنشية، Luxor Governorate 1362401, Egypt","phone":"0952284445","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2028","name":"الفيروز ميديكال للمستلزمات الطبية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJPQ+R9G, Luxor City, Luxor, Luxor Governorate 1362240, Egypt","phone":"0952270800","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2029","name":"SaNtOs Pet Shop","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات حيوانات أليفة","address":"شرق السكة، شارع كنيسة مارجرجس بجوار ماركت أم النور، الأقصر","phone":"+201019207488","is_open":1,"rating":5,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2030","name":"صيدليه د/ نشوى كردي (Dr.Nashwa Kordy Pharmacy)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"16 شارع مديرية التربية والتعليم، متفرع من التلفزيون، الأقصر","phone":"+201500021003","is_open":1,"rating":5,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2031","name":"صيدلية الدكتور محمد النحاس","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع أحمد عرابي، مدينة الأقصر، الأقصر 1362315","phone":"+201124904092","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2032","name":"صيدلية الإسعاف 24 فرع الأقصر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJXV+2PR، الأسبتة، مدينة الأقصر، الأقصر 1362424","phone":"+201022626959","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2033","name":"الاقصر ميديكال (Luxor Medical)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات طبية","address":"شارع نادي المعلمين أمام صيدلية د. أمل عبد الرافع، الأقصر","phone":"+201006430815","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2040","name":"صيدلية اليسر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"فندق النيل هيلتون، الكرنك، مركز الأقصر 1363411","phone":"+201151885447","is_open":1,"rating":4.7,"reviews_count":20,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2041","name":"صيدلية دكتور العادلى (Eladly Pharmacy)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المدينة المنورة، جزيرة العوامية، الأقصر، محافظة الأقصر 1362251","phone":"+201005590065","is_open":1,"rating":4.4,"reviews_count":91,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2043","name":"صيدليات دلمار وعطا الله (Delmar & Attallah Pharmacies)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"مدينة الأقصر، الأقصر، محافظة الأقصر 1362420","phone":"+201002199551","is_open":1,"rating":4.3,"reviews_count":32,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2044","name":"صيدلية أشرف","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع يوسف حسن، مدينة الأقصر، الأقصر 1362520","phone":"+201110957030","is_open":1,"rating":4.2,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2046","name":"صيدلية د/ بسام","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع خالد بن الوليد، جزيرة العوامية، الأقصر 1362105","phone":"+201002238270","is_open":1,"rating":4.1,"reviews_count":27,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2047","name":"Cleopatra Perfume Oils Palace","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور وزيوت عطرية","address":"طريق داخل نجع الشيخ موسى، الكرنك، الأقصر 1363031","phone":"+201118040490","is_open":1,"rating":3.8,"reviews_count":27,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2048","name":"صيدلية د/ أفنان حسن محجوب","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع النيل هيلتون، الأقصر","phone":"+201063303232","is_open":1,"rating":3.8,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2049","name":"صيدلية الدكتور هانى نادر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"أبو بكر الصديق، مدينة الأقصر، الأقصر 1364213","phone":"+20952321833","is_open":1,"rating":3.8,"reviews_count":12,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2050","name":"صيدليات دلمار وعطا الله - الحرية (Delmar & Attalla Pharmacies - Luxor Huriya)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"جزيرة العوامية، الأقصر، محافظة الأقصر 1362265","phone":"+20225872768","is_open":1,"rating":3.6,"reviews_count":16,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2053","name":"Sunshine Natural Products and Souvenirs Store","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور طبيعية","address":"شارع فندق جزيرة جاردن، أول، الأقصر","phone":"+201095258112","is_open":1,"rating":5,"reviews_count":40,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2055","name":"الشركة المصرية لمستحضرات التجميل والمنظفات (فرع الكرنك)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعناية","address":"PMH5+64M، الكرنك، الأقصر 1363306","phone":"+201067929464","is_open":1,"rating":5,"reviews_count":15,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2056","name":"صيدله الوطنيه","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"أمام معبد الأقصر، مدينة الأقصر، مركز الأقصر 1362510","phone":"+201001842052","is_open":1,"rating":5,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2057","name":"Allure store","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعناية بالبشرة","address":"شارع الطيب، جزيرة العوامية، الأقصر 1362256","phone":"+201010336221","is_open":1,"rating":5,"reviews_count":9,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2058","name":"مملكة العطور","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور","address":"المحطة، بجوار البارودي والسراج، الأقصر","phone":"+201096629984","is_open":1,"rating":5,"reviews_count":9,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2060","name":"الرائحة الملكية بالاقصر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور وزيوت عطرية","address":"شارع الطيب، جزيرة العوامية، الأقصر","phone":"+201115456277","is_open":1,"rating":5,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2061","name":"صيدلية نجع الجسر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية (البر الغربي)","address":"MJC6+6MH، الأقالتة، مركز الأقصر 1344458","is_open":1,"rating":5,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2062","name":"نفرتيتي الأقصر (Nefertiti For Natural Oil And Herbs)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"زيوت طبيعية ومستحضرات عناية","address":"نجع الطويل بجوار الشركة الدولية للأدوية، الكرنك الجديد، الأقصر 85965","is_open":1,"rating":5,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2063","name":"كليوباترا مستحضرات التجميل","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"شارع عبد الحميد العمدة، جزيرة العوامية، الأقصر 1362255","phone":"+201014968266","is_open":1,"rating":5,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2065","name":"شركه الموسكى لمستحضرات التجميل","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل","address":"أمام فسخاني، محطة قطار، المنشية، الأقصر","phone":"+201065877292","is_open":1,"rating":5,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2066","name":"أولاد فرغلى","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"شارع الطيب، جزيرة العوامية، الأقصر 1362251","phone":"+201122237222","is_open":1,"rating":5,"reviews_count":4,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2067","name":"صيدلية د. عبدالله شحات","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع الطيب متفرع من شارع التليفزيون، أمام معرض عصام خير للسيارات، الأقصر","phone":"+201095098099","is_open":1,"rating":5,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2068","name":"صيدليه دكتوره رحاب وفائي","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع أحمد عرابي، مدينة الأقصر، الأقصر 1362313","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2070","name":"صيدلية د. الراوى","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"نجع الجالس، الكرنك الجديد، مركز الأقصر 1364434","phone":"+20952373938","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2071","name":"صيدلية د. سارة حسين الشاطر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"معبد الكرنك، الكرنك، الأقصر 1363016","phone":"+201006575635","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2072","name":"صيدلية دكتورة هدى (Dr. Hoda Pharmacy)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"MJPQ+R29، جزيرة العوامية، الأقصر 1362216","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2074","name":"صيدلية سان بيتر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المدينة المنورة، جزيرة العوامية، الأقصر 1362131","phone":"+201227487677","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2075","name":"الدلتا لمستحضرات التجميل (فرع صلاح الدين)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"MJWR+334، ميدان صلاح الدين، مدينة الأقصر 1362404","phone":"+201090076447","is_open":1,"rating":5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2076","name":"صيدلية المنشية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"عبد التواب، العديسي، الأقصر 1362363","phone":"+201021044699","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2077","name":"صيدلية ابو الجود","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"أبو الجود، الأقصر 1362622","phone":"+201004413525","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2078","name":"صيدليه د. داود يسى","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع كليوباترا، مدينة الأقصر، الأقصر 1362430","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2080","name":"صيدليه الدكتور احمد ابو المجد الجديده","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية (البر الغربي)","address":"MHQ6+689، مركز الأقصر، محافظة الأقصر 1340214","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2081","name":"العز للمستلزمات الطبية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات طبية","address":"شارع المطحن بجوار المستشفى العام أمام السوق الحضري، الأقصر","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2082","name":"حبكه للعطور مصر (hapkah)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور","address":"جزيرة العوامية، الأقصر 1362324","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2083","name":"ترينتى كيدز","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات أطفال وحديثي الولادة","address":"متفرع من شارع الطيب، التلفزيون، الأقصر","phone":"+201285626406","is_open":1,"rating":5,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2084","name":"صيدلية الدكتورة مريم الأقصر (DR Mariam Pharmacy Luxor)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع نفرتيتي من طريق الكباش، مركز الأقصر، محافظة الأقصر","phone":"+201273100420","is_open":1,"rating":4.9,"reviews_count":51,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2087","name":"صيدلية د/ احمد سعد الدين الرفاعي","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المرغني، مدينة الأقصر، الأقصر 1362362","phone":"+201001561548","is_open":1,"rating":4.8,"reviews_count":13,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2088","name":"صيدلية دكتور يسري","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"PMG5+5XW، الكرنك، مدينة الأقصر 1363501","is_open":1,"rating":4.8,"reviews_count":12,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2090","name":"صيدلية سان جورج","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"مدينة الأقصر، مركز الأقصر 1362535","is_open":1,"rating":4.8,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2091","name":"صيدليه د/ سناء نوبى","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"آخر شارع التلفزيون أمام الباب الرئيسي للمستشفى الدولي، الأقصر","phone":"+201009813183","is_open":1,"rating":4.8,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2092","name":"شركة الدلتا للتجارة والتوزيع","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"شارع علي بن أبي طالب، جزيرة العوامية، الأقصر 1362263","phone":"+201003820775","is_open":1,"rating":4.7,"reviews_count":55,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2093","name":"PAWS & CLAWS","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات حيوانات أليفة","address":"الروضة الشريفة، جزيرة العوامية، مركز الأقصر 1362103","phone":"+201004347038","is_open":1,"rating":4.7,"reviews_count":21,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2094","name":"شركة إبن سينا للمستلزمات الطبية","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات طبية","address":"التكوين المهني، جزيرة العوامية، الأقصر 1362257","phone":"+201001948141","is_open":1,"rating":4.7,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2095","name":"صيدلية علاء النوبي الجديدة","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"الكرنك، الأقصر، محافظة الأقصر 1363112","is_open":1,"rating":4.6,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2096","name":"ملوك العطور","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور","address":"شارع المدينة المنورة، جزيرة العوامية، الأقصر 1362130","phone":"+201096566641","is_open":1,"rating":4.5,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2097","name":"صيدلية احمد عبد المعبود حسين","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المدرسة الميري، مدينة الأقصر، الأقصر 1362415","phone":"+201000750103","is_open":1,"rating":4.5,"reviews_count":2,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2098","name":"SOLO","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات حيوانات أليفة","address":"التكوين المهني، جزيرة العوامية، الأقصر 1362260","phone":"+201028886446","is_open":1,"rating":4.4,"reviews_count":72,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2099","name":"شركه الدلتا لمستحضرات التجميل (فرع التلفزيون)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"شارع التلفزيون الرئيسي أمام بيتزا هوم، جزيرة العوامية، الأقصر 1362317","phone":"+201021221323","is_open":1,"rating":4.4,"reviews_count":50,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2100","name":"نفرتارى لمنتجات العناية بالجسم الطبيعية (Nefertari Natural Body Care Products)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعناية طبيعية","address":"شارع الروضة الشريفة، العوامية، أمام مطعم سنوبس، الأقصر","phone":"+201005295217","is_open":1,"rating":4.4,"reviews_count":24,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2101","name":"om youssef for pets","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات حيوانات أليفة","address":"شارع شيبة أمام النفق القديم، الأقصر 85952","phone":"+201223150063","is_open":1,"rating":4.4,"reviews_count":12,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2103","name":"صيدلية الناظر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"PMXG+7FM، الزينية قبلي، طيبة، محافظة الأقصر 1371047","phone":"+201028507287","is_open":1,"rating":4.3,"reviews_count":7,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2104","name":"صيدلية دكتور هانى نادر (فرع الأقالتة)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية (البر الغربي)","address":"MJM7+85C، الأقالتة، مركز الأقصر 1344370","phone":"+20952552266","is_open":1,"rating":4.2,"reviews_count":9,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2105","name":"صيدلية الدكتور أحمد مرسى","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع مستشفى الأقصر الدولي، جزيرة العوامية، مركز الأقصر 1362250","is_open":1,"rating":4.2,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2106","name":"شركة برستيج الاقصر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل ومستلزمات طبية","address":"مدينة الأقصر، مركز الأقصر 1362306","phone":"+201029200773","is_open":1,"rating":4.1,"reviews_count":38,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2107","name":"صيدلية خالد الجديدة","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"صلاح الدين، مدينة الأقصر، الأقصر 1362142","phone":"+201140881317","is_open":1,"rating":4.1,"reviews_count":17,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2108","name":"صيدلية د. وائل وديع","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"المهدي، جزيرة العوامية، مركز الأقصر 1362104","is_open":1,"rating":4.1,"reviews_count":7,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2109","name":"صيدلية رأفت (Raafat Pharmacy)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع التلفزيون، مدينة البياضية، الأقصر","phone":"+20952276495","is_open":1,"rating":4,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2110","name":"صيدلية دكتورة رانيا (Dr. Rania Pharmacy)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع التلفزيون، مدينة الأقصر، الأقصر 1362141","is_open":1,"rating":4,"reviews_count":6,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2111","name":"صيدلية د. هبه الله حسن","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"الحرية، جزيرة العوامية، الأقصر 1362105","phone":"+201006433141","is_open":1,"rating":4,"reviews_count":5,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2113","name":"دريم ميديكال للمستلزمات الطبيه ومستحضرات التجميل","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات طبية وتجميل","address":"الكرنك الجديد، نجع بدران خلف مخبز وحلواني المتوكل، الأقصر 1363445","phone":"+201069333504","is_open":1,"rating":3.9,"reviews_count":46,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2114","name":"صيدليات عابدين (Abdin Pharmacies)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"بجوار بنك ناصر، العوامية، ميدان الشيراتون، الأقصر 85951","phone":"+201065641592","is_open":1,"rating":3.9,"reviews_count":11,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2115","name":"الشركة المصرية لمستحضرات التجميل والمنظفات (فرع مصطفى كامل)","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعناية","address":"شارع مصطفى كامل، مدينة الأقصر، الأقصر 1364202","phone":"+201001176682","is_open":1,"rating":3.9,"reviews_count":8,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2116","name":"Alfayed perfume Luxor","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"عطور","address":"طريق الهيلتون، الكرنك، الأقصر 1363305","phone":"+201003147122","is_open":1,"rating":3.8,"reviews_count":33,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2117","name":"بامبينو","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستلزمات أطفال","address":"شارع الطيب، جزيرة العوامية، الأقصر 1362252","phone":"+201221045933","is_open":1,"rating":3.6,"reviews_count":25,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2118","name":"صيدلية مينا","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع يوسف حسن، مدينة الأقصر، الأقصر 1362514","phone":"+20952372897","is_open":1,"rating":3,"reviews_count":1,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2119","name":"صيدلية الأقصر","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"PJ2R+9JH، مدينة الأقصر، الأقصر 1362511","phone":"+201200344884","is_open":1,"rating":2.7,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2120","name":"لمار لمستحضرات التجميل","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"مستحضرات تجميل وعطور","address":"ميدان المحطة، مدينة الأقصر 1362417","phone":"+201148576558","is_open":1,"rating":2.7,"reviews_count":3,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2122","name":"Bassem Pharmacy","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"أمام فندق سونستا سانت جورج، الأقصر","is_open":1,"rating":2.1,"reviews_count":16,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2123","name":"صيدلية دكتور مينا محارب فوزي","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"الروضة الشريفة، جزيرة العوامية، مركز الأقصر 1362243","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"},{"id":"PHR-2124","name":"صيدلة الدكتور جاد الله","type":"صيدلية","pillar":"pharmacy","area":"الأقصر","category":"صيدلية","address":"شارع مدرسة الصنايع، السوق، مدينة الأقصر، الأقصر","is_open":1,"rating":0,"eta":"25-35 د","open_time":"10:00","close_time":"02:00","delivery_fee":20,"min_order":0,"logo_card":1,"logo_svg":1,"openNow":true,"opensAt":"10:00","closesAt":"02:00"}];
function bnRestoreStoresSnapshot(){
  try {
    if (STORES.length) return true;
    BN_STORES_SNAPSHOT.filter(s => s && s.id).forEach(s => STORES.push(bnNormStore(s)));
    DATA.total_stores = STORES.length;
    return STORES.length > 0;
  } catch(e){ return false; }
}
if (!bnRestoreStoresCache()) bnRestoreStoresSnapshot();
if (STORES.length && ["home","search","offers"].includes(S.current))
  go(S.current, {replace:true});
bnBootLoadStores(0);
window.addEventListener("online", () => { if (!STORES.length) bnBootLoadStores(0); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !STORES.length) bnBootLoadStores(0);
});
/* Native shell contract: the Android customer app reads banana_active_order_v1
   for its tracking notification and calls this to open the tracking screen. */
window.bananaOpenActiveTracking = function () {
  const live = S.orders.find(o => o.status === "live");
  if (!live) return;
  S.lastOrder = live;
  go("tracking");
};
if ("serviceWorker" in navigator){
  const bnRegisterSW = () => navigator.serviceWorker.register("sw.js")
    .then(r => { try { r.update(); } catch(e){} }).catch(() => {});
  try {
    if (!localStorage.getItem("bn_kill_v186")){
      localStorage.setItem("bn_kill_v186","1");
      Promise.all([
        navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))).catch(() => {}),
        ("caches" in window) ? caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).catch(() => {}) : Promise.resolve()
      ]).then(bnRegisterSW);
    } else bnRegisterSW();
  } catch(e){ bnRegisterSW(); }
}
})();
