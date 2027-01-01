/* مساعد بنانا الذكي المتحدث — BANANA smart talking assistant.
   Zero-cost local brain (Egyptian Arabic intents over the live catalogue APIs)
   with browser speech in/out. Provider switch: /api/switches decides
   local (free, default) vs model (paid key on the host) — same UI either way.
   Never invents prices/data: every number comes from /api/search,
   /api/promos/advertised, /api/switches or the customer's own orders.
   Adding to the cart always waits for an explicit confirmation tap. */
(function () {
  'use strict';
  if (window.__bnAssistant) return; window.__bnAssistant = 1;
  var API = '';
  var muted = false; try { muted = localStorage.getItem('bn_asst_muted') === '1'; } catch (e) {}
  var switches = null, lastResults = [], pendingAdd = null, listening = false, recog = null;

  /* ---------- styles (light/dark via data-theme + prefers-color-scheme) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#bn-asst-fab{position:fixed;bottom:88px;inset-inline-start:14px;z-index:2147483000;width:56px;height:56px;border-radius:50%;border:2px solid #FFD21F;background:#5C2E0E;color:#FFD21F;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:0}',
    '#bn-asst-fab svg{width:28px;height:28px}',
    '#bn-asst-fab .dot{position:absolute;top:2px;inset-inline-end:2px;width:12px;height:12px;border-radius:50%;background:#FF7A00;border:2px solid #FFF3CF}',
    '#bn-asst{position:fixed;inset-inline:0;bottom:0;z-index:2147483001;display:none;justify-content:center;pointer-events:none}',
    '#bn-asst.open{display:flex}',
    '#bn-asst-card{pointer-events:auto;width:min(480px,100vw);max-height:min(78vh,640px);display:flex;flex-direction:column;background:var(--bn-asst-bg,#FFFBF0);color:var(--bn-asst-ink,#3E1D07);border-radius:22px 22px 0 0;box-shadow:0 -12px 44px rgba(0,0,0,.35);font:15px/1.55 system-ui,"Segoe UI",Tahoma,sans-serif;overflow:hidden}',
    ':root[data-theme="dark"]{--bn-asst-bg:#2A1A0C;--bn-asst-ink:#FFF3D6;--bn-asst-mut:#D8BFA3;--bn-asst-bd:#4A2E14;--bn-asst-in:#38220F}',
    '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bn-asst-bg:#2A1A0C;--bn-asst-ink:#FFF3D6;--bn-asst-mut:#D8BFA3;--bn-asst-bd:#4A2E14;--bn-asst-in:#38220F}}',
    '#bn-asst-head{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#5C2E0E;color:#FFF3CF}',
    '#bn-asst-head b{font-size:16px}#bn-asst-head small{display:block;color:#FFD21F;font-size:12px}',
    '#bn-asst-head button{margin-inline-start:auto;background:none;border:0;color:#FFF3CF;font-size:19px;cursor:pointer;padding:6px}',
    '#bn-asst-head button+button{margin-inline-start:0}',
    '#bn-asst-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:9px}',
    '.bn-msg{max-width:88%;padding:10px 13px;border-radius:16px;white-space:pre-wrap;word-break:break-word}',
    '.bn-msg.me{align-self:flex-start;background:#FFD21F;color:#3E1D07;border-end-start-radius:4px}',
    '.bn-msg.bot{align-self:flex-end;background:var(--bn-asst-in,#FFF3CF);border:1px solid var(--bn-asst-bd,#F0DFC0);border-end-end-radius:4px}',
    '.bn-item{display:flex;gap:10px;align-items:center;background:var(--bn-asst-in,#FFF3CF);border:1px solid var(--bn-asst-bd,#F0DFC0);border-radius:14px;padding:8px;align-self:stretch}',
    '.bn-item img{width:52px;height:52px;object-fit:contain;background:#fff;border-radius:10px;flex:none}',
    '.bn-item .inf{flex:1;min-width:0}.bn-item b{display:block;font-size:14px}.bn-item small{color:var(--bn-asst-mut,#8A6A45)}',
    '.bn-item .pr{font-weight:800;color:#B25B00}:root[data-theme="dark"] .bn-item .pr{color:#FFD21F}',
    '.bn-add{border:0;background:#FF7A00;color:#3E1D07;font-weight:800;border-radius:999px;padding:8px 14px;cursor:pointer;flex:none}',
    '.bn-chips{display:flex;gap:7px;flex-wrap:wrap;padding:0 14px 10px}',
    '.bn-chips button{border:1px solid var(--bn-asst-bd,#E8CF9F);background:none;color:inherit;border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;font-size:13px}',
    '#bn-asst-form{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--bn-asst-bd,#F0DFC0)}',
    '#bn-asst-in{flex:1;border:1px solid var(--bn-asst-bd,#E8CF9F);border-radius:999px;padding:11px 15px;font:inherit;background:var(--bn-asst-in,#fff);color:inherit;min-width:0}',
    '#bn-asst-form button{width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center}',
    '#bn-asst-send{background:#FF7A00;color:#3E1D07}#bn-asst-mic{background:#5C2E0E;color:#FFD21F}',
    '#bn-asst-mic.live{background:#C0392B;color:#fff;animation:bnPulse 1s infinite}',
    '@keyframes bnPulse{50%{transform:scale(1.12)}}',
    '@media (prefers-reduced-motion:reduce){#bn-asst-mic.live{animation:none}}'
  ].join('\n');
  document.head.appendChild(css);

  var micSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>';
  var fab = document.createElement('button');
  fab.id = 'bn-asst-fab'; fab.setAttribute('aria-label', 'مساعد بنانا الذكي');
  fab.innerHTML = micSvg + '<span class="dot"></span>';
  var wrap = document.createElement('div'); wrap.id = 'bn-asst'; wrap.setAttribute('dir', 'rtl');
  wrap.innerHTML =
    '<div id="bn-asst-card" role="dialog" aria-label="مساعد بنانا">' +
    '<div id="bn-asst-head"><div><b>مساعد بنانا</b><small>اتكلم أو اكتب بالعامية، وأنا أظبطلك الطلب</small></div>' +
    '<button id="bn-asst-mute" aria-label="كتم الصوت"></button>' +
    '<button id="bn-asst-x" aria-label="إغلاق">✕</button></div>' +
    '<div id="bn-asst-log"></div>' +
    '<div class="bn-chips">' +
    ['عايز بيتزا', 'إيه العروض؟', 'قارن أسعار اللبن', 'طلب من مكانين؟', 'حالة طلبي'].map(function (c) {
      return '<button data-chip="' + c + '">' + c + '</button>';
    }).join('') + '</div>' +
    '<form id="bn-asst-form"><input id="bn-asst-in" placeholder="قولّي عايز إيه…" autocomplete="off">' +
    '<button type="button" id="bn-asst-mic" aria-label="اتكلم">' + micSvg + '</button>' +
    '<button type="submit" id="bn-asst-send" aria-label="ابعت">➤</button></form></div>';
  function mount() { document.body.appendChild(fab); document.body.appendChild(wrap); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  var log = wrap.querySelector('#bn-asst-log'), input = wrap.querySelector('#bn-asst-in');
  var muteBtn = wrap.querySelector('#bn-asst-mute');
  function paintMute() { muteBtn.textContent = muted ? '🔇' : '🔊'; muteBtn.title = muted ? 'شغّل الصوت' : 'اكتم الصوت'; }
  paintMute();
  muteBtn.onclick = function () {
    muted = !muted; try { localStorage.setItem('bn_asst_muted', muted ? '1' : '0'); } catch (e) {}
    if (muted && window.speechSynthesis) speechSynthesis.cancel();
    paintMute();
  };
  wrap.querySelector('#bn-asst-x').onclick = function () { wrap.classList.remove('open'); if (window.speechSynthesis) speechSynthesis.cancel(); };
  var greeted = false;
  fab.onclick = function () {
    wrap.classList.toggle('open');
    if (wrap.classList.contains('open')) {
      loadSwitches();
      if (!greeted) { greeted = true; say('أهلًا بيك في بنانا! قولّي عايز تطلب إيه، أو اسألني عن العروض والتوصيل وحالة طلبك.'); }
      setTimeout(function () { input.focus(); }, 60);
    }
  };
  wrap.querySelectorAll('[data-chip]').forEach(function (b) {
    b.onclick = function () { ask(b.getAttribute('data-chip')); };
  });
  wrap.querySelector('#bn-asst-form').onsubmit = function (e) {
    e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; ask(v);
  };

  /* ---------- voice out / in (browser engines, free) ---------- */
  function speak(text) {
    if (muted || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text.replace(/[🍌✨]/g, ''));
      u.lang = 'ar-EG'; u.rate = 1.02;
      var vs = speechSynthesis.getVoices() || [];
      var ar = vs.filter(function (v) { return /^ar/i.test(v.lang); });
      if (ar.length) u.voice = ar.filter(function (v) { return /EG/i.test(v.lang); })[0] || ar[0];
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  var micBtn = wrap.querySelector('#bn-asst-mic');
  micBtn.onclick = function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say('المتصفح ده مش بيدعم السمع الصوتي، اكتبلي طلبك وأنا أنفذه على طول.'); return; }
    if (listening && recog) { try { recog.stop(); } catch (e) {} return; }
    recog = new SR(); recog.lang = 'ar-EG'; recog.interimResults = false; recog.maxAlternatives = 1;
    recog.onstart = function () { listening = true; micBtn.classList.add('live'); input.placeholder = 'سامعك… اتكلم'; };
    recog.onend = function () { listening = false; micBtn.classList.remove('live'); input.placeholder = 'قولّي عايز إيه…'; };
    recog.onerror = function () { say('ما سمعتكش كويس، جرب تاني أو اكتب طلبك.'); };
    recog.onresult = function (ev) {
      var t = ev.results[0][0].transcript; if (t) ask(t);
    };
    try { recog.start(); } catch (e) { say('مش قادر أفتح المايك دلوقتي، اكتب طلبك.'); }
  };

  /* ---------- chat rendering ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bubble(text, who) {
    var d = document.createElement('div'); d.className = 'bn-msg ' + who; d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function say(text) { bubble(text, 'bot'); speak(text); }
  function itemCard(it, qty, note) {
    var d = document.createElement('div'); d.className = 'bn-item';
    d.innerHTML = (it.image ? '<img src="' + esc(it.image) + '" alt="">' : '') +
      '<div class="inf"><b>' + esc(it.name) + '</b><small>' + esc(it.storeName || '') + '</small><br>' +
      '<span class="pr">' + Number(it.price) + ' جنيه</span></div>' +
      '<button class="bn-add">ضيف للسلة</button>';
    d.querySelector('.bn-add').onclick = function () { confirmAdd(it, qty || 1, note || ''); };
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function confirmAdd(it, qty, note) {
    pendingAdd = { it: it, qty: qty, note: note };
    var total = Number(it.price) * qty;
    var d = bubble('أضيف ' + qty + ' × ' + it.name + ' من ' + (it.storeName || 'المتجر') +
      (note ? ' (' + note + ')' : '') + ' بـ' + total + ' جنيه؟', 'bot');
    var row = document.createElement('div'); row.className = 'bn-chips'; row.style.padding = '0';
    row.innerHTML = '<button data-yes="1">أيوه، ضيف</button><button data-no="1">لا، استنى</button>';
    row.querySelector('[data-yes]').onclick = function () { row.remove(); doAdd(); };
    row.querySelector('[data-no]').onclick = function () { row.remove(); pendingAdd = null; say('تمام، ما ضفتش حاجة. عايز حاجة تانية؟'); };
    log.appendChild(row); log.scrollTop = log.scrollHeight;
    speak(d.textContent);
  }

  /* ---------- cart bridges: new app (S.cart/S.cart2 slots) & old app (S.cart map) ---------- */
  function doAdd() {
    if (!pendingAdd) return;
    var it = pendingAdd.it, qty = pendingAdd.qty, note = pendingAdd.note; pendingAdd = null;
    var S = window.S;
    try {
      if (S && S.cart2 !== undefined && typeof window.storeById === 'function') {
        /* new app: find product index inside its store, reuse native addToCart */
        var st = window.storeById(it.storeId);
        var idx = st && st.products ? st.products.findIndex(function (p) { return String(p.id) === String(it.id) || p.name === it.name; }) : -1;
        if (idx >= 0 && typeof window.addToCart === 'function') {
          var ok = window.addToCart(it.storeId, idx, qty);
          if (ok === false) { say('الصنف ده مش متاح للإضافة دلوقتي من المتجر ده.'); return; }
          if (note) attachNoteNew(it, note);
          say('اتضاف ' + qty + ' × ' + it.name + ' للسلة. عايز حاجة تانية ولا نكمل الطلب؟'); return;
        }
      }
      if (S && S.cart && !Array.isArray(S.cart)) {
        /* old app cart map (also the shape the new app persists per slot) */
        if (typeof window.ITEM_INDEX === 'object' && window.ITEM_INDEX[it.id] && typeof window.addToCart === 'function' && S.cart2 === undefined) {
          window.addToCart(it.id);
          for (var i = 1; i < qty; i++) window.addToCart(it.id);
          if (note && S.cart[it.id]) { S.cart[it.id].note = note; if (window.saveCart) window.saveCart(); }
          say('اتضاف ' + qty + ' × ' + it.name + ' للسلة. عايز حاجة تانية؟'); return;
        }
        var cur = S.cart[it.id];
        if (cur) cur.qty += qty;
        else S.cart[it.id] = { id: it.id, name: it.name, price: Number(it.price), qty: qty, storeName: it.storeName || '', note: note, img: it.image || '', storeId: it.storeId };
        if (window.saveCart) window.saveCart();
        if (window.refreshCartUI) window.refreshCartUI();
        say('اتضاف ' + qty + ' × ' + it.name + ' للسلة. عايز حاجة تانية؟'); return;
      }
    } catch (e) {}
    say('مش قادر أوصل للسلة من هنا دلوقتي، افتح الصنف من البحث وضيفه، وأنا معاك في أي سؤال.');
  }
  function attachNoteNew(it, note) {
    try {
      var S = window.S, slots = [S.cart, S.cart2];
      for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        if (sl && String(sl.storeId) === String(it.storeId) && sl.items) {
          Object.keys(sl.items).forEach(function (k) { if (sl.items[k] && sl.items[k].name === it.name) sl.items[k].note = note; });
        }
      }
      if (typeof window.persistCart === 'function') window.persistCart();
    } catch (e) {}
  }

  /* ---------- local brain ---------- */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ٰٟ]/g, '').replace(/ـ/g, '')
      .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/\s+/g, ' ').trim();
  }
  var NUMS = { 'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تسعه': 9, 'عشره': 10, 'نص': 1 };
  function parseQty(t) {
    var m = t.match(/(\d+)\s*(?:x|×)?/);
    if (m && +m[1] > 0 && +m[1] <= 50) return +m[1];
    for (var k in NUMS) if (t.indexOf(k) >= 0) return NUMS[k];
    return 1;
  }
  function parseNote(t) {
    var m = t.match(/(?:من غير|بدون|بلاش)\s+([^\d،,.]+)/) || t.match(/(?:زياده|زود|اضافه)\s+([^\d،,.]+)/);
    return m ? m[0].trim() : '';
  }
  function cleanQuery(t) {
    return t.replace(/(عايز|عاوز|محتاج|اطلب|هات|جيب|ضيف|اضف|زود|لو سمحت|من فضلك|دور علي|دور على|ابحث عن|فين|عندك|فيه|في|قارن|اسعار|أسعار|سعر|ارخص|أرخص|احسن|أحسن)/g, ' ')
      .replace(/\d+/g, ' ').replace(/(واحد|واحده|اتنين|اثنين|تلاته|ثلاثه|اربعه|خمسه|سته|سبعه|تمانيه|تسعه|عشره)/g, ' ')
      .replace(/(من غير|بدون|بلاش|زياده)\s+\S+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function getJSON(url) { return fetch(API + url).then(function (r) { return r.json(); }); }
  function loadSwitches() {
    if (switches) return Promise.resolve(switches);
    return getJSON('/api/switches').then(function (j) { switches = j; return j; }).catch(function () { return null; });
  }
  function searchItems(q) {
    return getJSON('/api/search?q=' + encodeURIComponent(q)).then(function (j) {
      return (j.items || []).filter(function (i) { return i.available !== false && Number(i.price) > 0; });
    });
  }
  function showResults(items, qty, note, compare) {
    lastResults = items;
    if (!items.length) { say('ما لقيتش الصنف ده في المتاجر دلوقتي. جرب اسم تاني أو قولّي نوع الأكلة وأنا أقترح.'); return; }
    var sorted = items.slice().sort(function (a, b) { return Number(a.price) - Number(b.price); });
    if (compare) {
      var lo = sorted[0], hi = sorted[sorted.length - 1];
      say('قارنتلك ' + items.length + ' اختيار. الأرخص ' + lo.name + ' من ' + lo.storeName + ' بـ' + lo.price + ' جنيه' +
        (hi.price !== lo.price ? '، والأغلى ' + hi.price + ' جنيه. الفرق ' + (hi.price - lo.price) + ' جنيه.' : '.'));
      sorted.slice(0, 4).forEach(function (it) { itemCard(it, qty, note); });
      return;
    }
    say('لقيتلك دول، اختار اللي يعجبك وأضيفهولك بعد ما تأكد:');
    items.slice(0, 4).forEach(function (it) { itemCard(it, qty, note); });
  }
  function orderStatus() {
    var orders = [];
    try { if (window.S && Array.isArray(window.S.orders)) orders = window.S.orders; } catch (e) {}
    if (!orders.length) {
      try { orders = JSON.parse(localStorage.getItem('banana_customer_orders_v1') || '[]'); } catch (e) {}
    }
    if (!orders.length) { say('مش شايف طلبات على الجهاز ده. لو طلبت قبل كده هتلاقيها في «طلباتي»، ولو لسه ما طلبتش قولّي عايز إيه وأبدأ معاك.'); return; }
    var o = orders.find(function (x) { return x.status === 'live' || x.status === 'active'; }) || orders[0];
    var st = o.statusLabel || o.status || o.state || 'قيد التنفيذ';
    say('آخر طلب ليك' + (o.no ? ' رقم ' + o.no : '') + ' حالته: ' + st + '. تقدر تتابعه لحظة بلحظة من «طلباتي».');
  }
  function ask(raw) {
    bubble(raw, 'me');
    var t = norm(raw);
    /* confirmation replies */
    if (pendingAdd && /^(ايوه|اه|تمام|ضيف|اكيد|اوك|ok|نعم)/.test(t)) { doAdd(); return; }
    if (pendingAdd && /^(لا|استني|استنى|بلاش|الغي)/.test(t)) { pendingAdd = null; say('تمام، ما ضفتش حاجة.'); return; }
    loadSwitches().then(function (sw) {
      var eff = (sw && sw.effective) || {};
      if (eff.assistant === false) { say('المساعد مقفول دلوقتي من الإدارة، تقدر تطلب عادي من التطبيق.'); return; }
      /* paid-model provider, when the switch + host key are on: same UI */
      if (eff.assistantMode === 'model') {
        fetch(API + '/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: raw }) })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (j && j.reply) say(j.reply); else localBrain(t, raw, sw); })
          .catch(function () { localBrain(t, raw, sw); });
        return;
      }
      localBrain(t, raw, sw);
    });
  }
  function localBrain(t, raw, sw) {
    var eff = (sw && sw.effective) || {};
    if (/^(سلام|اهلا|هاي|صباح|مساء|ازيك|عامل ايه)/.test(t)) {
      say('أهلًا أهلًا! أنا مساعد بنانا. قولّي عايز تاكل إيه أو تدور على إيه، وأنا أجيبهولك بأحسن سعر.'); return;
    }
    if (/(شكرا|تسلم|حبيبي)/.test(t)) { say('العفو، ده واجبي. عايز حاجة تانية؟'); return; }
    if (/(عروض|خصم|كود|كوبون|تخفيض)/.test(t)) {
      getJSON('/api/promos/advertised').then(function (j) {
        var p = (j.promos || []).filter(function (x) { return x.active; });
        if (!p.length) { say('مفيش أكواد خصم شغالة دلوقتي، بس تابعنا، العروض بتتجدد.'); return; }
        say('العروض الشغالة دلوقتي: ' + p.map(function (x) {
          return x.code + (x.type === 'FREE_DELIVERY' ? ' توصيل مجاني' : ' خصم ' + x.value + ' جنيه');
        }).join('، ') + '. حط الكود وانت بتأكد الطلب.');
      }).catch(function () { say('مش قادر أجيب العروض دلوقتي، جرب كمان شوية.'); });
      return;
    }
    if (/(حاله طلبي|طلبي فين|وصل فين|تتبع|طلباتي|الاوردر)/.test(t)) { orderStatus(); return; }
    if (/(مكانين|متجرين|طلب مزدوج|من مكانين|محلين)/.test(t)) {
      say('أيوه، تقدر تطلب من مكانين في نفس المشوار وكابتن واحد يوصلهملك، ورسوم التوصيل عليها خصم 10%. ضيف من أول مكان وبعدين التاني عادي، والسلة هتجمعهم.'); return;
    }
    if (/(توصيل|رسوم|الشحن|بيوصل|مده|وقت|هيوصل امتي|هيوصل امتى)/.test(t) && !/(عايز|اطلب|ضيف)/.test(t)) {
      var fee = sw && sw.delivFee, free = sw && sw.freeOver;
      say('التوصيل داخل الأقصر، والرسوم ' + (fee ? fee + ' جنيه' : 'بتظهر حسب المتجر قبل تأكيد الطلب') +
        (free ? '، ومجاني لو طلبك عدى ' + free + ' جنيه' : '') + '. الوقت بيظهر لكل متجر حسب بعده عنك.'); return;
    }
    if (/(دفع|كاش|فيزا|كارت|ابل باي|جوجل باي|محفظه)/.test(t)) {
      var ways = [];
      if (eff.payCod !== false) ways.push('كاش عند الاستلام');
      if (eff.payCard) ways.push('كارت');
      if (eff.payWallet) ways.push('محفظة');
      if (eff.payApple) ways.push('Apple Pay');
      if (eff.payGoogle) ways.push('Google Pay');
      say('طرق الدفع الشغالة دلوقتي: ' + (ways.join(' و') || 'كاش عند الاستلام') + '.'); return;
    }
    if (/(اقسام|قسم|تصنيفات|عندكم ايه|بيبيعوا ايه)/.test(t)) {
      var cats = eff.categories ? Object.keys(eff.categories).filter(function (c) { return eff.categories[c]; }) : [];
      say(cats.length ? 'أقسام بنانا: ' + cats.join('، ') + '. عايز تدور في قسم معين؟'
        : 'عندنا مطاعم وماركت وصيدليات وكافيهات ومخبوزات وعناية وجمال. عايز إيه؟'); return;
    }
    if (/(مواعيد|بيفتح|بيقفل|فاتح|مفتوح)/.test(t)) {
      say('كل متجر له مواعيده وبتظهر على صفحته، والمفتوح دلوقتي بيبان بعلامة «مفتوح». قولّي اسم المتجر أو الصنف وأقولك المتاح.'); return;
    }
    if (/(مساعده|تساعدني|بتعمل ايه|امكانياتك)/.test(t)) {
      say('أقدر أدورلك على أي صنف أو متجر، أقارن الأسعار، أضيف للسلة بالكمية والملاحظات بعد تأكيدك، وأقولك العروض وحالة طلبك. جرب تقول: عايز اتنين بيتزا من غير بصل.'); return;
    }
    /* search / add / compare */
    var qty = parseQty(t), note = parseNote(t), compare = /(قارن|ارخص|احسن سعر|افضل سعر)/.test(t);
    var q = cleanQuery(t);
    if (!q || q.length < 2) { say('قولّي اسم الصنف أو المتجر اللي بتدور عليه، زي «عايز كشري» أو «قارن أسعار اللبن».'); return; }
    bubble('بدورلك على «' + q + '»…', 'bot');
    searchItems(q).then(function (items) { showResults(items, qty, note, compare); })
      .catch(function () { say('حصلت مشكلة في البحث، جرب تاني.'); });
  }
  /* expose for tests */
  window.__bnAssistantAsk = ask;
})();
