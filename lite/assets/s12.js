
/* ===== cycle 2: BANANA+ + family accounts + accessibility ===== */
I.shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 5.8v5.4c0 4.6 3 7.8 7 9.8 4-2 7-5.2 7-9.8V5.8z"/><path d="m9 11.6 2.2 2.2L15.4 9.6"/></svg>';
I.contrast='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="8.6"/><path d="M12 3.4a8.6 8.6 0 0 1 0 17.2z" fill="currentColor" stroke="none"/></svg>';
I.pause='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg>';
I.textSize='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19 9.5 5 15 19M6 14.5h7M16.5 19l2.7-7 2.7 7M17.6 16.4h3.2"/></svg>';

S.plus={active:false,paused:false,plan:null,renewAt:null,pausedAt:null,saved:0,orders:0};
S.family={
  wallet:0,
  members:[
    {id:1,name:"انت",role:"ولي الأمر",child:false,limit:null,color:AV_COLORS[0],canOrder:true,useWallet:true}
  ],
  approvals:[],
  history:[],
  settings:{approval:true,notify:true}
};
S.a11y={font:1,contrast:false};
const PLUS_PLANS={
  weekly:{id:"weekly",name:"أسبوعي",price:49,days:7,per:"7 جنيه في اليوم",note:"مناسب لو بتطلب مرتين تلاتة في الأسبوع."},
  monthly:{id:"monthly",name:"شهري",price:149,days:30,per:"أقل من 5 جنيه في اليوم",note:"الأوفر لو طلباتك منتظمة طول الشهر.",tag:"الأكثر اختيارًا"}
};
const MONTHS_AR=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function fmtDate(ts){const d=new Date(ts);return d.getDate()+" "+MONTHS_AR[d.getMonth()]+" "+d.getFullYear();}
function plusOn(){if(S.plus.active&&!S.plus.paused&&S.plus.renewAt&&Date.now()>=S.plus.renewAt){/* period ended (paused time already extends renewAt on resume): stop free delivery */S.plus.active=false;S.plus.plan=null;S.plus.renewAt=null;if(typeof persistDemo==="function")persistDemo();}return S.plus.active&&!S.plus.paused;}

