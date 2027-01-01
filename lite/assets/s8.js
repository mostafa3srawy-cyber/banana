
/* ===== added platform flows: rx, assistant, wallet, map, reviews, invite, support, invoice ===== */
I.rx='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M12 10v6M9 13h6"/></svg>';
I.micBig=I.mic;
I.share='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.6 10.6 6.8-3.2M8.6 13.4l6.8 3.2"/></svg>';
I.receipt='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21z"/><path d="M9 8h6M9 12h6"/></svg>';
S.rx=null; S.myReviews=[];
S.tickets=[];
const PHARM=()=>STORES.find(s=>s.category==="صيدلية"&&s.is_open)||STORES.find(s=>s.category==="صيدلية");
function quickActionsHtml(){
  return `<div class="quick-row2">
    <button class="quick-act" onclick="go('rx')"><span class="ic">${I.rx}</span>روشتة طبية</button>
    <button class="quick-act" onclick="go('assistant')"><span class="ic">${I.mic}</span>طلب صوتي</button>
    <button class="quick-act" onclick="go('wallet')"><span class="ic">${I.wallet}</span>شحن المحفظة</button>
    <button class="quick-act" onclick="go('invite')"><span class="ic">${I.gift}</span>ادعُ صديقك</button>
  </div>`;
}

