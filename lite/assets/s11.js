
/* ===== cycle 1 development: group orders, scheduled, loyalty tiers,
   store info page, smart reorder, gift cards, nutrition, address switcher ===== */
I.users='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M3 20c.8-3.2 3-4.8 6-4.8s5.2 1.6 6 4.8M16 5.2a3.4 3.4 0 0 1 0 5.9M17.8 15.5c1.7.7 2.8 2.1 3.2 4.5"/></svg>';
I.crown='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-1.6 10H4.6z"/></svg>';
I.lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
I.flame2=I.flame;
S.group=null; S.editingScheduled=null; S.giftApplied=null;
S.scheduled=[]; /* PENDING BACKEND: scheduled orders persist locally */
S.giftCards=[];
S.pointsHistory=[];
const AV_COLORS=["#FF7A00","#1F9D55","#8A4B16","#FFC400","#E5484D"];
function avatarInitial(name){
  if(S.lang==="en"){const m={"انت":"Y","سارة":"S","محمود":"M","نور":"N"};if(m[name])return m[name];}
  return (name||"ب").trim().charAt(0);
}
const AV_IMGS={"انت":["assets/proto-28fff5c2.png","50% 10%"],"سارة":["assets/proto-2f1667d0.png","55% 8%"],
  "محمود":["assets/proto-69136b40.png","50% 32%"],"نور":["assets/inline-3.png","50% 30%"]};
