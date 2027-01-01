
/* ===== search ===== */
const normAr = str => String(str || "")
  .replace(/[ً-ٰٟ]/g, "")
  .replace(/[إأآا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase().trim();

/* ===== smart search: dialect synonyms + spelling (local intelligence) ===== */
const BN_SYN = {
  "عيش":["خبز","عيش"],"خبز":["عيش","خبز"],"فراخ":["دجاج","فراخ"],"دجاج":["فراخ","دجاج"],
  "حليب":["لبن","حليب"],"لبن":["حليب","لبن"],"رز":["أرز","رز"],"ارز":["رز","أرز"],
  "جبنه":["جبن","جبنة"],"جبن":["جبنة","جبن"],"ميه":["مياه","ماء"],"مياه":["ميه","مياه"],
  "دوا":["دواء","دوا"],"دواء":["دوا","دواء"],"بيتزا":["pizza","بيتزا"],"pizza":["بيتزا","pizza"],
  "برجر":["burger","برجر"],"burger":["برجر","burger"],"مكرونه":["باستا","مكرونة"],"باستا":["مكرونة","باستا"],
  "بطاطس":["بطاطا","بطاطس"],"بطاطا":["بطاطس","بطاطا"],"قهوه":["قهوة","coffee"],"قهوة":["قهوه","coffee"],
  "شاي":["شاي","tea"],"لحمه":["لحم","لحمة"],"لحم":["لحمة","لحم"],"سمك":["أسماك","سمك"],
  "حلويات":["حلو","حلويات"],"عصير":["عصير","juice"],"بيض":["بيض","eggs"],"سكر":["سكر"],
  "زيت":["زيت"],"فيتامين":["فيتامينات","فيتامين"],"شامبو":["شامبو"],"صابون":["صابون"],
  "كشري":["كشري"],"شاورما":["شاورما"],"كباب":["كباب"],"مشويات":["مشوي","مشويات"],
  "فطار":["إفطار","فطور"],"عشا":["عشاء"],"غدا":["غداء"],"ساندوتش":["سندويتش","ساندويتش"],
  "ايس":["آيس","ايس"],"كريم":["كريم"],"شوكولاته":["شوكولاتة","شيكولاتة"],"بسكويت":["بسكوت","بسكويت"],
  "حلوه":["حلو","حلويات","كنافة","بسبوسة","شوكولاتة","كيك","تشيز"],"حلو":["حلو","حلويات","كنافة","بسبوسة","شوكولاتة","كيك","تشيز"],
  "ساقع":["ساقع","عصير","كولا","بيبسي","سفن","صودا","غازية","مشروب","ليمون","سموذي","ميلك شيك","آيس"],
  "مشروب":["مشروب","عصير","قهوة","شاي","كولا","ليمون","سموذي"],
  "مسكن":["باراسيتامول","بنادول"],"صداع":["باراسيتامول","بنادول"],"تنضيف":["منظف","صابون","مسحوق"],
  "غسيل":["مسحوق","منظف"],"بيبي":["حفاضات","أطفال"]
};
const bnSynWords = w => BN_SYN[normAr(w)] || [w];
function bnEdit(a, b){
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[a.length][b.length];
}
function bnVocab(){
  if (window.__bnVocab) return window.__bnVocab;
  const v = new Set(Object.keys(BN_SYN));
  for (const s of STORES){ v.add(s.name); if (s.category) v.add(s.category); if (s.cuisine) v.add(s.cuisine);
    for (const p of s.products) v.add(p.name); }
  return window.__bnVocab = [...v].filter(x => x && String(x).length > 1);
}
function bnSuggest(q, limit){
  const nq = normAr(q); if (nq.length < 2) return [];
  const scored = [];
  for (const term of bnVocab()){
    const nt = normAr(term);
    if (nt === nq) continue;
    let score = -1;
    if (nt.startsWith(nq)) score = 100 - nt.length;
    else if (nt.includes(nq)) score = 60 - nt.length;
    else if (nq.length >= 3){ const e = bnEdit(nq, nt.split(/\s+/)[0]); if (e <= 2) score = 40 - e * 10; }
    if (score >= 0) scored.push([score, term]);
  }
  return scored.sort((a,b) => b[0] - a[0]).slice(0, limit || 6).map(x => x[1]);
}
window.__bnSF = window.__bnSF || {sort:"cheap", offers:0, open:0, max:0, cat:""};
renderers.search = el => {
  el.innerHTML = `
    <div class="topbar"><h1>${t("search")}</h1><img class="home-logo" src="${logoSrc()}" alt=""></div>
    <div class="search-input-wrap">${I.search}<input id="q" placeholder="${t("searchPh")}" autocomplete="off">
      <button class="mic-btn" id="micBtn" aria-label="بحث صوتي">${I.mic}</button>
      <button class="mic-btn" id="barcodeBtn" aria-label="قراءة الباركود" title="قراءة الباركود"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7 8v8M11 8v8M14 8v8M17 8v8"/></svg></button></div>
    <div id="searchBody"></div><div style="height:26px"></div>`;
  const input = el.querySelector("#q"), body = el.querySelector("#searchBody");
  function drawIdle(){
    const favs = STORES.filter(s => S.favs.has(s.id));
    body.innerHTML = `
      ${S.recent.length?`<div class="res-label">عمليات بحث أخيرة</div>
      <div class="recent-chips">${S.recent.map(r=>`<button class="recent-chip" data-q="${esc(r)}">${esc(r)}</button>`).join("")}</div>`:""}
      <div class="res-label">اقتراحات بحث</div>
      <div class="recent-chips">${["كباب","بيتزا","برجر","قهوة","أسماك","شاورما","لبن","فيتامين","كشري","حلويات"].map(r=>`<button class="recent-chip" data-q="${r}">${r}</button>`).join("")}</div>
      ${favs.length?`<div class="pad"><div class="sec-head"><h2>متاجرك المفضلة</h2></div></div>
      <div class="store-list" style="padding-top:0">${favs.slice(0,4).map(storeCardHtml).join("")}</div>`:""}
      ${STORES.some(s=>effRating(s)>=4.9)?`<div class="pad"><div class="sec-head"><h2>${t("featured")}</h2></div></div>
      <div class="store-list" style="padding-top:0">${STORES.filter(s=>effRating(s)>=4.9).slice(0,4).map(storeCardHtml).join("")}</div>`:""}`;
    bindBody();
  }
  function drawResults(q){
    const needle = normAr(q);
    if (!needle){ drawIdle(); return; }
    const words = needle.split(/\s+/).filter(w => w && !["حاجه","عايز","عاوز","نفسي"].includes(w));
    /* token matching, not raw substring: كولا must not match inside شوكولاتة */
    const tokMatch = (t, v) => t === v || t.startsWith(v) || t.endsWith(v)
      || t.startsWith("ال" + v) || t.startsWith("وال" + v) || t.startsWith("بال" + v);
    const hit = text => { const toks = normAr(text).split(/\s+/).filter(Boolean);
      return words.every(w => bnSynWords(w).some(v0 => { const v = normAr(v0);
        return toks.some(t => tokMatch(t, v)) || (v.length >= 5 && toks.some(t => t.includes(v))); })); };
    /* relevance: product/menu match first. A store matches on name, cuisine,
       category or type only -- never on area/address, so "أمام بيتزا هوم" in
       a pharmacy address cannot surface it for a pizza search. Stores that
       actually sell a matching product join ranked below name matches. */
    const prods = [];
    for (const s of STORES){
      for (let i = 0; i < s.products.length; i++){
        const p = s.products[i];
        if (p.available === 0 || !(Number(p.price) > 0)) continue;
        if (hit(p._hay || (p._hay = p.name+" "+(p.desc||"")))) prods.push({s,p,i});
      }
    }
    const nameHit = p => hit(p.name) ? 1 : 0;
    const onOffer = p => (Number(p.oldPrice) > Number(p.price)) ? 1 : 0;
    /* name-match strength: exact 3, starts-with 2, contains 1, description-only 0 */
    const strength = p => {
      const n = normAr(p.name);
      let min = 3, sum = 0;
      for (const w of words){
        let best = -1;
        const nameToks = n.split(/\s+/).filter(Boolean);
        for (const v0 of bnSynWords(w)){
          const v = normAr(v0);
          if (n === v) best = Math.max(best, 3);
          else if (n.startsWith(v) || n.startsWith("ال" + v)) best = Math.max(best, 2);
          else if (nameToks.some(t => tokMatch(t, v))) best = Math.max(best, 1);
          else if (v.length >= 5 && nameToks.some(t => t.includes(v))) best = Math.max(best, 1);
          else if (normAr(p.desc || "").split(/\s+/).some(t => tokMatch(t, v))) best = Math.max(best, 0);
        }
        if (best < 0) return -1;
        min = Math.min(min, best); sum += best;
      }
      return min * 10 + sum;
    };
    /* offers first, then the strongest name match, then cheapest inside it */
    const SF = window.__bnSF;
    for (let k = prods.length - 1; k >= 0; k--){
      const {s,p} = prods[k];
      if ((SF.offers && !onOffer(p)) || (SF.open && !s.is_open) ||
          (SF.max && Number(p.price) > SF.max) || (SF.cat && s.category !== SF.cat)) prods.splice(k, 1);
    }
    if (SF.sort === "rating") prods.sort((a,b) => (onOffer(b.p) - onOffer(a.p)) || (effRating(b.s) - effRating(a.s)) || (Number(a.p.price) - Number(b.p.price)));
    else if (SF.sort === "fast") prods.sort((a,b) => (onOffer(b.p) - onOffer(a.p)) || ((a.s.fee||20) - (b.s.fee||20)) || (Number(a.p.price) - Number(b.p.price)));
    else prods.sort((a,b) => (onOffer(b.p) - onOffer(a.p)) || (strength(b.p) - strength(a.p)) || (Number(a.p.price) - Number(b.p.price)) || (effRating(b.s) - effRating(a.s)));
    const sells = new Map();
    for (const {s} of prods) sells.set(s.id, (sells.get(s.id) || 0) + 1);
    const storeScore = s =>
      (hit(s.name) ? 100 : 0) +
      (hit((s.cuisine||"")+" "+(s.category||"")+" "+(s.typeLabel||"")) ? 60 : 0) +
      (sells.has(s.id) ? 40 + Math.min(sells.get(s.id), 20) : 0);
    const stores = STORES.filter(s => storeScore(s) > 0)
      .sort((a,b) => (storeScore(b) - storeScore(a)) || (effRating(b) - effRating(a)));
    if (!stores.length && !prods.length){
      body.innerHTML = `<div class="empty"><img src="assets/inline-1.png" alt="">
        <h3>ملقيناش «${esc(q.trim())}»</h3><p>جرّب اسم أكلة أو متجر تاني، أو تصفّح متاجر الأقصر من الرئيسية.</p>
        ${bnSuggest(q, 6).length ? `<div class="res-label">تقصد؟</div><div class="recent-chips">${bnSuggest(q, 6).map(r=>`<button class="recent-chip" data-q="${esc(r)}">${esc(r)}</button>`).join("")}</div>` : ""}
        <button class="btn-main" id="goHomeBtn" style="max-width:260px;margin:0 auto">${t("home")}</button></div>`;
      body.querySelector("#goHomeBtn").onclick = () => go("home");
      bindBody();
      return;
    }
    const cats = [...new Set(STORES.map(s => s.category).filter(Boolean))];
    const chip = (on, attr, label) => `<button class="recent-chip" ${attr} style="${on ? "background:var(--yellow);color:#5C2E0E;font-weight:800" : ""}">${label}</button>`;
    body.innerHTML = `
      <div class="recent-chips" style="margin-top:14px;flex-wrap:wrap">
        ${chip(SF.sort==="cheap", 'data-sfsort="cheap"', "الأرخص")}
        ${chip(SF.sort==="rating", 'data-sfsort="rating"', "الأعلى تقييمًا")}
        ${chip(SF.sort==="fast", 'data-sfsort="fast"', "توصيل أرخص")}
        ${chip(SF.offers, 'data-sftoggle="offers"', "عروض فقط")}
        ${chip(SF.open, 'data-sftoggle="open"', "مفتوح الآن")}
        ${chip(SF.max===50, 'data-sfmax="50"', "لحد 50 جنيه")}
        ${chip(SF.max===100, 'data-sfmax="100"', "لحد 100 جنيه")}
        ${chip(SF.max===200, 'data-sfmax="200"', "لحد 200 جنيه")}
      </div>
      <div class="recent-chips" style="flex-wrap:wrap">
        ${chip(!SF.cat, 'data-sfcat=""', "كل الأقسام")}
        ${cats.map(ct => chip(SF.cat===ct, `data-sfcat="${esc(ct)}"`, esc(ct))).join("")}
      </div>
      ${prods.length ? `<div class="res-label">منتجات ووجبات <span class="num" style="color:var(--orange)">(${prods.length})</span></div>
        ${prods.slice(0,60).map(({s,p,i}) => `<div class="prod-row" role="button" tabindex="0" data-prodrow="${esc(s.id)}:${i}">
          <span class="item-thumb" style="width:56px;height:56px;border-radius:17px"><img src="${esc(prodImg(p,s))}" alt="" loading="lazy"></span>
          <span class="info"><h3>${esc(p.name)}${Number(p.oldPrice) > Number(p.price) ? ` <span style="background:var(--orange);color:#3E1D07;border-radius:8px;padding:1px 7px;font-size:11px;font-weight:800">عرض</span>` : ""}</h3><p>${esc(s.name)} · ${esc(p.section)}</p></span>
          <span class="pr num">${Number(p.oldPrice) > Number(p.price) ? `<s style="color:var(--muted);font-size:12px">${money(p.oldPrice)}</s> ` : ""}${money(p.price)} ${t("egp")}</span>
          <button class="add-btn small" data-searchadd="${esc(s.id)}:${i}" ${s.is_open?"":"disabled"} aria-label="${s.is_open?t("add"):t("closed")} ${esc(p.name)}">${s.is_open?I.plus:I.clock}</button></div>`).join("")}
        ${prods.length>60?`<div class="list-sentinel done">عرضنا أول <span class="num">60</span> نتيجة — دقّق بحثك أكتر</div>`:""}` : ""}
      ${stores.length ? `<div class="res-label">متاجر <span class="num" style="color:var(--orange)">(${stores.length})</span></div>
        <div class="store-list" style="padding-top:12px">${stores.slice(0,20).map(storeCardHtml).join("")}</div>
        ${stores.length>20?`<div class="list-sentinel done">وأكتر من كده في الرئيسية — صفّي بالقسم أو المنطقة</div>`:""}` : ""}`;
    bindBody();
  }
  function bindBody(){
    body.querySelectorAll("[data-sfsort]").forEach(b => b.onclick = () => { window.__bnSF.sort = b.dataset.sfsort; drawResults(input.value); });
    body.querySelectorAll("[data-sftoggle]").forEach(b => b.onclick = () => { const k = b.dataset.sftoggle; window.__bnSF[k] = window.__bnSF[k] ? 0 : 1; drawResults(input.value); });
    body.querySelectorAll("[data-sfmax]").forEach(b => b.onclick = () => { const v = +b.dataset.sfmax; window.__bnSF.max = window.__bnSF.max === v ? 0 : v; drawResults(input.value); });
    body.querySelectorAll("[data-sfcat]").forEach(b => b.onclick = () => { window.__bnSF.cat = b.dataset.sfcat; drawResults(input.value); });
    body.querySelectorAll("[data-store]").forEach(b => b.onclick = () => go("store",{storeId:b.dataset.store}));
    body.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { input.value = b.dataset.q; drawResults(b.dataset.q); });
    body.querySelectorAll("[data-searchadd]").forEach(b => b.onclick = e => {
      e.stopPropagation();
      const [sid,i] = b.dataset.searchadd.split(":");
      if (addToCart(sid, +i, 1, b)) toast("اتضاف للسلة من " + (storeById(sid)||{}).name);
    });
    body.querySelectorAll("[data-prodrow]").forEach(b => b.onclick = () => {
      const [sid,i] = b.dataset.prodrow.split(":");
      productSheet(storeById(sid), +i, null);
    });
  }
  let debounce = null;
  input.oninput = () => {
    clearTimeout(debounce);
    const v = input.value.trim();
    if (v.length >= 2){
      const sug = bnSuggest(v, 6).filter(x => normAr(x) !== normAr(v));
      if (sug.length) body.innerHTML = `<div class="res-label">اقتراحات</div>
        <div class="recent-chips" style="flex-wrap:wrap">${sug.map(r=>`<button class="recent-chip" data-q="${esc(r)}">${esc(r)}</button>`).join("")}</div>`;
      bindBody();
    }
    debounce = setTimeout(() => input.value.trim() ? drawResults(input.value) : drawIdle(), 450);
  };
  input.onkeydown = e => {
    if (e.key === "Enter" && input.value.trim()){
      S.recent = [input.value.trim(), ...S.recent.filter(r=>r!==input.value.trim())].slice(0,6);
    }
  };
  drawIdle();
  bindVoice(el, input, drawResults);
  const bcBtn = el.querySelector("#barcodeBtn");
  if (bcBtn) bcBtn.onclick = () => bnBarcode(input, drawResults);
};
async function bnBarcode(input, drawResults){
  const finish = code => { code = String(code || "").replace(/\D/g, ""); if (!code) return;
    input.value = code; drawResults(code); input.dispatchEvent(new Event("input", {bubbles:true})); };
  const manual = () => { const v = prompt("اكتب رقم الباركود"); if (v) finish(v); };
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    toast("قارئ الباركود بالكاميرا مش متاح في المتصفح ده — اكتب الرقم يدوي"); manual(); return;
  }
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
    const wrap = document.createElement("div");
    wrap.setAttribute("style","position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px");
    wrap.innerHTML = '<div style="color:#FFF3D6;font-weight:800">وجّه الكاميرا على الباركود</div>'
      + '<video playsinline muted style="width:min(92vw,420px);border-radius:18px;border:3px solid #FFC400"></video>'
      + '<div style="display:flex;gap:10px"><button id="bcManual" style="background:#FFC400;color:#5C2E0E;border:0;border-radius:12px;padding:11px 18px;font-weight:800">إدخال يدوي</button>'
      + '<button id="bcClose" style="background:#fff;color:#5C2E0E;border:0;border-radius:12px;padding:11px 18px;font-weight:800">إغلاق</button></div>';
    document.body.appendChild(wrap);
    const video = wrap.querySelector("video"); video.srcObject = stream; await video.play();
    const det = new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39"]});
    let done = false;
    const stop = () => { done = true; stream.getTracks().forEach(t => t.stop()); wrap.remove(); };
    wrap.querySelector("#bcClose").onclick = stop;
    wrap.querySelector("#bcManual").onclick = () => { stop(); manual(); };
    (async () => { while (!done){
      try { const codes = await det.detect(video);
        if (codes && codes.length && codes[0].rawValue){ const v = codes[0].rawValue; stop(); finish(v); return; }
      } catch(e){}
      await new Promise(r => setTimeout(r, 350));
    } })();
  } catch(e){
    if (stream) stream.getTracks().forEach(t => t.stop());
    toast("مش قادرين نفتح الكاميرا — اكتب رقم الباركود يدوي"); manual();
  }
}