/* --- prescription --- */
renderers.rx=el=>{
  const ph=PHARM(); let img=S.rx&&S.rx.img||"";
  if(!ph){ el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('روشتة طبية','Medical prescription')}</h1></div>
    <div class="empty"><h3>لسه بنحمّل الصيدليات</h3><p>استنى ثواني وارجع للشاشة دي، أو اختار صيدلية من الرئيسية.</p>
    <button class="btn-main" style="max-width:270px;margin:0 auto" onclick="go('home')">رجوع للرئيسية</button></div>`;
    bindBack(el); return; }
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('روشتة طبية','Medical prescription')}</h1></div>
    <div class="char-strip rise"><img class="char-float" src="assets/proto-56fce613.png" alt="">
      <div><span class="latin">Your pharmacist</span><h3>الصيدلانية جاهزة تراجع روشتتك</h3>
      <p>صوّر الروشتة وابعتها، والصيدلية هتسعّرها لك صنف صنف قبل ما تدفع أي حاجة.</p></div></div>
    <div class="rx-upload" id="rxUp">
      ${img?`<img src="${esc(img)}" alt="صورة الروشتة">`:`<span class="ic">${I.rx}</span><h3>ارفع صورة الروشتة</h3><p>صورة واضحة للروشتة كلها، وهنراجعها ونبعت لك التسعيرة. الصورة بتوصل للصيدلية بس.</p>`}
      <div class="rx-acts" style="margin-top:14px">
        <button class="main" id="rxPick">${img?"غيّر الصورة":"اختار صورة"}</button>
      </div>
      <input type="file" id="rxFile" accept="image/*" hidden>
    </div>
    <div class="pad"><div class="sec-head"><h2>الصيدلية</h2></div></div>
    <button class="pay-card sel" style="cursor:default">${storeLogo(ph)}<span class="info"><h4>${esc(ph.name)}</h4><p>${esc(ph.address)} — ${esc(ph.area)} · توصيل <span dir="ltr">${esc(ph.eta)}</span></p></span><span class="radio-dot"></span></button>
    <div class="pad"><div class="field"><label>ملاحظات للصيدلي (اختياري)</label>
      <textarea id="rxNotes" placeholder="مثال: بديل أرخص لو متاح، أو حساسية من دوا معين…"></textarea></div></div>
    <div class="cta-wrap"><button class="btn-main" id="rxSend" ${img?"":"disabled"}>ابعت الروشتة للتسعير</button></div>
    ${S.rx&&S.rx.status!=="new"?`<div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" onclick="go('rxStatus')">تابع حالة روشتتك</button></div>`:""}
    <div style="height:20px"></div>`;
  bindBack(el);
  const file=el.querySelector("#rxFile");
  el.querySelector("#rxPick").onclick=()=>file.click();
  file.onchange=()=>{ if(file.files[0]){ img=URL.createObjectURL(file.files[0]); S.rx={img,status:"new"}; go("rx",{replace:true}); } };
  el.querySelector("#rxSend").onclick=()=>{
    S.rx={img,status:"pricing",notes:el.querySelector("#rxNotes").value.trim(),no:""};
    toast("بنبعت الروشتة للصيدلية…");
    go("rxStatus");
  };
};
renderers.rxStatus=el=>{
  if(!S.rx||S.rx.status==="new"){ go("rx",{replace:true}); return; }
  const ph=PHARM(), rx=S.rx;
  const phName=rx.pharmacyName||ph.name;
  const stage=rx.status==="pricing"?0:rx.status==="quoted"?1:rx.status==="accepted"?2:-1;
  const steps=[["بانتظار التسعير","الصيدلي بيراجع الروشتة وبيجهّز الأسعار",I.clock],
    ["تم التسعير","راجع الأصناف والأسعار ووافق عشان نكمّل",I.receipt],
    ["وافقت على التسعيرة","الصيدلية هتجهّز الدوا، والدفع كاش عند الاستلام",I.wallet],
    ["التوصيل",rx.orderId?("طلب التوصيل اتعمل برقم "+rx.orderId+" — الكابتن هيوصّله لعنوانك"):"اكتب عنوان التوصيل مع الموافقة عشان يتعمل طلب توصيل حقيقي",I.bike]];
  let quote="";
  if(rx.status==="quoted"&&rx.quotedTotal!=null&&!rx.items){
    quote=`<div class="quote-card rise"><h3>تسعيرة ${esc(phName)}</h3>
      <div class="totals" style="margin:12px 0 0;box-shadow:none;padding:6px 0 0">
        ${(rx.quoteItems||[]).map(q=>`<div class="row"><span>${esc(q.name)}${(q.qty||1)>1?` ×${q.qty}`:""}</span><b class="num">${money(q.price*(q.qty||1))} ${t("egp")}</b></div>`).join("")}
        <div class="row grand"><span>${t("total")}</span><b class="num">${money(rx.quotedTotal)} ${t("egp")}</b></div>
      </div>
      <p style="color:var(--muted);line-height:1.8;margin:10px 2px 0">دي التسعيرة اللي بعتتها الصيدلية لروشتتك. اكتب عنوان التوصيل ووافق، وهيتعمل طلب توصيل حقيقي بالدوا ده والدفع كاش عند الاستلام (رسوم التوصيل بتتضاف حسب الصيدلية).</p></div>
      <div class="pad"><div class="field"><label>عنوان التوصيل</label>
        <textarea id="rxAddr" placeholder="الحي والشارع ورقم العمارة وعلامة مميزة…">${esc(((S.addresses.find(a=>String(a.id)===String(S.selAddr))||S.addresses[0]||{}).detail)||"")}</textarea></div></div>
      <div class="cta-wrap"><button class="btn-main" id="rxAccept">أوافق واطلب التوصيل · <span class="num">${money(rx.quotedTotal)} ${t("egp")}</span></button></div>
      <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" id="rxReject">رفض التسعيرة</button></div>`;
  }
  if(rx.items){
    const sub=rx.items.reduce((a,{i,q})=>a+ph.products[i].price*q,0);
    const del=sub>=FREE_OVER?0:feeOf(ph);
    quote=`<div class="quote-card rise"><h3>تسعيرة ${esc(ph.name)}</h3>
      ${rx.items.map(({i,q})=>{const p=ph.products[i];return `<div class="quote-line">
        <span class="item-thumb" style="width:48px;height:48px;border-radius:15px"><img src="${esc(prodImg(p,ph))}" alt=""></span>
        <span class="info"><h4>${esc(p.name)}</h4><p>الكمية <span class="num">${q}</span> · <span class="num">${money(p.price)}</span> ${t("egp")}</p></span>
        <b class="num">${money(p.price*q)} ${t("egp")}</b></div>`;}).join("")}
      <div class="totals" style="margin:12px 0 0;box-shadow:none;padding:6px 0 0">
        <div class="row"><span>${t("subtotal")}</span><b class="num">${money(sub)} ${t("egp")}</b></div>
        <div class="row"><span>${t("delivery")}</span><b class="num">${del===0?t("free"):money(del)+" "+t("egp")}</b></div>
        <div class="row grand"><span>${t("total")}</span><b class="num">${money(sub+del)} ${t("egp")}</b></div>
      </div></div>
      ${rx.status==="quoted"?`<div class="pad"><div class="sec-head"><h2>طريقة الدفع</h2></div></div>
      ${PAYS.map(([id,name,desc,ic])=>`<button class="pay-card ${S.pay===id?"sel":""}" data-rxpay="${id}">
        <span class="ic">${ic}</span><span class="info"><h4>${name}</h4><p>${id==="wallet"?"رصيدك: "+money(S.wallet)+" جنيه":desc}</p></span><span class="radio-dot"></span></button>`).join("")}
      <div class="cta-wrap"><button class="btn-main" id="rxAccept">أوافق على التسعيرة وادفع · <span class="num">${money(sub+del)} ${t("egp")}</span></button></div>
      <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" id="rxReject">رفض التسعيرة</button></div>`:""}`;
  }
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('حالة الروشتة','Prescription status')}</h1><span class="status live num" dir="ltr">${esc(rx.no||"")}</span></div>
    ${rx.img?`<div class="rx-upload" style="padding:12px"><img src="${esc(rx.img)}" alt="صورة الروشتة" style="max-height:150px"></div>`:""}
    ${rx.status==="rejected"?`<div class="closed-banner">رفضت التسعيرة — تقدر تبعت روشتة جديدة أو تعدّل ملاحظاتك في أي وقت.</div>
      <div class="cta-wrap"><button class="btn-main" onclick="go('rx')">روشتة جديدة</button></div>`
    :`<div class="steps">${steps.map(([h,p,ic],i)=>`<div class="step ${i<=stage?"done":""} ${i===stage?"now":""}">
      <span class="ic">${ic}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>${quote}`}
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelectorAll("[data-rxpay]").forEach(b=>b.onclick=()=>{S.pay=b.dataset.rxpay;go("rxStatus",{replace:true});});
  let responding=false;
  const respond=async accept=>{
    if(responding) return;
    if(!rx.no){ toast("لسه بنسجّل الروشتة — استنى لحظة وجرّب تاني"); return; }
    const addrEl=el.querySelector("#rxAddr");
    const addr=addrEl?addrEl.value.trim():"";
    if(accept&&addrEl&&addr.length<5){ toast("اكتب عنوان توصيل واضح عشان الكابتن يوصلك"); return; }
    const selAddr=S.addresses.find(a=>String(a.id)===String(S.selAddr))||S.addresses[0]||{};
    responding=true;
    el.querySelectorAll("#rxAccept,#rxReject").forEach(b=>b.disabled=true);
    try{
      const {r,d}=await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/prescriptions/"+encodeURIComponent(rx.no)+"/respond",
        {method:"POST",headers:Object.assign({},bnHeaders(),{"X-RX-Token":rx.token||""}),
         body:JSON.stringify(accept?{accept,address:addr,zone:selAddr.area||"",lat:selAddr.lat,lng:selAddr.lng,expectedTotal:rx.quotedTotal}:{accept})});
      if(r.ok){ rx.status=accept?"accepted":"rejected";
        if(accept&&d&&d.orderId){ rx.orderId=d.orderId; rx.orderTotal=d.orderTotal; }
        toast(accept?(d&&d.orderId?("اتعمل طلب التوصيل "+d.orderId+" — الصيدلية بتجهّز الدوا"):"وافقت على التسعيرة — الصيدلية هتجهّز الدوا وتتواصل معاك"):"اترفضت التسعيرة");
        go("rxStatus",{replace:true}); }
      else { responding=false; el.querySelectorAll("#rxAccept,#rxReject").forEach(b=>b.disabled=false);
        toast((d&&d.error)||"مش قادرين نسجّل ردك — جرّب تاني"); }
    }catch(e){ responding=false; el.querySelectorAll("#rxAccept,#rxReject").forEach(b=>b.disabled=false);
      toast("مفيش اتصال — جرّب تاني"); }
  };
  const acc=el.querySelector("#rxAccept");
  if(acc)acc.onclick=()=>respond(true);
  const rej=el.querySelector("#rxReject");
  if(rej)rej.onclick=()=>respond(false);
};

/* --- voice assistant --- */
renderers.assistant=el=>{
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('المساعد الصوتي','Voice assistant')}</h1></div>
    <div class="orb-wrap"><button class="orb" id="orb" aria-label="اتكلم مع المساعد">${I.mic}</button>
      <h2 id="orbTitle">أهلًا، أنا مساعد بنانا</h2>
      <p id="orbSub">دوس على الميك وقول طلبك، أو اختار أمر جاهز تحت. التوصيل الذكي بالصوت والشات.</p></div>
    <div class="cmd-chips">
      ${["اطلب كشري من مطعم الحسين","فين طلبي؟","عروض النهارده","ابعت روشتة طبية","اشحن محفظتي"].map(c=>`<button class="cmd-chip" data-cmd="${c}">${c}</button>`).join("")}
    </div>
    <div class="assist-log" id="assistLog"></div>
    <div class="pad"><div class="chat-input" style="margin-top:18px">
      <input id="assistIn" placeholder="أو اكتب أمرك هنا…"><button id="assistSend">ابعت</button></div></div>
    <div style="height:20px"></div>`;
  bindBack(el);
  const log=el.querySelector("#assistLog"), orb=el.querySelector("#orb");
  function reply(cmd){
    log.insertAdjacentHTML("beforeend",`<div class="chat-msg me" style="align-self:flex-end">${esc(cmd)}</div>`);
    const c=cmd;
    setTimeout(()=>{
      let card="";
      if(/كشري|اطلب|اكل|أكل|koshary|order|food|eat/i.test(c)){
        const st=STORES[0];
        card=`<div class="action-card"><span class="ic">${I.cart}</span><span class="info">
          <h4>كشري باللحمة من ${esc(st.name)}</h4><p><span class="num">${money(st.products[0].price)}</span> ${t("egp")} · توصيل <span dir="ltr">${esc(st.eta)}</span></p></span>
          <button id="actAdd">ضيف للسلة</button></div>`;
      }else if(/فين|طلب|تتبع|where|track/i.test(c)){
        const o=S.lastOrder||S.orders.find(x=>x.status==="live");
        card=o?`<div class="action-card"><span class="ic">${I.bike}</span><span class="info">
          <h4>طلبك <span dir="ltr">${esc(o.no)}</span> في الطريق</h4><p>من ${esc((storeById(o.storeId)||{}).name)} — تابع الكابتن لحظة بلحظة.</p></span>
          <button onclick="go('tracking')">تتبع</button></div>`
        :`<div class="action-card"><span class="ic">${I.box}</span><span class="info">
          <h4>مفيش طلب شغال دلوقتي</h4><p>آخر طلباتك موجودة في صفحة طلباتي.</p></span>
          <button onclick="go('orders')">طلباتي</button></div>`;
      }else if(/عروض|عرض|خصم|كوبون|offer|discount|coupon|deal/i.test(c)){
        card=`<div class="action-card"><span class="ic">${I.tag}</span><span class="info">
          <h4>عروض النهارده</h4><p>${advSummary() || "مفيش عروض شغالة دلوقتي."}</p></span>
          <button onclick="go('offers')">شوف العروض</button></div>`;
      }else if(/روشتة|دوا|صيدلية|prescription|pharmacy|medicine/i.test(c)){
        card=`<div class="action-card"><span class="ic">${I.rx}</span><span class="info">
          <h4>روشتة طبية</h4><p>ارفع صورة الروشتة وهنسعّرها لك من صيدلية شريكة.</p></span>
          <button onclick="go('rx')">ابعت روشتة</button></div>`;
      }else if(/محفظ|شحن|wallet|top ?up|charge/i.test(c)){
        card=`<div class="action-card"><span class="ic">${I.wallet}</span><span class="info">
          <h4>محفظة بنانا</h4><p>رصيدك الحالي <span class="num">${money(S.wallet)}</span> جنيه.</p></span>
          <button onclick="go('wallet')">اشحن</button></div>`;
      }else{
        card=`<div class="chat-msg cap">تمام، سمعتك: «${esc(c)}». جرّب تقول: اطلب كشري، فين طلبي، أو عروض النهارده.</div>`;
      }
      log.insertAdjacentHTML("beforeend",card);
      const add=log.querySelector("#actAdd");
      if(add)add.onclick=()=>{ if(addToCart(STORES[0].id,0,1,add)){toast("اتضاف الكشري للسلة");setTimeout(()=>go("cart"),500);} };
      el.scrollTo({top:el.scrollHeight,behavior:"smooth"});
    },750);
  }
  el.querySelectorAll("[data-cmd]").forEach(b=>b.onclick=()=>reply(b.dataset.cmd));
  const inp=el.querySelector("#assistIn");
  el.querySelector("#assistSend").onclick=()=>{if(inp.value.trim()){reply(inp.value.trim());inp.value="";}};
  inp.onkeydown=e=>{if(e.key==="Enter")el.querySelector("#assistSend").click();};
  orb.onclick=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    orb.classList.add("listening");
    el.querySelector("#orbTitle").textContent="بسمعك… اتكلم";
    el.querySelector("#orbSub").textContent="قول مثلًا: اطلب كشري من مطعم الحسين";
    const done=text=>{orb.classList.remove("listening");
      el.querySelector("#orbTitle").textContent="أهلًا، أنا مساعد بنانا";
      el.querySelector("#orbSub").textContent="دوس على الميك وقول طلبك، أو اختار أمر جاهز تحت.";
      if(text)reply(text);};
    if(!SR){ setTimeout(()=>done(S.lang==="ar"?"اطلب كشري من مطعم الحسين":"Order koshary"),1700); return; }
    const rec=new SR(); rec.lang=S.lang==="ar"?"ar-EG":"en-US";
    rec.onresult=e=>done(e.results[0][0].transcript);
    rec.onerror=()=>setTimeout(()=>done(S.lang==="ar"?"اطلب كشري من مطعم الحسين":"Order koshary"),600);
    rec.onend=()=>orb.classList.remove("listening");
    try{rec.start();}catch(e){setTimeout(()=>done(S.lang==="ar"?"اطلب كشري من مطعم الحسين":"Order koshary"),1200);}
  };
};

