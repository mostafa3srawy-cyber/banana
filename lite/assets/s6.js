
/* ===== checkout ===== */
const SLOTS = ["في أسرع وقت","بعد ساعة","النهارده 6 م","النهارده 8 م","بكرة 12 ظ"];
function slotPast(sl){const h=new Date().getHours();
  return (sl==="النهارده 6 م"&&h>=18)||(sl==="النهارده 8 م"&&h>=20);}
const PAYS = [
  ["cash","كاش عند الاستلام","ادفع للكابتن لما الطلب يوصلك",I.cash],
  ["card","كارت بنكي","فيزا / ماستركارد عند تأكيد الطلب",I.card],
  ["applepay","Apple Pay","ادفع بمحفظة آبل — قريبًا",I.card],
  ["googlepay","Google Pay","ادفع بمحفظة جوجل — قريبًا",I.card],
  ["wallet","محفظة بنانا — تجريبي غير مفعّل","لسه مش مربوطة بالسيرفر، الدفع كاش عند الاستلام",I.wallet]
];
function addressFormSheet(onDone){
  const sh = openSheet(`<div class="addr-form"><h2>عنوان جديد في الأقصر</h2>
    <div class="field"><label>اسم العنوان</label><input id="afLabel" placeholder="البيت / الشغل / عند ماما"></div>
    <div class="field"><label>المنطقة</label>
      <select id="afArea">${AREAS.map(a=>`<option>${esc(a)}</option>`).join("")}</select></div>
    <div class="field"><label>العنوان بالتفصيل</label><textarea id="afDetail" placeholder="الشارع، علامة مميزة، رقم العمارة والشقة"></textarea></div>
    <div class="acts"><button class="btn-ghost" id="afMap">اختار من الخريطة</button>
    <button class="btn-main" id="afSave">حفظ العنوان</button></div></div>`);
  sh.querySelector("#afMap").onclick=()=>{
    const label=sh.querySelector("#afLabel").value, detail=sh.querySelector("#afDetail").value;
    mapPickerSheet(area=>{
      addressFormSheet(onDone);
      const sh2=document.querySelector(".sheet");
      sh2.querySelector("#afLabel").value=label;
      sh2.querySelector("#afArea").value=area;
      sh2.querySelector("#afDetail").value=detail||("نقطة محددة على الخريطة — "+area+"، الأقصر");
      toast("اتحددت منطقتك: "+area);
    });
  };
  sh.querySelector("#afSave").onclick = () => {
    const label = sh.querySelector("#afLabel").value.trim() || "عنواني";
    const detail = sh.querySelector("#afDetail").value.trim();
    if (!detail){
      sh.querySelector("#afDetail").closest(".field").classList.add("err","shake");
      setTimeout(()=>sh.querySelector("#afDetail").closest(".field").classList.remove("shake"),500);
      toast("اكتب العنوان بالتفصيل عشان الكابتن يوصلك");
      return;
    }
    const area = sh.querySelector("#afArea").value;
    const dup = S.addresses.find(a => a.area === area && String(a.detail || "").trim() === detail);
    if (dup){ const pk = (window.__bnMapPick && window.__bnMapPick.area === area) ? window.__bnMapPick : null;
      if (pk){ dup.lat = pk.lat; dup.lng = pk.lng; }
      window.__bnMapPick = null;
      S.selAddr = dup.id; closeSheet(); toast("العنوان ده محفوظ عندك خلاص — خليناه الافتراضي");
      if (onDone) onDone(); return; }
    const pick = (window.__bnMapPick && window.__bnMapPick.area === area) ? window.__bnMapPick : null;
    const addr = {id:Date.now(), label, area, detail,
      lat:pick ? pick.lat : undefined, lng:pick ? pick.lng : undefined};
    window.__bnMapPick = null;
    S.addresses.push(addr); S.selAddr = addr.id;
    closeSheet(); toast("اتحفظ عنوان «" + label + "»");
    if (onDone) onDone();
  };
  return sh;
}
renderers.checkout = el => {
  if (cartCount() === 0){ go("cart",{replace:true}); return; }
  const x = totals();
  el.innerHTML = `
    <div class="topbar">${backBtn()}<h1>${t("checkout")}</h1></div>
    <div class="pad"><div class="sec-head" style="margin-top:14px"><h2>عنوان التوصيل</h2>
      <button class="link-btn" id="addAddr">+ عنوان جديد</button></div></div>
    ${S.addresses.length ? S.addresses.map(a => `
      <div class="addr-card ${S.selAddr===a.id?"sel":""}" data-addr="${esc(a.id)}" role="button" tabindex="0">
        <span class="ic">${I.pin}</span>
        <span style="flex:1;min-width:0"><h4>${esc(a.label)} · ${esc(a.area)}</h4><p>${esc(a.detail)}</p></span>
        <button class="del" data-deladdr="${esc(a.id)}">حذف</button>
        <span class="radio-dot"></span>
      </div>`).join("")
    : `<div class="empty" style="padding-top:18px"><img src="assets/inline-2.png" alt="">
        <h3>لسه مفيش عنوان</h3><p>ضيف عنوانك في الأقصر عشان الكابتن يعرف يوصلك.</p>
        <button class="btn-main" id="addAddrEmpty" style="max-width:270px;margin:0 auto">ضيف عنوانك</button></div>`}
    <div class="pad"><div class="sec-head"><h2>ميعاد التوصيل</h2></div></div>
    <div class="slot-row">${slotPast(S.slot)?(S.slot="في أسرع وقت"):""}${SLOTS.map(s2 => `<button class="slot ${S.slot===s2?"sel":""}" data-slot="${esc(s2)}" ${slotPast(s2)?"disabled style=\"opacity:.45\"":""}>${esc(s2)}${slotPast(s2)?" (فات)":""}</button>`).join("")}</div>
    <div class="pad"><div class="sec-head"><h2>طريقة الدفع</h2></div></div>
    ${PAYS.map(([id,name,desc,ic]) => `
      <button class="pay-card ${S.pay===id?"sel":""}" data-pay="${id}">
        <span class="ic">${ic}</span>
        <span class="info"><h4>${name}</h4><p>${id==="wallet" ? "رصيدك: " + money(S.wallet) + " جنيه" : desc}</p></span>
        <span class="radio-dot"></span>
      </button>`).join("")}
    <div class="pad">
      <div class="field"><label>ملاحظات للكابتن (اختياري)</label>
        <textarea id="orderNotes" placeholder="مثال: اتصل قبل ما توصل، البوابة الخضرا…">${esc(S.orderNotes || "")}</textarea></div>
    </div>
    ${totalsHtml()}
    <div class="cta-wrap">
      <button class="btn-main" id="placeOrder" ${S.addresses.length?"":"disabled"}>${t("placeOrder")} · <span class="num">${money(x.total)} ${t("egp")}</span></button>
    </div>
    <div style="height:20px"></div>`;
  bindBack(el);
  const notesTa = el.querySelector("#orderNotes");
  if (notesTa) notesTa.addEventListener("input", () => { S.orderNotes = notesTa.value; });
  const rerender = () => go("checkout",{replace:true});
  el.querySelector("#addAddr").onclick = () => addressFormSheet(rerender);
  const emptyBtn = el.querySelector("#addAddrEmpty");
  if (emptyBtn) emptyBtn.onclick = () => addressFormSheet(rerender);
  el.querySelectorAll("[data-addr]").forEach(c => c.onclick = e => {
    if (e.target.closest("[data-deladdr]")) return;
    if (window.bnPickAddress) window.bnPickAddress(c.dataset.addr);
    rerender();
  });
  el.querySelectorAll("[data-deladdr]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    if (window.bnDeleteAddress) window.bnDeleteAddress(b.dataset.deladdr);
    rerender();
  });
  el.querySelectorAll("[data-slot]").forEach(b => b.onclick = () => { S.slot = b.dataset.slot; rerender(); });
  el.querySelectorAll("[data-pay]").forEach(b => b.onclick = () => { S.pay = b.dataset.pay; rerender(); });
  el.querySelector("#placeOrder").onclick = () => {
    const addr = S.addresses.find(a => a.id === S.selAddr) || S.addresses[0];
    if (!addr){ toast("ضيف عنوان توصيل الأول"); return; }
    let payLabel = PAYS.find(p=>p[0]===S.pay)[1];
    if (S.pay === "wallet" || S.pay === "family"){
      /* experimental local balances never deduct: cash is the server total */
      S.pay = "cash"; payLabel = "كاش عند الاستلام";
      toast("المحفظة تجريبية ولسه غير مفعّلة — الدفع كاش عند الاستلام");
    }
    const order = {
      no:"BN-" + (10500 + Math.floor(Math.random()*400)),
      storeId:S.cart.storeId,
      items:Object.entries(S.cart.items).map(([i,q]) => ({i:+i, q})),
      total:x.total, status:"live", when:"الآن",
      addr:addr.label + " · " + addr.area, slot:S.slot,
      pay:payLabel,
      points:Math.floor(x.total/10)
    };
    S.orders.unshift(order);
    S.placed++;
    S.lastOrder = order;
    S.points += order.points;
    S.cart = {storeId:null, items:{}}; S.cart2 = {storeId:null, items:{}}; S.promos.clear();
    refreshBadge(false); updateSticky();
    S.history = [];
    go("confirm");
  };
};