function avatarHtml(name,color,cls,dot){
  const im=AV_IMGS[name];
  return `<span class="av ${cls||""}" style="background:${im?"transparent":(/^#[0-9a-fA-F]{3,8}$/.test(color||"")?color:"#FF7A00")}">${im?`<img src="${im[0]}" alt="" loading="lazy" style="transform-origin:${im[1]}">`:esc(avatarInitial(name))}${dot?'<span class="dot"></span>':""}</span>`;
}
function copyText(txt,msg){
  const done=()=>toast(msg);
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done).catch(done);}
  else done();
}
function slotSheet(current,onPick){
  const sh=openSheet(`<h2>ميعاد التوصيل</h2><p class="sub">اختار الميعاد اللي يناسبك، وهنبلّغ المتجر قبلها بـ45 دقيقة عشان يجهّز على الوقت.</p>
    <div class="slot-row" style="padding:16px 0 0">${SLOTS.map(s2=>`<button class="slot ${current===s2?"sel":""}" data-slotpick="${esc(s2)}" ${slotPast(s2)?"disabled style=\"opacity:.45\"":""}>${esc(s2)}${slotPast(s2)?" (فات)":""}</button>`).join("")}</div>`);
  sh.querySelectorAll("[data-slotpick]").forEach(b=>b.onclick=()=>{closeSheet();onPick(b.dataset.slotpick);});
}
/* --- gift-card aware totals: redemption capped at the payable total --- */
const baseTotals=totals, baseTotalsHtml=totalsHtml;
totals=function(){
  const x=baseTotals();
  /* Gift cards are experimental on-device only: never deduct locally
     against the server cash total the captain collects. */
  const payable=Math.max(0,x.sub-x.disc+x.del);
  return Object.assign({},x,{giftUse:0,giftCode:null,total:payable});
};
totalsHtml=function(){
  const x=totals();
  return `<div class="totals">
    <div class="row"><span>${t("subtotal")}</span><b class="num">${money(x.sub)} ${t("egp")}</b></div>
    ${x.disc?`<div class="row disc"><span>${t("discount")} ${promoDiscCodes().join(" + ")||"LUXOR15"}</span><b class="num">−${money(x.disc)} ${t("egp")}</b></div>`:""}
    <div class="row"><span>${t("delivery")}</span><b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>`:`${money(x.del)} ${t("egp")}`}</b></div>
    ${x.giftUse?`<div class="row disc"><span>كرت هدية</span><b class="num">−${money(x.giftUse)} ${t("egp")}</b></div>`:""}
    <div class="row grand"><span>${t("total")}</span><b class="num">${money(x.total)} ${t("egp")}</b></div>
  </div>`;
};
function redeemGift(code){
  code=(code||"").trim().toUpperCase();
  if(!code) return null;
  return S.giftCards.find(g=>g.code===code&&g.balance>0&&!g.sent)||null;
}
/* ===== 1) GROUP ORDERS ===== */
const GROUP_BOTS=[
  {name:"سارة",color:AV_COLORS[1]},{name:"محمود",color:AV_COLORS[2]},{name:"نور",color:AV_COLORS[4]}
];
function createGroup(storeId){
  const code="GRP-"+Math.random().toString(36).slice(2,7).toUpperCase();
  S.group={code,storeId,status:"open",timers:[],
    members:[{name:"انت",color:AV_COLORS[0],you:true,items:{}}],
    feed:[{name:"انت",color:AV_COLORS[0],text:"بدأت الطلب الجماعي",when:"الآن"}]};
  scheduleGroupSim();
  return S.group;
}
function groupMemberSubtotal(m){
  const s=storeById(S.group.storeId);
  return Object.entries(m.items).reduce((sum,[i,q])=>sum+((s.products[i]||{}).price||0)*q,0);
}
function groupMath(){
  const g=S.group, n=g.members.length;
  const subs=g.members.map(groupMemberSubtotal);
  const sub=subs.reduce((a,b)=>a+b,0);
  const del=sub===0?0:(sub>=FREE_OVER?0:feeOf(storeById(g.storeId)));
  const base=n?Math.floor(del/n):0;
  const shares=subs.map((s2,i)=>s2+base+(i===0?del-base*n:0));
  return {subs,sub,del,shares,total:sub+del};
}
function scheduleGroupSim(){ /* group sync is pending backend: nobody joins or adds items automatically */ }
renderers.group=(el,opts)=>{
  opts=opts||{};
  const prevScroll=opts.keepScroll?el.scrollTop:0;
  if(!S.group){
    el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('طلب جماعي','Group order')}</h1></div>
      <div class="empty"><img src="assets/proto-2f1667d0.png" alt="">
        <h3>اطلبوا مع بعض، وادفعوا بالتقسيم</h3>
        <p>ابدأ طلب جماعي من أي متجر وضيف أصنافك. مشاركة اللينك مع صحابك لسه قيد التفعيل على السيرفر.</p></div>
      <div class="pad"><div class="sec-head"><h2>اختار متجر تبدأ منه</h2></div></div>
      <div class="store-list">${STORES.filter(s=>s.is_open).slice(0,6).map((s,i)=>storeCardHtml(s,i)).join("")}</div>
      <div style="height:26px"></div>`;
    bindBack(el);
    el.querySelectorAll("[data-store]").forEach(b=>b.onclick=()=>{createGroup(b.dataset.store);go("group",{replace:true});});
    return;
  }
  const g=S.group, s=storeById(g.storeId), x=groupMath(), locked=g.status==="locked";
  if(s&&s.id&&!s.products.length&&!s._menuLoaded&&typeof bnLoadMenu==="function"){
    bnLoadMenu(s).then(()=>{if(S.current==="group"&&S.group===g)renderers.group(el,{keepScroll:true});});
  }
  const me=g.members[0];
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('طلب جماعي','Group order')}</h1>
      <span class="status ${locked?"done":"live"}">${locked?"اتقفل واتطلب":"مفتوح للإضافات"}</span></div>
    <div class="cart-store rise" style="margin-top:8px"><div class="cart-store-head" style="border:0;padding:0">
      ${storeLogo(s)}<h3>${esc(s.name)}</h3><span class="meta"><span class="num">${esc(s.eta)}</span></span></div>
      <div class="invite-link"><code>${esc(g.code)}</code>
        <button id="copyGroupLink">انسخ الكود</button></div>
      <p style="color:var(--muted);font-size:12.5px;margin:11px 2px 0;line-height:1.7">مشاركة الطلب مع صحابك لسه قيد التفعيل على السيرفر — دلوقتي الأصناف اللي بتضيفها انت بس هي اللي هتتطلب. انت المضيف وانت اللي هتأكد الطلب.</p>
      <div class="members-row">
        ${g.members.map(m=>`<div class="member ${m.justJoined?"pop-in":""}">
          ${avatarHtml(m.name,m.color,"",true)}
          <b>${esc(m.name)}${m.you?" (المضيف)":""}</b>
          <span class="num">${money(groupMemberSubtotal(m))} ${t("egp")}</span></div>`).join("")}
        ${locked?"":`<div class="member waiting"><span class="av">+</span><b>مستنيين</b><span>صحابك</span></div>`}
      </div>
    </div>
    ${locked?`<div class="lock-banner">${I.lock}<span>الطلب اتقفل واتأكد — تقدر تتابع الكابتن من هنا.</span></div>
      <div class="cta-wrap"><button class="btn-main" id="groupTrack">${t("track")}</button></div>
      <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" id="groupNew">ابدأ طلب جماعي جديد</button></div>`:""}
    <div class="pad"><div class="sec-head"><h2>ضيف طلبك انت</h2><span class="latin">Your picks</span></div></div>
    <div class="menu-sec">${s.products.length?"":'<p style="color:var(--muted);font-weight:700;margin:4px 2px">بنحمّل منيو المتجر…</p>'}${s.products.slice(0,6).map((p,i)=>{
      const q=me.items[i]||0;
      return `<div class="item-row rise" style="animation-delay:${i*0.05}s">
        <span class="item-thumb"><img src="${esc(prodImg(p,s))}" alt="" loading="lazy"></span>
        <span class="item-info"><h3>${esc(p.name)}</h3>
          <div class="item-price num">${money(p.price)} <small>${t("egp")}</small></div></span>
        ${locked?`<span class="num" style="font-family:Cairo;font-weight:900;color:var(--head)">×${q}</span>`
        :q?`<span class="stepper"><button data-gdec="${i}" aria-label="−">−</button><b class="num">${q}</b><button data-ginc="${i}" aria-label="+">+</button></span>`
        :`<button class="add-btn" data-ginc="${i}" aria-label="${t("add")}">${I.plus}</button>`}
      </div>`;}).join("")}</div>
    <div class="x-card"><h3>آخر الإضافات</h3>
      <div class="feed">${g.feed.slice(0,6).map(f=>`<div class="feed-line">
        ${avatarHtml(f.name,f.color)}
        <span><b>${esc(f.name)}</b> ${esc(f.text)}${f.prod?` <span>${esc(f.prod)}</span>`:""}</span>
        <span class="when">${esc(f.when)}</span></div>`).join("")}</div></div>
    <div class="x-card"><h3>تقسيم الفاتورة</h3>
      <p class="sub2">كل واحد يدفع قيمة طلبه + نصيبه من رسوم التوصيل بالتساوي.</p>
      <div style="margin-top:6px">${g.members.map((m,i)=>`<div class="split-line">
        ${avatarHtml(m.name,m.color)}
        <span class="info"><h4>${esc(m.name)}${m.you?" (المضيف)":""}</h4>
          <p><span>طلبات</span> <span class="num">${money(x.subs[i])}</span> <span>${t("egp")}</span> · <span>توصيل</span> <span class="num">${money(x.shares[i]-x.subs[i])}</span> <span>${t("egp")}</span></p></span>
        <span class="share num">${money(x.shares[i])} ${t("egp")}</span></div>`).join("")}</div>
      <div class="totals" style="margin:14px 0 0;box-shadow:none;background:var(--cream2)">
        <div class="row"><span>${t("subtotal")}</span><b class="num">${money(x.sub)} ${t("egp")}</b></div>
        <div class="row"><span>${t("delivery")}</span><b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>`:`${money(x.del)} ${t("egp")}`}</b></div>
        <div class="row grand"><span>${t("total")}</span><b class="num">${money(x.total)} ${t("egp")}</b></div>
      </div></div>
    ${locked?"":`<div class="cta-wrap"><button class="btn-main" id="groupCheckout" ${x.sub===0?"disabled":""}>اقفل الطلب وادفع · <span class="num">${money(x.total)} ${t("egp")}</span></button></div>
    <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" id="groupCancel">إلغاء الطلب الجماعي</button></div>`}
    <div style="height:26px"></div>`;
  bindBack(el);
  g.members.forEach(m=>delete m.justJoined);
  if(prevScroll) el.scrollTop=prevScroll;
  el.querySelector("#copyGroupLink").onclick=()=>copyText(g.code,"كود الطلب الجماعي اتنسخ — مشاركة اللينك قيد التفعيل");
  el.querySelectorAll("[data-ginc]").forEach(b=>b.onclick=()=>{
    const i=+b.dataset.ginc; me.items[i]=Math.min(20,(me.items[i]||0)+1);
    renderers.group(el,{keepScroll:true});
  });
  el.querySelectorAll("[data-gdec]").forEach(b=>b.onclick=()=>{
    const i=+b.dataset.gdec; me.items[i]=(me.items[i]||0)-1;
    if(me.items[i]<=0) delete me.items[i];
    renderers.group(el,{keepScroll:true});
  });
  const co=el.querySelector("#groupCheckout");
  if(co) co.onclick=()=>{
    const xx=groupMath(); if(xx.sub===0) return;
    const st=storeById(g.storeId);
    if(st && !st.is_open){ toast("المتجر مغلق دلوقتي — بيفتح "+(st.opensAt||"قريبًا")); return; }
    const items={};
    g.members.forEach(m=>Object.entries(m.items).forEach(([i,q])=>items[i]=Math.min(20,(items[i]||0)+q)));
    const load=()=>{
      g.status="locked"; g.timers.forEach(clearTimeout);
      S.cart={storeId:g.storeId,items}; S.cart2={storeId:null,items:{}}; S.promos.clear(); S.slot="في أسرع وقت";
      refreshBadge(false); updateSticky();
      toast("اتجمعت طلبات الكل في السلة — أكّد الطلب من هنا");
      go("checkout");
    };
    if(cartCount()>0&&(S.cart.storeId!==g.storeId||(S.cart2&&S.cart2.storeId))){
      const sh=openSheet(`<h2>سلتك فيها طلب تاني</h2><p class="sub">هنفضّي السلة الحالية ونحمّل أصناف الطلب الجماعي عشان تأكّدها.</p>
        <div class="acts"><button class="btn-main" id="gCoYes">تمام، حمّل الأصناف</button>
        <button class="btn-ghost" id="gCoNo">لا، خلّيها</button></div>`);
      sh.querySelector("#gCoYes").onclick=()=>{closeSheet();load();};
      sh.querySelector("#gCoNo").onclick=closeSheet;
    } else load();
  };
  const gc=el.querySelector("#groupCancel");
  if(gc) gc.onclick=()=>{
    const sh=openSheet(`<h2>إلغاء الطلب الجماعي؟</h2><p class="sub">إضافات صحابك هتتلغي واللينك هيقف.</p>
      <div class="acts"><button class="btn-main" id="gCancelYes">أيوه، إلغاء</button>
      <button class="btn-ghost" id="gCancelNo">لا، كمّل</button></div>`);
    sh.querySelector("#gCancelYes").onclick=()=>{g.timers.forEach(clearTimeout);S.group=null;closeSheet();toast("اتلغى الطلب الجماعي");go("home",{replace:true});};
    sh.querySelector("#gCancelNo").onclick=closeSheet;
  };
  const gt=el.querySelector("#groupTrack"); if(gt) gt.onclick=()=>go("tracking");
  const gn=el.querySelector("#groupNew"); if(gn) gn.onclick=()=>{S.group=null;renderers.group(el,{});};
};
/* ===== 2) SCHEDULED ORDERS ===== */
function scheduledTotal(entry){
  const s=storeById(entry.storeId);
  if(!s) return 0;
  const sub=(entry.items||[]).reduce((sum,it)=>sum+(((s.products[it.i]||{}).price)||it.price||0)*(it.q||1),0);
  return sub+(sub>=FREE_OVER||sub===0?0:feeOf(s));
}
renderers.scheduled=el=>{
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('طلبات مجدولة','Scheduled orders')}</h1></div>
    <div class="pad"><p style="color:var(--muted);line-height:1.85;margin:6px 0 0">طلبك المجدول محفوظ على السيرفر بميعاده: هنبلّغ المتجر قبل الميعاد بـ45 دقيقة عشان يجهّز على الوقت، والكابتن بيستلم بعدها. تعديل الميعاد أو الأصناف بعد الإرسال بيتم بالإلغاء من شاشة التتبع وطلب جديد.</p></div>
    ${S.scheduled.length?S.scheduled.map((e,ei)=>{const s=storeById(e.storeId)||{id:e.storeId,name:e.storeName||"متجر بنانا",category:"مطعم",logo:"",logoTier:2,products:[]};return `
      <div class="sched-card rise" style="animation-delay:${ei*0.07}s">
        <div class="sched-head">${storeLogo(s)}<h3>${esc(s.name)}</h3>
          <span class="status live">${esc(e.status)}</span></div>
        <p class="order-items">${e.items.map(({i,q,name,price})=>esc(((s.products[i]||{}).name||name||"صنف"))+(q>1?" ×"+q:"")).join(" · ")}</p>
        <div class="sched-time">${I.clock}<span>${esc(e.slot)}</span>
          <span style="color:var(--muted);font-weight:700;font-size:12.5px">${esc(e.addr||"")}</span>
          <span class="tot num">${money(e.total != null ? e.total : scheduledTotal(e))} ${t("egp")}</span></div>
        <div class="sched-acts">
          <button data-schedtime="${esc(e.id)}">غيّر الميعاد</button>
          <button data-schededit="${esc(e.id)}">عدّل الأصناف</button>
          <button class="danger" data-schedcancel="${esc(e.id)}">حذف التذكير</button>
        </div>
      </div>`;}).join("")
    :`<div class="empty"><img src="assets/proto-28fff5c2.png" alt="">
        <h3>مفيش طلبات مجدولة</h3><p>اختار ميعاد من السلة وهيتسجّل مع طلبك هنا.</p>
        <button class="btn-main" id="schedGoHome" style="max-width:270px;margin:0 auto">اطلب دلوقتي</button></div>`}
    <div style="height:26px"></div>`;
  bindBack(el);
  const gh=el.querySelector("#schedGoHome"); if(gh) gh.onclick=()=>go("home");
  el.querySelectorAll("[data-schedtime]").forEach(b=>b.onclick=()=>{
    const e=S.scheduled.find(x=>x.id===+b.dataset.schedtime);
    if(e.orderNo){ toast("الطلب اتبعت للمتجر بميعاده — غيّر الميعاد بالإلغاء من التتبع وطلب جديد"); return; }
    slotSheet(e.slot,slot=>{
      if(slot==="في أسرع وقت"){toast("اختار ميعاد مجدول أو إلغي الطلب");return;}
      e.slot=slot; toast("اتغيّر ميعاد الطلب إلى "+slot); go("scheduled",{replace:true});
    });
  });
  el.querySelectorAll("[data-schededit]").forEach(b=>b.onclick=()=>{
    const e=S.scheduled.find(x=>x.id===+b.dataset.schededit);
    if(e.orderNo){ toast("الطلب اتبعت للمتجر خلاص — عدّل بالإلغاء من التتبع وطلب جديد"); return; }
    const load=()=>{
      S.cart={storeId:e.storeId,items:{}}; S.cart2={storeId:null,items:{}};
      e.items.forEach(({i,q})=>S.cart.items[i]=q);
      S.promos.clear(); S.editingScheduled=e.id; S.slot=e.slot;
      refreshBadge(false); updateSticky(); go("cart");
      toast("عدّل الأصناف واحفظ التعديلات");
    };
    if(cartCount()>0&&(S.cart.storeId!==e.storeId||(S.cart2&&S.cart2.storeId))){
      const sh=openSheet(`<h2>سلتك فيها طلب تاني</h2><p class="sub">هنفضّي السلة الحالية ونحمّل أصناف الطلب المجدول عشان تعدّلها.</p>
        <div class="acts"><button class="btn-main" id="seYes">تمام، حمّل الأصناف</button>
        <button class="btn-ghost" id="seNo">لا، خلّيها</button></div>`);
      sh.querySelector("#seYes").onclick=()=>{closeSheet();load();};
      sh.querySelector("#seNo").onclick=closeSheet;
    } else load();
  });
  el.querySelectorAll("[data-schedcancel]").forEach(b=>b.onclick=()=>{
    const e=S.scheduled.find(x=>x.id===+b.dataset.schedcancel);
    const sh=openSheet(`<h2>حذف التذكير المجدول؟</h2><p class="sub">ده هيشيل التذكير من جهازك بس، ومش هيلغي الطلب اللي اتبعت للمتجر. لو عايز تلغي الطلب نفسه كلّم المتجر.</p>
      <div class="acts"><button class="btn-main" id="scYes">أيوه، احذف التذكير</button>
      <button class="btn-ghost" id="scNo">لا، خلّيه</button></div>`);
    sh.querySelector("#scYes").onclick=()=>{
      S.scheduled=S.scheduled.filter(x=>x.id!==e.id);
      closeSheet(); toast("اتشال التذكير من جهازك — الطلب نفسه ما اتلغاش"); go("scheduled",{replace:true});
    };
    sh.querySelector("#scNo").onclick=closeSheet;
  });
};

