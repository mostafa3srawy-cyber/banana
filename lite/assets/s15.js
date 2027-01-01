
(function(){
  "use strict";
  var L = function(ar,en){ return S.lang === "ar" ? ar : en; };

  /* addresses: dedicated screen (was a sheet) */
  renderers.addresses = function(el){
    el.innerHTML =
      '<div class="topbar">' + backBtn() + '<h1>' + L("عناويني في الأقصر","My Luxor addresses") + '</h1>' +
      '<span class="status live num">' + S.addresses.length + '</span></div>' +
      '<div class="qa-summary"><span class="ic">' + I.pin + '</span><div>' +
      '<h2>' + L("الكابتن بيوصلك من العنوان الافتراضي","The captain delivers to your default address") + '</h2>' +
      '<p>' + L("اختار عنوانك الافتراضي، أو ضيف عنوان جديد في الأقصر والبر الغربي والقرنة.","Pick your default, or add a new address in Luxor, the West Bank or Qurna.") + '</p></div></div>' +
      (S.addresses.length ?
        '<div class="qa-list">' + S.addresses.map(function(a){
          var sel = S.selAddr === a.id;
          return '<div class="qa-addr"><button class="qa-addr-main' + (sel ? " sel" : "") + '" data-addr-pick="' + esc(a.id) + '">' +
            '<span class="ic">' + I.pin + '</span><span class="info"><h3>' + esc(a.label) + ' · ' + esc(a.area) + '</h3>' +
            '<p>' + esc(a.detail) + '</p></span>' +
            (sel ? '<span class="def">' + L("الافتراضي","Default") + '</span>' : '<span class="radio-dot"></span>') +
            '</button>' +
            '<button class="qa-remove" data-addr-del="' + esc(a.id) + '" aria-label="' + L("حذف العنوان","Delete address") + '">' + I.trash + '</button></div>';
        }).join("") + '</div>' :
        '<div class="qa-empty"><img class="char-float" src="assets/inline-2.png" alt="">' +
        '<h3>' + L("لسه مفيش عناوين","No addresses yet") + '</h3>' +
        '<p>' + L("ضيف عنوانك عشان طلبك من متاجر الأقصر الـ" + (STORES.length || DATA.total_stores || "") + " يوصلك أسرع.","Add your address so orders from Luxor\'s " + (STORES.length || DATA.total_stores || "") + " stores reach you faster.") + '</p></div>') +
      '<div class="cta-wrap"><button class="btn-main" id="addrNew">' + L("عنوان جديد","New address") + '</button></div>' +
      '<div style="height:24px"></div>';
    bindBack(el);
    el.querySelectorAll("[data-addr-pick]").forEach(function(b){
      b.onclick = function(){
        if (window.bnPickAddress) window.bnPickAddress(b.dataset.addrPick);
        toast(L("العنوان الافتراضي اتغيّر","Default address updated"));
        go("addresses", {replace:true});
      };
    });
    el.querySelectorAll("[data-addr-del]").forEach(function(b){
      b.onclick = function(){
        if (window.bnDeleteAddress) window.bnDeleteAddress(b.dataset.addrDel);
        toast(L("العنوان اتحذف","Address deleted"));
        go("addresses", {replace:true});
      };
    });
    el.querySelector("#addrNew").onclick = function(){
      addressFormSheet(function(){ go("addresses", {replace:true}); });
    };
  };

  /* notifications: real account notifications first, then offers;
     mark-all-read syncs to the server and persists for guests */
  renderers.notifications = function(el){
    var storeCount = STORES.length || DATA.total_stores || "";
    var items = [
      ...(advActive("BANANA20") ? [[I.gift, L("توصيل مجاني النهارده","Free delivery today"),
       L("استخدم كود BANANA20 في السلة والتوصيل علينا من أي متجر في الأقصر.","Use BANANA20 in your cart and delivery is on us, from any Luxor store."),
       L("عرض حالي","Current offer"), "BANANA20"]] : []),
      ...(advActive("LUXOR15") ? [[I.tag, L("خصم " + money(advValue("LUXOR15",15)) + " جنيه", money(advValue("LUXOR15",15)) + " EGP off"),
       L("كود LUXOR15 شغال على كل الطلبات" + (advActive("BANANA20") ? "، وبيتجمع مع التوصيل المجاني" : "") + ".","LUXOR15 works on every order."),
       L("عرض حالي","Current offer"), "LUXOR15"]] : []),
      [I.store, L(storeCount + " متجر في الأقصر", storeCount + " stores in Luxor"),
       L("مطاعم وسوبر ماركت وكافيهات وصيدليات — من الأقصر للبر الغربي والقرنة.","Restaurants, supermarkets, cafes and pharmacies — Luxor to the West Bank and Qurna."),
       L("عرض حالي","Current offer"), null],
      [I.star, L("نقاط بنانا","BANANA points"),
       L("كل 10 جنيه في طلبك = نقطة بنانا.","Every 10 EGP in your order = 1 BANANA point."),
       L("عرض حالي","Current offer"), null]
    ];
    var signedIn = false;
    try { signedIn = !!localStorage.getItem("banana_customer_token"); } catch(err){}
    el.innerHTML =
      '<div class="topbar">' + backBtn() + '<h1>' + L("الإشعارات","Notifications") + '</h1>' +
      (S.notifUnread ? '<span class="status live num">' + S.notifUnread + ' ' + L("جديد","new") + '</span>' : "") + '</div>' +
      '<div id="notifReal"></div>' +
      '<div class="qa-list">' + items.map(function(it, i){
        return '<div class="qa-notif' + (!signedIn && i < S.notifUnread ? " unread" : "") + '"><span class="ic">' + it[0] + '</span>' +
          '<span class="info"><h3>' + it[1] + '</h3><p>' + it[2] + '</p><p class="when">' + it[3] + '</p>' +
          (it[4] ? '<button class="copy-chip" data-notif-copy="' + it[4] + '">' + L("انسخ الكود","Copy code") + ' <span dir="ltr">' + it[4] + '</span></button>' : "") +
          '</span></div>';
      }).join("") + '</div>' +
      '<div class="cta-wrap"><button class="btn-ghost" id="notifAllRead">' + L("علّم الكل كمقروء","Mark all as read") + '</button></div>' +
      '<div style="height:24px"></div>';
    bindBack(el);
    if (signedIn){
      bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/notifications", {headers:bnHeaders()}).then(function(res){
        var box = el.querySelector("#notifReal");
        if (!box || !res.r.ok || !res.d || !Array.isArray(res.d.notifications)) return;
        var rows = res.d.notifications;
        S.notifUnread = rows.filter(function(n){ return !n.read; }).length;
        if (!rows.length) return;
        box.innerHTML = '<div class="qa-list">' + rows.map(function(n){
          var when = "";
          try { when = new Date(n.at).toLocaleString(S.lang === "ar" ? "ar-EG" : "en-GB",
            {day:"numeric", month:"short", hour:"numeric", minute:"2-digit"}); } catch(err){}
          return '<div class="qa-notif' + (n.read ? "" : " unread") + '"><span class="ic">' +
            (n.orderId ? I.receipt : I.bell) + '</span>' +
            '<span class="info"><h3>' + esc(n.title || "") + '</h3><p>' + esc(n.body || "") + '</p>' +
            (when ? '<p class="when">' + esc(when) + '</p>' : "") + '</span></div>';
        }).join("") + '</div>';
      }).catch(function(){});
    }
    el.querySelectorAll("[data-notif-copy]").forEach(function(b){
      b.onclick = function(){
        if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.notifCopy).catch(function(){});
        toast(L("الكود جاهز — الصقه في السلة","Code ready — paste it in your cart"));
      };
    });
    el.querySelector("#notifAllRead").onclick = function(){
      S.notifUnread = 0;
      if (window.persistDemo) window.persistDemo();
      if (signedIn) bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/notifications/read",
        {method:"POST", headers:bnHeaders(), body:"{}"}).catch(function(){});
      toast(L("مفيش إشعارات جديدة","No new notifications"));
      go("notifications", {replace:true});
    };
  };

  /* profile + home bell now open the full screens */
  var profileQA2 = renderers.profile;
  renderers.profile = function(el){
    profileQA2(el);
    var addr = el.querySelector("#mAddr");
    if (addr) addr.onclick = function(){ go("addresses"); };
    var notif = el.querySelector("#mNotif");
    if (notif) notif.onclick = function(){ go("notifications"); };
  };
  var homeQA2 = renderers.home;
  renderers.home = function(el){
    homeQA2(el);
    var bell = el.querySelector("#bellBtn");
    if (bell) bell.onclick = function(){ go("notifications"); };
  };
})();