/* --- Plus-aware totals: free delivery, gift cap recomputed --- */
const _totals2=totals;
totals=function(){
  const x=_totals2();
  /* BANANA+ is experimental until it exists on the server: it must
     not zero the delivery fee locally while the captain collects the
     server total in cash. */
  return Object.assign({},x,{plusFree:false,plusSaved:0});
};
totalsHtml=function(){
  const x=totals();
  const slots=cartSlots();
  /* dual-store rows must survive the gift/Plus wrappers: each store's
     subtotal and fee, then the 10% one-captain discount, then the fee due */
  const perStore=x.dual?slots.map(sl=>{
    const st=storeById(sl.storeId);
    return `<div class="row"><span>${esc(st?st.name:"متجر")}</span><b class="num">${money(slotSubtotal(sl))} ${t("egp")}</b></div>`;
  }).join(""):"";
  const feeRows=x.dual
    ?slots.map((sl,i)=>`<div class="row"><span>توصيل ${esc((storeById(sl.storeId)||{}).name||"متجر")}</span><b class="num">${money(x.feeParts[i])} ${t("egp")}</b></div>`).join("")
      +(x.del>0
        ?`<div class="row disc"><span>خصم 10% طلب مزدوج — كابتن واحد للمكانين</span><b class="num">−${money(x.feeDisc)} ${t("egp")}</b></div>`
        :x.plusFree
          ?`<div class="row disc"><span>خصم الطلب المزدوج وBANANA+</span><b class="num">−${money(x.rawFee)} ${t("egp")}</b></div>`
          :`<div class="row disc"><span>خصم الطلب المزدوج والتوصيل المجاني</span><b class="num">−${money(x.rawFee)} ${t("egp")}</b></div>`)
      +`<div class="row"><span>${x.plusFree?"توصيل BANANA+":t("delivery")+" (بعد الخصم)"}</span><b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>${x.plusSaved?` <s style="color:var(--muted);font-size:12.5px">${money(x.plusSaved)}</s>`:""}`:`${money(x.del)} ${t("egp")}`}</b></div>`
    :`<div class="row"><span>${x.plusFree?"توصيل BANANA+":t("delivery")}</span>
      <b class="num">${x.del===0?`<span style="color:var(--green)">${t("free")}</span>${x.plusSaved?` <s style="color:var(--muted);font-size:12.5px">${money(x.plusSaved)}</s>`:""}`:`${money(x.del)} ${t("egp")}`}</b></div>`;
  return `<div class="totals">
    ${perStore}
    <div class="row"><span>${t("subtotal")}</span><b class="num">${money(x.sub)} ${t("egp")}</b></div>
    ${x.disc?`<div class="row disc"><span>${t("discount")} ${promoDiscCodes().join(" + ")||"LUXOR15"}</span><b class="num">−${money(x.disc)} ${t("egp")}</b></div>`:""}
    ${feeRows}
    ${x.giftUse?`<div class="row disc"><span>كرت هدية</span><b class="num">−${money(x.giftUse)} ${t("egp")}</b></div>`:""}
    <div class="row grand"><span>${t("total")}</span><b class="num">${money(x.total)} ${t("egp")}</b></div>
  </div>`;
};
/* family wallet as a payment method */
if(!PAYS.some(p=>p[0]==="family")) PAYS.push(["family","محفظة العائلة — تجريبي غير مفعّل","لسه مش مربوطة بالسيرفر، الدفع كاش عند الاستلام",I.users]);

/* ===== BANANA+ screen ===== */
renderers.plus=el=>{
  const p=S.plus, plan=p.plan?PLUS_PLANS[p.plan]:null;
  let sel=p.plan||"monthly";
  el.innerHTML=`
    <div class="topbar">${backBtn()}<h1>${L('BANANA+','BANANA+')}</h1></div>
    <div class="plus-hero rise">
      <span class="latin">BANANA+</span>
      <h1>${p.active?"BANANA+ تجريبي — غير مفعّل على السيرفر":"BANANA+ — تجريبي غير مفعّل"}</h1>
      <p>${p.active
        ?"الاشتراك المحلي القديم مش مربوط بالسيرفر، فمش هيصفّر رسوم التوصيل. الكابتن هيحصّل إجمالي السيرفر كاش عند الاستلام لحد ما Plus يتفعّل رسميًا."
        :"دي معاينة تجريبية لخطط BANANA+. الاشتراك والدفع والتوصيل المجاني لسه غير مفعّلين على السيرفر."}</p>
      ${p.active?`<div class="plus-status">
        <div><b>${plan.name}</b><span>خطتك الحالية</span></div>
        <div><b class="num">${money(p.saved)} ${t("egp")}</b><span>وفّرتها لحد دلوقتي</span></div>
        <div><b class="num">${p.orders}</b><span>طلب بتوصيل مجاني</span></div>
        <div><b>${fmtDate(p.renewAt)}</b><span>${p.paused?"نهاية الفترة الحالية":"التجديد التلقائي"}</span></div>
      </div>`:""}
      <img class="cart" src="assets/proto-631eff9f.png" alt="">
    </div>
    <div class="pad"><div class="sec-head"><div><span class="latin">Plans</span>
      <h2>${p.active?"غيّر خطتك":"اختار خطتك"}</h2></div></div></div>
    <div class="plan-grid">
      ${Object.values(PLUS_PLANS).map(pl=>`
        <button class="plan-card ${sel===pl.id?"sel":""}" data-plan="${pl.id}" aria-pressed="${sel===pl.id}">
          ${pl.tag?`<span class="tag">${pl.tag}</span>`:""}
          <h3>${pl.name}</h3>
          <div class="price num">${pl.price} <small>${t("egp")} / ${pl.id==="weekly"?"أسبوع":"شهر"}</small></div>
          <p>${pl.note}</p>
          <div class="per">${pl.per}</div>
        </button>`).join("")}
    </div>
    <div class="x-card rise">
      <h3>مزايا الاشتراك</h3>
      <div class="benefit"><span class="ic">${I.bike}</span><div>
        <h4>توصيل مجاني — ميزة مخططة</h4><p>هتتفعّل مع إطلاق Plus على السيرفر، ولسه مش شغالة دلوقتي.</p></div></div>
      <div class="benefit"><span class="ic">${I.wallet}</span><div>
        <h4>توفير واضح — بعد التفعيل</h4><p>لما Plus يتربط بالسيرفر، التوفير هيتحسب من رسوم توصيل طلباتك الحقيقية.</p></div></div>
      <div class="benefit"><span class="ic">${I.clock}</span><div>
        <h4>أولوية في أوقات الذروة</h4><p>ميزة مخططة مع إطلاق Plus على السيرفر — لسه مش مفعّلة.</p></div></div>
      <div class="benefit"><span class="ic">${I.pause}</span><div>
        <h4>إيقاف أو إلغاء في أي وقت</h4><p>وقّف الاشتراك مؤقتًا وانت مسافر، أو إلغيه من غير أي رسوم.</p></div></div>
    </div>
    <div class="cta-wrap" style="display:flex;flex-direction:column;gap:11px">
      ${p.active?`
        <button class="btn-main" id="plusMain">${p.paused?"فعّل الاشتراك تاني":"غيّر الخطة"}</button>
        ${p.paused?"":`<button class="btn-ghost" id="plusPause">إيقاف مؤقت</button>`}
        <button class="btn-ghost" id="plusCancel" style="color:var(--red)">إلغاء الاشتراك</button>`
      :`<button class="btn-main btn-pulse" id="plusMain">الاشتراك غير مفعّل بعد</button>
        <p style="text-align:center;color:var(--muted);font-size:calc(12.5px*var(--fs));margin:0;line-height:1.8">
          وضع تجريبي محلي: الاشتراك والدفع والتجديد التلقائي لسه قيد التفعيل على السيرفر، ومفيش خصم حقيقي هيحصل.</p>`}
    </div>
    <div style="height:20px"></div>`;
  bindBack(el);
  el.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>{
    sel=b.dataset.plan;
    el.querySelectorAll("[data-plan]").forEach(x=>{
      x.classList.toggle("sel",x.dataset.plan===sel);
      x.setAttribute("aria-pressed",x.dataset.plan===sel);
    });
  });
  const subscribeSheet=()=>{
    const pl=PLUS_PLANS[sel];
    let method="card";
    const sh=openSheet(`<h2>تأكيد اشتراك BANANA+</h2>
      <p class="sub">خطة <b>${pl.name}</b> بـ <b class="num">${pl.price} ${t("egp")}</b>،
        والتوصيل المجاني يبدأ فورًا. التجديد يوم ${fmtDate(Date.now()+pl.days*864e5)}.</p>
      <div class="pad" style="padding-inline:0"><div class="sec-head" style="margin-top:18px"><h2>طريقة الدفع</h2></div></div>
      <button class="pay-card sel" data-pm="card" style="margin-inline:0;width:100%">
        <span class="ic">${I.card}</span><span class="info"><h4>كارت بنكي</h4><p>فيزا / ماستركارد</p></span><span class="radio-dot"></span></button>
      <button class="pay-card" data-pm="wallet" style="margin-inline:0;width:100%">
        <span class="ic">${I.wallet}</span><span class="info"><h4>محفظة بنانا</h4>
        <p>رصيدك: <span class="num">${money(S.wallet)}</span> ${t("egp")}</p></span><span class="radio-dot"></span></button>
      <div class="acts"><button class="btn-main" id="plusConfirm">ادفع واشترك · <span class="num">${pl.price} ${t("egp")}</span></button>
      <button class="btn-ghost" id="plusBack">رجوع</button></div>`);
    sh.querySelectorAll("[data-pm]").forEach(b=>b.onclick=()=>{
      method=b.dataset.pm;
      sh.querySelectorAll("[data-pm]").forEach(x=>x.classList.toggle("sel",x===b));
    });
    sh.querySelector("#plusBack").onclick=closeSheet;
    sh.querySelector("#plusConfirm").onclick=()=>{
      closeSheet();
      toast("BANANA+ تجريبي ولسه غير مفعّل على السيرفر — مفيش دفع ولا اشتراك حصل");
    };
  };
  el.querySelector("#plusMain").onclick=()=>{
    toast("BANANA+ تجريبي ولسه غير مفعّل على السيرفر — مفيش دفع ولا اشتراك حصل");
  };
  const pauseBtn=el.querySelector("#plusPause");
  if(pauseBtn) pauseBtn.onclick=()=>{
    const sh=openSheet(`<h2>إيقاف مؤقت؟</h2>
      <p class="sub">التوصيل المجاني هيقف، وأيام الإيقاف هتتضاف لتاريخ التجديد فمش هتخسر ولا يوم. تقدر تفعّله تاني في أي وقت من هنا.</p>
      <div class="acts"><button class="btn-main" id="pauseYes">أيوه، وقّفه مؤقتًا</button>
      <button class="btn-ghost" id="pauseNo">لا، خلّيه شغال</button></div>`);
    sh.querySelector("#pauseYes").onclick=()=>{p.paused=true;p.pausedAt=Date.now();closeSheet();toast("اتوقف اشتراكك مؤقتًا — أيام الإيقاف هتتضاف لتاريخ التجديد");go("plus",{replace:true});};
    sh.querySelector("#pauseNo").onclick=closeSheet;
  };
  const cancelBtn=el.querySelector("#plusCancel");
  if(cancelBtn) cancelBtn.onclick=()=>{
    const sh=openSheet(`<h2>إلغاء الاشتراك؟</h2>
      <p class="sub">هتخسر التوصيل المجاني فورًا. وفّرت لحد دلوقتي <b class="num">${money(p.saved)} ${t("egp")}</b> من اشتراكك.</p>
      <div class="acts"><button class="btn-main" id="cancelYes">أيوه، إلغاء الاشتراك</button>
      <button class="btn-ghost" id="cancelNo">لا، هكمّل</button></div>`);
    sh.querySelector("#cancelYes").onclick=()=>{
      S.plus={active:false,paused:false,plan:null,renewAt:null,pausedAt:null,saved:0,orders:0};
      closeSheet();toast("اتلغى اشتراك BANANA+");go("plus",{replace:true});
    };
    sh.querySelector("#cancelNo").onclick=closeSheet;
  };
};
/* ===== family accounts ===== */
function famMember(id){return S.family.members.find(m=>m.id===id);}
renderers.family=el=>{
  const F=S.family;
  const pending=F.approvals.filter(a=>a.status==="pending");
  el.innerHTML=`
    <div class="topbar">${backBtn()}<h1>${L('حسابات العائلة','Family accounts')}</h1></div>
    <div class="fam-wallet rise">
      <span class="latin">Family Wallet</span>
      <b class="amt num">${money(F.wallet)} ${t("egp")}</b>
      <p>محفظة واحدة للعائلة كلها. وضع تجريبي محلي دلوقتي — الشحن والدفع لسه مش مربوطين بالسيرفر ولا بدفع حقيقي.</p>
      <div class="topup-row">
        ${[100,200,500].map(v=>`<button data-topup="${v}">اشحن <span class="num">${v}</span></button>`).join("")}
      </div>
      <img src="assets/proto-2f1667d0.png" alt="">
    </div>
    ${pending.map(a=>{const m=famMember(a.memberId);return `
    <div class="approval" data-approval="${esc(a.id)}">
      <h3>${I.shield} طلب محتاج موافقتك</h3>
      <p><b>${esc(m?m.name:"")}</b> عايز يطلب من <b>${esc(a.store)}</b> بـ
        <b class="num">${money(a.amount)} ${t("egp")}</b> — فوق حدّه
        (<span class="num">${m?m.limit:0}</span> ${t("egp")}).<br>
        ${esc(a.items)} · ${esc(a.when)}</p>
      <div class="acts2">
        <button class="ok" data-approve="${esc(a.id)}">وافق على الطلب</button>
        <button class="no" data-reject="${esc(a.id)}">ارفض</button>
      </div>
    </div>`;}).join("")}
    <div class="pad"><div class="sec-head"><div><span class="latin">Members</span><h2>أفراد العائلة</h2></div>
      <button class="link-btn" id="addMember">+ إضافة فرد</button></div></div>
    <div class="x-card" style="margin-top:0">
      ${F.members.map(m=>`
      <div class="member-row">
        ${avatarHtml(m.name,m.color,"",false)}
        <div class="info">
          <h4>${esc(m.name)} <span class="role-badge ${m.child?"child":""}">${m.role}</span></h4>
          <p>${m.child
            ?`يطلب لحد <span class="num">${m.limit}</span> ${t("egp")} للطلب، وفوق كده بموافقتك.`
            :"يطلب بحرية من محفظة العائلة."}</p>
          ${m.child?`<div class="limit-ctl">
            <span class="lbl2">حد الطلب</span>
            <button data-limit="${m.id}:-25" aria-label="تقليل الحد">−</button>
            <b class="num">${m.limit} ${t("egp")}</b>
            <button data-limit="${m.id}:25" aria-label="زيادة الحد">+</button>
          </div>`:""}
          <div class="limit-ctl">
            <button class="mini-btn" data-sim="${esc(m.id)}">جرّب طلب باسم ${esc(m.name)}</button>
            ${m.id!==1?`<button class="mini-btn danger" data-remove="${esc(m.id)}">إزالة</button>`:""}
          </div>
        </div>
      </div>`).join("")}
    </div>
    <div class="pad"><div class="sec-head"><div><span class="latin">Permissions</span><h2>الصلاحيات والحماية</h2></div></div></div>
    <div class="menu-list" style="margin-top:0">
      <div class="menu-item"><span class="ic">${I.shield}</span>
        <span class="lbl">موافقة ولي الأمر فوق حد الأطفال</span>
        <button class="switch ${F.settings.approval?"on":""}" id="setApproval" aria-label="موافقة ولي الأمر فوق حد الأطفال"></button></div>
      <div class="menu-item"><span class="ic">${I.bell}</span>
        <span class="lbl">إشعار فوري بكل طلب عائلي</span>
        <button class="switch ${F.settings.notify?"on":""}" id="setNotify" aria-label="إشعار فوري بكل طلب عائلي"></button></div>
      ${F.members.filter(m=>m.id!==1).map(m=>`
      <div class="menu-item"><span class="ic">${I.wallet}</span>
        <span class="lbl">${esc(m.name)} يستخدم محفظة العائلة</span>
        <button class="switch ${m.useWallet?"on":""}" data-usewallet="${esc(m.id)}" aria-label="${esc(m.name)} يستخدم محفظة العائلة"></button></div>`).join("")}
    </div>
    <div class="pad"><div class="sec-head"><div><span class="latin">Family Orders</span><h2>سجل طلبات العائلة</h2></div></div></div>
    <div class="x-card" style="margin-top:0">
      ${F.history.length?F.history.map(h=>`
      <div class="hist-line2">
        <div class="info"><h4>${esc(h.member)} · ${esc(h.store)}</h4>
        <p>${esc(h.when)} · ${esc(h.status)}</p></div>
        <b class="amt num">${money(h.amount)} ${t("egp")}</b>
      </div>`).join(""):`<p class="sub2">لسه مفيش طلبات عائلية.</p>`}
    </div>
    <div style="height:20px"></div>`;
  bindBack(el);
  const rerender=()=>go("family",{replace:true});
  el.querySelectorAll("[data-topup]").forEach(b=>b.onclick=()=>{
    toast("محفظة العائلة تجريبية ولسه غير مفعّلة — مفيش شحن حقيقي دلوقتي");
  });
  el.querySelectorAll("[data-limit]").forEach(b=>b.onclick=()=>{
    const [id,d]=b.dataset.limit.split(":");
    const m=famMember(+id);
    m.limit=Math.max(25,Math.min(1000,m.limit+ +d));
    rerender();
  });
  el.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{
    const m=famMember(+b.dataset.remove);
    const sh=openSheet(`<h2>إزالة ${esc(m.name)}؟</h2>
      <p class="sub">مش هيقدر يطلب من محفظة العائلة بعد كده. سجل طلباته هيفضل موجود.</p>
      <div class="acts"><button class="btn-main" id="rmYes">أيوه، إزالة</button>
      <button class="btn-ghost" id="rmNo">لا، خلّيه</button></div>`);
    sh.querySelector("#rmYes").onclick=()=>{
      F.members=F.members.filter(x=>x.id!==m.id);
      F.approvals=F.approvals.filter(a=>a.memberId!==m.id);
      closeSheet();toast("اتشال "+m.name+" من حساب العائلة");rerender();
    };
    sh.querySelector("#rmNo").onclick=closeSheet;
  });
  const decide=(a,ok)=>{
    const m=famMember(a.memberId);
    if(ok){
      F.history.unshift({member:m?m.name:"",amount:a.amount,store:a.store,when:"الآن",status:"موافقة تجريبية — غير مفعّلة على السيرفر"});
      toast("موافقة تجريبية بس — محفظة العائلة لسه غير مفعّلة ومفيش خصم حصل");
    }else{
      F.history.unshift({member:m?m.name:"",amount:a.amount,store:a.store,when:"الآن",status:"مرفوض من ولي الأمر"});
      toast("رفضت طلب "+(m?m.name:""));
    }
    F.approvals=F.approvals.filter(x=>x.id!==a.id);
    rerender();
  };
  el.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>decide(F.approvals.find(a=>a.id===+b.dataset.approve),true));
  el.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>decide(F.approvals.find(a=>a.id===+b.dataset.reject),false));
  el.querySelector("#setApproval").onclick=e=>{
    F.settings.approval=!F.settings.approval;
    e.currentTarget.classList.toggle("on",F.settings.approval);
    toast(F.settings.approval?"موافقة ولي الأمر فوق الحد مفعّلة":"الأطفال هيطلبوا من غير موافقة فوق الحد");
  };
  el.querySelector("#setNotify").onclick=e=>{
    F.settings.notify=!F.settings.notify;
    e.currentTarget.classList.toggle("on",F.settings.notify);
  };
  el.querySelectorAll("[data-usewallet]").forEach(b=>b.onclick=()=>{
    const m=famMember(+b.dataset.usewallet);
    m.useWallet=!m.useWallet;
    b.classList.toggle("on",m.useWallet);
    toast(m.useWallet?m.name+" يقدر يستخدم محفظة العائلة":m.name+" مش هيستخدم محفظة العائلة");
  });
  el.querySelector("#addMember").onclick=()=>{
    let role="طفل";
    const sh=openSheet(`<h2>إضافة فرد للعائلة</h2>
      <div class="field"><label>الاسم</label><input id="fmName" placeholder="مثال: عمر / مريم"></div>
      <div class="field"><label>الدور</label>
        <div class="seg" id="fmRole">
          <button data-role="طفل" class="on">طفل</button>
          <button data-role="شريك">شريك</button>
        </div></div>
      <div class="field" id="fmLimitWrap"><label>حد الطلب الواحد (جنيه)</label>
        <input id="fmLimit" inputmode="numeric" value="150"></div>
      <p class="sub">الطفل يطلب لحد حدّه بحرية، وأي طلب فوق الحد بيوصلك للموافقة الأول.</p>
      <div class="acts"><button class="btn-main" id="fmAdd">ضيف للعائلة</button></div>`);
    sh.querySelectorAll("[data-role]").forEach(b=>b.onclick=()=>{
      role=b.dataset.role;
      sh.querySelectorAll("[data-role]").forEach(x=>x.classList.toggle("on",x===b));
      sh.querySelector("#fmLimitWrap").style.display=role==="طفل"?"":"none";
    });
    sh.querySelector("#fmAdd").onclick=()=>{
      const name=sh.querySelector("#fmName").value.trim();
      if(!name){sh.querySelector("#fmName").closest(".field").classList.add("err","shake");
        setTimeout(()=>sh.querySelector("#fmName").closest(".field").classList.remove("shake"),500);
        toast("اكتب اسم الفرد الأول");return;}
      const limit=role==="طفل"?Math.max(25,parseInt(sh.querySelector("#fmLimit").value)||150):null;
      F.members.push({id:Date.now(),name,role,child:role==="طفل",limit,
        color:AV_COLORS[F.members.length%AV_COLORS.length],canOrder:true,useWallet:true});
      closeSheet();toast("أهلًا بـ "+name+" في حساب العائلة");rerender();
    };
  };
  el.querySelectorAll("[data-sim]").forEach(b=>b.onclick=()=>{
    const m=famMember(+b.dataset.sim);
    const stores=DATA.stores.filter(s=>s.is_open).slice(0,6);
    const sh=openSheet(`<h2>طلب باسم ${esc(m.name)}</h2>
      <p class="sub">${m.child
        ?`حد ${esc(m.name)} <b class="num">${m.limit} ${t("egp")}</b> للطلب. جرّب مبلغ فوق الحد وشوف تجربة الموافقة.`
        :"طلب تجريبي من محفظة العائلة."}</p>
      <div class="field"><label>قيمة الطلب (جنيه)</label>
        <input id="simAmt" inputmode="numeric" value="${m.child?m.limit+60:180}"></div>
      <div class="field"><label>المتجر</label>
        <select id="simStore">${stores.map(s=>`<option>${esc(s.name)}</option>`).join("")}</select></div>
      <div class="acts"><button class="btn-main" id="simGo">ابعت الطلب</button></div>`);
    sh.querySelector("#simGo").onclick=()=>{
      const amt=Math.max(1,parseInt(sh.querySelector("#simAmt").value)||0);
      const store=sh.querySelector("#simStore").value;
      if(!m.useWallet){toast(m.name+" مش مفعّل له استخدام محفظة العائلة");return;}
      if(m.child&&F.settings.approval&&amt>m.limit){
        F.approvals.unshift({id:Date.now(),memberId:m.id,amount:amt,store,
          items:"طلب من تطبيق "+m.name,when:"الآن",status:"pending"});
        closeSheet();
        toast("طلب "+m.name+" فوق حدّه — وصلك للموافقة");
        rerender();return;
      }
      F.history.unshift({member:m.name,amount:amt,store,when:"الآن",status:"تجربة محلية — غير مفعّلة على السيرفر"});
      closeSheet();
      toast("دي تجربة محلية بس — مفيش طلب اتبعت ولا خصم حصل");
      rerender();
    };
  });
};

/* ===== accessibility apply ===== */
function applyA11y(){
  phone.style.setProperty("--fs",S.a11y.font);
  phone.classList.toggle("hc",S.a11y.contrast);
  phone.classList.toggle("big-text",S.a11y.font>1);
}
applyA11y();

/* ===== injections: home strip / profile entries / cart + checkout ===== */
const _home2=renderers.home;
renderers.home=el=>{
  _home2(el);
  if(el.querySelector(".plus-strip")) return;
  const strip=document.createElement("button");
  strip.className="plus-strip rise";
  strip.innerHTML=`<span class="ic">${I.crown}</span>
    <span class="info"><h3>BANANA+ — تجريبي غير مفعّل</h3>
    <p>معاينة للخطط بس، الاشتراك والتوصيل المجاني لسه مش شغالين على السيرفر.</p></span>
    <span class="go">معاينة</span>`;
  strip.onclick=()=>go("plus");
  const anchor=el.querySelector(".x-row2")||el.querySelector(".quick-row2");
  if(anchor) anchor.after(strip); else el.appendChild(strip);
};
const _profile2=renderers.profile;
renderers.profile=el=>{
  _profile2(el);
  const firstList=el.querySelector(".menu-list");
  if(firstList&&!el.querySelector("#mPlus")){
    const frag=document.createElement("div");
    frag.innerHTML=`
      <button class="menu-item" id="mPlus"><span class="ic">${I.crown}</span><span class="lbl">BANANA+</span>
        <span class="val">تجريبي غير مفعّل</span>
        <span class="chev">${I.chevR}</span></button>
      <button class="menu-item" id="mFamily"><span class="ic">${I.users}</span><span class="lbl">حسابات العائلة</span>
        <span class="val num">${money(S.family.wallet)} جنيه</span><span class="chev">${I.chevR}</span></button>`;
    const anchor=firstList.querySelector("#mAddr");
    [...frag.children].forEach(node=>firstList.insertBefore(node,anchor));
    el.querySelector("#mPlus").onclick=()=>go("plus");
    el.querySelector("#mFamily").onclick=()=>go("family");
  }
  const lists=el.querySelectorAll(".menu-list");
  if(lists[1]&&!el.querySelector("#a11yList")){
    const box=document.createElement("div");
    box.className="menu-list";box.id="a11yList";
    box.innerHTML=`
      <div class="menu-item"><span class="ic">${I.textSize}</span><span class="lbl">حجم النص</span></div>
      <div style="padding:2px 10px 12px">
        <div class="seg" id="fontSeg">
          ${[[1,"عادي"],[1.12,"كبير"],[1.25,"أكبر"]].map(([v,l])=>
            `<button data-font="${v}" class="${S.a11y.font===v?"on":""}">${l}</button>`).join("")}
        </div>
        <div class="a11y-preview">طلبك من مطعم الحسين هيوصلك سخن وطازة لباب البيت في الأقصر.</div>
      </div>
      <div class="menu-item"><span class="ic">${I.contrast}</span><span class="lbl">تباين عالٍ</span>
        <button class="switch ${S.a11y.contrast?"on":""}" id="contrastSwitch" aria-label="تباين عالٍ"></button></div>`;
    lists[1].after(box);
    box.querySelectorAll("[data-font]").forEach(b=>b.onclick=()=>{
      S.a11y.font=+b.dataset.font;applyA11y();
      box.querySelectorAll("[data-font]").forEach(x=>x.classList.toggle("on",x===b));
      toast("حجم النص اتظبط على كل الشاشات");
    });
    box.querySelector("#contrastSwitch").onclick=e=>{
      S.a11y.contrast=!S.a11y.contrast;applyA11y();
      e.currentTarget.classList.toggle("on",S.a11y.contrast);
      toast(S.a11y.contrast?"التباين العالي اشتغل":"التباين العالي اتقفل");
    };
  }
};
const _cart2=renderers.cart;
renderers.cart=el=>{
  _cart2(el);
  /* Plus is experimental: never claim free delivery in the cart */
};
const _checkout2=renderers.checkout;
renderers.checkout=el=>{
  _checkout2(el);
  if(S.current!=="checkout") return;
  const famCard=el.querySelector('[data-pay="family"] p');
  if(famCard) famCard.innerHTML=`رصيد العائلة: <span class="num">${money(S.family.wallet)}</span> ${t("egp")}`;
  const totalsEl=el.querySelector(".totals");
  if(totalsEl&&!el.querySelector(".plus-strip")){
    const strip=document.createElement("button");
    strip.className="plus-strip";
    strip.innerHTML=`<span class="ic">${I.crown}</span>
      <span class="info"><h3>BANANA+ — تجريبي غير مفعّل</h3>
      <p>مش هيتخصم ولا هيتصفّر توصيل الطلب ده لحد ما Plus يتربط بالسيرفر.</p></span>
      <span class="go">معاينة</span>`;
    strip.onclick=()=>go("plus");
    totalsEl.before(strip);
  }
  const place=el.querySelector("#placeOrder");
  if(place&&!place.dataset.c2){
    place.dataset.c2="1";
    const orig=place.onclick;
    place.onclick=()=>{
      const preOrder=S.lastOrder, pre=totals(), prePay=S.pay;
      if(prePay==="family"){S.pay="cash";toast("محفظة العائلة تجريبية ولسه غير مفعّلة — الدفع كاش عند الاستلام");}
      orig();
      if(S.lastOrder&&S.lastOrder!==preOrder){
        if(pre.plusFree){
          S.plus.saved+=pre.plusSaved||0;
          S.plus.orders++;
        }
        /* family wallet is experimental: no local deduction, cash total stands */
      }
    };
  }
};

/* ===== English for cycle 2 ===== */
Object.assign(EN_DICT,{
  "اشتراكك شغال":"Your subscription is active","اشتراكك متوقف مؤقتًا":"Your subscription is paused",
  "توصيل مجاني على كل طلب":"Free delivery on every order",
  "كل طلباتك بتوصلك من غير رسوم توصيل، من أي متجر في الأقصر وبدون حد أدنى.":"Every order arrives with no delivery fee, from any store in Luxor, with no minimum.",
  "التوصيل المجاني واقف دلوقتي، وأيام الإيقاف بتتضاف لتاريخ التجديد. فعّله تاني في أي وقت وهيكمل من حيث وقف.":"Free delivery is paused, and paused days are added to your renewal date. Turn it back on any time and it picks up where it left off.",
  "اشترك مرة واحدة، وكل طلباتك توصلك من غير رسوم توصيل — من أي متجر في الأقصر وبدون حد أدنى للطلب.":"Subscribe once and every order arrives with no delivery fee — from any store in Luxor, with no order minimum.",
  "خطتك الحالية":"Your current plan","وفّرتها لحد دلوقتي":"saved so far","طلب بتوصيل مجاني":"free-delivery orders",
  "التجديد التلقائي":"Auto-renews","نهاية الفترة الحالية":"Current period ends",
  "اختار خطتك":"Pick your plan","غيّر خطتك":"Change your plan",
  "أسبوعي":"Weekly","شهري":"Monthly","الأكثر اختيارًا":"Most popular",
  "مناسب لو بتطلب مرتين تلاتة في الأسبوع.":"Good if you order two or three times a week.",
  "الأوفر لو طلباتك منتظمة طول الشهر.":"Best value if you order regularly all month.",
  "7 جنيه في اليوم":"EGP 7 a day","أقل من 5 جنيه في اليوم":"Under EGP 5 a day",
  "مزايا الاشتراك":"Subscription benefits","توصيل مجاني دائمًا":"Always free delivery",
  "توفير واضح":"Clear savings",
  "لو طلبت 8 مرات في الشهر هتوفّر 160 جنيه رسوم توصيل لوحدها.":"Order 8 times a month and you save EGP 160 in delivery fees alone.",
  "أولوية في أوقات الذروة":"Priority at peak times",
  "طلبك بيتحضّر ويتحرك قبل الطلبات العادية وقت الزحمة.":"Your order is prepared and dispatched ahead of regular orders when it's busy.",
  "إيقاف أو إلغاء في أي وقت":"Pause or cancel any time",
  "وقّف الاشتراك مؤقتًا وانت مسافر، أو إلغيه من غير أي رسوم.":"Pause while you travel, or cancel with no fees.",
  "اشترك دلوقتي":"Subscribe now","فعّل الاشتراك تاني":"Resume subscription","غيّر الخطة":"Change plan",
  "إيقاف مؤقت":"Pause","إلغاء الاشتراك":"Cancel subscription",
  "التجديد تلقائي في نهاية الفترة، وتقدر تلغي في أي وقت قبل التجديد.":"Renews automatically at the end of the period; cancel any time before renewal.",
  "تأكيد اشتراك BANANA+":"Confirm BANANA+","طريقة الدفع":"Payment method",
  "كارت بنكي":"Bank card","فيزا / ماستركارد":"Visa / Mastercard","محفظة بنانا":"BANANA wallet",
  "ادفع واشترك ·":"Pay & subscribe ·","رجوع":"Back",
  "رصيد محفظتك مش كفاية — اشحنها أو ادفع بالكارت":"Your wallet balance isn't enough — top it up or pay by card",
  "أهلًا بيك في BANANA+ — التوصيل بقى مجاني":"Welcome to BANANA+ — delivery is now free",
  "اشتراكك اشتغل تاني — التوصيل مجاني":"Your subscription is back on — delivery is free",
  "دي خطتك الحالية بالفعل":"That's already your current plan",
  "إيقاف مؤقت؟":"Pause subscription?",
  "التوصيل المجاني هيقف، وأيام الإيقاف هتتضاف لتاريخ التجديد فمش هتخسر ولا يوم. تقدر تفعّله تاني في أي وقت من هنا.":"Free delivery will stop and paused days will be added to your renewal date, so you lose nothing. Resume any time from here.",
  "أيوه، وقّفه مؤقتًا":"Yes, pause it","لا، خلّيه شغال":"No, keep it on",
  "اتوقف اشتراكك مؤقتًا":"Your subscription is paused","إلغاء الاشتراك؟":"Cancel subscription?",
  "اشتراكك اشتغل تاني — واتمدّ تاريخ التجديد بمدة الإيقاف":"Your subscription is back on — renewal date extended by the paused time",
  "اتوقف اشتراكك مؤقتًا — أيام الإيقاف هتتضاف لتاريخ التجديد":"Subscription paused — paused days will be added to your renewal date",
  "أيوه، إلغاء الاشتراك":"Yes, cancel","لا، هكمّل":"No, keep it",
  "اتلغى اشتراك BANANA+":"BANANA+ cancelled",
  "توصيل BANANA+":"BANANA+ delivery",
  "حسابات العائلة":"Family accounts","محفظة العائلة":"Family wallet",
  "محفظة واحدة للعائلة كلها — كل فرد يطلب منها بحدوده وصلاحياته، وانت شايف كل طلب.":"One wallet for the whole family — everyone orders within their limits and permissions, and you see every order.",
  "اشحن":"Top up","طلب محتاج موافقتك":"Order needs your approval",
  "وافق على الطلب":"Approve order","ارفض":"Reject",
  "أفراد العائلة":"Family members","+ إضافة فرد":"Add member",
  "ولي الأمر":"Parent","شريك":"Partner","طفل":"Child","ليلى":"Layla","يوسف":"Youssef",
  "يطلب بحرية من محفظة العائلة.":"Orders freely from the family wallet.",
  "حد الطلب":"Order limit","تقليل الحد":"Lower limit","زيادة الحد":"Raise limit","إزالة":"Remove",
  "الصلاحيات والحماية":"Permissions & protection",
  "موافقة ولي الأمر فوق حد الأطفال":"Parent approval above kids' limits",
  "إشعار فوري بكل طلب عائلي":"Instant alert for every family order",
  "يستخدم محفظة العائلة":"can use the family wallet",
  "سجل طلبات العائلة":"Family order history","لسه مفيش طلبات عائلية.":"No family orders yet.",
  "تم":"Done","تم بموافقة ولي الأمر":"Done with parent approval","مرفوض من ولي الأمر":"Rejected by parent",
  "منذ 10 دقائق":"10 minutes ago","أمس · 11:15 ص":"Yesterday · 11:15 AM",
  "السبت · 6:30 م":"Saturday · 6:30 PM","الجمعة · 4:10 م":"Friday · 4:10 PM",
  "كشري باللحمة + كباب وكفتة":"Koshari with meat + kebab & kofta",
  "إضافة فرد للعائلة":"Add a family member","الاسم":"Name","مثال: عمر / مريم":"e.g. Omar / Mariam",
  "الدور":"Role","حد الطلب الواحد (جنيه)":"Per-order limit (EGP)",
  "الطفل يطلب لحد حدّه بحرية، وأي طلب فوق الحد بيوصلك للموافقة الأول.":"A child orders freely up to their limit; anything above comes to you for approval first.",
  "ضيف للعائلة":"Add to family","اكتب اسم الفرد الأول":"Enter the member's name first",
  "قيمة الطلب (جنيه)":"Order value (EGP)","المتجر":"Store","ابعت الطلب":"Send order",
  "طلب تجريبي من محفظة العائلة.":"A trial order from the family wallet.",
  "رصيد محفظة العائلة مش كفاية — اشحنها الأول":"Family wallet balance isn't enough — top it up first",
  "موافقة ولي الأمر فوق الحد مفعّلة":"Parent approval above the limit is on",
  "الأطفال هيطلبوا من غير موافقة فوق الحد":"Kids will order above the limit without approval",
  "مش هيقدر يطلب من محفظة العائلة بعد كده. سجل طلباته هيفضل موجود.":"They won't be able to order from the family wallet anymore. Their order history stays.",
  "أيوه، إزالة":"Yes, remove","لا، خلّيه":"No, keep them",
  "حجم النص":"Text size","عادي":"Normal","كبير":"Large","أكبر":"Largest","تباين عالٍ":"High contrast",
  "طلبك من مطعم الحسين هيوصلك سخن وطازة لباب البيت في الأقصر.":"Your order from Al Hussein arrives hot and fresh at your door in Luxor.",
  "حجم النص اتظبط على كل الشاشات":"Text size updated across all screens",
  "التباين العالي اشتغل":"High contrast on","التباين العالي اتقفل":"High contrast off",
  "BANANA+ شغال — توصيلك مجاني":"BANANA+ is on — your delivery is free",
  "BANANA+ متوقف مؤقتًا":"BANANA+ is paused",
  "BANANA+ — توصيل مجاني على كل طلب":"BANANA+ — free delivery on every order",
  "فعّله تاني وارجع للتوصيل المجاني.":"Turn it back on and get free delivery again.",
  "اشتراك أسبوعي أو شهري، من غير حد أدنى للطلب.":"Weekly or monthly plan, no order minimum.",
  "إدارة":"Manage","اشترك":"Subscribe","نشط · توصيل مجاني":"Active · free delivery","توصيل مجاني":"Free delivery",
  "BANANA+ شغال — التوصيل مجاني في الطلب ده":"BANANA+ is on — delivery is free on this order",
  "وفّر رسوم التوصيل مع BANANA+":"Save the delivery fee with BANANA+",
  "اشترك والتوصيل يبقى مجاني على كل طلباتك.":"Subscribe and delivery becomes free on all your orders.",
  "رصيد مشترك للعائلة كلها":"Shared balance for the whole family",
  "يناير":"January","فبراير":"February","مارس":"March","أبريل":"April","مايو":"May","يونيو":"June",
  "يوليو":"July","أغسطس":"August","سبتمبر":"September","أكتوبر":"October","نوفمبر":"November","ديسمبر":"December"
});
EN_PATTERNS.push(
  [/^(?:EGP|جنيه) \/ أسبوع$/,"EGP / week"],
  [/^(?:EGP|جنيه) \/ شهر$/,"EGP / month"],
  [/^خطة (.+) بـ ([\d,.]+) جنيه، والتوصيل المجاني يبدأ فورًا\. التجديد يوم (.+)\.$/,
    function(m,a,b,c){return (EN_DICT[a]||a)+" plan for EGP "+b+", free delivery starts now. Renews "+c.replace(/يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر/,function(x){return EN_DICT[x];})+".";}],
  [/^هتخسر التوصيل المجاني فورًا\. وفّرت لحد دلوقتي ([\d,.]+) جنيه من اشتراكك\.$/,
    "You'll lose free delivery right away. You've saved EGP $1 with your subscription so far."],
  [/^(.+) عايز يطلب من (.+) بـ ([\d,.]+) جنيه — فوق حدّه \(([\d,.]+) جنيه\)\.$/,
    function(m,a,b,c,d){return (EN_DICT[a]||a)+" wants to order from "+b+" for EGP "+c+" — above their limit (EGP "+d+").";}],
  [/^يطلب لحد ([\d,.]+) جنيه للطلب، وفوق كده بموافقتك\.$/,
    "Orders up to EGP $1 per order; above that needs your approval."],
  [/^جرّب طلب باسم (.+)$/,function(m,a){return "Try an order as "+(EN_DICT[a]||a);}],
  [/^إزالة (.+)؟$/,function(m,a){return "Remove "+(EN_DICT[a]||a)+"?";}],
  [/^اتشال (.+) من حساب العائلة$/,function(m,a){return (EN_DICT[a]||a)+" removed from the family account";}],
  [/^أهلًا بـ (.+) في حساب العائلة$/,function(m,a){return "Welcome, "+a+", to the family account";}],
  [/^طلب باسم (.+)$/,function(m,a){return "Order as "+(EN_DICT[a]||a);}],
  [/^حد (.+) ([\d,.]+) جنيه للطلب\. جرّب مبلغ فوق الحد وشوف تجربة الموافقة\.$/,
    function(m,a,b){return (EN_DICT[a]||a)+"'s limit is EGP "+b+" per order. Try an amount above it to see the approval flow.";}],
  [/^طلب من تطبيق (.+)$/,function(m,a){return "Order from "+(EN_DICT[a]||a)+"'s app";}],
  [/^طلب (.+) فوق حدّه — وصلك للموافقة$/,function(m,a){return (EN_DICT[a]||a)+"'s order is above their limit — sent to you for approval";}],
  [/^طلب (.+) اتأكد واتخصم من محفظة العائلة$/,function(m,a){return (EN_DICT[a]||a)+"'s order is confirmed and charged to the family wallet";}],
  [/^(.+) مش مفعّل له استخدام محفظة العائلة$/,function(m,a){return (EN_DICT[a]||a)+" isn't allowed to use the family wallet";}],
  [/^وافقت على طلب (.+) — اتخصم من محفظة العائلة$/,function(m,a){return "You approved "+(EN_DICT[a]||a)+"'s order — charged to the family wallet";}],
  [/^رفضت طلب (.+)$/,function(m,a){return "You rejected "+(EN_DICT[a]||a)+"'s order";}],
  [/^(.+) يقدر يستخدم محفظة العائلة$/,function(m,a){return (EN_DICT[a]||a)+" can use the family wallet";}],
  [/^(.+) مش هيستخدم محفظة العائلة$/,function(m,a){return (EN_DICT[a]||a)+" can't use the family wallet";}],
  [/^اتشحنت محفظة العائلة بـ ([\d,.]+) جنيه من الكارت$/,"Family wallet topped up with EGP $1 from your card"],
  [/^وفّرت ([\d,.]+) جنيه لحد دلوقتي\.$/,"You've saved EGP $1 so far."],
  [/^وفّرت في الطلب ده ([\d,.]+) جنيه\.$/,"You saved EGP $1 on this order."],
  [/^رصيدك: ([\d,.]+) جنيه$/,"Your balance: EGP $1"],
  [/^رصيد العائلة: ([\d,.]+) جنيه$/,"Family balance: EGP $1"]
);