/* ===== 3) LOYALTY TIERS ===== */
const TIERS=[
  {name:"برونزي",min:0,color:"linear-gradient(135deg,#8A4B16,#5C2E0E)",benefits:["نقطة مع كل 10 جنيه في طلبك","عروض أسبوعية حصرية للأعضاء","تتبع طلبك لحظة بلحظة"]},
  {name:"فضي",min:300,color:"linear-gradient(135deg,#E9EEF2,#B7C3CD)",benefits:["كل مزايا البرونزي","خصم 10 جنيه شهريًا على طلبك","أولوية في أوقات الذروة"]},
  {name:"ذهبي",min:800,color:"linear-gradient(135deg,#FFC400,#FF7A00)",benefits:["كل مزايا الفضي","توصيل مجاني على الطلبات فوق 150 جنيه","هدية عيد ميلاد من بنانا"]},
  {name:"بلاتيني",min:1500,color:"linear-gradient(135deg,#3E1D07,#8A4B16)",benefits:["كل مزايا الذهبي","توصيل مجاني دائمًا بدون حد أدنى","دعم أولوية على مدار اليوم","دعوات لتجربة متاجر جديدة قبل الكل"]}
];
function currentTier(){
  let cur=TIERS[0],next=null;
  TIERS.forEach((tr,i)=>{if(S.points>=tr.min){cur=tr;next=TIERS[i+1]||null;}});
  return {cur,next};
}
renderers.loyalty=el=>{
  const {cur,next}=currentTier();
  const pct=next?Math.min(1,(S.points-cur.min)/(next.min-cur.min)):1;
  const C=2*Math.PI*40;
  el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('نقاط بنانا','BANANA points')}</h1></div>
    <div class="tier-hero rise">
      <div class="ring-wrap">
        <svg viewBox="0 0 92 92"><defs><linearGradient id="ringGrad2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#FFD94D"/><stop offset="1" stop-color="#FF7A00"/></linearGradient></defs>
          <circle class="ring-bg" cx="46" cy="46" r="40" fill="none" stroke-width="10"/>
          <circle id="tierRing" cx="46" cy="46" r="40" fill="none" stroke="url(#ringGrad2)" stroke-width="10" stroke-linecap="round"
            stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1.3s var(--spring)"/></svg>
        <div class="ring-num"><div><b class="num" id="tierPts">0</b><span>نقطة</span></div></div>
      </div>
      <div style="flex:1;min-width:0"><span class="tier-badge">مستوى ${cur.name}</span>
        <h2>انت في المستوى ${cur.name}</h2>
        <p>${next?`فاضل <b class="num">${next.min-S.points}</b> نقطة وتوصل لمستوى ${next.name}. كل 10 جنيه في طلبك = نقطة.`
                 :"وصلت لأعلى مستوى — استمتع بمزايا البلاتيني في كل طلب."}</p></div><img class="tier-char" src="assets/proto-2f1667d0.png" alt="" loading="lazy">
    </div>
    <div class="pad"><p style="color:var(--muted);line-height:1.85;margin:14px 0 0">النقاط والمزايا دي وضع تجريبي محلي دلوقتي — ربطها بالسيرفر قيد التفعيل، والمزايا هتشتغل مع الإطلاق الرسمي.</p></div>
    <div class="pad"><div class="sec-head"><h2>مستويات الولاء</h2><span class="latin">Tiers</span></div></div>
    ${TIERS.map(tr=>`<div class="tier-card ${tr===cur?"cur":""}">
      <div class="tier-head"><span class="tier-medal" style="background:${tr.color}">${I.crown}</span>
        <div><h3>${tr.name}</h3><p><span>من</span> <span class="num">${tr.min}</span> <span>نقطة</span></p></div>
        ${tr===cur?`<span class="cur-badge">مستواك الحالي</span>`:S.points>=tr.min?`<span class="cur-badge" style="background:#E4F7EC;color:#14663A">تم الوصول</span>`:""}
      </div>
      <ul class="tier-benefits">${tr.benefits.map(b=>`<li>${I.check}<span>${esc(b)}</span></li>`).join("")}</ul>
    </div>`).join("")}
    <div class="pad"><div class="sec-head"><h2>سجل النقاط</h2><span class="latin">History</span></div></div>
    <div class="x-card" style="margin-top:0">
      ${S.pointsHistory.length?S.pointsHistory.map(h=>`<div class="hist-line">
        <span class="x-ic">${I[h.ic]||I.star}</span>
        <span class="info"><h4>${esc(h.why)}</h4><p>${esc(h.when)}</p></span>
        <span class="pts num">+${h.pts}</span></div>`).join(""):`<p style="color:var(--muted);line-height:1.8;margin:4px 2px">لسه مفيش نقاط — كل 10 جنيه في طلبك = نقطة بنانا، وبتتضاف بعد كل طلب.</p>`}
    </div>
    <div class="cta-wrap"><button class="btn-main" onclick="go('home')">اطلب واكسب نقاط</button></div>
    <div style="height:26px"></div>`;
  bindBack(el);
  countUp(el.querySelector("#tierPts"),S.points);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const ring=el.querySelector("#tierRing");
    if(ring) ring.style.strokeDashoffset=String(C*(1-pct));
  }));
};
/* ===== 4) STORE INFO PAGE ===== */
function storeDayHours(s){
  const base=s.category==="صيدلية"?["١٢ منتصف الليل","١٢ منتصف الليل"]:s.category==="كافيه"?["٨ صباحًا","١٢ منتصف الليل"]:["١٠ صباحًا","١٢ منتصف الليل"];
  const days=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  return days.map((d,i)=>({day:d,open:i===5?(s.category==="صيدلية"?"١٠ صباحًا":"١٢ ظهرًا"):base[0],close:base[1]}));
}
renderers.storeInfo=(el,opts)=>{
  const s=storeById(opts.storeId||currentStoreId)||STORES[0];
  const today=new Date().getDay();
  const pinPos=s.area==="الكرنك"?"left:78%;top:34%":s.area==="البر الغربي"?"left:20%;top:55%":"left:72%;top:74%";
  el.innerHTML=`<div class="store-hero">
      <img class="cover" src="${esc(s.cover)}" alt="${esc(s.name)}" onerror="this.onerror=null;this.src=BN_IMG_PLACEHOLDER">${s.coverStock?`<span class="cover-stock-chip">${L("صورة توضيحية","Illustrative photo")}</span>`:""}
      <div class="shade"></div>${backBtn()}
    </div>
    <div class="store-head-card rise">${storeLogo(s)}
      <div style="flex:1;min-width:0"><h1>${esc(s.name)}</h1>
        <div class="cat">${esc(s.cuisine)} · ${s.is_open?t("open")+" الآن":t("closed")}</div>
        <div class="addr">${esc(s.address)} — ${esc(s.area)}، الأقصر</div>
        ${metaHtml(s)}</div>
    </div>
    ${ownerHtml(s)}
    <div class="pad"><div class="sec-head"><h2>صور من المتجر</h2><span class="latin">Photos</span></div></div>
    <div class="photos-strip">${s.products.slice(0,6).map(p=>`<img src="${esc(prodImg(p,s))}" alt="${esc(p.name)}" loading="lazy">`).join("")}</div>
    <div class="pad"><div class="sec-head"><h2>حالة المتجر</h2><span class="latin">Hours</span></div></div>
    <div class="x-card" style="margin-top:0">
      <div class="hours-row today"><b>${s.is_open?"مفتوح دلوقتي":"مغلق دلوقتي"}</b>
        <span class="hrs">${s.is_open?"اطلب وهيوصلك على طول":(s.opensAt?"بيفتح "+esc(s.opensAt):"مواعيد الفتح عند المتجر")}</span></div>
    </div>
    <div class="pad"><div class="sec-head"><h2>الموقع</h2><span class="latin">Location</span></div></div>
    <div class="mini-map">
      <svg viewBox="0 0 360 200" preserveAspectRatio="none">
        <path d="M150 0 C165 60 145 130 160 200 L205 200 C190 120 215 60 200 0 Z" fill="#A9D6E4" opacity=".75"/>
        <path d="M15 70 C100 50 260 85 348 60" stroke="#E8C98F" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M25 150 C120 130 245 165 340 140" stroke="#E8C98F" stroke-width="10" fill="none" stroke-linecap="round"/>
        <path d="M262 8 C252 70 272 140 260 195" stroke="#E8C98F" stroke-width="9" fill="none" stroke-linecap="round"/>
        <text x="70" y="40" text-anchor="middle" font-family="Cairo" font-weight="900" font-size="13" fill="#5C2E0E">البر الغربي</text>
        <text x="305" y="48" text-anchor="middle" font-family="Cairo" font-weight="900" font-size="13" fill="#5C2E0E">الكرنك</text>
        <text x="300" y="188" text-anchor="middle" font-family="Cairo" font-weight="900" font-size="13" fill="#5C2E0E">مدينة الأقصر</text>
      </svg>
      <div class="mini-pin" style="${pinPos}"><span class="dot">${I.pin}</span><small>${esc(s.name)}</small></div>
    </div>
    <div class="x-card"><h3>معلومات التوصيل</h3>
      <div class="steps" style="margin:12px 0 0;box-shadow:none;padding:0">
        <div class="step done"><span class="ic">${I.bike}</span><div><h4>رسوم التوصيل</h4>
          <p><span class="num">${feeOf(s)}</span> ${t("egp")}، ومجانية فوق <span class="num">200</span> ${t("egp")}${advActive("BANANA20") ? " أو بكود BANANA20" : ""}</p></div></div>
        ${s.phone?`<div class="step done"><span class="ic">${I.phone}</span><div><h4>رقم المتجر</h4>
          <p><a href="tel:${esc(String(s.phone).replace(/[^0-9+]/g,""))}" dir="ltr" class="num" style="color:var(--orange);font-weight:900">${esc(s.phone)}</a></p></div></div>`:""}
        <div class="step done"><span class="ic">${I.basket}</span><div><h4>الحد الأدنى للطلب</h4>
          <p>${storeMin(s)>0?`<span class="num">${storeMin(s)}</span> ${t("egp")}`:"مفيش حد أدنى معلن"}</p></div></div>
        ${s.eta?`<div class="step done"><span class="ic">${I.clock}</span><div><h4>وقت التوصيل المتوقع</h4>
          <p><span dir="ltr" class="num">${esc(s.eta)}</span> من تأكيد الطلب</p></div></div>`:""}
        <div class="step done"><span class="ic">${I.pin}</span><div><h4>منطقة المتجر</h4>
          <p>${esc(s.area)}، الأقصر</p></div></div>
      </div></div>
    ${reviewsHtml(s)}
    <div class="group-cta"><span class="x-ic">${I.users}</span>
      <div class="info"><h3>طلب جماعي مع صحابك</h3><p>كل واحد يضيف طلبه والفاتورة تتقسم تلقائيًا.</p></div>
      <button id="infoGroup">ابدأ طلب جماعي</button></div>
    <div class="cta-wrap"><button class="btn-main" id="infoMenu">تصفّح المنيو واطلب</button></div>
    <div style="height:26px"></div>`;
  bindBack(el);
  loadStoreReviews(el, s);
  el.querySelector("#infoMenu").onclick=()=>go("store",{replace:true,storeId:s.id});
  el.querySelector("#infoGroup").onclick=()=>{createGroup(s.id);go("group");};
};

/* ===== 6) GIFT CARDS ===== */
renderers.gift=el=>{
  let amt=200,design="d1",sentCard=null;
  function draw(){
    if(sentCard){
      el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('كروت هدايا بنانا','BANANA gift cards')}</h1></div>
        <div class="success-pop">${I.gift}</div>
        <div style="text-align:center;padding:22px 26px 0"><h2 style="font-size:22px;font-weight:900;color:var(--head)">كرت هدية تجريبي — غير مفعّل</h2>
        <p style="color:var(--muted);line-height:1.85">كرت تجريبي بقيمة <b class="num" style="color:var(--orange)">${money(sentCard.amount)} جنيه</b> لـ <b style="color:var(--head)">${esc(sentCard.to)}</b>. كروت الهدايا لسه غير مفعّلة على السيرفر، فالكود ده للعرض التجريبي بس ومش هيتخصم من أي طلب.</p></div>
        <div class="invite-code"><p style="margin:0 0 11px;color:var(--muted);font-weight:700;font-size:13px">كود كرت الهدية</p>
          <div class="code">${esc(sentCard.code)}</div></div>
        <div class="cta-wrap"><button class="btn-main" id="giftCopyCode">انسخ الكود وابعته</button></div>
        <div class="cta-wrap" style="padding-top:0"><button class="btn-ghost" id="giftAgain">اشتري كرت تاني</button></div>
        <div style="height:26px"></div>`;
      bindBack(el);
      el.querySelector("#giftCopyCode").onclick=()=>copyText(sentCard.code,"كود كرت الهدية اتنسخ");
      el.querySelector("#giftAgain").onclick=()=>{sentCard=null;draw();};
      return;
    }
    el.innerHTML=`<div class="topbar">${backBtn()}<h1>${L('كروت هدايا بنانا','BANANA gift cards')}</h1></div>
      <div class="gift-preview ${design} rise" id="giftPreview">
        <span class="latin">BANANA Gift Card</span>
        <div class="amt num" id="giftAmt">${money(amt)} ${t("egp")}</div>
        <div class="to" id="giftTo">لأغلى الناس في الأقصر</div>
        <div class="msg" id="giftMsg">اطلب اللي يعجبك من بنانا، على حسابنا.</div>
        <img src="assets/proto-2f1667d0.png" alt="">
      </div>
      <div class="pad"><div class="sec-head"><h2>قيمة الكرت</h2></div></div>
      <div class="amt-row">${[100,200,300,500].map(a=>`<button class="amt-btn num ${amt===a?"sel":""}" data-gamt="${a}">${a}</button>`).join("")}</div>
      <div class="pad"><div class="field"><label>أو قيمة تانية (جنيه)</label>
        <input id="giftCustom" inputmode="numeric" placeholder="مثال: 150" value="${[100,200,300,500].includes(amt)?"":amt}"></div></div>
      <div class="pad"><div class="sec-head"><h2>تصميم الكرت</h2></div></div>
      <div class="design-row">
        <button class="design-btn d1 ${design==="d1"?"sel":""}" data-design="d1">برتقالي بنانا</button>
        <button class="design-btn d2 ${design==="d2"?"sel":""}" data-design="d2">بني فاخر</button>
        <button class="design-btn d3 ${design==="d3"?"sel":""}" data-design="d3">أخضر النيل</button>
      </div>
      <div class="pad">
        <div class="field"><label>اسم اللي هتهديه</label><input id="giftName" placeholder="مثال: ماما / أحمد / سارة"></div>
        <div class="field"><label>رسالتك (اختياري)</label><textarea id="giftText" placeholder="كل سنة وانت طيب…"></textarea></div>
      </div>
      <div class="cta-wrap"><button class="btn-main" id="giftBuy">اعمل كرت هدية تجريبي · <span class="num">${money(amt)} ${t("egp")}</span></button>
      <div class="pad"><p style="color:var(--muted);font-size:12.5px;line-height:1.8;margin:8px 0 0">وضع تجريبي محلي: مفيش دفع حقيقي بيحصل، والكرت بيتحفظ على جهازك لحد ما كروت الهدايا تتربط بالسيرفر.</p></div></div>
      <div class="pad"><div class="sec-head"><h2>عندك كرت هدية؟</h2></div></div>
      <div class="promo-box" style="margin-top:0"><h3>استبدل الكود في محفظتك</h3>
        <div class="promo-input" id="giftRedeemWrap">
          <input id="giftRedeemIn" placeholder="GIFT-XXXXXX" autocomplete="off">
          <button id="giftRedeemBtn">استبدال</button>
        </div>
        <p style="color:var(--muted);font-size:12.5px;margin:11px 2px 0;line-height:1.7">كروت الهدايا تجريبية ولسه غير مفعّلة: مش هتتخصم من أي طلب لحد ما تتربط بالسيرفر.</p>
      </div>
      ${S.giftCards.length?`<div class="pad"><div class="sec-head"><h2>كروتك</h2><span class="latin">My cards</span></div></div>
      <div class="x-card" style="margin-top:0">${S.giftCards.map(g=>`<div class="gift-card-line">
        <span class="x-ic">${I.gift}</span>
        <span class="info"><h4>${esc(g.code)}</h4>
          <p>${g.sent?"أهديته إلى":"هدية من"} ${esc(g.sent?g.to:g.from)} · تجريبي غير مفعّل</p></span>
        <span class="bal num">${money(g.balance)} ${t("egp")}</span></div>`).join("")}</div>`:""}
      <div style="height:26px"></div>`;
    bindBack(el);
    const preview=el.querySelector("#giftPreview");
    const syncPreview=()=>{
      el.querySelector("#giftAmt").innerHTML=money(amt)+" "+t("egp");
      const name=el.querySelector("#giftName").value.trim();
      el.querySelector("#giftTo").textContent=name?"إلى "+name:"لأغلى الناس في الأقصر";
      const msg=el.querySelector("#giftText").value.trim();
      el.querySelector("#giftMsg").textContent=msg||"اطلب اللي يعجبك من بنانا، على حسابنا.";
      el.querySelector("#giftBuy").innerHTML=`اعمل كرت هدية تجريبي · <span class="num">${money(amt)} ${t("egp")}</span>`;
    };
    el.querySelectorAll("[data-gamt]").forEach(b=>b.onclick=()=>{amt=+b.dataset.gamt;
      el.querySelectorAll("[data-gamt]").forEach(x=>x.classList.toggle("sel",x===b));
      el.querySelector("#giftCustom").value="";syncPreview();});
    el.querySelector("#giftCustom").oninput=e=>{
      const v=parseInt(e.target.value.replace(/\D/g,""))||0;
      if(v>0){amt=v;el.querySelectorAll("[data-gamt]").forEach(x=>x.classList.toggle("sel",+x.dataset.gamt===amt));syncPreview();}
    };
    el.querySelectorAll("[data-design]").forEach(b=>b.onclick=()=>{
      design=b.dataset.design;preview.className="gift-preview rise "+design;
      el.querySelectorAll("[data-design]").forEach(x=>x.classList.toggle("sel",x===b));
    });
    el.querySelector("#giftName").oninput=syncPreview;
    el.querySelector("#giftText").oninput=syncPreview;
    el.querySelector("#giftBuy").onclick=e=>{
      const name=el.querySelector("#giftName").value.trim();
      if(!(amt>0)){toast("اختار قيمة الكرت الأول");return;}
      if(!name){toast("اكتب اسم اللي هتهديه");el.querySelector("#giftName").focus();return;}
      e.currentTarget.disabled=true;e.currentTarget.textContent="بنجهّز الهدية…";
      setTimeout(()=>{
        sentCard={code:"GIFT-"+Math.random().toString(36).slice(2,8).toUpperCase(),
          balance:amt,amount:amt,design,from:S.user.name,to:name,
          msg:el.querySelector("#giftText").value.trim(),sent:true};
        S.giftCards.unshift(sentCard);
        draw();toast("اتعمل كرت تجريبي غير مفعّل لـ "+name);
      },850);
    };
    el.querySelector("#giftRedeemBtn").onclick=()=>{
      const inp=el.querySelector("#giftRedeemIn");
      const card=redeemGift(inp.value);
      if(!card){
        const w=el.querySelector("#giftRedeemWrap");
        w.classList.add("shake");setTimeout(()=>w.classList.remove("shake"),500);
        toast("الكود ده مش شغال أو رصيده خلص");return;
      }
      toast("كروت الهدايا تجريبية ولسه غير مفعّلة على السيرفر — الرصيد ما اتضافش");
    };
  }
  draw();
};
/* ===== 5) SMART REORDER + 8) ADDRESS SWITCHER + home entries ===== */
function smartSuggestions(){
  const freq={};
  S.orders.forEach(o=>o.items.forEach(it=>{
    if(it.i==null) return;
    const k=(it.storeId||o.storeId)+":"+it.i; freq[k]=(freq[k]||0)+(it.q||1);
  }));
  const last=S.orders.find(o=>o.status==="done")||S.orders[0];
  const lastKeys=new Set(last?last.items.filter(it=>it.i!=null).map(it=>(it.storeId||last.storeId)+":"+it.i):[]);
  let picks=Object.entries(freq).filter(([k])=>!lastKeys.has(k))
    .sort((a,b)=>b[1]-a[1]).map(([k])=>{const [sid,i]=k.split(":");return {sid,i:+i};})
    .filter(x=>{const st=storeById(x.sid);return st&&st.products[x.i];});
  if(picks.length<4&&last){
    const s=storeById(last.storeId);
    s.products.forEach((p,i)=>{if(!lastKeys.has(last.storeId+":"+i)&&!picks.some(x=>x.sid===last.storeId&&x.i===i))picks.push({sid:last.storeId,i});});
  }
  return picks.slice(0,6);
}
function addressSwitcherSheet(){
  const sel=S.addresses.find(a=>a.id===S.selAddr);
  const sh=openSheet(`<h2>التوصيل إلى</h2><p class="sub">اختار عنوانك المحفوظ أو حدّد موقعك على الخريطة.</p>
    ${S.addresses.map(a=>`<div class="addr-card ${S.selAddr===a.id?"sel":""}" style="margin-inline:0;width:100%" data-switchaddr="${esc(a.id)}" role="button" tabindex="0">
      <span class="ic">${I.pin}</span>
      <span style="flex:1;min-width:0"><h4>${esc(a.label)} · ${esc(a.area)}</h4><p>${esc(a.detail)}</p></span>
      <span class="radio-dot"></span></div>`).join("")}
    <button class="area-opt ${S.area==="الكل"?"sel":""}" id="switchAll">${I.globe.replace("<svg",'<svg style="width:19px;height:19px;color:var(--orange)"')}
      ${t("allAreas")}<span class="cnt num">${DATA.total_stores} ${t("storesCount")}</span></button>
    <div class="acts">
      <button class="btn-ghost" id="switchMap">اختار من الخريطة</button>
      <button class="btn-main" id="switchAdd">+ عنوان جديد</button>
    </div>`);
  sh.querySelectorAll("[data-switchaddr]").forEach(c=>c.onclick=()=>{
    const a=S.addresses.find(x=>String(x.id)===String(c.dataset.switchaddr));
    if(!a) return;
    S.selAddr=a.id;
    /* catalogue areas only, else the home list empties */
    S.area = AREAS.includes(a.area) ? a.area
      : (String(a.area||"").includes("الغربي") ? "البر الغربي" : "الأقصر");
    closeSheet();
    skeletonThen(()=>go("home",{replace:true}));
    toast("التوصيل إلى "+a.label+" · "+a.area);
  });
  sh.querySelector("#switchAll").onclick=()=>{
    S.area="الكل";closeSheet();skeletonThen(()=>go("home",{replace:true}));
    toast("بنعرض متاجر الأقصر كلها");
  };
  sh.querySelector("#switchAdd").onclick=()=>addressFormSheet(()=>go("home",{replace:true}));
  sh.querySelector("#switchMap").onclick=()=>mapPickerSheet(area=>{
    addressFormSheet(()=>go("home",{replace:true}));
    const sh2=document.querySelector(".sheet");
    if(sh2){sh2.querySelector("#afArea").value=area;
      sh2.querySelector("#afDetail").value="نقطة محددة على الخريطة — "+area+"، الأقصر";}
    toast("اتحددت منطقتك: "+area);
  });
}
const _home=renderers.home;
renderers.home=el=>{
  _home(el);
  /* address quick-switcher in header */
  const areaBtn=el.querySelector("#areaBtn");
  if(areaBtn){
    const sel=S.addresses.find(a=>a.id===S.selAddr);
    if(sel&&S.area!=="الكل"){
      const b=areaBtn.querySelector("b");
      if(b) b.innerHTML=esc(sel.label)+" · "+esc(sel.area)+" "+I.chevD;
    }
    areaBtn.onclick=addressSwitcherSheet;
  }
  /* second quick-actions row */
  const qr=el.querySelector(".quick-row2");
  if(qr){
    const row2=document.createElement("div");
    row2.className="quick-row2 x-row2";
    row2.innerHTML=`
      <button class="quick-act" onclick="go('group')"><span class="ic">${I.users}</span>طلب جماعي</button>
      <button class="quick-act" onclick="go('scheduled')"><span class="ic">${I.clock}</span>طلبات مجدولة</button>
      <button class="quick-act" onclick="go('gift')"><span class="ic">${I.gift}</span>كروت هدايا</button>
      <button class="quick-act" onclick="go('loyalty')"><span class="ic">${I.crown}</span>نقاطي ومستواي</button>`;
    qr.after(row2);
  }
  /* smart reorder: rename strip + suggestions from history */
  const strip=el.querySelector(".reorder-strip");
  if(strip){
    const h3=strip.querySelector("h3");
    const last=S.orders.find(o=>o.status==="done")||S.orders[0];
    if(h3&&last) h3.textContent="اطلب زي آخر مرة من "+(storeById(last.storeId)||{}).name;
    const btn=strip.querySelector("#reorderHome");
    if(btn) btn.textContent="اطلب زي آخر مرة";
    const picks=smartSuggestions();
    if(picks.length){
      const wrap=document.createElement("div");
      wrap.innerHTML=`<div class="pad"><div class="sec-head" style="margin-bottom:2px"><div>
          <span class="latin">For you</span><h2>مقترحات على ذوقك</h2></div></div></div>
        <div class="sugg-row">${picks.map(({sid,i})=>{const st=storeById(sid),p=st.products[i];return `
          <div class="sugg-card rise"><img src="${esc(prodImg(p,st))}" alt="" loading="lazy">
            <h4>${esc(p.name)}</h4><p>${esc(st.name)}</p>
            <div class="sugg-foot"><b class="num">${money(p.price)} ${t("egp")}</b>
            <button class="sugg-add" data-sugg="${sid}:${i}" aria-label="${t("add")}">${I.plus}</button></div>
          </div>`;}).join("")}</div>`;
      strip.after(wrap);
      wrap.querySelectorAll("[data-sugg]").forEach(b=>b.onclick=()=>{
        const [sid,i]=b.dataset.sugg.split(":");
        if(addToCart(sid,+i,1,b)) toast("اتضاف للسلة من "+(storeById(sid)||{}).name);
      });
    }
  }
};