/* ===== offers ===== */
renderers.offers = el => {
  el.innerHTML = `
    <div class="topbar"><h1>${t("offers")}</h1><img class="home-logo" src="${logoSrc()}" alt=""></div>
    <div class="pad"><p style="color:var(--muted);line-height:1.85;margin:6px 0 0">${advAnyActive() ? "عروض بنانا الشغالة دلوقتي — انسخ الكود واستخدمه في السلة" + (advActive("BANANA20") && advActive("LUXOR15") ? "، والاتنين بيشتغلوا مع بعض." : ".") : "مفيش عروض شغالة دلوقتي — تابعنا، العروض الجديدة بتظهر هنا أول ما تنزل."}</p></div>
    ${advActive("BANANA20") ? `<div class="coupon c1 rise">
      <span class="latin">Free delivery</span>
      <h3>توصيل مجاني</h3>
      <p>رسوم التوصيل بتتلغي بالكامل من أي متجر في الأقصر، مهما كانت رسومه.</p>
      <div class="row"><span class="code">BANANA20</span><button class="copy" data-copy="BANANA20">انسخ الكود</button></div>
      <img class="promo-cart" src="assets/proto-631eff9f.png" alt="">
    </div>` : ""}
    ${advActive("LUXOR15") ? `<div class="coupon c2 rise" style="animation-delay:.1s">
      <span class="latin">Luxor treat</span>
      <h3>خصم ${money(advValue("LUXOR15",15))} جنيه</h3>
      <p>خصم ثابت ${money(advValue("LUXOR15",15))} جنيه على قيمة الطلب${advActive("BANANA20") ? "، فوق التوصيل المجاني كمان" : ""}.</p>
      <div class="row"><span class="code">LUXOR15</span><button class="copy" data-copy="LUXOR15">انسخ الكود</button></div>
      <img src="assets/proto-69136b40.png" alt="">
    </div>` : ""}
    <div class="pad"><div class="sec-head"><h2>إزاي تستخدم العرض؟</h2></div></div>
    <div class="steps" style="margin-top:0">
      <div class="step done"><span class="ic">${I.store}</span><div><h4>اختار متجرك</h4><p>من ${DATA.total_stores||STORES.length} متجر في الأقصر والبر الغربي والقرنة.</p></div></div>
      <div class="step done"><span class="ic">${I.cart}</span><div><h4>ضيف طلبك للسلة</h4><p>السلة بتتحسب لحظة بلحظة وانت بتضيف.</p></div></div>
      <div class="step done"><span class="ic">${I.tag}</span><div><h4>الصق الكود</h4><p>في خانة كود الخصم داخل السلة، والخصم بيظهر فورًا.</p></div></div>
    </div>
    <div class="cta-wrap"><button class="btn-main" id="offersGo">اطلب دلوقتي</button></div>`;
  el.querySelectorAll("[data-copy]").forEach(b => b.onclick = async () => {
    const code = b.dataset.copy;
    try { await navigator.clipboard.writeText(code); } catch(e){}
    b.innerHTML = I.check + " اتنسخ"; b.classList.add("pop");
    setTimeout(() => b.textContent = "انسخ الكود", 1800);
    toast("الكود " + code + " جاهز — الصقه في السلة");
  });
  el.querySelector("#offersGo").onclick = () => go("home");
};

