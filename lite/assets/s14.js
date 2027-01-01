
(function(){
  "use strict";
  var L = function(ar,en){ return S.lang === "ar" ? ar : en; };
  if (!S.prefs) S.prefs = {orders:true, offers:true, rx:true, location:false};

  if (typeof EN_DICT !== "undefined") Object.assign(EN_DICT, {
    "المحفظة":"Wallet","النقاط":"Points","الطلبات":"Orders",
    "المفضلة":"Favorites","الإعدادات والخصوصية":"Settings & privacy",
    "متاجرك وأصنافك المحفوظة":"Your saved stores and items",
    "لسه مفيش مفضلة":"No favorites yet",
    "إشعارات الطلب":"Order notifications","عروض بنانا":"BANANA offers",
    "تنبيهات الروشتة":"Prescription alerts","الموقع الدقيق":"Precise location",
    "سياسة الخصوصية":"Privacy policy","شروط الاستخدام":"Terms of use","حذف الحساب":"Delete account"
  });

  /* keyboard-aware chrome: visualViewport is the reliable signal in mobile webviews */
  function syncKeyboard(){
    var vv = window.visualViewport;
    var kb = 0;
    if (vv) kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    if (kb < 80) kb = 0;
    phone.style.setProperty("--kb", kb + "px");
    phone.classList.toggle("kb-open", kb > 0);
  }
  if (window.visualViewport){
    window.visualViewport.addEventListener("resize", syncKeyboard);
    window.visualViewport.addEventListener("scroll", syncKeyboard);
  }
  window.addEventListener("resize", syncKeyboard);
  document.addEventListener("focusin", function(e){
    if (!e.target.matches("input,textarea,select")) return;
    setTimeout(function(){
      syncKeyboard();
      if (e.target.closest(".sheet,.search-input-wrap")) return;
      e.target.scrollIntoView({block:"center", behavior:"smooth"});
    }, 280);
  });
  document.addEventListener("focusout", function(){ setTimeout(syncKeyboard, 120); });
  syncKeyboard();

  /* toast clears the sticky cart instead of covering it */
  function syncStickyToast(){
    phone.classList.toggle("has-sticky-cart", !!document.querySelector("#stickyCart.show"));
    phone.classList.toggle("has-cta", !!document.querySelector(".screen.active .cta-wrap"));
  }
  new MutationObserver(syncStickyToast).observe(phone, {
    childList:true, subtree:true, attributes:true, attributeFilter:["class"]
  });
  syncStickyToast();

  /* favorites: dedicated screen for favorite stores + saved-for-later items */
  renderers.favorites = function(el){
    var favs = STORES.filter(function(s){ return S.favs.has(s.id); });
    var saved = S.saved || [];
    el.innerHTML =
      '<div class="topbar">' + backBtn() + '<h1>' + L("المفضلة","Favorites") + '</h1>' +
      '<span class="status live num">' + (favs.length + saved.length) + '</span></div>' +
      '<div class="qa-summary"><span class="ic">' + I.heart + '</span><div>' +
      '<h2>' + L("متاجرك وأصنافك المحفوظة","Your saved stores and items") + '</h2>' +
      '<p>' + L("كل اللي علّمت عليه بقلب أو حفظته لبعدين، في مكان واحد.","Everything you marked with a heart or saved for later, in one place.") + '</p></div></div>' +
      (favs.length ?
        '<div class="pad"><div class="sec-head"><h2>' + L("متاجر مفضلة","Favorite stores") +
        ' <span class="num">(' + favs.length + ')</span></h2></div></div>' +
        '<div class="qa-list">' + favs.map(function(s){
          return '<div class="qa-store"><button class="qa-store-main" data-fav-store="' + esc(s.id) + '">' +
            storeLogo(s) + '<span class="info"><h3>' + esc(s.name) + '</h3>' +
            '<div class="cat">' + esc(s.cuisine) + ' · ' + (s.is_open ? t("open") : t("closed")) + '</div>' +
            '<div class="addr">' + esc(s.address) + ' — ' + esc(s.area) + '</div>' + metaHtml(s) +
            '</span></button>' +
            '<button class="qa-remove" data-fav-remove="' + esc(s.id) + '" aria-label="' +
            L("إزالة من المفضلة","Remove from favorites") + '">' + I.heart + '</button></div>';
        }).join("") + '</div>' : "") +
      (saved.length ?
        '<div class="pad"><div class="sec-head"><h2>' + L("محفوظ لبعدين","Saved for later") +
        ' <span class="num">(' + saved.length + ')</span></h2></div></div>' +
        '<div class="qa-list">' + saved.map(function(sv,i){
          var st = STORES.find(function(x){ return String(x.id) === String(sv.storeId); });
          var p = st && st.products[sv.idx];
          var name = (p && p.name) || sv.name || L("صنف محفوظ","Saved item");
          var price = p ? p.price : (sv.price || 0);
          var img = p ? prodImg(p, st) : (sv.img || BN_IMG_PLACEHOLDER);
          return '<div class="qa-saved"><span class="item-thumb"><img src="' + esc(img) + '" alt="" loading="lazy"></span>' +
            '<span class="info"><h3>' + esc(name) + '</h3><p>' + esc((st && st.name) || sv.storeName || "") +
            ' · <span class="num">' + money(price) + ' ' + t("egp") + '</span></p></span>' +
            '<button data-fav-add="' + i + '">' + L("ضيف للسلة","Add to cart") + '</button></div>';
        }).join("") + '</div>' : "") +
      (!favs.length && !saved.length ?
        '<div class="qa-empty"><img class="char-float" src="assets/proto-2f1667d0.png" alt="">' +
        '<h3>' + L("لسه مفيش مفضلة","No favorites yet") + '</h3>' +
        '<p>' + L("افتح أي متجر من متاجر الأقصر الـ" + (STORES.length || DATA.total_stores || "") + " واضغط القلب، أو احفظ صنف من السلة لبعدين.","Open any of Luxor's " + (STORES.length || DATA.total_stores || "") + " stores and tap the heart, or save an item from your cart for later.") + '</p>' +
        '<button class="btn-main" id="favBrowse">' + L("تصفّح المتاجر","Browse stores") + '</button></div>' : "") +
      '<div style="height:24px"></div>';
    bindBack(el);
    el.querySelectorAll("[data-fav-store]").forEach(function(b){
      b.onclick = function(){ go("store", {storeId:b.dataset.favStore}); };
    });
    el.querySelectorAll("[data-fav-remove]").forEach(function(b){
      b.onclick = function(){
        var id = b.dataset.favRemove;
        S.favs.delete(id); S.favs.delete(+id);
        persistDemo();
        bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/favorites/" + encodeURIComponent(id),
          {method:"POST", headers:bnHeaders(), body:"{}"}).catch(function(){});
        toast(L("اتشال من المفضلة","Removed from favorites"));
        go("favorites", {replace:true});
      };
    });
    el.querySelectorAll("[data-fav-add]").forEach(function(b){
      b.onclick = async function(){
        var i = +b.dataset.favAdd, sv = S.saved[i];
        if (sv && await addSavedToCart(sv, b)){
          S.saved.splice(i, 1);
          if (window.persistDemo) window.persistDemo();
          setTimeout(function(){ go("cart"); }, 350);
        }
      };
    });
    var browse = el.querySelector("#favBrowse");
    if (browse) browse.onclick = function(){ go("home"); };
  };

  /* settings & privacy: appearance, language, notifications, policy */
  function policySheet(kind){
    var privacy = kind === "privacy";
    var sh = openSheet(
      '<h2>' + (privacy ? L("سياسة الخصوصية","Privacy policy") : L("شروط الاستخدام","Terms of use")) + '</h2>' +
      '<div class="qa-policy">' + (privacy ?
        L('<p><b>بيانات الطلب:</b> بنستخدم اسمك ورقمك وعنوان التوصيل عشان نجهّز طلبك ونوصّله ونبعت لك تحديثات التتبع.</p><p><b>الموقع:</b> الموقع الدقيق اختياري، وبيساعد الكابتن يوصلك أسرع. تقدر تقفله من الإعدادات في أي وقت.</p><p><b>العروض:</b> إشعارات العروض اختيارية ومش شرط لاستخدام بنانا.</p>',
          '<p><b>Order data:</b> We use your name, number and delivery address to prepare your order, deliver it and send tracking updates.</p><p><b>Location:</b> Precise location is optional and helps the captain reach you faster. You can turn it off in Settings at any time.</p><p><b>Offers:</b> Offer notifications are optional and are not required to use BANANA.</p>') :
        L('<p><b>الطلب من مكان أو مكانين:</b> تقدر تطلب من متجر واحد، أو من مكانين في نفس المشوار ونفس الكابتن يجيب الاتنين، ورسوم التوصيل بتكون مجموع رسوم المكانين بخصم 10%.</p><p><b>الأسعار والتوصيل:</b> الإجمالي ورسوم التوصيل والحد الأدنى بيظهروا قبل تأكيد الطلب.</p><p><b>الروشتة:</b> بنسعّر الروشتة ونبعتها لموافقتك قبل الدفع.</p>',
          '<p><b>One or two places per trip:</b> Order from one store, or from two places in the same trip with one captain bringing both; delivery is the two fees combined with 10% off.</p><p><b>Prices and delivery:</b> The total, delivery fee and minimum order are shown before you confirm.</p><p><b>Prescriptions:</b> We price your prescription and send it for your approval before payment.</p>')) +
      '<p><a href="privacy.html" target="_blank" rel="noopener">' + L("سياسة الخصوصية الكاملة","Full privacy policy") + '</a> · ' +
        '<a href="terms.html" target="_blank" rel="noopener">' + L("شروط الاستخدام الكاملة","Full terms") + '</a> · ' +
        '<a href="delete-account.html" target="_blank" rel="noopener">' + L("حذف الحساب","Delete account") + '</a></p></div>' +
      '<div class="acts"><button class="btn-main" id="qaPolicyOk">' + L("تمام","OK") + '</button></div>'
    );
    sh.querySelector("#qaPolicyOk").onclick = closeSheet;
  }
  renderers.settings = function(el){
    function prefRow(key, icon, title, sub){
      return '<div class="qa-row"><span class="ic">' + icon + '</span>' +
        '<span class="info"><h3>' + title + '</h3><p>' + sub + '</p></span>' +
        '<button class="switch ' + (S.prefs[key] ? "on" : "") + '" data-pref="' + key +
        '" aria-label="' + title + '"></button></div>';
    }
    el.innerHTML =
      '<div class="topbar">' + backBtn() + '<h1>' + L("الإعدادات والخصوصية","Settings & privacy") + '</h1></div>' +
      '<div class="qa-summary"><span class="ic">' + I.settings + '</span><div>' +
      '<h2>' + L("تحكّم في تجربتك","Control your experience") + '</h2>' +
      '<p>' + L("المظهر واللغة والإشعارات والخصوصية — كلها من هنا.","Appearance, language, notifications and privacy — all in one place.") + '</p></div></div>' +

      '<div class="qa-group"><h2>' + L("المظهر واللغة","Appearance & language") + '</h2><div class="qa-card">' +
      '<div class="qa-row"><span class="ic">' + I.moon + '</span><span class="info"><h3>' +
      L("الوضع الليلي","Dark mode") + '</h3><p>' + L("أريح للعين بالليل","Easier on the eyes at night") + '</p></span>' +
      '<button class="switch ' + (S.dark ? "on" : "") + '" id="qaDark" aria-label="' + L("الوضع الليلي","Dark mode") + '"></button></div>' +
      '<div style="padding:4px 8px 10px"><div class="qa-seg" id="qaLang">' +
      '<button data-lang="ar" class="' + (S.lang === "ar" ? "on" : "") + '">العربية</button>' +
      '<button data-lang="en" class="' + (S.lang === "en" ? "on" : "") + '">English</button></div></div>' +
      '<div style="padding:0 8px 10px"><div class="qa-seg three" id="qaFont">' +
      [[1,L("عادي","Normal")],[1.12,L("كبير","Large")],[1.25,L("أكبر","Largest")]].map(function(x){
        return '<button data-font="' + x[0] + '" class="' + (S.a11y.font === x[0] ? "on" : "") + '">' + x[1] + '</button>';
      }).join("") + '</div></div>' +
      '<div class="qa-row"><span class="ic">' + I.eye + '</span><span class="info"><h3>' +
      L("تباين عالٍ","High contrast") + '</h3><p>' + L("نص وحدود أوضح","Clearer text and borders") + '</p></span>' +
      '<button class="switch ' + (S.a11y.contrast ? "on" : "") + '" id="qaContrast" aria-label="' + L("تباين عالٍ","High contrast") + '"></button></div>' +
      '</div></div>' +

      '<div class="qa-group"><h2>' + L("الإشعارات","Notifications") + '</h2><div class="qa-card">' +
      prefRow("orders", I.box, L("إشعارات الطلب","Order notifications"), L("التحضير وخروج الكابتن والوصول","Preparation, captain pickup and arrival")) +
      prefRow("offers", I.tag, L("عروض بنانا","BANANA offers"), L("أكواد الخصم والتوصيل المجاني","Discount codes and free delivery")) +
      prefRow("rx", I.pill, L("تنبيهات الروشتة","Prescription alerts"), L("لما التسعيرة تبقى جاهزة لموافقتك","When pricing is ready for your approval")) +
      '</div></div>' +

      '<div class="qa-group"><h2>' + L("الخصوصية","Privacy") + '</h2><div class="qa-card">' +
      prefRow("location", I.pin, L("الموقع الدقيق","Precise location"), L("اختياري — بيساعد الكابتن يوصلك أسرع","Optional — helps the captain reach you faster")) +
      '<button class="qa-row" id="qaPrivacy"><span class="ic">' + I.shield + '</span>' +
      '<span class="info"><h3>' + L("سياسة الخصوصية","Privacy policy") + '</h3><p>' +
      L("بياناتك بتتستخدم إزاي","How your data is used") + '</p></span><span class="chev">' + I.chevR + '</span></button>' +
      '<button class="qa-row" id="qaTerms"><span class="ic">' + I.receipt + '</span>' +
      '<span class="info"><h3>' + L("شروط الاستخدام","Terms of use") + '</h3><p>' +
      L("الطلب والدفع والتوصيل","Ordering, payment and delivery") + '</p></span><span class="chev">' + I.chevR + '</span></button>' +
      '<button class="qa-row" id="qaDeleteAccount"><span class="ic">' + I.trash + '</span>' +
      '<span class="info"><h3>' + L("حذف الحساب","Delete account") + '</h3><p>' +
      L("حذف نهائي لبيانات حسابك","Permanently delete your account data") + '</p></span><span class="chev">' + I.chevR + '</span></button>' +
      '</div></div>' +

      '<div class="qa-group"><div class="qa-card"><div class="qa-row">' +
      '<span class="ic">' + I.store + '</span><span class="info"><h3>BANANA</h3><p>' +
      '<span class="num">' + DATA.total_stores + '</span> ' + L("متجر في الأقصر والبر الغربي والقرنة","stores in Luxor, the West Bank and Qurna") +
      '</p></span></div></div></div><div style="height:24px"></div>';

    bindBack(el);
    el.querySelector("#qaDark").onclick = function(e){
      S.dark = !S.dark;
      phone.classList.toggle("dark", S.dark);
      document.body.classList.toggle("dark", S.dark);
      e.currentTarget.classList.toggle("on", S.dark);
      setTimeout(function(){ go("settings", {replace:true}); }, 160);
    };
    el.querySelectorAll("#qaLang [data-lang]").forEach(function(b){
      b.onclick = function(){
        if (S.lang === b.dataset.lang) return;
        S.lang = b.dataset.lang;
        document.documentElement.lang = S.lang;
        document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
        toast(S.lang === "ar" ? "اللغة: العربية" : "Language: English");
        go("settings", {replace:true});
      };
    });
    el.querySelectorAll("#qaFont [data-font]").forEach(function(b){
      b.onclick = function(){
        S.a11y.font = +b.dataset.font;
        applyA11y();
        el.querySelectorAll("#qaFont [data-font]").forEach(function(x){
          x.classList.toggle("on", x === b);
        });
        toast(L("حجم النص اتظبط على كل الشاشات","Text size updated across the app"));
      };
    });
    el.querySelector("#qaContrast").onclick = function(e){
      S.a11y.contrast = !S.a11y.contrast;
      applyA11y();
      e.currentTarget.classList.toggle("on", S.a11y.contrast);
      toast(S.a11y.contrast ? L("التباين العالي اشتغل","High contrast on") : L("التباين العالي اتقفل","High contrast off"));
    };
    el.querySelectorAll("[data-pref]").forEach(function(b){
      b.onclick = function(){
        var key = b.dataset.pref;
        S.prefs[key] = !S.prefs[key];
        b.classList.toggle("on", S.prefs[key]);
        toast(S.prefs[key] ? L("اتفعّلت","Turned on") : L("اتقفلت","Turned off"));
      };
    });
    el.querySelector("#qaPrivacy").onclick = function(){ policySheet("privacy"); };
    el.querySelector("#qaTerms").onclick = function(){ policySheet("terms"); };
    el.querySelector("#qaDeleteAccount").onclick = function(){
      var tok = ""; try { tok = localStorage.getItem("banana_customer_token") || ""; } catch(e){}
      if (!tok){ toast(L("سجّل دخول الأول عشان تحذف حسابك","Sign in first to delete your account")); return; }
      var sh = openSheet(
        '<h2>' + L("حذف الحساب نهائيًا؟","Delete your account permanently?") + '</h2>' +
        '<div class="qa-policy"><p>' + L("هنحذف اسمك ورقمك وعناوينك ومفضلتك وإشعاراتك، وهنشيل بيانات التواصل من طلباتك القديمة. أرقام الطلبات والمبالغ بتفضل من غير بياناتك الشخصية لحسابات المتاجر. الحذف ده مش بيتراجع فيه.",
          "We delete your name, number, addresses, favorites and notifications, and strip contact details from past orders. Order numbers and amounts stay without your personal data for store accounting. This cannot be undone.") + '</p></div>' +
        '<div class="acts"><button class="btn-main" id="qaDelYes">' + L("أيوه، احذف حسابي","Yes, delete my account") + '</button>' +
        '<button class="btn-ghost" id="qaDelNo">' + L("لا، خلّيني","No, keep it") + '</button></div>');
      sh.querySelector("#qaDelNo").onclick = closeSheet;
      sh.querySelector("#qaDelYes").onclick = async function(){
        this.disabled = true;
        try {
          var res = await bnApi("https://banana-luxor-v4-uu0s.onrender.com/api/customer/me", {method:"DELETE", headers:bnHeaders()});
          if (!res.r.ok) throw new Error((res.d && res.d.error) || "delete failed");
          try{ ["banana_customer_token","banana_customer_refresh","banana_customer_me","banana_active_order_v1","banana_customer_orders_v1","bn_new_demo_v1","banana_rx_v1"].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}
          S.user={name:"ضيف بنانا",phone:""}; S.addresses=[]; S.selAddr=null; S.favs=new Set(); S.orders=[]; S.lastOrder=null;S.saved=[]; S.wallet=0; S.points=0; S.giftCards=[]; S.giftApplied=null; S.family=null;S.scheduled=[]; S.tickets=[]; S.notifUnread=0;S.plus={active:false,paused:false,plan:null,renewAt:null,pausedAt:null,saved:0,orders:0};
          closeSheet();
          toast(L("حسابك اتحذف. شكرًا إنك كنت مع بنانا","Your account was deleted. Thanks for using BANANA"));
          S.history = []; go("splash");
        } catch(e){
          this.disabled = false;
          toast(L("مش قادرين نحذف دلوقتي — جرّب تاني","Could not delete right now — try again"));
        }
      };
    };
  };

  /* profile: favorites replaces the duplicated offers row; settings joins support */
  var profileQA = renderers.profile;
  renderers.profile = function(el){
    profileQA(el);
    var offers = el.querySelector("#mOffers");
    if (offers && !el.querySelector("#mFavorites")){
      offers.id = "mFavorites";
      offers.onclick = function(){ go("favorites"); };
      offers.innerHTML = '<span class="ic">' + I.heart + '</span><span class="lbl">' +
        L("المفضلة","Favorites") + '</span><span class="val num">' +
        (S.favs.size + (S.saved ? S.saved.length : 0)) + '</span><span class="chev">' + I.chevR + '</span>';
    }
    var support = el.querySelector('[onclick="go(\'support\')"]');
    if (support && !el.querySelector("#mSettings")){
      var btn = document.createElement("button");
      btn.className = "menu-item";
      btn.id = "mSettings";
      btn.innerHTML = '<span class="ic">' + I.settings + '</span><span class="lbl">' +
        L("الإعدادات والخصوصية","Settings & privacy") + '</span><span class="chev">' + I.chevR + '</span>';
      btn.onclick = function(){ go("settings"); };
      support.before(btn);
    }
  };

  /* home quick actions: favorites takes the duplicated loyalty slot */
  var homeQA = renderers.home;
  renderers.home = function(el){
    homeQA(el);
    var acts = el.querySelectorAll(".x-row2 .quick-act");
    var last = acts[acts.length - 1];
    if (last){
      last.innerHTML = '<span class="ic">' + I.heart + '</span>' + L("المفضلة","Favorites");
      last.onclick = function(){ go("favorites"); };
    }
  };

  /* cart lines: move save-for-later into the shared second row */
  var cartQA = renderers.cart;
  renderers.cart = function(el){
    cartQA(el);
    el.querySelectorAll(".cart-line").forEach(function(line){
      var save = line.querySelector(".save-later");
      if (save && save.parentElement !== line) line.appendChild(save);
      var total = line.querySelector(".line-total");
      if (total && !total.dataset.qa){
        total.dataset.qa = "1";
        total.innerHTML += ' <small>' + t("egp") + '</small>';
      }
    });
  };
})();