/* ===== store page: group CTA + full store info page ===== */
const _store=renderers.store;
renderers.store=(el,opts)=>{
  _store(el,opts);
  const s=storeById(opts.storeId||currentStoreId);
  const info=el.querySelector("#storeInfo");
  if(info) info.onclick=()=>go("storeInfo",{storeId:s.id});
  const head=el.querySelector(".store-head-card");
  if(head&&s.is_open){
    const cta=document.createElement("div");
    cta.className="group-cta rise";
    cta.innerHTML=`<span class="x-ic">${I.users}</span>
      <div class="info"><h3>طلب جماعي مع صحابك</h3><p>ابعت اللينك، كل واحد يضيف طلبه، والفاتورة تتقسم تلقائيًا.</p></div>
      <button id="storeGroupBtn">ابدأ طلب جماعي</button>`;
    const anchor=el.querySelector(".closed-banner")||head;
    anchor.after(cta);
    cta.querySelector("#storeGroupBtn").onclick=()=>{createGroup(s.id);go("group");};
  }
};

/* ===== 7) product sheet nutrition & allergens ===== */
function nutritionFor(p,s){ return null; /* no real nutrition data from stores yet */ }
const _productSheet=productSheet;
productSheet=function(s,idx,rerender){
  _productSheet(s,idx,rerender);
  const nut=nutritionFor(s.products[idx],s);
  const sheet=document.querySelector(".sheet");
  if(!nut||!sheet) return;
  const box=document.createElement("div");
  box.className="nutri rise";
  box.innerHTML=`<h3>${I.flame} القيم الغذائية والحساسية</h3>
    <div class="nutri-chips">
      <span class="nutri-chip"><span>سعرات</span> <b class="num">${nut.kcal}</b> <span>سعرة</span></span>
      <span class="nutri-chip"><span>بروتين</span> <b class="num">${nut.protein}</b> <span>جم</span></span>
      ${nut.allergens.length
        ?nut.allergens.map(a=>`<span class="nutri-chip warn"><span>يحتوي على</span> <span>${a}</span></span>`).join("")
        :`<span class="nutri-chip ok">اسأل المتجر عن مسببات الحساسية</span>`}
    </div>
    <p style="color:var(--muted);font-size:11.5px;margin:11px 2px 0;line-height:1.7">قيم تقريبية للوجبة الواحدة. لو عندك حساسية معينة، اكتبها في ملاحظات الطلب.</p>`;
  const acts=sheet.querySelector(".acts");
  if(acts) acts.before(box); else sheet.appendChild(box);
};
/* ===== cart: scheduling creates entries + scheduled-edit save ===== */
const _cart=renderers.cart;
renderers.cart=el=>{
  _cart(el);
  if(S.editingScheduled&&cartCount()>0){
    const entry=S.scheduled.find(x=>x.id===S.editingScheduled);
    const banner=document.createElement("div");
    banner.className="edit-banner rise";
    banner.innerHTML=`<p>بتعدّل أصناف طلبك المجدول${entry?" ("+esc(entry.slot)+")":""}. احفظ التعديلات لما تخلص.</p>
      <button id="saveSchedEdit">حفظ التعديلات</button>`;
    const top=el.querySelector(".topbar");
    if(top) top.after(banner);
    banner.querySelector("#saveSchedEdit").onclick=()=>{
      if(entry){
        entry.storeId=S.cart.storeId;
        entry.items=Object.entries(S.cart.items).map(([i,q])=>({i:+i,q}));
        entry.total=scheduledTotal(entry);
      }
      S.editingScheduled=null;
      S.cart={storeId:null,items:{}};S.cart2={storeId:null,items:{}};S.promos.clear();refreshBadge(false);updateSticky();
      toast("اتحفظت تعديلات الطلب المجدول");
      go("scheduled",{replace:true});
    };
  }
  const sb=el.querySelector("#schedBtn");
  if(sb) sb.onclick=()=>{
    if(cartCount()===0){go("scheduled");return;}
    slotSheet(S.slot,slot=>{
      S.slot=slot;
      /* no scheduled entry yet: it is created once, when the order is
         actually placed — a slot picked then abandoned is not an order */
      toast(slot!=="في أسرع وقت"
        ? "ميعاد التوصيل: "+slot+" — هيتأكد مع إتمام الطلب"
        : "طلبك هيوصل في أسرع وقت");
      go("cart",{replace:true});
    });
  };
  if(S.scheduled.length&&cartCount()>0&&!el.querySelector("#schedLink")){
    const link=document.createElement("div");
    link.className="schedule-card";link.id="schedLink";
    link.innerHTML=`<span class="ic">${I.clock}</span>
      <div><h4>عندك <span class="num">${S.scheduled.length}</span> طلب مجدول</h4>
      <p>راجع مواعيدهم أو عدّل أصنافهم من هنا.</p></div>
      <button onclick="go('scheduled')">عرض الكل</button>`;
    const sched=el.querySelector(".schedule-card");
    if(sched) sched.after(link);
  }
};

