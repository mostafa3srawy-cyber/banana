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
    ['جعان', 'أكل صحي خفيف', 'خططلي طلب كامل', 'إيه العروض؟', 'قارن أسعار اللبن', 'حالة طلبي'].map(function (c) {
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
  /* اللهجة ثابتة: عامية مصرية دائمًا، صوتًا ونصًا — بقرار مصطفى.
     نختار أفضل صوت مصري متاح في المتصفح، ولو مفيش مصري نأخذ أقرب عربي
     مع تثبيت لغة النطق ar-EG عشان النطق يفضل مصريًا قدر الإمكان. */
  function bestEgyptianVoice() {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var ar = vs.filter(function (v) { return /^ar/i.test(v.lang || ''); });
    if (!ar.length) return null;
    function score(v) {
      var lang = (v.lang || '').toLowerCase(), name = (v.name || '').toLowerCase(), n = 0;
      if (lang === 'ar-eg') n += 100;
      else if (/^ar[-_]eg/.test(lang)) n += 90;
      if (/egypt|مصر|masri|hoda|salma/.test(name)) n += 40;
      if (/natural|neural|online|premium|enhanced/.test(name)) n += 15;
      if (v.localService) n += 5;
      if (v.default) n += 3;
      return n;
    }
    return ar.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }
  if (window.speechSynthesis && speechSynthesis.addEventListener) {
    speechSynthesis.addEventListener('voiceschanged', function () { bestEgyptianVoice(); });
    bestEgyptianVoice();
  }
  /* كتابة صوتية مصرية للنص المنطوق فقط: أغلب أصوات الأندرويد فصحى/خليجية،
     فبنعيد كتابة الكلام زي ما المصري بينطقه عشان الصوت يطلع مصري. */
  function egyptianize(t) {
    var lex = {
      'دلوقتي':'دِلْوَئْتِي','دلوقت':'دِلْوَئْت','قوي':'أَوِي','قويي':'أَوِي',
      'عايز':'عَايِز','عاوز':'عَايِز','عايزة':'عَايْزَة','قولّي':'أُولِّي','قولي':'أُولِي',
      'قول':'أُول','قال':'أَال','يقول':'يِأُول','قلت':'أُلْت',
      'إيه':'إِيه','ايه':'إِيه','ليه':'لِيه','ازاي':'إِزَّاي','إزاي':'إِزَّاي',
      'كده':'كِدَه','كدا':'كِدَه','أوي':'أَوِي','اوي':'أَوِي','جدًا':'جِدًّا','جدا':'جِدًّا',
      'عشان':'عَشَان','علشان':'عَشَان','مش':'مِش','مفيش':'مَفِيش','فيه':'فِيه',
      'ده':'دَه','دي':'دِي','دول':'دُول','اللي':'إِلِّي','إللي':'إِلِّي',
      'أهلًا':'أَهْلًا','أهلا':'أَهْلًا','تمام':'تَمَام','حاضر':'حَاضِر',
      'طلبك':'طَلَبَك','طلب':'طَلَب','هطلب':'هَطْلُب','أطلب':'أَطْلُب','تطلب':'تِطْلُب',
      'أجيبهولك':'أَجِيبْهُولَك','أجيبلك':'أَجِيبْلَك','أظبطلك':'أَظَبَّطْلَك','أظبطهولك':'أَظَبَّطْهُولَك',
      'أرشحلك':'أَرَشَّحْلَك','بدورلك':'بَدَوَّرْلَك','بجهزلك':'بَجَهَّزْلَك',
      'حاجة':'حَاجَة','حاجه':'حَاجَة','أكلة':'أَكْلَة','اكلة':'أَكْلَة',
      'جعان':'جَعَان','زهقان':'زَهْقَان','تعبان':'تَعْبَان',
      'بكرة':'بُكْرَة','امبارح':'إِمْبَارِح','النهارده':'إِنَّهَارْدَه','النهاردة':'إِنَّهَارْدَه',
      'شوية':'شُوَيَّة','شويه':'شُوَيَّة','كتير':'كِتِير','قليل':'أُلَيِّل','قليلة':'أُلَيِّلَة',
      'أحسن':'أَحْسَن','أرخص':'أَرْخَص','أغلى':'أَغْلَى','أقرب':'أَأْرَب',
      'وقت':'وَئْت','دقيقة':'دِئِيئَة','دقائق':'دَأَايِئ','دقايق':'دَأَايِئ',
      'جنيه':'جِنِيه','جنيها':'جِنِيه','فلوس':'فِلُوس','سعر':'سِعْر','أسعار':'أَسْعَار','اسعار':'أَسْعَار',
      'قارن':'أَارِن','مقارنة':'مُأَارَنَة','قسم':'أِسْم','أقسام':'أَأْسَام','اقسام':'أَأْسَام',
      'قلب':'أَلْب','قريب':'أُرَيِّب','بعيد':'بِعِيد','قدام':'أُدَّام','ورا':'وَرَا',
      'ثواني':'سَوَانِي','ثانية':'سَانْيَة','ثلاثة':'تَلَاتَة','تلاتة':'تَلَاتَة',
      'ذوق':'زُوأ','لذيذ':'لَزِيز','هذا':'دَه','هذه':'دِي','ذلك':'دَه',
      'ماذا':'إِيه','لماذا':'لِيه','كيف':'إِزَّاي','أين':'فِين','فين':'فِين',
      'أيضًا':'كَمَان','ايضا':'كَمَان','كمان':'كَمَان','لسه':'لِسَّه','لسا':'لِسَّه',
      'خلاص':'خَلَاص','طيب':'طَيِّب','ماشي':'مَاشِي','يلا':'يَالَّا','يالا':'يَالَّا',
      'معايا':'مَعَايَا','معاك':'مَعَاك','عندي':'عَنْدِي','عندك':'عَنْدَك',
      'بيتزا':'بِيتْزَا','كشري':'كُشَرِي','فراخ':'فِرَاخ','لحمة':'لَحْمَة',
      'صحي':'صِحِّي','خفيف':'خَفِيف','سعرات':'سُعْرَات','حرارية':'حَرَارِيَّة',
      'متاجر':'مَتَاجِر','متجر':'مَتْجَر','توصيل':'تَوْصِيل','مجاني':'مَجَّانِي',
      'عروض':'عُرُوض','تطبيق':'تَطْبِيق','فوق':'فُوق','قسم':'أِسْم','خصم':'خَصْم','سلة':'سَلَّة','حالة':'حَالَة'
    };
    t = String(t || '').replace(/[🍌✨⭐]/g, '').replace(/BANANA/gi, 'بَنَانَا').replace(/Plus/gi, 'بْلَس');
    t = t.replace(/[ً-ٰٟ]/g, function (m) { return m; });
    var words = t.split(/(\s+)/);
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!w.trim()) continue;
      var m = w.match(/^([«"“(]*)(.*?)([»"”):؛.!؟،]*)$/);
      var core = m ? m[2] : w;
      var bare = core.replace(/[ً-ٰٟ]/g, '').replace(/ّ/g, '');
      if (lex[core]) core = lex[core];
      else if (lex[bare]) core = lex[bare];
      else if (/^[وفبل]/.test(bare) && lex[bare.slice(1)]) core = bare[0] + lex[bare.slice(1)];
      else {
        core = core
          .replace(/الذي|التي/g, 'إِلِّي')
          .replace(/ث/g, 'ت').replace(/ذ/g, 'د')
          .replace(/ق/g, 'أ')
          .replace(/ة(?=$|\s)/g, 'ه');
      }
      words[i] = (m ? m[1] : '') + core + (m ? m[3] : '');
    }
    return words.join('')
      .replace(/([.!؟؛])\s*/g, '$1 ')
      .replace(/\s+/g, ' ').trim();
  }
  function speak(text) {
    if (muted || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      var spoken = egyptianize(text);
      var parts = spoken.match(/[^.!؟؛\n]+[.!؟؛]?/g) || [spoken];
      var v = bestEgyptianVoice();
      parts.forEach(function (part) {
        part = part.trim(); if (!part) return;
        var u = new SpeechSynthesisUtterance(part);
        u.lang = 'ar-EG'; u.rate = 0.96; u.pitch = 1.04;
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      });
    } catch (e) {}
  }
  var micBtn = wrap.querySelector('#bn-asst-mic');
  micBtn.onclick = function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say('المتصفح ده مش بيدعم السمع الصوتي، اكتبلي طلبك وأنا أنفذه على طول.'); return; }
    if (listening && recog) { try { recog.stop(); } catch (e) {} return; }
    recog = new SR(); recog.lang = 'ar-EG'; /* سمع مصري ثابت */ recog.interimResults = false; recog.maxAlternatives = 1;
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
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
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
  var SYN = { 'ساقعه':'عصير', 'ساقع':'عصير', 'مشروب ساقع':'عصير', 'صداع':'بنادول', 'دوا':'مسكن', 'دواء':'مسكن',
    'عيش':'خبز', 'فراخ':'دجاج', 'رز':'ارز', 'ميه':'مياه', 'حاجه حلوه':'كنافه', 'فلافل':'طعميه', 'همبرجر':'برجر' };
  function cleanQuery(t) {
    var q = t.replace(/(من غير|بدون|بلاش|زياده|زيادة)\s+\S+/g, ' ').replace(/[؟?!.,،؛:()«»"']/g, ' ')
      .replace(/(عايز|عاوز|عايزه|محتاج|محتاجه|اطلب|اطلبلي|هاتلي|هات|جيبلي|جيب|ضيفلي|ضيف|اضف|زود|لو سمحت|من فضلك|دور علي|دور على|ابحث عن|فين|عندك|عندكم|فيه|قارن|اسعار|سعر|ارخص|احسن|افضل|ايه|اي|نفسي|نفسي في|انا|احنا|النهارده|دلوقتي|اوى|اوي|جدا|خالص|بس|كده|يعني|ممكن|ينفع|لو|من|في|على|علي|الي|إلى|مع|بتاع|بتاعة|زي|علشان|عشان|لاني|لأني|معايا|ميزانيتي|ميزانيه|جنيه|اكل|اكله|وجبه|طلب|حاجه|حاجة)/g, ' ')
      .replace(/(سعره حراريه|سعرات حراريه|سعرات|سعره|كالوري|حراريه)/g, ' ').replace(/\d+/g, ' ')
      .replace(/(واحد|واحده|اتنين|اثنين|تلاته|ثلاثه|اربعه|خمسه|سته|سبعه|تمانيه|تسعه|عشره|شخصين|اشخاص|افراد)/g, ' ')
      .replace(/(من غير|بدون|بلاش|زياده)\s+\S+/g, ' ').replace(/\s+/g, ' ').trim();
    for (var k in SYN) { if (q === k || q.indexOf(k + ' ') === 0) { q = SYN[k] + q.slice(k.length); break; } }
    return q.trim();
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

    /* --- تطوير: غامض، بيتي، سهرة، سرعة، أفضل مطعم، رخيص، سكر --- */
    if (/(شكرا|تسلم|حبيبي|ربنا يخليك)/.test(t)) { say('العفو يا صاحبي، ده واجبي. عايز حاجة تانية؟'); chips(['جعان','إيه العروض؟']); return; }
    if (/(حاجه ساقعه|مشروب ساقع|عطشان|عايز اشرب)/.test(t)) { recommend('drink', 'حاجة ساقعة تروي: عصير طبيعي وسموذي، دي اختياراتك:'); return; }
    if (/^(عايز حاجه|عايز اي حاجه|مش عارف|محتار|اقترح عليا|ايه رايك|رشحلي|اختارلي)/.test(t) || t === 'حاجه') {
      var hr0 = new Date().getHours();
      say('سيبها عليّا! على حسب الوقت والمزاج، دي أقرب ترشيحات:');
      recommend(mem.diet ? 'diet' : (hr0 >= 22 || hr0 < 5 ? 'late' : hr0 < 11 ? 'breakfast' : 'family'),
        mem.diet ? 'وبما إنك ماشي خفيف، دي اختيارات صحية:' : 'اختيارات تشبع وتظبط المزاج:');
      return;
    }
    if (/(زي بتاع ماما|اكل ماما|اكل بيتي|بيتي|طبيخ|اكله بلدي|اكل بلدي)/.test(t)) {
      recommend('home', 'يبقى أكل بيتي يدفي القلب: محشي وملوخية وطواجن. دي أقرب اختيارات من المتاجر:'); return;
    }
    if (/(سهره|سهران|مع صحابي|لمه صحاب|قاعده صحاب)/.test(t)) {
      recommend('late', 'سهرة الصحاب محتاجة حاجة تشبع وتتشارك: شاورما وبرجر وكشري وبيتزا. دي اختياراتك:'); return;
    }
    if (/(بسرعه|مستعجل|اسرع حاجه|يوصل بسرعه|على طول)/.test(t) && !/(ضيف|اطلبلي)/.test(t)) {
      var fast = localStores().filter(function (x) { return x.is_open || x.openNow; })
        .sort(function (a, b) { return (a.eta_min || a.eta || 999) - (b.eta_min || b.eta || 999); }).slice(0, 4);
      if (fast.length) { say('مستعجل؟ دي أسرع أماكن مفتوحة دلوقتي حسب وقت التوصيل المسجل:');
        fast.forEach(function (x) { storeCard(x, (x.eta_min || x.eta) ? 'حوالي ' + (x.eta_min || x.eta) + ' دقيقة' : 'مفتوح'); });
        chips(['عايز بيتزا','عايز كشري','أكل صحي خفيف']); return; }
    }
    if (/(احسن مطعم|افضل مطعم|اعلى تقييم|احسن مكان اكل)/.test(t)) {
      var top = localStores().filter(function (x) { return Number(x.rating) > 0; })
        .sort(function (a, b) { return Number(b.rating) - Number(a.rating); }).slice(0, 4);
      if (top.length) { say('دي أعلى أماكن تقييمًا عندنا دلوقتي:');
        top.forEach(function (x) { storeCard(x, 'تقييم ' + x.rating); });
        chips(['عايز بيتزا','أكل صحي خفيف','خططلي طلب كامل']); return; }
    }
    if (/(عندي سكر|مريض سكر|سكر الدم|ضغط عالي|كولسترول)/.test(t)) {
      mem.diet = true; saveMem();
      recommend('diet', 'سلامتك. هرشحلك خفيف ومن غير سكر مضاف على قد ما أقدر: مشويات وسلطة وزبادي، وابعد عن الحلويات والعصاير المحلاة والمقلي. ولو عندك تعليمات دكتور امشِ عليها أولًا. دي اختيارات مناسبة:');
      return;
    }
    if (/(رخيص|على قدي|على قد الايد|اقتصادي|اوفر|توفير)/.test(t) && !/(قارن|ارخص)/.test(t)) {
      recommend('cheap', 'على قد الإيد ويشبع: كشري وفول وطعمية ومكرونة، مرتبة بالأرخص:'); return;
    }
    if (/(غالي اوي|غالي جدا|سعره غالي|مش معايا فلوس|مفلس)/.test(t) && !ctx.items.length) {
      recommend('cheap', 'ولا يهمك، نجيبها على قد الإيد: دي أرخص اختيارات تشبع:'); return;
    }
    var pplW = { 'شخصين':2, 'تلاته':3, 'ثلاثه':3, 'اربعه':4, 'خمسه':5, 'سته':6 };
    for (var pw in pplW) if (t.indexOf(pw) >= 0 && /(عشا|غدا|فطار|طلب|وجبه|اكل)/.test(t)) { mem.people = pplW[pw]; saveMem(); break; }
    if (/(احنا|عددنا)\s*\d+/.test(t) && /(غدا|عشا|فطار|اكل|طلب|عزومه)/.test(t)) {
      var pn = t.match(/\d+/); planOrder(pn ? +pn[0] : 2, mem.budget); return;
    }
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

  /* ---------- agent memory + context (on-device only) ---------- */
  var mem = { likes: [], dislikes: [], budget: 0, diet: false, people: 0, lastQ: '', lastConcept: '' };
  try { var _m = JSON.parse(localStorage.getItem('bn_asst_mem') || '{}'); for (var _k in mem) if (_m[_k] !== undefined) mem[_k] = _m[_k]; } catch (e) {}
  function saveMem() { try { localStorage.setItem('bn_asst_mem', JSON.stringify(mem)); } catch (e) {} }
  var ctx = { items: [], shown: 0, intent: '' };
  function chips(list) {
    var row = document.createElement('div'); row.className = 'bn-chips'; row.style.padding = '0';
    row.innerHTML = list.map(function (c) { return '<button>' + esc(c) + '</button>'; }).join('');
    row.querySelectorAll('button').forEach(function (b) { b.onclick = function () { row.remove(); ask(b.textContent); }; });
    log.appendChild(row); log.scrollTop = log.scrollHeight;
  }
  function localStores() {
    try { if (typeof STORES !== 'undefined' && STORES && STORES.length) return STORES; } catch (e) {}
    try { if (window.S && S.stores) return S.stores; } catch (e) {}
    return [];
  }
  var CONCEPTS = {
    diet: ['سلطة', 'فراخ مشوية', 'زبادي', 'عصير طبيعي'],
    sweet: ['كنافة', 'آيس كريم', 'تشيز كيك', 'عصير مانجا'],
    breakfast: ['فول', 'طعمية', 'جبنة', 'بيض', 'عيش بلدي'],
    late: ['شاورما', 'برجر', 'كشري', 'بيتزا'],
    family: ['فراخ مشوية', 'رز', 'سلطة', 'عصير'],
    protein: ['فراخ مشوية', 'تونة', 'بيض', 'زبادي يوناني', 'لحمة مشوية'],
    drink: ['عصير طبيعي', 'سموذي', 'قهوة', 'شاي'],
    home: ['محشي', 'ملوخية', 'رز معمر', 'طاجن', 'فراخ بلدي'],
    cheap: ['كشري', 'فول', 'طعمية', 'مكرونة', 'شاورما']
  };
  var UNHEALTHY = /(مقلي|بطاطس|برجر|بيتزا|كنافه|حلويات|شوكولاته|بيبسي|كولا|سجق|كبده مقليه|محمر|بالسمن|كريمه)/;
  function healthyRank(items) {
    return items.filter(function (i) { return !UNHEALTHY.test(norm(i.name)); })
      .sort(function (a, b) { return Number(a.price) - Number(b.price); });
  }
  function searchMany(queries) {
    return Promise.all(queries.map(function (q) {
      return searchItems(q).catch(function () { return null; });
    })).then(function (lists) {
      if (lists.every(function (l) { return l === null; })) return null;
      var seen = {}, out = [];
      lists.forEach(function (l) { (l || []).forEach(function (i) { if (!seen[i.id]) { seen[i.id] = 1; out.push(i); } }); });
      return out;
    });
  }
  function storeCard(st, why) {
    var d = document.createElement('div'); d.className = 'bn-item';
    d.innerHTML = '<div class="inf"><b>' + esc(st.name) + '</b><small>' + esc(st.type || st.category || '') +
      (st.area ? ' — ' + esc(st.area) : '') + (why ? ' — ' + esc(why) : '') + '</small><br>' +
      '<span class="pr">' + (st.is_open || st.openNow ? 'مفتوح دلوقتي' : 'افتح صفحته للمواعيد') + '</span></div>';
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function localFallback(q, concept) {
    var stores = localStores();
    var words = norm(q).split(' ').filter(function (w) { return w.length > 2; });
    var hits = stores.filter(function (s) {
      var hay = norm((s.name || '') + ' ' + (s.type || '') + ' ' + (s.category || ''));
      return words.some(function (w) { return hay.indexOf(w) >= 0; });
    });
    if (concept === 'diet' || concept === 'protein') {
      var good = stores.filter(function (s) { return /(عصائر|خضار|فاكهه|مشويات|اسماك|صيدليه)/.test(norm((s.type || '') + (s.name || ''))); });
      say('تمام، هظبطهالك من متاجر بنانا. ' + (mem.calGoal ? 'هدفك ' + mem.calGoal + ' سعرة للوجبة، وسعرات كل صنف مش مسجلة عندنا فمش هخترع رقم، بس دي ترشيحات خفيفة تنفع في الحدود دي عادةً: ' : 'للدايت والسعرات القليلة ركّز على:') + ' سلطة، فراخ أو سمك مشوي، زبادي، فاكهة وعصير طبيعي من غير سكر، وابعد عن المقلي والحلويات والمشروبات الغازية. دي أنسب أماكن قريبة من الفكرة:');
      (good.length ? good : stores).slice(0, 4).forEach(function (s) { storeCard(s, 'اختيار أخف'); });
      chips(['عايز سلطة', 'فراخ مشوية', 'عصير طبيعي من غير سكر']);
      return;
    }
    if (hits.length) {
      say('لقيتلك أماكن ليها علاقة بـ«' + q + '»:');
      hits.slice(0, 4).forEach(function (s) { storeCard(s); });
      chips(['إيه العروض؟', 'طلب من مكانين؟']);
      return;
    }
    say('قولّي نوع الأكلة أو اسم متجر وأرشحلك أنسب أماكن على طول.');
    chips(['أكل صحي خفيف', 'عايز بيتزا', 'إيه العروض؟']);
  }
  function recommend(concept, intro, qty) {
    ctx.intent = concept; mem.lastConcept = concept; saveMem();
    if (intro) say(intro); else bubble('بجهزلك اختيارات…', 'bot');
    searchMany(CONCEPTS[concept] || []).then(function (items) {
      if (items === null) { localFallback('', concept); return; }
      var pool = (concept === 'diet' || concept === 'protein') ? healthyRank(items) : items.slice().sort(function (a, b) { return Number(a.price) - Number(b.price); });
      if (mem.budget) pool = pool.filter(function (i) { return Number(i.price) <= mem.budget; });
      pool = pool.filter(function (i) { return mem.dislikes.indexOf(norm(i.name)) < 0; });
      if (!pool.length) { say('ما لقيتش اختيار مناسب للشروط دي دلوقتي. جرّب توسّع الميزانية أو قولّي نوع تاني.'); return; }
      var seenN = {}, seenS = {};
      pool = pool.filter(function (i) { var k = norm(i.name); if (seenN[k]) return false; seenN[k] = 1; return true; });
      pool.sort(function (a, b) { return (seenS[a.storeId] ? 1 : 0) - (seenS[b.storeId] ? 1 : 0) || Number(a.price) - Number(b.price); });
      ctx.items = pool; ctx.shown = 4; lastResults = pool;
      pool.slice(0, 4).forEach(function (it) { itemCard(it, qty || 1, concept === 'diet' ? 'سعرات قليلة' : ''); });
      chips(['بديل أرخص', 'بديل أصح', 'وريني غيرهم', 'خططلي طلب كامل']);
    });
  }
  function planOrder(people, budget) {
    var main = CONCEPTS.family[0], side = people > 2 ? 'رز' : 'سلطة', drink = 'عصير طبيعي';
    bubble('بخططلك طلب كامل من مكانين…', 'bot');
    searchMany([main, side, drink]).then(function (items) {
      if (items === null) { localFallback('', 'family'); return; }
      var pick = function (word) {
        var c = items.filter(function (i) { return norm(i.name).indexOf(norm(word)) >= 0; })
          .sort(function (a, b) { return Number(a.price) - Number(b.price); });
        return c[0];
      };
      var parts = [pick('فراخ'), pick(side), pick('عصير')].filter(Boolean);
      if (!parts.length) { say('مش قادر أبني خطة كاملة دلوقتي، قولّي صنف رئيسي وأبدأ منه.'); return; }
      var qty = Math.max(1, people || 1);
      var total = parts.reduce(function (s, i) { return s + Number(i.price) * (i === parts[2] ? qty : 1); }, 0);
      ctx.items = parts; lastResults = parts;
      say('خطة طلب لـ' + qty + (qty > 1 ? ' أشخاص' : ' شخص') + ' من مكانين على الأكثر، التقدير ' + total + ' جنيه قبل التوصيل' +
        (budget ? (total <= budget ? '، وداخل ميزانيتك ' + budget + ' جنيه.' : '، وده فوق ميزانيتك ' + budget + '، قول «بديل أرخص» وأظبطها.') : '.') +
        ' راجع الأصناف وضيف اللي يعجبك:');
      parts.forEach(function (it, ix) { itemCard(it, ix === 2 ? qty : 1, ''); });
      chips(['بديل أرخص', 'بديل أصح', 'إيه العروض؟']);
    });
  }

  function localBrain(t, raw, sw) {
    var eff = (sw && sw.effective) || {};

    /* --- agent understanding: memory, mood, budget, diet, correction --- */
    var budgetM = t.match(/(?:معايا|ميزانيه|ميزانيتي|في حدود|لحد|اقصي حاجه)\s*(\d+)/) || t.match(/(\d+)\s*(?:جنيه|ج)\b/);
    if (budgetM && /(معايا|ميزاني|حدود|لحد|اقصي|عايز|اكل|طلب)/.test(t)) {
      mem.budget = +budgetM[1]; saveMem();
      if (/(^|\s)اكل(\s|$)/.test(t) && !/(بيتزا|كشري|شاورما|برجر|سلطه|فراخ)/.test(t)) {
        recommend(mem.diet ? 'diet' : 'cheap', 'تمام، ميزانيتك ' + mem.budget + ' جنيه. دي اختيارات تشبع وجواها:'); return;
      }
      if (!/(بيتزا|كشري|شاورما|برجر|سلطه|فراخ|اكل|غدا|عشا|فطار)/.test(t)) {
        say('تمام، ميزانيتك ' + mem.budget + ' جنيه وحفظتها. عايز تاكل إيه وأنا أجيبلك اختيارات جواها؟');
        chips(['أكل صحي خفيف', 'خططلي طلب كامل', 'عايز بيتزا']); return;
      }
    }
    var peopleM = t.match(/(?:احنا|لعدد|عددنا|ل)\s*(\d+)\s*(?:اشخاص|افراد|نفر|واحد)?/) ;
    if (/(عزومه|عيله|العيله|اسره|ضيوف)/.test(t)) { planOrder(mem.people || 4, mem.budget); return; }
    if (peopleM && /(اشخاص|افراد|نفر|احنا|عددنا)/.test(t)) { mem.people = +peopleM[1]; saveMem(); }
    if (/(مش قصدي|غلط|مش ده|مش دي|فهمتني غلط|لا مش كده)/.test(t)) {
      say('حقك عليّا، فهمتك غلط. صححلي بكلمة واحدة: عايز أكل تقيل ولا خفيف؟ ولا صنف معين في دماغك؟');
      chips(['أكل صحي خفيف', 'أكل تقيل يشبع', 'حاجة حلوة']); return;
    }
    if (/(مش بحب|مبحبش|مش عايز|بلاش)\s+(.+)/.test(t) && !/(مش عايز اكل|بلاش بصل|من غير)/.test(t)) {
      var dis = t.match(/(?:مش بحب|مبحبش|مش عايز|بلاش)\s+(.+)/)[1].trim();
      mem.dislikes.push(norm(dis)); saveMem();
      say('اتحفظت، مش هرشحلك ' + dis + ' تاني. أجيبلك بديل؟');
      chips(['بديل أرخص', 'بديل أصح', 'وريني غيرهم']); return;
    }
    if (/(بحب|بعشق|المفضل)\s+(.+)/.test(t) && !/(عايز|اطلب)/.test(t)) {
      var like = t.match(/(?:بحب|بعشق|المفضل)\s+(.+)/)[1].replace(/(اوي|جدا|خالص)$/,'').trim();
      if (mem.likes.indexOf(like) < 0) mem.likes.push(like); saveMem();
      say('حفظتها عندي: بتحب ' + like + '. أطلبهولك دلوقتي ولا أرشحلك حاجة شبهه؟');
      chips(['عايز ' + like, 'بديل أصح']); return;
    }
    if (/(بديل ارخص|ارخص من كده|غالي|سعره عالي|قلل)/.test(t) && ctx.items.length) {
      var cheaper = ctx.items.slice().sort(function (a, b) { return Number(a.price) - Number(b.price); });
      say('أرخص اختيارات من اللي شفناه:'); cheaper.slice(0, 3).forEach(function (it) { itemCard(it, 1, ''); });
      chips(['بديل أصح', 'خططلي طلب كامل']); return;
    }
    if (/(بديل اصح|اصح من كده|اخف من كده|صحي اكتر)/.test(t)) {
      mem.diet = true; saveMem();
      recommend('diet', 'دي اختيارات أخف وأصح، من غير مقلي وحلويات، ومرتبة بالأرخص:'); return;
    }
    if (/(غيرهم|وريني تاني|اختيارات تانيه|حاجه تانيه)/.test(t) && ctx.items.length) {
      var more = ctx.items.slice(ctx.shown, ctx.shown + 4);
      if (!more.length) { say('دي كل الاختيارات المناسبة اللي لقيتها. أغيّر النوع؟'); chips(['حاجة حلوة', 'أكل صحي خفيف']); return; }
      ctx.shown += more.length;
      say('ودول كمان:'); more.forEach(function (it) { itemCard(it, 1, ''); }); return;
    }
    var calM = t.match(/(\d{2,4})\s*(?:سعره|سعرات|كالوري|سعر حراري|حراريه)/) ||
      t.match(/(?:سعرات|كالوري|سعره|حراريه)[^\d]{0,12}(\d{2,4})/) ||
      (/(سعره حراريه|سعرات حراريه|كالوري|سعرات)/.test(t) ? t.match(/(\d{2,4})/) : null);
    if (calM || /(سعره حراريه|سعرات حراريه|كالوري|حراريه)/.test(t)) {
      var goal = calM ? +calM[1] : (mem.calGoal || 500);
      mem.diet = true; mem.calGoal = goal; saveMem();
      var portion = goal <= 300 ? 'دي حدود سناك خفيف: زبادي أو فاكهة أو سلطة صغيرة أو عصير طبيعي من غير سكر.'
        : goal <= 650 ? 'دي حدود وجبة خفيفة مشبعة: فراخ أو سمك مشوي مع سلطة، أو سلطة كبيرة بزبادي، وابعد عن المقلي والصوصات التقيلة.'
        : 'دي حدود وجبة كاملة: مشويات مع رز أو عيش بلدي وسلطة، وخلي المقلي والحلويات بره.';
      recommend('diet', 'تمام، هدفك ' + goal + ' سعرة. ' + portion + ' سعرات كل صنف مش مسجلة عندنا فمش هخترع رقم، بس دي أنسب اختيارات خفيفة بأسعارها الحقيقية:');
      return;
    }
    if (/(سعرات|دايت|رجيم|تخسيس|اخس|صحي|خفيف|كيتو|سكر قليل|من غير سكر|لو كارب|low carb)/.test(t)) {
      mem.diet = true; saveMem();
      recommend('diet', 'تمام، سعرات قليلة وخفيف. رشحتلك سلطة ومشويات وزبادي وعصير طبيعي، وشلت المقلي والحلويات من الترشيحات. دي أنسب اختيارات بأسعارها الحقيقية:');
      return;
    }
    if (/(بروتين|عضلات|جيم|تمرين)/.test(t)) {
      recommend('protein', 'للبروتين ركّز على المشويات والتونة والبيض والزبادي. دي اختيارات من المتاجر:'); return;
    }
    if (/(خطط|طلب كامل|وجبه كامله|اكلنا كله|غدا كامل|عشا كامل)/.test(t)) {
      planOrder(mem.people || (peopleM ? +peopleM[1] : 1), mem.budget); return;
    }
    if (/(جعان|جعانه|هموت من الجوع)/.test(t)) {
      var hr = new Date().getHours();
      recommend(hr >= 22 || hr < 5 ? 'late' : (hr < 11 ? 'breakfast' : 'family'),
        'سلامتك من الجوع! ' + (hr >= 22 || hr < 5 ? 'ده وقت سهرة، دي اختيارات تشبع:' : hr < 11 ? 'ده وقت فطار، دي اختيارات تفتح النفس:' : 'دي اختيارات تشبعك:'));
      return;
    }
    if (/(زهقان|مزاجي|مبسوط|تعبان|مضغوط|نفسي في حاجه حلوه|حاجه حلوه|تحليه|حلو)/.test(t)) {
      recommend('sweet', 'يبقى حاجة حلوة تعدّل المزاج. دي اختيارات من المتاجر بأسعارها:'); return;
    }
    if (/(فطار|افطر)/.test(t)) { recommend('breakfast', 'فطار مصري أصيل، دي اختياراتك:'); return; }
    if (/(انت مين|اسمك ايه|بتحب ايه)/.test(t)) {
      say('أنا مساعد بنانا، صاحبك في الطلب. بحفظ تفضيلاتك على جهازك، وأدور وأقارن وأخططلك طلب كامل من مكانين. قولّي مزاجك أو ميزانيتك وأنا أظبطها.'); return;
    }
    if (/(ازيك|عامل ايه|اخبارك|يا صاحبي|يا صديقي)/.test(t) && t.length < 40) {
      say('أنا تمام طول ما إنت تمام يا صاحبي! جعان ولا بتدور على حاجة معينة؟' +
        (mem.likes.length ? ' فاكر إنك بتحب ' + mem.likes[mem.likes.length - 1] + '.' : ''));
      chips(['جعان', 'أكل صحي خفيف', 'إيه العروض؟']); return;
    }
    if (/(باي|سلام عليكم|مع السلامه|اشوفك)/.test(t) && t.length < 30) {
      say('مع السلامة يا صاحبي، أنا هنا وقت ما تجوع.'); return;
    }
    if (/^(سلام|اهلا|هاي|صباح|مساء)/.test(t)) {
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
      }).catch(function () { say('العروض بتتجدد على طول، جرّب تسألني كمان شوية وهقولك أحدث أكواد.'); });
      return;
    }
    if (/(حاله طلبي|طلبي فين|وصل فين|تتبع|طلباتي|الاوردر)/.test(t)) { orderStatus(); return; }
    if (/(مكانين|متجرين|طلب مزدوج|من مكانين|محلين)/.test(t)) {
      say('أيوه، تقدر تطلب من مكانين في نفس المشوار وكابتن واحد يوصلهملك، ورسوم التوصيل عليها خصم 10%. ضيف من أول مكان وبعدين التاني عادي، والسلة هتجمعهم.'); return;
    }
    if (/(توصيل|رسوم|الشحن|بيوصل|هيوصل امتي|هيوصل امتى)/.test(t) && !/(عايز|اطلب|ضيف|فاتح|مفتوح)/.test(t)) {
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
    if (/(مواعيد|بيفتح|بيقفل|فاتح|مفتوح|فاتحه)/.test(t)) {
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
    mem.lastQ = q; saveMem();
    searchItems(q).then(function (items) {
        if (!items.length && q.indexOf(' ') > 0) {
          var core = q.split(' ').sort(function (a, b) { return b.length - a.length; })[0];
          return searchItems(core).then(function (it2) { return it2.length ? it2 : items; });
        }
        return items;
      }).then(function (items) {
        var coreW = q.split(' ')[0];
        items = items.slice().sort(function (a, b) {
          var ea = norm(a.name).indexOf(coreW) === 0 ? 0 : 1, eb = norm(b.name).indexOf(coreW) === 0 ? 0 : 1;
          return ea - eb || Number(a.price) - Number(b.price);
        });
        ctx.items = items; ctx.shown = 4; showResults(items, qty, note, compare);
      })
      .catch(function () { localFallback(q, mem.diet ? 'diet' : ''); });
  }
  /* expose for tests */
  window.__bnAssistantAsk = ask;
})();