/* ===== cart ===== */
renderers.cart = el => {
  if (cartCount() === 0){
    el.innerHTML = `
      <div class="topbar"><h1>${t("cart")}</h1></div>
      <div class="empty"><img class="char-float" src="assets/proto-2d181e17.png" alt="">
        <h3>سلتك فاضية</h3><p>لسه مضفتش حاجة. متاجر الأقصر مستنياك — من الكشري للقهوة.</p>
        <button class="btn-main" id="emptyGo" style="max-width:270px;margin:0 auto">تصفّح المتاجر</button></div>
      ${savedHtml()}<div style="height:20px"></div>`;
    el.querySelector("#emptyGo").onclick = () => go("home");
    bindCartExtras(el);
    return;
  }
  const x = totals();
  const slots = cartSlots();
  const remain = Math.max(0, FREE_OVER - x.sub);
  const storeBlock = sl => {
    const s = storeById(sl.storeId);
    return `
    <div class="cart-store rise">
      <div class="cart-store-head">${storeLogo(s)}<h3>${esc(s.name)}</h3>
        <button class="link-btn" data-back-store="${esc(s.id)}">ضيف أكتر</button></div>
      ${Object.entries(sl.items).map(([i,q]) => { const p = s.products[i]; if (!p) return ""; return `
        <div class="cart-line" data-swipe="${i}" data-swipe-store="${esc(s.id)}">
          <span class="item-thumb" style="width:54px;height:54px;border-radius:17px"><img src="${esc(prodImg(p,s))}" alt="" loading="lazy"></span>
          <span class="info"><h4>${esc(p.name)}</h4><div class="unit num">${money(p.price)} ${t("egp")} للواحد</div>
            <button class="save-later" data-save="${i}" data-save-store="${esc(s.id)}">احفظ لبعدين</button></span>
          <span data-stepper="${i}">${stepperHtml(s.id, +i)}</span>
          <span class="line-total num">${money(p.price*q)}</span>
        </div>`; }).join("")}
      <div class="row" style="display:flex;justify-content:space-between;margin-top:10px;color:var(--muted);font-weight:700;font-size:13px">
        <span>مجموع ${esc(s.name)}</span><b class="num">${money(slotSubtotal(sl))} ${t("egp")}</b></div>
      <p style="color:var(--muted);font-size:11.5px;margin:10px 2px 0">اسحب أي منتج لليمين عشان تشيله من السلة</p>
    </div>
    ${slotSubtotal(sl) < storeMin(s) ? `<div class="schedule-card"><span class="ic">${I.basket}</span>
      <div><h4>الحد الأدنى لطلب ${esc(s.name)}: <span class="num">${storeMin(s)}</span> ${t("egp")}</h4>
      <p>ضيف بـ <span class="num">${money(storeMin(s)-slotSubtotal(sl))}</span> ${t("egp")} كمان عشان طلبك يبقى جاهز.</p></div></div>` : ""}`;
  };
  el.innerHTML = `
    <div class="topbar"><h1>${t("cart")} <span class="num" style="color:var(--orange)">(${cartCount()})</span></h1>
      <button class="link-btn" id="clearCart">فضّي السلة</button></div>
    ${x.dual ? `<div class="schedule-card"><span class="ic">${I.bike}</span>
      <div><h4>طلب مزدوج من مكانين — كابتن واحد</h4>
      <p>نفس الكابتن هيستلم من ${slots.map(sl => esc((storeById(sl.storeId)||{}).name)).join(" و")} ويوصّلهم مع بعض، وعليك خصم 10% على إجمالي رسوم التوصيل.</p></div></div>` : ""}
    ${slots.map(storeBlock).join("")}
    ${savedHtml()}
    ${scheduleHtml()}
    <div class="free-bar">
      <p>${x.freeDel
        ? (x.sub >= FREE_OVER
            ? "مبروك! طلبك عدّى 200 جنيه والتوصيل <b>مجاني</b>"
            : "التوصيل <b>مجاني</b> بكود خصم")
        : `ضيف منتجات بـ <b class="num">${money(remain)} ${t("egp")}</b> كمان والتوصيل يبقى مجاني`}</p>
      <div class="track"><i id="freeTrack"></i></div>
    </div>
    <div class="promo-box">
      <h3>كود الخصم</h3>
      <div class="promo-input" id="promoInputWrap">
        <input id="promoInput" placeholder="${advSummary() ? Object.keys(ADV_PROMOS).filter(advActive).join(" / ") : "كود الخصم"}" autocomplete="off">
        <button id="promoApply">تطبيق</button>
      </div>
      <div id="appliedList">
        ${[...S.promos].map(c => `<div class="applied">${I.check.replace("<svg",'<svg style="width:17px;height:17px"')}
          <span class="code">${esc(c)}</span><span>${c==="BANANA20"||((S.promoMeta||{})[c]&&String(S.promoMeta[c].discount_type).toUpperCase()==="FREE_DELIVERY") ? "توصيل مجاني" : (((S.promoMeta||{})[c]&&String(S.promoMeta[c].discount_type).toUpperCase()==="PERCENT")
            ? "خصم "+money(S.promoMeta[c].value)+"%"
            : "خصم "+money(c==="LUXOR15"?advValue(c,15):(((S.promoMeta||{})[c]||{}).value||0))+" جنيه")}</span>
          <button data-unpromo="${esc(c)}" aria-label="إزالة">${I.x}</button></div>`).join("")}
      </div>
    </div>
    ${totalsHtml()}
    <div class="cta-wrap">
      <button class="btn-main" id="toCheckout">${t("checkout")} · <span class="num">${money(x.total)} ${t("egp")}</span></button>
    </div>
    <div style="height:20px"></div>`;
  requestAnimationFrame(() => {
    const bar = el.querySelector("#freeTrack");
    if (bar) bar.style.width = Math.min(100, x.sub / FREE_OVER * 100) + "%";
  });
  bindSteppers(el, () => go("cart",{replace:true}));
  bindCartExtras(el);
  el.querySelector("#clearCart").onclick = () => {
    clearCartAll(); refreshBadge(false); go("cart",{replace:true});
    toast("السلة اتفضّت");
  };
  el.querySelectorAll("[data-back-store]").forEach(b =>
    b.onclick = () => go("store",{storeId:b.dataset.backStore}));
  el.querySelector("#toCheckout").onclick = () => {
    for (const sl of cartSlots()){
      const st = storeById(sl.storeId);
      if (slotSubtotal(sl) < storeMin(st)){
        toast("الحد الأدنى لطلب " + st.name + " هو " + storeMin(st) + " جنيه — ضيف بـ " + money(storeMin(st)-slotSubtotal(sl)) + " جنيه كمان");
        return;
      }
    }
    go("checkout");
  };
  el.querySelectorAll("[data-unpromo]").forEach(b => b.onclick = () => {
    S.promos.delete(b.dataset.unpromo); if (S.promoMeta) delete S.promoMeta[b.dataset.unpromo]; go("cart",{replace:true});
  });
  const apply = () => {
    const inp = el.querySelector("#promoInput");
    const code = inp.value.trim().toUpperCase();
    if (!code) return;
    if ((code === "BANANA20" || code === "LUXOR15") && advActive(code)){
      if (S.promos.has(code)){ toast("الكود ده مطبّق بالفعل"); return; }
      S.promos.add(code);
      toast(code === "BANANA20" ? "التوصيل بقى مجاني" : "اتخصم " + money(advValue(code,15)) + " جنيه من طلبك");
      go("cart",{replace:true});
    } else {
      const w = el.querySelector("#promoInputWrap");
      w.classList.add("shake"); setTimeout(()=>w.classList.remove("shake"),500);
      toast(advAnyActive() ? "الكود ده مش شغال — جرّب " + Object.keys(ADV_PROMOS).filter(advActive).join(" أو ") : "الكود ده مش شغال دلوقتي");
    }
  };
  el.querySelector("#promoApply").onclick = apply;
  el.querySelector("#promoInput").onkeydown = e => { if (e.key === "Enter") apply(); };
};
