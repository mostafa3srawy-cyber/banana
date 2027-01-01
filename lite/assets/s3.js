
const phone = document.getElementById("phone");
const screensEl = document.getElementById("screens");
const NAV_SCREENS = ["home","search","offers","cart","profile"];
const NO_NAV = ["splash","login","confirm"];
let renderers = {};

function go(id, opts){
  opts = opts || {};
  if (id !== "splash" && S.splashTimer){ clearTimeout(S.splashTimer); S.splashTimer = null; }
  closeSheet();
  if (S.current !== id && !opts.replace) S.history.push(S.current);
  S.current = id;
  screensEl.innerHTML = `<section class="screen active ${NO_NAV.includes(id)?"no-nav":""} ${opts.fromLeft?"from-left":""}" id="scr-${id}"></section>`;
  renderers[id](document.getElementById("scr-"+id), opts);
  renderNav();
  updateSticky();
}
function back(){
  const prev = S.history.pop() || "home";
  go(prev, {replace:true, fromLeft:true});
}
function renderNav(){
  const nav = document.getElementById("bottomNav");
  const items = [["home",I.home],["search",I.search],["offers",I.tag],["cart",I.cart],["profile",I.user]];
  const activeIdx = NAV_SCREENS.indexOf(S.current);
  if (NO_NAV.includes(S.current)){ nav.classList.add("hide"); nav.innerHTML = ""; return; }
  nav.classList.remove("hide");
  nav.innerHTML = `<div class="nav-ind" id="navInd"></div>` + items.map(([id,ic]) =>
    `<button class="nav-btn ${S.current===id?"on":""}" data-nav="${id}" aria-label="${t(id)}">${ic}<span>${t(id)}</span>${
      id==="cart" && cartCount()>0 ? `<span class="nav-badge num" id="cartBadge">${cartCount()}</span>` : ""}</button>`).join("");
  nav.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { S.history = []; go(b.dataset.nav); });
  const ind = document.getElementById("navInd");
  requestAnimationFrame(() => {
    const btns = nav.querySelectorAll(".nav-btn");
    const target = btns[activeIdx >= 0 ? activeIdx : 0];
    if (!target) return;
    ind.style.width = target.offsetWidth + "px";
    ind.style.transform = `translateX(${target.offsetLeft}px)`;
    ind.style.opacity = activeIdx >= 0 ? "1" : "0";
  });
}
function refreshBadge(popIt){
  renderNav();
  if (popIt){ const b = document.getElementById("cartBadge"); if (b) b.classList.add("pop"); }
}
function openSheet(html){
  const w = document.getElementById("sheetWrap");
  w.innerHTML = `<div class="sheet-bg" id="sheetBg"></div><div class="sheet" role="dialog"><div class="sheet-grab"></div>${html}</div>`;
  w.classList.add("open");
  document.getElementById("sheetBg").onclick = closeSheet;
  return w.querySelector(".sheet");
}
function closeSheet(){
  const w = document.getElementById("sheetWrap");
  w.classList.remove("open"); w.innerHTML = "";
}
function flyToCart(fromEl){
  if (document.querySelectorAll(".fly-dot").length > 3){ refreshBadge(true); return; }
  const target = document.querySelector('[data-nav="cart"]') || document.getElementById("stickyCart");
  if (!fromEl || !target) return;
  const pr = phone.getBoundingClientRect(), a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.className = "fly-dot"; dot.innerHTML = I.cart;
  dot.style.left = (a.left - pr.left + a.width/2 - 26) + "px";
  dot.style.top = (a.top - pr.top + a.height/2 - 26) + "px";
  phone.appendChild(dot);
  const dx = (b.left + b.width/2) - (a.left + a.width/2);
  const dy = (b.top + b.height/2) - (a.top + a.height/2);
  if (dot.animate) dot.animate([
    {transform:"translate(0,0) scale(1) rotate(0deg)", opacity:1},
    {transform:`translate(${dx*0.55}px,${dy*0.55 - 90}px) scale(.82) rotate(-14deg)`, opacity:1, offset:.55},
    {transform:`translate(${dx}px,${dy}px) scale(.28) rotate(10deg)`, opacity:.9}
  ], {duration:720, easing:"cubic-bezier(.32,.72,.24,1)"}).onfinish = () => { dot.remove(); refreshBadge(true); };
}
function updateSticky(){
  let bar = document.getElementById("stickyCart");
  const show = S.current === "store" && cartCount() > 0;
  if (!show){ if (bar) bar.remove(); return; }
  if (!bar){
    bar = document.createElement("button");
    bar.id = "stickyCart"; bar.className = "sticky-cart";
    bar.onclick = () => go("cart");
    phone.appendChild(bar);
  }
  if (show){
    bar.innerHTML = `<span class="cnt num">${cartCount()}</span><b>${t("viewCart")} · ${cartSlots().map(sl => esc((storeById(sl.storeId)||{}).name || "متجر")).join(" + ")}</b><span class="tot num">${money(cartSubtotal())} ${t("egp")}</span>`;
  }
  requestAnimationFrame(() => bar.classList.toggle("show", show));
}
function addToCart(storeId, idx, qty, fromEl){
  if (qty == null) qty = 1;
  if (!qty) return true; /* product-sheet delta 0 = keep quantity, not +1 */
  if (qty < 0 && !cartSlotOf(storeId)) return true;
  const _st = storeById(storeId);
  const _p = _st && _st.products[idx];
  if (qty > 0 && _p && (_p.available === 0 || !(_p.price > 0))){ toast("الصنف ده غير متاح دلوقتي"); return false; }
  if (_st && !_st.is_open && qty > 0){ toast("المتجر مغلق دلوقتي — بيفتح " + (_st.opensAt||"قريبًا")); return false; }
  if (!S.cart2) S.cart2 = {storeId:null, items:{}};
  let slot = cartSlotOf(storeId);
  if (!slot){
    const slots = cartSlots();
    if (slots.length >= 2){
      /* third store: max two places per trip — offer replacing one of them */
      const a = storeById(slots[0].storeId), b = storeById(slots[1].storeId), nxt = storeById(storeId);
      const sh = openSheet(`<h2>مكانين بس في المشوار الواحد</h2>
        <p class="sub">سلتك فيها أصناف من <b>${esc(a.name)}</b> و<b>${esc(b.name)}</b>، والكابتن يقدر يجيب من مكانين بس في نفس المشوار. عايز تضيف من <b>${esc(nxt.name)}</b> بدل مين؟</p>
        <div class="acts">
          <button class="btn-main" id="dualRep2">بدل ${esc(b.name)}</button>
          <button class="btn-ghost" id="dualRep1">بدل ${esc(a.name)}</button>
          <button class="btn-ghost" id="dualKeep">لا، خلّي الاتنين دول</button>
        </div>`);
      const replaceSlot = which => {
        const target = which === 0 ? S.cart : S.cart2;
        target.storeId = storeId; target.items = {};
        closeSheet();
        addToCart(storeId, idx, qty, fromEl);
        if (S.current === "store") go("store", {replace:true, storeId});
        if (S.current === "cart") go("cart", {replace:true});
      };
      sh.querySelector("#dualRep2").onclick = () => replaceSlot(1);
      sh.querySelector("#dualRep1").onclick = () => replaceSlot(0);
      sh.querySelector("#dualKeep").onclick = closeSheet;
      return false;
    }
    slot = !S.cart.storeId || !Object.keys(S.cart.items).length ? S.cart : S.cart2;
    slot.storeId = storeId; slot.items = {};
    if (slots.length === 1 && qty > 0)
      toast("طلب مزدوج: " + (storeById(slots[0].storeId)||{}).name + " + " + _st.name + " — نفس الكابتن، وخصم 10% على التوصيل");
  }
  const _before = slot.items[idx] || 0;
  slot.items[idx] = Math.min(20, _before + qty);
  if (qty > 0 && _before >= 20) toast("أقصى كمية للصنف الواحد 20 — لو عايز أكتر كلّم المتجر");
  if (slot.items[idx] <= 0) delete slot.items[idx];
  if (!Object.keys(slot.items).length){ slot.storeId = null; slot.items = {}; }
  if (cartCount() === 0){ clearCartAll(); refreshBadge(false); updateSticky(); return true; }
  if (fromEl) flyToCart(fromEl); else refreshBadge(true);
  updateSticky();
  return true;
}
function setQty(idx, q, storeId){
  const slot = storeId ? cartSlotOf(storeId) : S.cart;
  if (!slot) return;
  if (q <= 0) delete slot.items[idx]; else slot.items[idx] = q;
  if (!Object.keys(slot.items).length){ slot.storeId = null; slot.items = {}; }
  /* keep the first slot filled so single-store flows keep working */
  if ((!S.cart.storeId || !Object.keys(S.cart.items).length) && S.cart2 && S.cart2.storeId){
    S.cart = S.cart2; S.cart2 = {storeId:null, items:{}};
  }
  if (cartCount() === 0) clearCartAll();
  refreshBadge(false); updateSticky();
}
function stepperHtml(storeId, idx){
  const st = storeById(storeId);
  const p = st && st.products[idx];
  if (p && (p.available === 0 || !(p.price > 0)))
    return `<button class="add-btn" disabled aria-label="غير متاح" style="background:var(--chipbg);color:var(--muted);box-shadow:none;font-size:11px;font-weight:800;width:auto;padding:0 10px">غير متاح</button>`;
  if (st && !st.is_open) return `<button class="add-btn" disabled aria-label="${t("closed")}" style="background:var(--chipbg);color:var(--muted);box-shadow:none">${I.clock}</button>`;
  const q = cartQtyOf(storeId, idx);
  if (!q) return `<button class="add-btn" data-add="${esc(storeId)}:${idx}" aria-label="${t("add")}">${I.plus}</button>`;
  return `<div class="stepper"><button data-dec="${esc(storeId)}:${idx}" aria-label="−">−</button><b class="num">${q}</b><button data-inc="${esc(storeId)}:${idx}" aria-label="+">+</button></div>`;
}
function bindSteppers(root, rerender){
  root.querySelectorAll("[data-add]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    const [sid, i] = b.dataset.add.split(":");
    if (addToCart(sid, +i, 1, b)) rerender();
  });
  root.querySelectorAll("[data-inc]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    const [sid, i] = b.dataset.inc.split(":");
    if (addToCart(sid, +i, 1, b)) rerender();
  });
  root.querySelectorAll("[data-dec]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    const [sid, i] = b.dataset.dec.split(":");
    setQty(+i, cartQtyOf(sid, +i) - 1, sid); rerender();
  });
}
function backBtn(){ return `<button class="back-btn" id="backBtn" aria-label="رجوع">${I.chevR}</button>`; }
function bindBack(root){ const b = root.querySelector("#backBtn"); if (b) b.onclick = back; }