/* ===== checkout: gift-card redemption + order hooks ===== */
const _checkout=renderers.checkout;
renderers.checkout=el=>{
  _checkout(el);
  if(S.current!=="checkout") return;
  const totalsEl=el.querySelector(".totals");
  if(totalsEl){
    const x=totals();
    const card=S.giftApplied?S.giftCards.find(g=>g.code===S.giftApplied&&!g.sent):null;
    const box=document.createElement("div");
    box.className="promo-box";
    box.innerHTML=`<h3>كرت هدية — تجريبي غير مفعّل</h3>
      <p style="color:var(--muted);font-size:12.5px;line-height:1.7;margin:0 0 10px">كروت الهدايا لسه مش مربوطة بالسيرفر، فمش هتتخصم من إجمالي الطلب. الكابتن هيحصّل الإجمالي المؤكد كاش عند الاستلام.</p>
      ${card&&x.giftUse?`<div class="applied" style="margin-top:0">${I.gift.replace("<svg",'<svg style="width:17px;height:17px"')}
          <span class="code">${esc(card.code)}</span>
          <span><span>خصم</span> <span class="num">${money(x.giftUse)}</span> <span>${t("egp")}</span>${card.balance>x.giftUse?` · <span>هيتبقى</span> <span class="num">${money(card.balance-x.giftUse)}</span> <span>${t("egp")}</span>`:""}</span>
          <button id="giftUnapply" aria-label="إزالة">${I.x}</button></div>`
      :`<div class="promo-input" id="giftCheckoutWrap">
          <input id="giftCheckoutIn" placeholder="GIFT-XXXXXX" autocomplete="off">
          <button id="giftCheckoutBtn">تطبيق</button>
        </div>`}`;
    totalsEl.before(box);
    const applyBtn=box.querySelector("#giftCheckoutBtn");
    if(applyBtn) applyBtn.onclick=()=>{
      const inp=box.querySelector("#giftCheckoutIn");
      const found=redeemGift(inp.value);
      if(!found){
        const w=box.querySelector("#giftCheckoutWrap");
        w.classList.add("shake");setTimeout(()=>w.classList.remove("shake"),500);
        toast("الكود ده مش شغال أو رصيده خلص");return;
      }
      toast("كرت الهدية تجريبي ولسه غير مفعّل — مش هيتخصم من الإجمالي");
    };
    const un=box.querySelector("#giftUnapply");
    if(un) un.onclick=()=>{S.giftApplied=null;go("checkout",{replace:true});};
  }
  const place=el.querySelector("#placeOrder");
  if(place){
    const orig=place.onclick;
    place.onclick=()=>{
      const preOrder=S.lastOrder, preGift=totals().giftUse||0, preCode=S.giftApplied, preSlot=S.slot;
      orig();
      if(S.lastOrder&&S.lastOrder!==preOrder){
        if(preGift>0&&preCode){
          const card=S.giftCards.find(g=>g.code===preCode);
          if(card) card.balance=Math.max(0,card.balance-preGift);
          S.giftApplied=null;
        }
        S.pointsHistory.unshift({pts:S.lastOrder.points,why:"طلب "+S.lastOrder.no+" من "+(storeById(S.lastOrder.storeId)||{}).name,when:"الآن",ic:"box"});
        /* scheduled entry is created once by the real placeOrder */
        S.slot="في أسرع وقت";
      }
    };
  }
};

