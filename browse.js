/* The whole catalogue of a shop, as one continuous list.
 *
 * He asked for: chips that stay pinned under the header, a chip strip that follows the list as it
 * scrolls, a tap that jumps to a section without the strip fighting back, and more items arriving
 * as he reaches the bottom — with the counts and the Arabic section names he already has.
 *
 * The list is grouped into one block per category. Pages arrive from /api/stores/:id/catalog and
 * are appended into their blocks, so nothing already on screen is re-rendered and the scroll
 * position never jumps.
 */
(function () {
  'use strict';

  var PAGE = 60;
  var state = {
    storeId: '', storeName: '', q: '', category: '', offset: 0, total: 0,
    busy: false, done: false, gen: 0,
    blocks: {},          // category -> {el, body, count}
    chips: {},           // category -> button
    activeCat: '',
    spyPauseUntil: 0,
    loaded: 0
  };

  // Inside the app the page is bundled locally, so a root-relative /thumb path would resolve to the
  // app's own origin and 404. On the web the same path is correct as it stands. One rule, both hosts.
  var LIVE_ORIGIN = 'https://banana-luxor-v4-uu0s.onrender.com';
  // On GitHub Pages the site holds its own copy of every image and lives on a project subpath,
  // so a root-absolute path is rebased on the site instead of being sent to the API host.
  var PAGES_HOST = /\.github\.io$/i.test(String(location.hostname || ''));
  var PAGES_BASE = PAGES_HOST ? String(location.pathname || '/').replace(/[^/]*$/, '') : '';
  function appImg(src, forApp) {
    var s = String(src || '');
    if (!s) return s;
    if (s.indexOf('http') === 0 || s.indexOf('data:') === 0 || s.indexOf('blob:') === 0) return s;
    if (PAGES_HOST && s.charAt(0) === '/') return PAGES_BASE + s.slice(1);
    var inApp = (typeof forApp === 'boolean') ? forApp : (location.hostname !== 'banana-luxor-v4-uu0s.onrender.com');
    if (!inApp) return s;
    return LIVE_ORIGIN + (s.charAt(0) === '/' ? s : '/' + s);
  }
  window.bnAppImg = appImg;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    var v = Number(n || 0);
    return (Math.round(v * 100) / 100).toLocaleString('ar-EG') + ' ج.م';
  }

  function overlay() {
    var el = document.getElementById('bnBrowse');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'bnBrowse';
    el.setAttribute('dir', 'rtl');
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#FFFDF8;display:none;flex-direction:column;';
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;background:#fff;border-bottom:1px solid #EFE3D2;flex:0 0 auto;">' +
        '<button type="button" id="bnBrowseClose" style="border:0;background:#F6EEDF;border-radius:12px;padding:10px 14px;font-weight:900;font-size:13px;min-height:44px;">رجوع</button>' +
        '<div style="min-width:0;flex:1;">' +
          '<div id="bnBrowseTitle" style="font-weight:900;font-size:15px;">كل الأصناف</div>' +
          '<div id="bnBrowseCount" style="font-size:11.5px;color:#8A6D3B;font-weight:700;">…</div>' +
        '</div>' +
      '</div>' +
      '<div style="padding:10px 14px;background:#fff;flex:0 0 auto;">' +
        '<input id="bnBrowseSearch" type="search" placeholder="دوّر في كل أصناف المتجر" style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;border:1px solid #E6D8C2;font-size:13.5px;background:#FFFDF8;" />' +
      '</div>' +
      // the pinned strip: it stays put while the list scrolls behind it
      '<div id="bnChipsWrap" style="position:sticky;top:0;z-index:5;background:#FFFDF8;border-bottom:1px solid #EFE3D2;box-shadow:0 6px 10px -8px rgba(74,28,0,.35);flex:0 0 auto;">' +
        '<div id="bnBrowseCats" style="display:flex;gap:8px;overflow-x:auto;padding:10px 14px;scrollbar-width:none;"></div>' +
      '</div>' +
      '<div id="bnBrowseList" style="flex:1 1 auto;overflow-y:auto;padding:0 14px 120px;position:relative;"></div>' +
      '<div id="bnEnd" style="display:none;text-align:center;padding:18px 14px 26px;color:#8A6D3B;font-weight:800;font-size:12.5px;">خلصنا كل أصناف المتجر</div>';
    document.body.appendChild(el);
    document.getElementById('bnBrowseClose').addEventListener('click', close);
    var box = document.getElementById('bnBrowseSearch');
    var timer = null;
    box.addEventListener('input', function () {
      clearTimeout(timer);
      var v = box.value;
      timer = setTimeout(function () { state.q = v.trim(); reset(); }, 320);
    });
    document.getElementById('bnBrowseList').addEventListener('scroll', onScroll, { passive: true });
    return el;
  }

  function reset() {
    state.gen += 1;
    state.busy = false;
    state.offset = 0;
    state.done = false;
    state.loaded = 0;
    state.blocks = {};
    state.chips = {};
    state.activeCat = '';
    var list = document.getElementById('bnBrowseList');
    if (list) list.innerHTML = '';
    var cats = document.getElementById('bnBrowseCats');
    if (cats) cats.innerHTML = '';
    var end = document.getElementById('bnEnd');
    if (end) end.style.display = 'none';
    load();
  }

  function card(it, eager) {
    var img = appImg(it.image);
    return '<article style="width:calc(50% - 5px);box-sizing:border-box;background:#fff;border:1px solid #EFE3D2;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;">' +
      (img
        ? '<img ' + (window.bnImgAttrs ? window.bnImgAttrs(img, '(max-width: 480px) 45vw, 240px') : 'src="' + esc(img) + '"') + ' alt="' + esc(it.name) + '" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async" style="width:100%;aspect-ratio:1/1;object-fit:contain;background:#FAF6EE;" onerror="this.style.visibility=\'hidden\'" />'
        : '<div style="width:100%;aspect-ratio:1/1;background:#FAF6EE;"></div>') +
      '<div style="padding:8px 10px 10px;">' +
        '<div style="font-size:12.5px;font-weight:800;line-height:1.35;min-height:34px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(it.name) + '</div>' +
        '<div style="margin-top:6px;"><span style="display:inline-block;background:#3D2100;color:#FFD84D;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:900;">' + money(it.price) + '</span>' +
          (it.confirmed === 0 ? '<span class="unconfirmed-pill" style="margin-inline-start:6px;">التوفر غير مؤكد</span>' : '') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function chip(cat, label, count) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-cat', cat);
    b.style.cssText = 'white-space:nowrap;border-radius:999px;padding:9px 14px;font-size:12px;font-weight:900;border:1px solid #E6D8C2;background:#fff;color:#5A3A12;min-height:40px;';
    b.textContent = label + (count != null ? ' · ' + count : '');
    b.addEventListener('click', function () { jumpTo(cat); });
    return b;
  }

  function ensureChip(cat, count) {
    if (state.chips[cat]) {
      if (count != null) state.chips[cat].textContent = cat + ' · ' + count;
      return;
    }
    var host = document.getElementById('bnBrowseCats');
    if (!host) return;
    var b = chip(cat, cat, count);
    state.chips[cat] = b;
    host.appendChild(b);
  }

  function ensureBlock(cat) {
    if (state.blocks[cat]) return state.blocks[cat];
    var list = document.getElementById('bnBrowseList');
    if (!list) return null;
    var sec = document.createElement('section');
    sec.setAttribute('data-sec', cat);
    sec.style.cssText = 'padding-top:14px;';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:6px 2px 10px;';
    head.innerHTML = '<h3 style="margin:0;font-size:17px;font-weight:900;color:#3D2100;">' + esc(cat) + '</h3>' +
      '<span data-count style="font-size:11.5px;color:#8A6D3B;font-weight:800;"></span>';
    var body = document.createElement('div');
    body.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;';
    sec.appendChild(head);
    sec.appendChild(body);
    list.appendChild(sec);
    state.blocks[cat] = { el: sec, body: body, head: head, count: 0 };
    return state.blocks[cat];
  }

  function load() {
    if (state.busy || state.done || !state.storeId) return;
    var gen = state.gen;
    state.busy = true;
    var url = '/api/stores/' + encodeURIComponent(state.storeId) + '/catalog?limit=' + PAGE + '&offset=' + state.offset;
    if (state.q) url += '&q=' + encodeURIComponent(state.q);
    if (state.category) url += '&category=' + encodeURIComponent(state.category);
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (gen !== state.gen) return;
        if (!d) { state.busy = false; return; }
        state.total = Number(d.total || 0);
        var items = d.items || [];
        state.offset += items.length;
        state.loaded += items.length;
        state.done = !d.hasMore || !items.length;
        var list = document.getElementById('bnBrowseList');
        var anchor = list ? list.scrollTop : 0;
        var byCat = {};
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var cat = it.category || 'منتجات';
          (byCat[cat] = byCat[cat] || []).push(it);
        }
        Object.keys(byCat).forEach(function (cat) {
          var block = ensureBlock(cat);
          if (!block) return;
          // the first screen is fetched eagerly, the rest waits for the scroll
          var html = byCat[cat].map(function (x) { return card(x, state.loaded < 12); }).join('');
          block.body.insertAdjacentHTML('beforeend', html);
          block.count += byCat[cat].length;
          var c = block.head.querySelector('[data-count]');
          if (c) c.textContent = block.count + ' صنف ظاهر';
          ensureChip(cat, block.count);
        });
        // appending must not move what he is looking at
        if (list && anchor) list.scrollTop = anchor;
        var count = document.getElementById('bnBrowseCount');
        if (count) count.textContent = state.total.toLocaleString('ar-EG') + ' صنف · اتحمّل ' + state.loaded.toLocaleString('ar-EG');
        // A chip carries the shop's own section name, and the catalogue does not have to know that
        // name: a cafe's "قهوة" is his section, not a catalogue category. Asking the catalogue for
        // it returned nothing, so the list falls back to his own menu for that section rather than
        // showing an empty page with "خلصنا كل أصناف المتجر".
        if (!items.length && state.category && !state.loaded) { loadOwnMenu(state.category); return; }
        // Nothing in the catalogue that the shop does not already sell himself: show his menu.
        if (!items.length && !state.loaded && !state.offset && !state.category) { loadOwnMenu(); return; }
        var end = document.getElementById('bnEnd');
        if (end) end.style.display = state.done ? 'block' : 'none';
        state.busy = false;
        // The whole category list arrives with the first page, so the strip is complete from the
        // start and he can jump to a category he has not scrolled to yet.
        if (d.categories && d.categories.length) {
          d.categories.forEach(function (c) {
            var known = state.blocks[c.name];
            ensureChip(c.name, known ? known.count : c.count);
          });
        }
        if (state.category) setActive(state.category, true);
        else if (!state.activeCat && Object.keys(state.blocks).length) setActive(Object.keys(state.blocks)[0], false);
        setTimeout(maybeMore, 60);
      })
      .catch(function () { if (gen === state.gen) state.busy = false; });
  }

  // A shop whose menu already came from the catalogue (a cafe, a pharmacy, a shop the merchant
  // never edited) has nothing extra to inherit, so the catalogue list is empty while his own menu
  // is full. Browsing it must not land on an empty screen: the shop's own items are the list then,
  // grouped by his own sections.
  function loadOwnMenu(onlyCat) {
    if (!state.storeId) return;
    var gen = state.gen;
    fetch('/api/stores/' + encodeURIComponent(state.storeId) + '/menu', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (gen !== state.gen || !d) return;
        var secs = d.sections || [];
        var q = state.q ? state.q.toLowerCase() : '';
        var shown = 0;
        for (var i = 0; i < secs.length; i++) {
          if (onlyCat && String(secs[i].name || '').trim() !== String(onlyCat).trim()) continue;
          var items = (secs[i].items || []).filter(function (x) {
            return !q || String(x.name || '').toLowerCase().indexOf(q) >= 0;
          });
          if (!items.length) continue;
          var block = ensureBlock(secs[i].name);
          if (!block) continue;
          block.body.insertAdjacentHTML('beforeend', items.map(function (x) { return card(x, shown < 12); }).join(''));
          block.count = items.length;
          shown += items.length;
          var c = block.head.querySelector('[data-count]');
          if (c) c.textContent = items.length + ' صنف';
          ensureChip(secs[i].name, items.length);
        }
        state.loaded = shown;
        state.total = shown;
        state.done = true;
        state.busy = false;
        var count = document.getElementById('bnBrowseCount');
        if (count) count.textContent = (onlyCat ? onlyCat + ' · ' : '') + shown.toLocaleString('ar-EG') + ' صنف في المتجر';
        var end = document.getElementById('bnEnd');
        if (end) end.style.display = 'none';
        if (!state.activeCat && Object.keys(state.blocks).length) setActive(Object.keys(state.blocks)[0], false);
      })
      .catch(function () { if (gen === state.gen) state.busy = false; });
  }

  function maybeMore() {
    var list = document.getElementById('bnBrowseList');
    if (!list || state.done || state.busy) return;
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - 500) load();
  }

  function setActive(cat, scrollChip) {
    // Always (re)apply the styling: a chip created after the section was chosen still has to light up.
    state.activeCat = cat;
    Object.keys(state.chips).forEach(function (k) {
      var on = k === cat;
      var b = state.chips[k];
      b.style.background = on ? '#3D2100' : '#fff';
      b.style.color = on ? '#FFD84D' : '#5A3A12';
      b.style.borderColor = on ? '#3D2100' : '#E6D8C2';
      if (on && scrollChip !== false) {
        try { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
      }
    });
  }

  function onScroll() {
    var list = document.getElementById('bnBrowseList');
    if (!list) return;
    maybeMore();
    if (Date.now() < state.spyPauseUntil) return;
    var barBottom = list.getBoundingClientRect().top + 8;
    var active = '';
    Object.keys(state.blocks).forEach(function (cat) {
      var top = state.blocks[cat].el.getBoundingClientRect().top;
      if (top - barBottom <= 12) active = cat;
    });
    if (active) setActive(active, true);
  }

  function jumpTo(cat) {
    state.spyPauseUntil = Date.now() + 900;   // let the smooth scroll finish without the spy fighting it
    setActive(cat, true);
    var block = state.blocks[cat];
    if (block) { try { block.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} return; }
    // A category that has not been loaded yet: fetch that one, then it becomes a block like any other.
    if (!state.storeId) return;
    state.gen += 1;
    state.busy = false;
    state.done = false;
    state.offset = 0;
    state.loaded = 0;
    state.category = cat;
    var list = document.getElementById('bnBrowseList');
    if (list) list.innerHTML = '';
    load();
  }

  function open(storeId, storeName) {
    if (!storeId) return;
    state.storeId = storeId;
    state.storeName = storeName || '';
    state.q = '';
    state.category = '';
    var el = overlay();
    el.style.display = 'flex';
    document.getElementById('bnBrowseTitle').textContent = (storeName ? storeName + ' · ' : '') + 'كل الأصناف';
    document.getElementById('bnBrowseSearch').value = '';
    reset();
  }

  function close() {
    var el = document.getElementById('bnBrowse');
    if (el) el.style.display = 'none';
  }

  window.bnBrowseStore = open;
  window.bnBrowseClose = close;
  window.bnBrowseJump = jumpTo;

  // The shop page offers the way in from its own header, without either renderer changing.
  function decorate() {
    var s = (window.STATE && window.STATE.activeStore) || null;
    if (!s || !s.id) return;
    var host = document.getElementById('subPage');
    if (!host || document.getElementById('bnBrowseAll')) return;
    var anchor = host.querySelector('.sp-info-card');
    if (!anchor) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'bnBrowseAll';
    b.textContent = 'شوف كل الأصناف';
    b.style.cssText = 'margin-top:10px;width:100%;border:1px solid #7A4B12;background:#FFF8EC;color:#7A4B12;border-radius:14px;padding:12px;font-weight:900;font-size:13.5px;min-height:46px;';
    b.addEventListener('click', function () { open(s.id, s.name); });
    anchor.appendChild(b);
  }
  // A section tap on the shop page opens the same continuous list, parked on that section, instead
  // of a one-section view. The original stays as the fallback if anything here fails.
  function patchSectionPicker() {
    if (!window.bnPickSection || window.bnPickSection.__bnPatched) return;
    var original = window.bnPickSection;
    var patched = function (sectionId) {
      try {
        // A tap on the shop page's section CHIP must jump the list to that section; only a tap on a
        // section TILE opens the continuous list. Both call the same function, so the clicked
        // element decides which one it was.
        var ev = window.event || null;
        if (ev && ev.target && ev.target.closest && ev.target.closest('.bn-sec-strip')) return original.apply(this, arguments);
        var s = window.__bnLastStore || (window.STATE && window.STATE.activeStore) || null;
        // The name is read from the tile that was tapped: the renderer's menu is not always an array.
        var name = '';
        var tiles = document.querySelectorAll('.bn-sec-tile');
        for (var i = 0; i < tiles.length; i++) {
          var oc = tiles[i].getAttribute('onclick') || '';
          if (oc.indexOf(String(sectionId)) >= 0) {
            var label = tiles[i].querySelector('.bn-sec-name');
            name = label ? label.textContent.trim() : '';
            break;
          }
        }
        if (s && s.id && name && window.bnBrowseStore) {
          open(s.id, s.name);
          setTimeout(function () { jumpTo(name); }, 350);
          return;
        }
      } catch (e) { /* fall through to the original */ }
      return original.apply(this, arguments);
    };
    patched.__bnPatched = true;
    window.bnPickSection = patched;
  }
  setInterval(function () { patchSectionPicker(); decorate(); }, 1200);
})();