/* ===== splash: simple — rider pulls the BANANA logo in like a trailer, then fade ===== */
renderers.splash = el => {
  el.innerHTML = `
    <button class="splash-only splash-scene" id="splashOnly" aria-label="بنانا">
      <span class="sp-rig">
        <span class="sp-shadow"></span>
        <img class="sp-logo" src="${logoSrc()}" alt="">
        <svg class="sp-tow" viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true">
          <line x1="2" y1="15" x2="38" y2="5"/><circle cx="3" cy="15" r="3.4"/><circle cx="37" cy="5" r="3.4"/>
        </svg>
        <img class="sp-rider" src="assets/proto-99a63459.png" alt="">
      </span>
    </button>`;
  const scene = el.querySelector("#splashOnly");
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dest = S.splashEntered ? "login" : "home";
  let entered = false;
  function enter(){
    if (entered || S.current !== "splash") return;
    entered = true;
    clearTimeout(S.splashTimer); S.splashTimer = null;
    S.splashEntered = true; S.history = [];
    scene.style.transition = "opacity .45s ease";
    scene.style.opacity = "0";
    setTimeout(() => {
      go(dest, {replace:true});
      const scr = document.getElementById("scr-" + dest);
      if (scr && !reduced) scr.classList.add("sp-home-in");
    }, reduced ? 200 : 460);
  }
  scene.onclick = enter;
  clearTimeout(S.splashTimer);
  S.splashTimer = setTimeout(enter, reduced ? 1100 : 2150);
};