/* ===== profile / wallet / orders / tracking entries ===== */
const _profile=renderers.profile;
renderers.profile=el=>{
  _profile(el);
  const loyalty=el.querySelector(".loyalty");
  if(loyalty){loyalty.style.cursor="pointer";loyalty.onclick=()=>go("loyalty");}
  const firstList=el.querySelector(".menu-list");
  if(firstList){
    const frag=document.createElement("div");
    frag.innerHTML=`
      <button class="menu-item" onclick="go('scheduled')"><span class="ic">${I.clock}</span><span class="lbl">طلبات مجدولة</span><span class="val num">${S.scheduled.length}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('group')"><span class="ic">${I.users}</span><span class="lbl">طلب جماعي</span><span class="val">${S.group?(S.group.status==="locked"?"في الطريق":"مفتوح"):""}</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('gift')"><span class="ic">${I.gift}</span><span class="lbl">كروت هدايا</span><span class="val num">${money(S.giftCards.reduce((a,g)=>a+(g.sent?0:g.balance),0))} جنيه</span><span class="chev">${I.chevR}</span></button>
      <button class="menu-item" onclick="go('loyalty')"><span class="ic">${I.crown}</span><span class="lbl">نقاطي ومستواي</span><span class="val">${currentTier().cur.name}</span><span class="chev">${I.chevR}</span></button>`;
    const anchor=firstList.querySelector("#mAddr");
    [...frag.children].forEach(node=>firstList.insertBefore(node,anchor));
  }
};
const _wallet=renderers.wallet;
renderers.wallet=el=>{
  _wallet(el);
  const inject=()=>{
    if(!document.body.contains(el)||S.current!=="wallet") return;
    if(el.querySelector("#walletGift")) return;
    const cta=el.querySelector(".cta-wrap");
    if(!cta) return;
    const box=document.createElement("div");
    box.className="promo-box";box.id="walletGift";
    box.innerHTML=`<h3>استبدل كرت هدية</h3>
      <div class="promo-input" id="walletGiftWrap">
        <input id="walletGiftIn" placeholder="GIFT-XXXXXX" autocomplete="off">
        <button id="walletGiftBtn">استبدال</button>
      </div>
      <p style="color:var(--muted);font-size:12.5px;margin:11px 2px 0;line-height:1.7">كروت الهدايا والمحفظة تجريبي غير مفعّل ولسه مش مربوطين بالسيرفر، فمش هيتضاف رصيد ولا هيتخصم مبلغ من أي طلب.</p>`;
    cta.before(box);
    box.querySelector("#walletGiftBtn").onclick=()=>{
      const inp=box.querySelector("#walletGiftIn");
      const card=redeemGift(inp.value);
      if(!card){
        const w=box.querySelector("#walletGiftWrap");
        w.classList.add("shake");setTimeout(()=>w.classList.remove("shake"),500);
        toast("الكود ده مش شغال أو رصيده خلص");return;
      }
      toast("كروت الهدايا تجريبية ولسه غير مفعّلة على السيرفر — الرصيد ما اتضافش");
    };
  };
  inject();
  const obs=new MutationObserver(()=>{if(!document.body.contains(el)){obs.disconnect();return;}inject();});
  obs.observe(el,{childList:true});
};
const _orders=renderers.orders;
renderers.orders=el=>{
  _orders(el);
  if(S.scheduled.length){
    const banner=document.createElement("div");
    banner.className="schedule-card rise";
    banner.innerHTML=`<span class="ic">${I.clock}</span>
      <div><h4>عندك <span class="num">${S.scheduled.length}</span> طلب مجدول</h4>
      <p>أقرب ميعاد: ${esc(S.scheduled[0].slot)} من ${esc((storeById(S.scheduled[0].storeId)||{}).name)}</p></div>
      <button onclick="go('scheduled')">عرض الكل</button>`;
    const top=el.querySelector(".topbar");
    if(top) top.after(banner);
  }
};
const _tracking=renderers.tracking;
renderers.tracking=el=>{
  _tracking(el);
  const o=S.lastOrder;
  if(o&&o.group&&o.members){
    const strip=document.createElement("div");
    strip.className="x-card rise";
    strip.innerHTML=`<h3>طلب جماعي — الكل بيتابع</h3>
      <div class="members-row" style="margin-top:13px">
        ${o.members.map(m=>`<div class="member pop-in">
          ${avatarHtml(m.name,m.color,"",true)}
          <b>${esc(m.name)}</b><span>بيتابع</span></div>`).join("")}
      </div>
      <p class="sub2">كل أعضاء الطلب شايفين نفس التتبع لحظة بلحظة لحد ما يوصل.</p>`;
    const eta=el.querySelector(".eta-card");
    if(eta) eta.after(strip); else el.appendChild(strip);
  }
};
/* ===== English for cycle 1 ===== */
Object.assign(EN_DICT,{
  "طلب جماعي":"Group order","طلبات مجدولة":"Scheduled orders","كروت هدايا":"Gift cards","نقاطي ومستواي":"My points & tier",
  "مفتوح للإضافات":"Open for additions","اتقفل واتطلب":"Locked & ordered","انسخ اللينك":"Copy link",
  "مشاركة الطلب مع صحابك لسه قيد التفعيل على السيرفر — دلوقتي الأصناف اللي بتضيفها انت بس هي اللي هتتطلب. انت المضيف وانت اللي هتأكد الطلب.":"Send the link to your friends and each one adds their own items. You're the host and you confirm the order.",
  "(المضيف)":"(Host)","انت (المضيف)":"You (Host)","مستنيين":"Waiting","صحابك":"for friends",
  "الطلب اتقفل واتأكد — الكل يقدر يتابع الكابتن لحظة بلحظة.":"The order is locked and confirmed — everyone can track the captain live.",
  "ابدأ طلب جماعي جديد":"Start a new group order","ضيف طلبك انت":"Add your own picks","آخر الإضافات":"Latest additions",
  "تقسيم الفاتورة":"Split the bill","كل واحد يدفع قيمة طلبه + نصيبه من رسوم التوصيل بالتساوي.":"Everyone pays for their own items plus an equal share of the delivery fee.",
  "اقفل الطلب وادفع ·":"Lock & pay ·","إلغاء الطلب الجماعي":"Cancel group order","إلغاء الطلب الجماعي؟":"Cancel the group order?",
  "إضافات صحابك هتتلغي واللينك هيقف.":"Your friends' additions will be cancelled and the link will stop working.",
  "أيوه، إلغاء":"Yes, cancel","لا، كمّل":"No, keep going","اتلغى الطلب الجماعي":"Group order cancelled",
  "اطلبوا مع بعض، وادفعوا بالتقسيم":"Order together, split the bill",
  "ابدأ طلب جماعي من أي متجر، ابعت اللينك لصحابك، وكل واحد يضيف اللي يعجبه. الفاتورة بتتقسم تلقائيًا.":"Start a group order from any store, send the link to your friends, and everyone adds what they like. The bill splits automatically.",
  "اختار متجر تبدأ منه":"Pick a store to start from","بدأت الطلب الجماعي":"started the group order",
  "انضم للطلب الجماعي":"joined the group order","ضافت":"added","انت":"You","سارة":"Sara","محمود":"Mahmoud","نور":"Nour",
  "لينك الطلب الجماعي اتنسخ — ابعته لصحابك":"Group order link copied — send it to your friends",
  "اتقفل الطلب الجماعي — الكل بيتابع التوصيل":"Group order locked — everyone is tracking the delivery",
  "طلب جماعي مع صحابك":"Group order with friends","كل واحد يضيف طلبه والفاتورة تتقسم تلقائيًا.":"Everyone adds their items and the bill splits automatically.",
  "ابدأ طلب جماعي":"Start group order","ابعت اللينك، كل واحد يضيف طلبه، والفاتورة تتقسم تلقائيًا.":"Send the link, everyone adds their items, and the bill splits automatically.",
  "طلب جماعي — الكل بيتابع":"Group order — everyone is tracking","بيتابع":"tracking",
  "كل أعضاء الطلب شايفين نفس التتبع لحظة بلحظة لحد ما يوصل.":"All group members see the same live tracking until it arrives.",
  "مجدول":"Scheduled","طلباتك اللي هتتجهز على ميعادها بالظبط. تقدر تغيّر الميعاد أو تعدّل الأصناف أو تلغي في أي وقت قبل التحضير.":"Orders prepared exactly on time. Change the time, edit the items, or cancel any time before preparation.",
  "غيّر الميعاد":"Change time","عدّل الأصناف":"Edit items","إلغاء الطلب":"Cancel order",
  "مفيش طلبات مجدولة":"No scheduled orders","جدول طلبك من السلة وهنجهّزه على الميعاد اللي تختاره.":"Schedule your order from the cart and we'll prepare it at the time you choose.",
  "اختار ميعاد مجدول أو إلغي الطلب":"Pick a scheduled time or cancel the order",
  "سلتك فيها طلب تاني":"Your cart has another order","هنفضّي السلة الحالية ونحمّل أصناف الطلب المجدول عشان تعدّلها.":"We'll clear your current cart and load the scheduled order's items so you can edit them.",
  "تمام، حمّل الأصناف":"OK, load the items","لا، خلّيها":"No, keep it","عدّل الأصناف واحفظ التعديلات":"Edit the items and save your changes",
  "إلغاء الطلب المجدول؟":"Cancel the scheduled order?","أيوه، إلغاء الطلب":"Yes, cancel the order","لا، خلّيه":"No, keep it",
  "اتلغى الطلب المجدول":"Scheduled order cancelled","حفظ التعديلات":"Save changes","اتحفظت تعديلات الطلب المجدول":"Scheduled order changes saved",
  "طلبك هيوصل في أسرع وقت":"Your order will arrive as soon as possible","عندك":"You have","طلب مجدول":"scheduled orders",
  "راجع مواعيدهم أو عدّل أصنافهم من هنا.":"Review their times or edit their items here.","عرض الكل":"View all",
  "اختار الميعاد اللي يناسبك وهنجهّز طلبك عليه.":"Pick the time that suits you and we'll prepare your order for it.",
  "نقاط بنانا":"BANANA points","وصلت لأعلى مستوى — استمتع بمزايا البلاتيني في كل طلب.":"You've reached the top level — enjoy Platinum perks on every order.",
  "نقطة من نقاطك هتنتهي صلاحيتها يوم":"of your points expire on","31 ديسمبر":"December 31",". اطلب قبلها عشان متضيعش عليك.":". Order before then so you don't lose them.",
  "مستويات الولاء":"Loyalty tiers","برونزي":"Bronze","فضي":"Silver","ذهبي":"Gold","بلاتيني":"Platinum","من":"From",
  "مستواك الحالي":"Your current tier","تم الوصول":"Reached","سجل النقاط":"Points history","اطلب واكسب نقاط":"Order & earn points",
  "نقطة مع كل 10 جنيه في طلبك":"1 point for every EGP 10 in your order","عروض أسبوعية حصرية للأعضاء":"Exclusive weekly member offers",
  "تتبع طلبك لحظة بلحظة":"Live order tracking","كل مزايا البرونزي":"All Bronze benefits","خصم 10 جنيه شهريًا على طلبك":"EGP 10 off monthly",
  "أولوية في أوقات الذروة":"Priority at peak times","كل مزايا الفضي":"All Silver benefits",
  "توصيل مجاني على الطلبات فوق 150 جنيه":"Free delivery on orders over EGP 150","هدية عيد ميلاد من بنانا":"A birthday gift from BANANA",
  "كل مزايا الذهبي":"All Gold benefits","توصيل مجاني دائمًا بدون حد أدنى":"Always free delivery, no minimum",
  "دعم أولوية على مدار اليوم":"Priority support all day","دعوات لتجربة متاجر جديدة قبل الكل":"Early invites to try new stores",
  "مكافأة دعوة صديق":"Friend invite reward","نقاط ترحيبية ومشتريات سابقة":"Welcome points & past orders",
  "منذ ٣ أيام":"3 days ago","منذ أسبوعين":"2 weeks ago","الشهر اللي فات":"Last month",
  "صور من المتجر":"Store photos","الأحد":"Sunday","الاثنين":"Monday","الثلاثاء":"Tuesday","الأربعاء":"Wednesday",
  "الخميس":"Thursday","الجمعة":"Friday","السبت":"Saturday","النهارده":"Today","الموقع":"Location",
  "معلومات التوصيل":"Delivery info","وقت التوصيل المتوقع":"Estimated delivery time","من تأكيد الطلب":"from order confirmation",
  "مناطق التوصيل":"Delivery areas","مدينة الأقصر والكرنك والبر الغربي":"Luxor City, Karnak and the West Bank",
  "تصفّح المنيو واطلب":"Browse the menu & order","١٢ ظهرًا – ١٢ منتصف الليل":"12 PM – 12 midnight",
  "كروت هدايا بنانا":"BANANA gift cards","الهدية جاهزة للإرسال":"Your gift is ready to send","كرت بقيمة":"A card worth","لـ":"for",
  ". ابعت له الكود وهيقدر يستخدمه في أي طلب.":". Send them the code and they can use it on any order.",
  "كود كرت الهدية":"Gift card code","انسخ الكود وابعته":"Copy the code & send it","اشتري كرت تاني":"Buy another card",
  "لأغلى الناس في الأقصر":"For someone special in Luxor","قيمة الكرت":"Card value","أو قيمة تانية (جنيه)":"Or another value (EGP)",
  "تصميم الكرت":"Card design","برتقالي بنانا":"BANANA orange","بني فاخر":"Luxury brown","أخضر النيل":"Nile green",
  "اسم اللي هتهديه":"Recipient's name","مثال: ماما / أحمد / سارة":"e.g. Mom / Ahmed / Sara","رسالتك (اختياري)":"Your message (optional)",
  "كل سنة وانت طيب…":"Happy birthday…","اطلب اللي يعجبك من بنانا، على حسابنا.":"Order whatever you like from BANANA, on us.",
  "اشتري وابعت الكرت ·":"Buy & send the card ·","عندك كرت هدية؟":"Got a gift card?","استبدل الكود في محفظتك":"Redeem the code into your wallet",
  "استبدال":"Redeem","جرّب كود الترحيب":"Try the welcome code","بقيمة 100 جنيه، أو استخدم الكرت مباشرة عند إتمام الطلب.":"worth EGP 100, or use the card directly at checkout.",
  "كروتك":"Your cards","أهديته إلى":"You gifted it to","هدية من":"Gift from","متاح للاستخدام":"Available to use",
  "تم استخدامه بالكامل":"Fully used","اختار قيمة الكرت الأول":"Pick the card value first","اكتب اسم اللي هتهديه":"Enter the recipient's name",
  "بنجهّز الهدية…":"Preparing your gift…","كود كرت الهدية اتنسخ":"Gift card code copied",
  "الكود ده مش شغال أو رصيده خلص":"That code doesn't work or its balance is used up",
  "كرت هدية":"Gift card","هيتبقى":"remaining","استبدل كرت هدية":"Redeem a gift card",
  "رصيد الكرت بيتحول لمحفظة بنانا فورًا. أو":"The card balance moves to your BANANA wallet instantly. Or",
  "اشتري كرت هدية":"buy a gift card","لحد بتحبه.":"for someone you love.","مفتوح":"Open",
  "القيم الغذائية والحساسية":"Nutrition & allergens","سعرات":"Calories","سعرة":"kcal","بروتين":"Protein","جم":"g",
  "يحتوي على":"Contains","جلوتين":"gluten","ألبان":"dairy","بيض":"egg","مأكولات بحرية":"seafood","مكسرات":"nuts","صويا":"soy",
  "لا يحتوي على مسببات حساسية شائعة":"No common allergens",
  "قيم تقريبية للوجبة الواحدة. لو عندك حساسية معينة، اكتبها في ملاحظات الطلب.":"Approximate values per serving. If you have an allergy, mention it in your order notes.",
  "مقترحات على ذوقك":"Picked for you","اطلب زي آخر مرة":"Order like last time",
  "اختار عنوانك المحفوظ أو حدّد موقعك على الخريطة.":"Pick a saved address or pin your location on the map.",
  "أهلًا بيك عندنا!":"Welcome in!",
  "بنجهّز طلبك طازة وبعناية من الرف لباب البيت.":"We pack your order fresh and with care, from the shelf to your door.",
  "طلبك بيتجهّز بحب ويوصلك سخن وطازة لباب البيت.":"Your order is made with love and arrives hot and fresh at your door.",
  "فريق بنانا":"BANANA team",
  "الشيف بيجهّز طلبك سخن وطازة، ويوصلك لباب البيت.":"Our chef cooks your order hot and fresh, delivered to your door.",
  "الصيدلانية بتراجع طلبك وروشتتك بعناية قبل التوصيل.":"Our pharmacist reviews your order and prescription with care before delivery.",
  "الصيدلانية جاهزة تراجع روشتتك":"Our pharmacist is ready to review your prescription",
  "فريق بنانا معاك":"The BANANA team is with you",
  "كابتن سارة":"Captain Sara","بنتصل بكابتن سارة…":"Calling Captain Sara…"
});
EN_PATTERNS.push(
  [/^(.+) انضم للطلب الجماعي$/,function(m,n){return (EN_DICT[n]||n)+" joined the group order";}],
  [/^طلب جماعي (BN-\d+)$/,"Group order $1"],
  [/^طلب (BN-\d+) من (.+)$/,"Order $1 from $2"],
  [/^طلب من (.+)$/,"Order from $1"],
  [/^اتغيّر ميعاد الطلب إلى (.+)$/,function(m,a){return "Order time changed to "+(EN_DICT[a]||a);}],
  [/^طلبك من (.+) \((.+)\) هيتلغي ومش هيتجهّز\.$/,function(m,n,a){return "Your order from "+n+" ("+(EN_DICT[a]||a)+") will be cancelled and won't be prepared.";}],
  [/^بتعدّل أصناف طلبك المجدول \((.+)\)\. احفظ التعديلات لما تخلص\.$/,function(m,a){return "You're editing your scheduled order ("+(EN_DICT[a]||a)+"). Save your changes when you're done.";}],
  [/^اتجدول طلبك: (.+) — هتلاقيه في الطلبات المجدولة$/,function(m,a){return "Your order is scheduled: "+(EN_DICT[a]||a)+" — find it in Scheduled orders";}],
  [/^أقرب ميعاد: (.+) من (.+)$/,function(m,a,n){return "Next up: "+(EN_DICT[a]||a)+" from "+n;}],
  [/^انت في المستوى (.+)$/,function(m,a){return "You're at "+(EN_DICT[a]||a)+" level";}],
  [/^كرت الهدية جاهز لـ (.+)$/,"Gift card is ready for $1"],
  [/^اتضاف ([\d,.]+) جنيه لمحفظتك$/,"EGP $1 added to your wallet"],
  [/^اتخصم ([\d,.]+) جنيه من كرت الهدية$/,"EGP $1 taken off your gift card"],
  [/^إلى (.+)$/,"To $1"],
  [/^اطلب زي آخر مرة من (.+)$/,"Order like last time from $1"],
  [/^التوصيل إلى (.+) · (.+)$/,function(m,l,a){return "Delivering to "+(EN_DICT[l]||l)+" · "+enArea(a);}]
);