/* ===== confirmation ===== */
renderers.confirm = el => {
  const o = S.lastOrder;
  if (!o){ go("home",{replace:true}); return; }
  const s = storeById(o.storeId);
  el.innerHTML = `
    <div class="confirm-check"><svg class="draw-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg></div>
    <h1>طلبك اتأكد يا بطل</h1>
    <p class="sub">${esc(o.storeName || s.name)} ${o.slot && o.slot !== "في أسرع وقت" ? "هيجهّز طلبك على ميعادك (" + esc(o.slot) + ") — هنبلّغه قبلها بـ45 دقيقة" : o.groupId ? "بيجهّزوا طلبك المزدوج، ونفس الكابتن هيستلم من المكانين ويتحرك بيه" : "بيجهّز طلبك دلوقتي، وكابتن بنانا هيتحرك بيه"} على ${esc(o.addr)}.</p>
    <div class="confirm-card rise" style="animation-delay:.25s">
      <div class="row"><span>رقم الطلب</span><b class="num" dir="ltr">${esc(o.no)}</b></div>
      <div class="row"><span>${o.groupId ? "المتجرين" : "المتجر"}</span><b>${esc(o.storeName || s.name)}</b></div>
      <div class="row"><span>ميعاد التوصيل</span><b>${esc(o.slot)}</b></div>
      <div class="row"><span>الدفع</span><b>${esc(o.pay)}</b></div>
      <div class="row"><span>نقاط هتكسبها بعد التسليم</span><b class="pts"><span class="num" dir="ltr">+${o.points}</span> نقطة</b></div>
      <div class="row"><span>${t("total")}</span><b class="num">${money(o.total)} ${t("egp")}</b></div>
    </div>
    <div style="width:100%;margin-top:auto;padding-top:26px;display:flex;flex-direction:column;gap:11px">
      <button class="btn-main btn-pulse" id="confirmTrack">${t("track")}</button>
      <button class="btn-ghost" id="confirmHome">${t("home")}</button>
    </div>`;
  const colors = ["#FFC400","#FF7A00","#5C2E0E","#FFD94D","#1F9D55"];
  for (let i=0;i<(S.placed<=1?42:14);i++){
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random()*100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = (2.2 + Math.random()*1.8) + "s";
    c.style.animationDelay = (Math.random()*0.7) + "s";
    c.style.transform = `rotate(${Math.random()*360}deg)`;
    el.appendChild(c);
    setTimeout(() => c.remove(), 5200);
  }
  el.querySelector("#confirmTrack").onclick = () => go("tracking");
  el.querySelector("#confirmHome").onclick = () => go("home");
};