/* ===== login ===== */
renderers.login = el => {
  let step = "phone";
  function draw(){
    el.innerHTML = `
      <div class="login-hero">
        <img class="logo" src="${logoSrc()}" alt="بنانا">
        <div><img class="cust" src="assets/proto-2f1667d0.png" alt="" loading="lazy"></div>
        <h1>${step==="phone" ? "أهلًا بيك في بنانا" : "أكّد رقمك"}</h1>
        <p>${step==="phone" ? "سجّل برقم موبايلك عشان تطلب من "+(DATA.total_stores||STORES.length)+" متجر في الأقصر وتتابع طلبك لحظة بلحظة." : "بعتنا كود من 6 أرقام على رقمك. دخّله هنا عشان نكمّل."}</p>
      </div>
      <div class="login-body">
        ${step==="phone" ? `
          <div class="field" id="phoneField"><label>رقم الموبايل</label>
            <div class="phone-field"><span class="cc">+20</span><input id="phoneInput" inputmode="numeric" placeholder="01xxxxxxxxx" maxlength="11" autocomplete="tel"></div>
          </div>
          <div style="height:16px"></div>
          <button class="btn-main" id="sendOtp">ابعت كود التأكيد</button>
          <div class="or-line">أو</div>
          <button class="btn-ghost" id="guestBtn">${t("guest")}</button>`
        : `
          <div class="otp-row" id="otpRow">
            ${[0,1,2,3,4,5].map(i=>`<input inputmode="numeric" maxlength="1" data-otp="${i}" aria-label="رقم ${i+1}">`).join("")}
          </div>
          <p class="otp-hint">هيوصلك كود التأكيد على موبايلك</p>
          <button class="btn-main" id="verifyOtp">تأكيد والدخول</button>
          <button class="skip" id="resendOtp">ابعت الكود تاني</button>`}
      </div>`;
    if (step === "phone"){
      el.querySelector("#sendOtp").onclick = () => {
        const v = el.querySelector("#phoneInput").value.replace(/\D/g,"");
        if (!/^01\d{9}$/.test(v)){
          const f = el.querySelector("#phoneField");
          f.classList.add("err","shake"); setTimeout(()=>f.classList.remove("shake"),500);
          toast("دخّل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)");
          return;
        }
        S.user.phone = v; step = "otp"; draw();
        toast("تم إرسال الكود إلى " + v);
      };
      el.querySelector("#guestBtn").onclick = () => { S.history = []; go("home"); };
    } else {
      const inputs = [...el.querySelectorAll("[data-otp]")];
      inputs[0].focus();
      inputs.forEach((inp,i) => {
        inp.oninput = () => {
          inp.value = inp.value.replace(/\D/g,"").slice(0,1);
          if (inp.value && i < 3) inputs[i+1].focus();
          if (inputs.every(x=>x.value)) verify();
        };
        inp.onkeydown = e => { if (e.key==="Backspace" && !inp.value && i>0) inputs[i-1].focus(); };
      });
      function verify(){
        const code = inputs.map(x=>x.value).join("");
        if (false){ /* real OTP verify is bound in the wiring layer */
          if (S.user.name === "ضيف بنانا") S.user.name = "عميل بنانا";
          toast("أهلًا بيك في بنانا");
          S.history = []; go("home");
        } else {
          const row = el.querySelector("#otpRow");
          row.classList.add("shake"); setTimeout(()=>row.classList.remove("shake"),500);
          toast("الكود غلط — جرّب تاني");
          inputs.forEach(x=>x.value=""); inputs[0].focus();
        }
      }
      el.querySelector("#verifyOtp").onclick = verify;
      el.querySelector("#resendOtp").onclick = () => toast("بعتنا كود جديد على " + S.user.phone);
    }
  }
  draw();
};