/* --- wallet top-up --- */
renderers.wallet=el=>{
  let amt=100, method="card", done=false;
  function draw(){
    if(done){
      el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('شحن المحفظة','Wallet top-up')}</h1></div>
        <div class="success-pop">${I.check}</div>
        <div style="text-align:center;padding:22px 26px 0"><h2 style="font-size:22px;font-weight:900;color:var(--head)">اتسجّل الشحن التجريبي</h2>
        <p style="color:var(--muted);line-height:1.85">ضفنا <b class="num" style="color:var(--orange)">${money(amt)} جنيه</b> — رصيدك دلوقتي
        <b class="num" style="color:var(--head)">${money(S.wallet)} جنيه</b> ده رصيد تجريبي على جهازك لحد ما المحفظة تتربط بالسيرفر.</p></div>
        <div class="cta-wrap"><button class="btn-main" onclick="go('profile')">رجوع لحسابي</button></div>
        <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" onclick="go('home')">اطلب دلوقتي</button></div>`;
      bindBack(el); return;
    }
    el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('شحن المحفظة','Wallet top-up')}</h1></div>
      <div class="balance-hero"><span>رصيد محفظة بنانا</span><b class="num">${money(S.wallet)} جنيه</b>
        <span>تجريبي غير مفعّل: الشحن والدفع من المحفظة لسه مش مربوطين بالسيرفر، والرصيد ده مش هيتخصم من أي طلب</span></div>
      <div class="pad"><div class="sec-head"><h2>مبلغ الشحن</h2></div></div>
      <div class="amt-row">${[50,100,200,500].map(a=>`<button class="amt-btn num ${amt===a?"sel":""}" data-amt="${a}">${a}</button>`).join("")}</div>
      <div class="pad"><div class="field"><label>أو مبلغ تاني (جنيه)</label>
        <input id="amtCustom" inputmode="numeric" placeholder="مثال: 150" value="${[50,100,200,500].includes(amt)?"":amt}"></div></div>
      <div class="pad"><div class="sec-head"><h2>طريقة الدفع</h2></div></div>
      ${[["card","كارت بنكي","فيزا / ماستركارد",I.card],["instapay","إنستاباي","تحويل فوري من حسابك البنكي",I.bike]].map(([id,name,desc,ic])=>
        `<button class="pay-card ${method===id?"sel":""}" data-method="${id}"><span class="ic">${ic}</span>
        <span class="info"><h4>${name}</h4><p>${desc}</p></span><span class="radio-dot"></span></button>`).join("")}
      <div class="cta-wrap"><button class="btn-main" id="topupBtn">اشحن <span class="num">${money(amt)}</span> جنيه</button></div>
      <div style="height:20px"></div>`;
    bindBack(el);
    el.querySelectorAll("[data-amt]").forEach(b=>b.onclick=()=>{amt=+b.dataset.amt;draw();});
    el.querySelectorAll("[data-method]").forEach(b=>b.onclick=()=>{method=b.dataset.method;draw();});
    const custom=el.querySelector("#amtCustom");
    custom.oninput=()=>{const v=parseInt(custom.value.replace(/\D/g,""))||0; if(v>0){amt=v;
      el.querySelectorAll("[data-amt]").forEach(b=>b.classList.toggle("sel",+b.dataset.amt===amt));
      el.querySelector("#topupBtn").innerHTML=`اشحن <span class="num">${money(amt)}</span> جنيه`;}};
    el.querySelector("#topupBtn").onclick=()=>{
      toast("المحفظة تجريبية ولسه غير مفعّلة — الشحن والدفع منها هيشتغلوا لما تتربط بالسيرفر");
    };
  }
  draw();
};

/* --- map address picker (sheet): real OpenStreetMap tiles, light 3D tilt,
   fixed centre pin, map drags underneath. Same tile technique as the
   tracking map, no library, tiles load only when the sheet opens.
   Coordinates saved are the pin's real lat/lng -- never invented. --- */
function bnAreaOf(lat, lng){
  /* honest approximate service bounds: Luxor east bank + West Bank/Qurna */
  var inside = lat >= 25.52 && lat <= 25.85 && lng >= 32.45 && lng <= 32.80;
  if (!inside) return {inside:false, zone:"", label:"خارج نطاق التوصيل"};
  /* Nile centre line near Luxor, drifting east as it runs north */
  var river = 32.628 + (lat - 25.687) * 0.06;
  if (lng < river){
    var qurna = lat >= 25.655 && lat <= 25.73 && lng >= 32.565;
    return {inside:true, zone:qurna ? "البر الغربي (القرنة)" : "البر الغربي",
            label:qurna ? "البر الغربي (القرنة)" : "البر الغربي"};
  }
  return {inside:true, zone:"الأقصر", label:lat >= 25.705 ? "الكرنك" : "مدينة الأقصر"};
}
window.__bnAreaOf = bnAreaOf;
function mapPickerSheet(onConfirm){
  var sh = openSheet(`<h2>حدّد عنوانك على الخريطة</h2>
    <p class="sub">اسحب الخريطة لحد ما الدبوس يقف على بيتك بالضبط، وهنعرف منطقتك تلقائيًا.</p>
    <div class="map-box amap" id="mapBox" style="margin-top:16px" role="application" aria-label="خريطة حقيقية لتحديد العنوان">
      <div class="amap-plane" id="amapPlane"><div class="amap-tiles" id="amapTiles"></div></div>
      <div class="amap-pinwrap"><span class="shadow"></span><span class="pulse"></span>
        <div class="amap-pin">${I.pin}</div></div>
      <span class="map-area-label" id="mapArea">المنطقة: مدينة الأقصر</span>
      <span class="amap-attr">© OpenStreetMap</span>
      <button class="amap-gps" id="amapGps" type="button">${I.pin}موقعي الحالي</button>
      <div class="amap-ctl">
        <button id="amapIn" type="button" aria-label="تكبير">+</button>
        <button id="amapOut" type="button" aria-label="تصغير">−</button>
      </div>
    </div>
    <p class="amap-note" id="mapNote"></p>
    <div class="acts"><button class="btn-main" id="mapConfirm">تأكيد الموقع</button></div>`);
  var box = sh.querySelector("#mapBox"), plane = sh.querySelector("#amapPlane"),
      tilesEl = sh.querySelector("#amapTiles"), label = sh.querySelector("#mapArea"),
      note = sh.querySelector("#mapNote"), confirmBtn = sh.querySelector("#mapConfirm");
  var PW = 780, PH = 580, TILT = 16, COS = Math.cos(TILT * Math.PI / 180);
  plane.style.width = PW + "px"; plane.style.height = PH + "px";
  plane.style.marginLeft = (-PW / 2) + "px"; plane.style.marginTop = (-PH / 2) + "px";
  plane.style.transform = "rotateX(" + TILT + "deg) scale(1.14)";
  var sel = (S.addresses || []).find(function(a){ return String(a.id) === String(S.selAddr); });
  var hasSaved = sel && isFinite(sel.lat) && isFinite(sel.lng) && bnAreaOf(+sel.lat, +sel.lng).inside;
  var center = hasSaved ? {lat:+sel.lat, lng:+sel.lng} : {lat:25.6872, lng:32.6396};
  var z = hasSaved ? 16 : 15;
  function merc(lat, lng, zz){ var sc = 256 * Math.pow(2, zz);
    var sin = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
    return {x:(lng + 180) / 360 * sc,
            y:(0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * sc}; }
  function unmerc(x, y, zz){ var sc = 256 * Math.pow(2, zz);
    return {lng:x / sc * 360 - 180,
            lat:Math.atan(Math.sinh(Math.PI * (1 - 2 * y / sc))) * 180 / Math.PI}; }
  function render(){
    var c = merc(center.lat, center.lng, z), n = Math.pow(2, z);
    var x0 = Math.floor((c.x - PW / 2) / 256), x1 = Math.floor((c.x + PW / 2) / 256);
    var y0 = Math.floor((c.y - PH / 2) / 256), y1 = Math.floor((c.y + PH / 2) / 256);
    var html = "";
    for (var tx = x0; tx <= x1; tx++) for (var ty = y0; ty <= y1; ty++){
      if (ty < 0 || ty >= n) continue;
      var wx = ((tx % n) + n) % n;
      html += '<img alt="" draggable="false" referrerpolicy="no-referrer" src="https://tile.openstreetmap.org/'
        + z + "/" + wx + "/" + ty + '.png" style="left:' + (tx * 256 - c.x + PW / 2)
        + 'px;top:' + (ty * 256 - c.y + PH / 2) + 'px" onerror="this.style.display=\'none\'">';
    }
    tilesEl.style.transform = "";
    tilesEl.innerHTML = html;
    syncLabel(center);
  }
  function syncLabel(pt){
    var a = bnAreaOf(pt.lat, pt.lng);
    label.textContent = "المنطقة: " + a.label;
    confirmBtn.disabled = !a.inside;
    confirmBtn.style.opacity = a.inside ? "" : ".45";
    if (!a.inside){
      note.textContent = "الدبوس بره نطاق التوصيل (الأقصر والبر الغربي) — قرّبه لجوه النطاق.";
      note.classList.add("warn");
    } else if (note.classList.contains("warn")){
      note.textContent = ""; note.classList.remove("warn");
    }
    return a;
  }
  note.textContent = hasSaved
    ? "الدبوس على عنوانك المحفوظ — اسحب الخريطة لتعديله."
    : "اسحب الخريطة وحط الدبوس على بيتك، أو دوس «موقعي الحالي».";
  render();
  /* drag: map moves under the fixed pin; pinch zooms */
  var pointers = {}, dragStart = null, pinchD = 0;
  box.addEventListener("pointerdown", function(e){
    if (e.target.closest("button")) return;
    pointers[e.pointerId] = {x:e.clientX, y:e.clientY};
    try { box.setPointerCapture(e.pointerId); } catch(err){}
    var ids = Object.keys(pointers);
    if (ids.length === 1){
      dragStart = {x:e.clientX, y:e.clientY, c:merc(center.lat, center.lng, z)};
      box.classList.add("dragging");
    } else if (ids.length === 2){
      var p = ids.map(function(id){ return pointers[id]; });
      pinchD = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      dragStart = null;
    }
  });
  box.addEventListener("pointermove", function(e){
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = {x:e.clientX, y:e.clientY};
    var ids = Object.keys(pointers);
    if (ids.length === 2 && pinchD > 0){
      var p = ids.map(function(id){ return pointers[id]; });
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (d > pinchD * 1.28 && z < 18){ z++; pinchD = d; render(); }
      else if (d < pinchD * 0.78 && z > 13){ z--; pinchD = d; render(); }
      return;
    }
    if (!dragStart) return;
    var dx = e.clientX - dragStart.x, dy = (e.clientY - dragStart.y) / COS;
    tilesEl.style.transform = "translate(" + dx + "px," + dy + "px)";
    syncLabel(unmerc(dragStart.c.x - dx, dragStart.c.y - dy, z));
  });
  function endPointer(e){
    var wasDrag = dragStart && pointers[e.pointerId];
    delete pointers[e.pointerId];
    if (wasDrag){
      var dx = e.clientX - dragStart.x, dy = (e.clientY - dragStart.y) / COS;
      center = unmerc(dragStart.c.x - dx, dragStart.c.y - dy, z);
      dragStart = null; box.classList.remove("dragging"); render();
    }
    if (!Object.keys(pointers).length) pinchD = 0;
  }
  box.addEventListener("pointerup", endPointer);
  box.addEventListener("pointercancel", endPointer);
  box.addEventListener("wheel", function(e){
    e.preventDefault();
    if (e.deltaY < 0 && z < 18){ z++; render(); }
    else if (e.deltaY > 0 && z > 13){ z--; render(); }
  }, {passive:false});
  sh.querySelector("#amapIn").onclick = function(){ if (z < 18){ z++; render(); } };
  sh.querySelector("#amapOut").onclick = function(){ if (z > 13){ z--; render(); } };
  sh.querySelector("#amapGps").onclick = function(){
    if (!navigator.geolocation){
      note.textContent = "المتصفح مش داعم تحديد الموقع — اسحب الخريطة وحط الدبوس على بيتك بنفسك.";
      note.classList.add("warn"); return;
    }
    note.classList.remove("warn");
    note.textContent = "بنحدّد موقعك الحالي…";
    navigator.geolocation.getCurrentPosition(function(pos){
      center = {lat:pos.coords.latitude, lng:pos.coords.longitude};
      z = 16; render();
      if (bnAreaOf(center.lat, center.lng).inside)
        note.textContent = "ده موقعك الحالي — اسحب الخريطة لو الدبوس محتاج تعديل بسيط.";
    }, function(){
      note.textContent = "مقدرناش نوصل لموقعك الحالي — اسحب الخريطة وحط الدبوس على بيتك بنفسك.";
      note.classList.add("warn");
    }, {enableHighAccuracy:true, timeout:10000, maximumAge:60000});
  };
  confirmBtn.onclick = function(){
    var a = bnAreaOf(center.lat, center.lng);
    if (!a.inside){
      toast("الدبوس بره نطاق توصيل بنانا حاليًا — قرّبه من الأقصر أو البر الغربي");
      return;
    }
    var lat = +center.lat.toFixed(6), lng = +center.lng.toFixed(6);
    window.__bnMapPick = {lat:lat, lng:lng, area:a.zone, label:a.label};
    closeSheet();
    onConfirm(a.zone, lat, lng, a.label);
  };
}

/* --- reviews --- */
function revWhen(iso){
  const t = Date.parse(iso || ""); if (!t) return "";
  const days = Math.floor((Date.now() - t) / 86400000);
  return days <= 0 ? "النهارده" : days === 1 ? "أمس" : days < 30 ? "منذ " + days + " يوم" : "منذ فترة";
}
function reviewsHtml(s){
  return `<div class="pad"><div class="sec-head"><h2>تقييمات العملاء</h2>
      <button class="link-btn" onclick="go('review',{storeId:'${safeId(s.id)}'})">اكتب تقييمك</button></div></div>
    <div id="revBox"><div class="rev-summary"><div class="rev-big"><b class="num">${effRating(s) ? Math.min(5, Math.max(0, Number(s.rating) || 0)).toFixed(1) : "—"}</b>
      <span class="rev-star-row">${starRowHtml(effRating(s))}</span><span>من 5${s.reviews ? " · " + s.reviews + " تقييم" : ""}</span></div>
      <div class="rev-bars"><p style="margin:0;color:var(--muted);font-size:13px;font-weight:700">بنحمّل تقييمات العملاء…</p></div></div></div>`;
}
async function loadStoreReviews(el, s){
  const box = el.querySelector("#revBox"); if (!box) return;
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/stores/" + encodeURIComponent(s.id) + "/reviews");
    if (!r.ok || !d || !box.isConnected) return;
    s.reviews = Number(d.reviewsCount || 0);
    s.rating = s.reviews > 0 ? Number(d.rating || 0) : 0;
    const total = Number(d.ratedOrders || 0);
    const bars = [5,4,3,2,1].map(n => [n, total ? Math.round((d.distribution[n] || 0) / total * 100) : 0]);
    box.innerHTML = `<div class="rev-summary"><div class="rev-big"><b class="num">${effRating(s) ? Math.min(5, Math.max(0, Number(s.rating) || 0)).toFixed(1) : "—"}</b>
        <span class="rev-star-row">${starRowHtml(effRating(s))}</span><span>من 5${s.reviews ? " · " + s.reviews + " تقييم" : ""}</span></div>
        <div class="rev-bars">${total ? bars.map(([n,p])=>`<div class="rev-bar"><span class="num rev-bar-star">${n}${I.star}</span>
          <span class="track"><i style="--w:${p}%"></i></span><span class="num">${p}%</span></div>`).join("")
          : `<p style="margin:0;color:var(--muted);font-size:13px;font-weight:700;line-height:1.8">لسه مفيش تقييمات على المتجر ده.<br>اطلب وقيّم تجربتك وكن أول واحد.</p>`}</div></div>`
      + (d.reviews || []).filter(rv => rv.note).map(rv => `<div class="rev-card"><div class="head">
          <span><h4>${esc(rv.name)}</h4><span class="when">${revWhen(rv.at)}</span></span>
          <span class="rev-stars">${starRow(rv.stars)}</span></div><p>${esc(rv.note)}</p></div>`).join("");
  } catch(e){ /* keep the honest shell; never invent reviews */ }
}
/* Rating goes to the server against the customer's own delivered order.
   Returns "ok" | "already" | "no-order" | "error" so callers stay honest. */
async function submitRating(storeId, stars, note){
  const mine = (S.orders || []).filter(o => String(o.storeId) === String(storeId));
  const target = mine.find(o => String(o.realStatus || "").toUpperCase() === "DELIVERED" && o.rating == null);
  if (!target) return mine.some(o => o.rating != null) ? "already" : "no-order";
  try {
    const {r, d} = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/orders/" + encodeURIComponent(target.no) + "/rate",
      {method:"POST", headers:bnHeaders(), body:JSON.stringify({stars:stars, note:note || ""})});
    if (r.ok && d && d.ok){
      target.rating = stars;
      const st = storeById(storeId);
      if (st && d.storeRating) st.rating = d.storeRating;
      if (st && d.reviewsCount != null) st.reviews = d.reviewsCount;
      try { persistOrders(); } catch(e){}
      return "ok";
    }
    if (r.status === 409) { target.rating = stars; return "already"; }
    return "error";
  } catch(e){ return "error"; }
}
renderers.review=(el,opts)=>{
  const s=storeById(opts.storeId||currentStoreId)||STORES[0];
  let stars=0; const tags=new Set();
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('قيّم تجربتك','Rate your experience')}</h1></div>
    <div class="cart-store rise"><div class="cart-store-head" style="border:0;padding:0">${storeLogo(s)}
      <h3>${esc(s.name)}</h3></div></div>
    <div class="rate-box show" style="margin-top:16px"><h3>طلبك كان عامل إيه؟</h3>
      <div class="stars" id="revStars">${[1,2,3,4,5].map(n=>`<button data-star="${n}" aria-label="${n} نجوم">${I.star}</button>`).join("")}</div>
      <p style="color:var(--muted);font-size:13px;margin:6px 0 0" id="revMsg">اختار عدد النجوم</p></div>
    <div class="pad"><div class="sec-head"><h2>إيه اللي عجبك؟</h2></div></div>
    <div class="tag-row">${["الأكل سخن","توصيل سريع","تغليف نضيف","سعر مناسب","كابتن ذوق","طعم ممتاز"].map(tg=>
      `<button class="tag-chip" data-tag="${tg}">${tg}</button>`).join("")}</div>
    <div class="pad"><div class="field"><label>تعليقك (اختياري)</label>
      <textarea id="revText" placeholder="احكي تجربتك باختصار…"></textarea></div></div>
    <div class="cta-wrap"><button class="btn-main" id="revSend">ابعت التقييم</button></div>
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelectorAll("[data-star]").forEach(b=>b.onclick=()=>{
    stars=+b.dataset.star;
    el.querySelectorAll("[data-star]").forEach(x=>x.classList.toggle("on",+x.dataset.star<=stars));
    el.querySelector("#revMsg").textContent=stars>=4?"مبسوطين إن التجربة عجبتك":stars>=3?"شكرًا، هنحسّن اللي ناقص":"آسفين، قولنا إيه اللي حصل";
  });
  el.querySelectorAll("[data-tag]").forEach(b=>b.onclick=()=>{
    b.classList.toggle("sel");
    tags.has(b.dataset.tag)?tags.delete(b.dataset.tag):tags.add(b.dataset.tag);
  });
  el.querySelector("#revSend").onclick=async()=>{
    if(!stars){toast("اختار عدد النجوم الأول");return;}
    const text=el.querySelector("#revText").value.trim();
    const note=[...tags].join("، ")+(text?([...tags].length?" — ":"")+text:"");
    const btn=el.querySelector("#revSend"); btn.disabled=true;
    const res=await submitRating(s.id,stars,note);
    btn.disabled=false;
    if(res==="ok"){
      S.myReviews.push({storeId:s.id,stars,tags:[...tags],text});
      toast("شكرًا! تقييمك وصل لـ "+s.name);
      go("store",{replace:true,storeId:s.id});
    } else if(res==="already"){
      toast("قيّمت آخر طلب من المتجر ده قبل كده");
      go("store",{replace:true,storeId:s.id});
    } else if(res==="no-order"){
      toast("التقييم بيتم بعد ما طلبك من المتجر ده يوصلك، ومن حسابك");
    } else {
      toast("معرفناش نبعت التقييم، جرّب تاني");
    }
  };
};

/* --- invite friends --- */
renderers.invite=el=>{
  const code="BANANA25";
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('ادعُ صديقك','Invite a friend')}</h1></div>
    <div class="invite-hero"><h2>ادعُ صحابك واكسبوا مع بعض</h2>
      <p>شارك الكود مع صحابك. مكافأة الدعوة لسه قيد التفعيل على السيرفر، وهنعلن عنها أول ما تشتغل.</p>
      <img src="assets/inline-3.png" alt=""></div>
    <div class="invite-code"><p style="margin:0 0 11px;color:var(--muted);font-weight:700;font-size:13px">كود الدعوة بتاعك</p>
      <div class="code">${code}</div></div>
    <div class="share-row">
      <button class="share-btn" style="background:#1F9D55" data-share="واتساب">واتساب</button>
      <button class="share-btn" style="background:var(--brown)" data-share="تيليجرام">تيليجرام</button>
      <button class="share-btn" style="background:var(--brown)" id="inviteCopy">انسخ الكود</button>
    </div>
    <div class="pad"><div class="sec-head"><h2>إزاي بتشتغل؟</h2></div></div>
    <div class="steps" style="margin-top:0">
      <div class="step done"><span class="ic">${I.share}</span><div><h4>شارك الكود</h4><p>ابعته لصحابك في الأقصر بأي طريقة تعجبك.</p></div></div>
      <div class="step done"><span class="ic">${I.cart}</span><div><h4>صديقك يطلب</h4><p>يستخدم الكود في أول طلب لما مكافأة الدعوة تتفعّل.</p></div></div>
      <div class="step done"><span class="ic">${I.wallet}</span><div><h4>المكافأة قيد التفعيل</h4><p>لسه ما فيش مكافأة دعوة شغالة على السيرفر — ما تعتمدش عليها دلوقتي.</p></div></div>
    </div>
    <div class="wallet-row">
      <div class="wallet-card"><span class="latin">Invited</span><b class="num">0</b><span>صديق دعوته</span></div>
      <div class="wallet-card"><span class="latin">Earned</span><b class="num">0</b><span>جنيه كسبتها</span></div>
    </div>
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelectorAll("[data-share]").forEach(b=>b.onclick=async()=>{
    const text="جرّب بنانا! كود الدعوة بتاعي "+code+".";
    try{await navigator.clipboard.writeText(text);}catch(e){}
    toast("نص الدعوة جاهز — الصقه في "+b.dataset.share);
  });
  el.querySelector("#inviteCopy").onclick=async()=>{
    try{await navigator.clipboard.writeText(code);}catch(e){}
    toast("الكود "+code+" اتنسخ");
  };
};

/* --- support center --- */
renderers.support=el=>{
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('مركز الدعم','Support center')}</h1></div>
    <div class="char-strip rise"><img class="char-float" src="assets/proto-c775b219.png" alt="">
      <div><span class="latin">BANANA support</span><h3>فريق بنانا معاك</h3>
      <p>اكتب مشكلتك هنا. التذاكر محفوظة على جهازك دلوقتي، وربطها بفريق الدعم على السيرفر قيد التفعيل.</p></div></div>
    <div class="pad"><div class="sec-head"><h2>تذاكرك</h2></div></div>
    ${S.tickets.length?"":'<div class="pad"><p style="color:var(--muted);font-weight:700;margin:0">لسه ما عندكش تذاكر دعم.</p></div>'}
    ${S.tickets.map(tk=>`<button class="ticket-card" data-ticket="${esc(tk.id)}">
      <span class="ic" style="width:44px;height:44px;border-radius:14px;background:var(--cream2);display:grid;place-items:center;color:var(--orange);flex:none">${I.chat}</span>
      <span class="info"><h4>${esc(tk.title)}</h4><p>${esc(tk.msgs[tk.msgs.length-1][1])}</p></span>
      <span class="status ${tk.status==="مفتوحة"?"live":"done"}">${tk.status}</span></button>`).join("")}
    <div class="pad"><div class="sec-head"><h2>تذكرة جديدة</h2></div></div>
    <div class="pad">
      <div class="field"><label>نوع المشكلة</label>
        <select id="tkCat"><option>طلب</option><option>دفع</option><option>روشتة طبية</option><option>حسابي</option><option>حاجة تانية</option></select></div>
      <div class="field"><label>عنوان المشكلة</label><input id="tkTitle" placeholder="مثال: الطلب اتأخر"></div>
      <div class="field"><label>التفاصيل</label><textarea id="tkMsg" placeholder="احكي اللي حصل بالتفصيل…"></textarea></div>
    </div>
    <div class="cta-wrap"><button class="btn-main" id="tkSend">ابعت التذكرة</button></div>
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelectorAll("[data-ticket]").forEach(b=>b.onclick=()=>go("ticket",{ticketId:+b.dataset.ticket}));
  el.querySelector("#tkSend").onclick=()=>{
    const title=el.querySelector("#tkTitle").value.trim(), msg=el.querySelector("#tkMsg").value.trim();
    if(!title||!msg){toast("اكتب عنوان المشكلة وتفاصيلها");return;}
    const tk={id:Date.now(),cat:el.querySelector("#tkCat").value,title,status:"مفتوحة",when:"الآن",msgs:[["me",msg]]};
    S.tickets.unshift(tk); if (window.persistDemo) persistDemo();
    toast("اتحفظت التذكرة على جهازك — ربط الدعم قيد التفعيل");
    go("ticket",{ticketId:tk.id});
  };
};
renderers.ticket=(el,opts)=>{
  const tk=S.tickets.find(x=>x.id===opts.ticketId)||S.tickets[0];
  if(!tk){go("support",{replace:true});return;}
  el.innerHTML=`<div class="topbar">${backBtn()}<h1 style="font-size:19px">${esc(tk.title)}</h1>
    <span class="status ${tk.status==="مفتوحة"?"live":"done"}">${tk.status}</span></div>
    <div class="pad"><p style="color:var(--muted);font-size:12.5px;margin:4px 0 0">${esc(tk.cat)} · ${esc(tk.when)} · فريق دعم بنانا</p></div>
    <div class="chat-msgs" id="tkMsgs" style="max-height:none;padding:18px 20px 0">
      ${tk.msgs.map(([who,m])=>`<div class="chat-msg ${who}">${esc(m)}</div>`).join("")}</div>
    <div class="pad"><div class="chat-input" style="margin-top:16px">
      <input id="tkIn" placeholder="اكتب ردك…"><button id="tkReply">ابعت</button></div></div>
    <div style="height:20px"></div>`;
  bindBack(el);
  const msgs=el.querySelector("#tkMsgs"), inp=el.querySelector("#tkIn");
  function send(){
    if(!inp.value.trim())return;
    tk.msgs.push(["me",inp.value.trim()]); if (window.persistDemo) persistDemo();
    msgs.insertAdjacentHTML("beforeend",`<div class="chat-msg me">${esc(inp.value.trim())}</div>`);
    inp.value="";
    toast("اتحفظ ردك على جهازك — ربط الدعم قيد التفعيل");
  }
  el.querySelector("#tkReply").onclick=send;
  inp.onkeydown=e=>{if(e.key==="Enter")send();};
};

/* --- invoice --- */
function openInvoice(oi){ go("invoice",{orderIdx:oi}); }
renderers.invoice=(el,opts)=>{
  const o=S.orders[opts.orderIdx]||S.lastOrder||S.orders[0];
  if(!o){go("orders",{replace:true});return;}
  const s=storeById(o.storeId);
  const lineOf=it=>{const st=storeById(it.storeId||o.storeId);
    const p=(it.i!=null&&st.products[it.i])||{};
    return {name:it.name||p.name||"صنف",price:it.price!=null?it.price:(p.price||0),q:it.q||1};};
  const sub=o.items.reduce((a,it)=>{const l=lineOf(it);return a+l.price*l.q;},0);
  const diff=o.total-sub;
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('فاتورة الطلب','Order invoice')}</h1></div>
    <div class="invoice rise">
      <div class="inv-head"><img src="${logoSrc()}" alt="بنانا">
        <p>بنانا · فاتورة طلب <b dir="ltr">${esc(o.no)}</b><br>${esc(o.when)} · ${esc(s.name)} — ${esc(s.area)}</p></div>
      <table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>
      ${o.items.map(it=>{const l=lineOf(it);return `<tr><td>${esc(l.name)}</td>
        <td class="num">${l.q}</td><td class="num">${money(l.price)}</td><td class="num">${money(l.price*l.q)}</td></tr>`;}).join("")}
      </table>
      <div style="margin-top:12px">
        <div class="inv-row"><span>المجموع الفرعي</span><b class="num">${money(sub)} ${t("egp")}</b></div>
        ${diff>0?`<div class="inv-row"><span>رسوم التوصيل والخدمة</span><b class="num">${money(diff)} ${t("egp")}</b></div>`:""}
        ${diff<0?`<div class="inv-row"><span>خصم</span><b class="num" style="color:var(--green)">−${money(-diff)} ${t("egp")}</b></div>`:""}
        <div class="inv-row"><span>طريقة الدفع</span><b>${esc(o.pay||"كاش عند الاستلام")}</b></div>
        <div class="inv-row inv-total"><span>الإجمالي المدفوع</span><b class="num">${money(o.total)} ${t("egp")}</b></div>
      </div>
      <p style="text-align:center;color:var(--muted);font-size:12px;margin:16px 0 0">شكرًا لطلبك من بنانا — بالهنا والشفا</p>
    </div>
    <div class="cta-wrap"><button class="btn-main" id="invSave">حفظ الفاتورة</button></div>
    <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" onclick="go('orders')">رجوع لطلباتي</button></div>
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelector("#invSave").onclick=()=>{
    const lines=["بنانا — فاتورة "+o.no,s.name+" · "+o.when,
      ...o.items.map(it=>{const l=lineOf(it);return l.name+" ×"+l.q+" = "+money(l.price*l.q)+" جنيه";}),
      "الإجمالي: "+money(o.total)+" جنيه","الدفع: "+(o.pay||"كاش عند الاستلام")];
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
    a.download="banana-invoice-"+o.no+".txt"; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    toast("الفاتورة اتحفظت");
  };
};