/* ===== tracking ===== */
renderers.tracking = el => {
  const o = S.lastOrder || S.orders.find(x => x.status === "live") || S.orders[0];
  if (!o){ go("home",{replace:true}); return; }
  const s = storeById(o.storeId);
  const eta0 = Math.min(etaMin(s), 45);
  const capImg = "assets/proto-99a63459.png";
  const capName = "كابتن بنانا";
  const steps = [
    ["تم تأكيد الطلب", s.name + " استلم طلبك", I.check],
    ["بيتجهّز دلوقتي", "الطلب بيتحضّر في المتجر", I.flame],
    ["الكابتن استلم الطلب", "كابتن بنانا في الطريق إليك", I.bike],
    ["وصل بالسلامة", "بالهنا والشفا", I.pin]
  ];
  el.innerHTML = `
    <div class="topbar">${backBtn()}<h1>${t("track")}</h1><span class="status live num" dir="ltr">${esc(o.no)}</span></div>
    <div class="track-map">
      <svg class="route" viewBox="0 0 400 262" preserveAspectRatio="none" aria-hidden="true">
        <path class="route-casing" d="M58 198 C 118 130, 168 216, 228 158 S 306 98, 330 94"/>
        <path class="route-road" d="M58 198 C 118 130, 168 216, 228 158 S 306 98, 330 94"/>
        <path class="route-path" id="routePath" d="M58 198 C 118 130, 168 216, 228 158 S 306 98, 330 94"/>
        <path class="route-done" id="routeDone" d="M58 198 C 118 130, 168 216, 228 158 S 306 98, 330 94"/>
      </svg>
      <div class="pin pin-store" style="left:14.5%;top:75.5%"><span class="dot" style="background:var(--brown)">${I.store}</span><small>${esc(s.name)}</small></div>
      <div class="pin pin-home" style="left:82.5%;top:36%"><span class="dot" style="background:var(--orange)">${I.home}</span><small>${esc(o.addr || "بيتك")}</small></div>
      <div class="courier-dot" id="courierDot"><img src="assets/proto-99a63459.png" alt="كابتن بنانا"></div>
    </div>
    <div class="eta-card">
      <div class="eta-num"><span class="num" id="etaNum">--</span><small>دقيقة</small></div>
      <div class="info"><h3 id="etaTitle">طلبك في الطريق</h3>
      <p id="etaSub">من ${esc(s.name)} (${esc(s.area)}) إلى ${esc(o.addr || "عنوانك")}.</p>
      <p id="etaNote" style="margin-top:6px;font-weight:800;color:var(--orange)">الوقت بيظهر لما الكابتن يتحرك بموقعه الحقيقي</p></div>
    </div>
    <div class="steps" id="trackSteps">
      ${steps.map(([h,p,ic],i) => `<div class="step" data-step="${i}"><span class="ic">${ic}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}
    </div>
    <div class="captain">
      <span class="cap-road-wrap"><img class="cap-road-img" src="${capImg}" alt=""><span class="road-band" aria-hidden="true"></span></span>
      <div class="info"><h3 id="capName">${capName}</h3>
        <div class="meta"><span id="capMeta">اسم الكابتن ورقمه هيظهروا لما يقبل الطلب</span></div></div>
      <div class="acts">
        <button class="icon-btn" id="capCall" aria-label="اتصال">${I.phone}</button>
        <button class="icon-btn" id="capChat" aria-label="محادثة">${I.chat}</button>
      </div>
    </div>
    <div id="cancelWrap" style="margin:14px 20px 0;display:none">
      <button class="btn-ghost" id="cancelOrder" style="width:100%;color:#B3261E;border-color:#E8B4B0">إلغاء الطلب</button>
    </div>
    <div class="track-acts">
      <button class="share" id="shareTrack">${I.globe} شارك التتبع</button>
      <button class="support" id="supportBtn">${I.chat} الدعم والكابتن</button>
    </div>
    <div class="rate-box" id="rateBox">
      <span class="delivered-road-wrap"><img class="delivered-vespa" src="assets/proto-99a63459.png" alt=""><span class="road-band" aria-hidden="true"></span></span>
      <h3>قيّم طلبك من ${esc(s.name)}</h3>
      <div class="stars" id="stars">${[1,2,3,4,5].map(n=>`<button data-star="${n}" aria-label="${n} نجوم">${I.star}</button>`).join("")}</div>
      <p style="color:var(--muted);font-size:13px;margin:6px 0 0" id="rateMsg">رأيك بيفرق معانا ومع المتجر</p>
      <button class="btn-ghost" style="margin-top:14px" onclick="go('review',{storeId:'${safeId(s.id)}'})">اكتب تقييم مفصّل</button>
    </div>
    <div style="height:26px"></div>`;
  bindBack(el);
  el.querySelector("#capCall").onclick = () => {
    if (o._capPhone) location.href = "tel:" + String(o._capPhone).replace(/[^\d+]/g, "");
    else toast("رقم الكابتن هيظهر هنا لما يقبل الطلب");
  };
  el.querySelector("#capChat").onclick = () => chatSheet();
  el.querySelector("#supportBtn").onclick = () => chatSheet();
  el.querySelector("#shareTrack").onclick = () => shareTracking(o, s);
  const path = el.querySelector("#routePath"), done = el.querySelector("#routeDone");
  const dot = el.querySelector("#courierDot"), etaNum = el.querySelector("#etaNum");
  const stepEls = [...el.querySelectorAll("[data-step]")];
  const len = path.getTotalLength();
  done.style.strokeDasharray = len;
  clearInterval(S.trackTimer);
  /* The dot follows the order's real stage (and the captain snapshot feeds the
     ETA below) -- it used to run a 26-second timer from screen-open, so a
     PENDING order looked like it was already preparing. */
  let shownP = 0;
  function frame(now){
    if (S.current !== "tracking") return;
    const rs = String(o.realStatus || "").toUpperCase();
    const target = rs === "DELIVERED" ? 1
      : ["OUT_FOR_DELIVERY","ON_THE_WAY"].includes(rs) ? 0.82
      : rs === "READY" ? 0.62
      : ["PREPARING","ACCEPTED"].includes(rs) ? 0.45
      : ["CANCELLED","REJECTED"].includes(rs) ? 0.1 : 0.18;
    shownP = rs === "DELIVERED" ? 1 : shownP + (target - shownP) * 0.07;
    if (Math.abs(target - shownP) < 0.002) shownP = target;
    const p = shownP;
    const pt = path.getPointAtLength(len * p);
    /* clamp so the captain's helmet and wheels never leave the map */
    dot.style.left = Math.min(87, Math.max(13, pt.x / 400 * 100)) + "%";
    dot.style.top = Math.min(82, Math.max(37, pt.y / 262 * 100)) + "%";
    done.style.strokeDashoffset = len * (1 - p);
    etaNum.textContent = rs === "DELIVERED" ? 0
      : (typeof o._etaMinutes === "number" && o._etaMinutes > 0) ? o._etaMinutes : "--";
    const stage = rs === "DELIVERED" ? 3
      : ["OUT_FOR_DELIVERY","ON_THE_WAY"].includes(rs) ? 2
      : ["READY","PREPARING","ACCEPTED"].includes(rs) ? 1 : 0;
    stepEls.forEach((st,i) => {
      st.classList.toggle("done", i <= stage);
      st.classList.toggle("now", i === stage && rs !== "DELIVERED");
    });
    if (rs === "DELIVERED"){
      el.querySelector("#etaTitle").textContent = "وصل طلبك بالسلامة";
      el.querySelector("#etaSub").textContent = "بالهنا والشفا — قيّم تجربتك تحت.";
      el.querySelector("#rateBox").classList.add("show");
      if (o.status !== "done"){ o.status = "done"; persistOrders(); }
      return;
    }
    if (rs === "CANCELLED" || rs === "REJECTED"){
      el.querySelector("#etaTitle").textContent = "الطلب اتلغى";
      el.querySelector("#etaSub").textContent = "الطلب ده اتلغى ومش هيوصل. تقدر تطلب من جديد من صفحة المتجر.";
      if (o.status !== "cancelled"){ o.status = "cancelled"; persistOrders(); }
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  el.querySelectorAll("[data-star]").forEach(b => b.onclick = async () => {
    const n = +b.dataset.star;
    el.querySelectorAll("[data-star]").forEach(x => x.classList.toggle("on", +x.dataset.star <= n));
    const res = await submitRating(o.storeId, n, "");
    if (res === "ok"){
      el.querySelector("#rateMsg").textContent = n >= 4 ? "شكرًا! تقييمك وصل للمتجر والكابتن" : "شكرًا لصراحتك، هنحسّن الخدمة";
      toast("تم تسجيل تقييمك " + n + " من 5");
    } else if (res === "already"){
      el.querySelector("#rateMsg").textContent = "قيّمت الطلب ده قبل كده، شكرًا ليك";
    } else if (res === "no-order"){
      el.querySelector("#rateMsg").textContent = "التقييم بيتم من حسابك بعد ما الطلب يوصلك";
      toast("سجّل دخولك عشان تقييمك يوصل للمتجر");
    } else {
      el.querySelector("#rateMsg").textContent = "معرفناش نبعت التقييم، جرّب تاني";
    }
  });
};

/* ===== orders ===== */
renderers.orders = el => {
  el.innerHTML = `
    <div class="topbar">${backBtn()}<h1>${t("orders")}</h1>
      ${S.orders.length ? `<button class="link-btn" id="clearOrders">مسح الكل</button>` : ""}</div>
    ${S.orders.length ? S.orders.map((o,oi) => { const s = storeById(o.storeId) || {id:o.storeId,name:o.storeName||"متجر بنانا",category:"مطعم",logo:"",logoTier:2,products:[]}; return `
      <div class="order-card rise" style="animation-delay:${oi*0.07}s">
        <div class="order-head">${storeLogo(s)}<h3>${esc(o.groupOrders ? (o.storeName || s.name) : s.name)}</h3>
          <span class="status ${o.status==="live"?"live":"done"}">${o.status==="live" ? "في الطريق" : o.status==="cancelled" ? "اتلغى" : "تم التوصيل"}</span></div>
        <p class="order-items">${o.items.map(({i,q,name,price}) => esc(((s.products[i]||{}).name||name||"صنف")) + (q>1 ? " ×" + q : "")).join(" · ")}</p>
        <div class="order-foot">
          <span class="when"><span dir="ltr" class="num">${esc(o.no)}</span> · ${esc(o.when)}</span>
          <span class="tot num">${money(o.total)} ${t("egp")}</span>
          <button class="track-btn" onclick="openInvoice(${oi})">الفاتورة</button>
          ${o.status==="live"
            ? `<button class="track-btn" data-trackorder="${oi}">${t("track")}</button>`
            : `${o.status==="done" ? `<button class="track-btn" onclick="go('review',{storeId:'${safeId(o.storeId)}'})">قيّم</button>` : ""}
               <button class="reorder-btn" data-reorder="${oi}">${t("reorder")}</button>`}
        </div>
      </div>`; }).join("")
    : `<div class="empty"><img class="char-float" src="assets/proto-2f1667d0.png" alt="">
        <h3>لسه معندكش طلبات</h3><p>أول طلب ليك من متاجر الأقصر هيظهر هنا، وتقدر تعيده بضغطة واحدة.</p>
        <button class="btn-main" id="ordersGo" style="max-width:270px;margin:0 auto">اطلب دلوقتي</button></div>`}
    <div style="height:26px"></div>`;
  bindBack(el);
  const goBtn = el.querySelector("#ordersGo");
  if (goBtn) goBtn.onclick = () => go("home");
  const clear = el.querySelector("#clearOrders");
  if (clear) clear.onclick = () => { S.orders = []; S.lastOrder = null; persistOrders(); toast("اتمسحت الطلبات من جهازك — طلبات حسابك على السيرفر زي ما هي"); go("orders",{replace:true}); };
  el.querySelectorAll("[data-reorder]").forEach(b => b.onclick = async () => {
    const o = S.orders[+b.dataset.reorder];
    if (!o.items || !o.items.length){ toast("أصناف الطلب ده مش متاحة لإعادة الطلب"); return; }
    const storeIds = [...new Set(o.items.map(it => it.storeId || o.storeId).filter(Boolean))].slice(0, 2);
    if (cartCount() > 0 && cartSlots().some(sl => !storeIds.includes(sl.storeId))){
      toast("سلتك فيها طلب من متجر تاني — فضّيها الأول");
      go("cart"); return;
    }
    for (const sid of storeIds){
      const rs = storeById(sid);
      if (rs && !rs.is_open){ toast(rs.name + " مقفول دلوقتي، جرّب لما يفتح"); return; }
    }
    /* server-synced orders carry item id/name, not menu indices: load the
       menu and match before filling the cart (both slots for a dual order) */
    let added = 0, missing = 0;
    for (const sid of storeIds){
      const rs = storeById(sid);
      if (!rs) continue;
      if (!rs._menuLoaded) await bnLoadMenu(rs);
      let slot = cartSlotOf(sid);
      if (!slot){
        slot = !S.cart.storeId || !Object.keys(S.cart.items).length ? S.cart
          : (!S.cart2.storeId || !Object.keys(S.cart2.items).length ? S.cart2 : null);
        if (!slot) continue;
        slot.storeId = sid; slot.items = {};
      }
      o.items.filter(it => (it.storeId || o.storeId) === sid).forEach(it => {
        /* id first: the menu index drifts as menus change, and index-first
           silently reordered a different product */
        let idx = it.id != null ? rs.products.findIndex(p => String(p.id) === String(it.id)) : -1;
        if (idx < 0 && it.name) idx = rs.products.findIndex(p => p.name === it.name);
        if (idx < 0 && it.i != null && rs.products[it.i] && (!it.name || rs.products[it.i].name === it.name)) idx = it.i;
        if (idx < 0){ missing++; return; }
        slot.items[idx] = Math.min(20, (slot.items[idx] || 0) + (it.q || 1));
        added++;
      });
      if (!Object.keys(slot.items).length){ slot.storeId = null; slot.items = {}; }
    }
    if (!added){ toast("أصناف الطلب ده مش متاحة لإعادة الطلب"); return; }
    persistCart(); refreshBadge(true); updateSticky();
    toast((storeIds.length > 1 ? "رجّعنا طلبك المزدوج للسلة من المكانين"
      : "رجّعنا طلبك للسلة من " + (storeById(o.storeId) || {}).name)
      + (missing ? " — " + missing + " صنف ما بقاش متاح واتشال" : ""));
    go("cart");
  });
  el.querySelectorAll("[data-trackorder]").forEach(b => b.onclick = () => {
    S.lastOrder = S.orders[+b.dataset.trackorder];
    go("tracking");
  });
};
