/* Banana three-level structure
   L1 home: the three main categories first
   L2 category: that category's stores in Luxor, with sort strip + type chips
   L3 store: that store's own sections, then its products (served by /api/stores/:id/menu)
*/
(function () {
  'use strict';

  var CATS = [
    { key: 'supermarket', name: 'سوبر ماركت', pillars: ['supermarket'], badge: 'بقالة', img: 'mart' },
    { key: 'restaurant', name: 'مطاعم', pillars: ['restaurant', 'cafe'], badge: 'أكل', img: 'grill' },
    { key: 'pharmacy', name: 'صيدليات', pillars: ['pharmacy'], badge: '24 ساعة', img: 'pharmacy' }
  ];

  // Store-type tokens are drawn with his own section designs, not an icon set. A token with no
  // design behind it paints as text only.
  var TOKEN_ICON = {
    'مشويات': 'assets/sections/مشويات.jpg',
    'أسماك': 'assets/sections/أسماك طازة.jpg'
  };

  var TOKEN_IMG = {
    'مصري': 'grill_2', 'مشويات': 'kebab_1', 'كباب': 'kebab_1', 'أسماك': 'seafood_1', 'بحري': 'seafood_2',
    'فسيخ': 'fesikh_1', 'بيتزا': 'pizza_1', 'إيطالي': 'pizza_2', 'معجنات': 'sandcook_1', 'برجر': 'burger_1',
    'عالمي': 'intl_1', 'أوروبي': 'intl_2', 'بريطاني': 'intl_2', 'آسيوي': 'asian_1', 'تايلاند': 'thai_1',
    'هندي': 'indian_1', 'أفريقي': 'african_1', 'شرقي': 'oriental_1', 'متوسطي': 'medit_1', 'عربي': 'medit_2',
    'كافيه': 'cafe_1', 'شيشة': 'cafe_4', 'فراخ': 'chicken_1', 'وجبات': 'fries_1', 'بار': 'pub_1',
    'حلويات': 'dessert_1', 'مشروبات': 'juice_1', 'صيدلية': 'pharm_1', 'أدوية': 'pharm_2'
  };

  var TOKEN_CANON = {
    'مأكولات بحرية': 'أسماك', 'كافيه وشيشة': 'كافيه', 'كباب': 'مشويات', 'عربي': 'شرقي',
    'أوروبي': 'عالمي', 'بريطاني': 'عالمي', 'إيطالي': 'بيتزا', 'متوسطي': 'شرقي',
    'وجبات سريعة': 'برجر', 'تايلاند': 'آسيوي', 'تايلاندي': 'آسيوي', 'هندي': 'آسيوي', 'أفريقي': 'آسيوي'
  };

  var sortMode = 'rating';
  var typeFilter = 'الكل';
  var facetFilter = 'الكل';
  var catState = { key: '', pillars: [], stores: [] };
  var menuCache = {};

  function api(path) {
    return fetch(path, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }

  // A section's display name comes from one place, so the Arabic UI and the English UI can
  // never disagree about which name belongs to which stored key.
  function secLabel(s) {
    if (!s) return '';
    if (typeof window.bnSecName === 'function') return window.bnSecName(s);
    return s.name || '';
  }

  // App chrome that is not store data: the reviewed table decides the English word, and the
  // Arabic stays when the table has nothing for it.
  function enLabel(txt) {
    if (window.BN_LOCALE !== 'en' || typeof window.bnT !== 'function') return txt;
    var t = window.bnT(txt);
    return t || txt;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // One origin rule for every image this bundle emits. On the live site a root-relative path is
  // already correct, so it is returned untouched, byte for byte. Inside the app the page origin is
  // the WebView's (appassets.androidplatform.net), where a root-relative path points at nothing, so
  // the path is resolved against the live host instead. Bundled art keys, data: and blob: URLs and
  // absolute URLs are never touched. This is the same rule browse.js carries as window.bnAppImg.
  var LIVE_ORIGIN = 'https://banana-luxor-v4-uu0s.onrender.com';
  var LIVE_HOST = 'banana-luxor-v4-uu0s.onrender.com';
  // On GitHub Pages the site holds its own copy of every image and lives on a project subpath,
  // so a root-absolute path is rebased on the site instead of being sent to the API host.
  var PAGES_HOST = /\.github\.io$/i.test(String(location.hostname || ''));
  var PAGES_BASE = PAGES_HOST ? String(location.pathname || '/').replace(/[^/]*$/, '') : '';
  function appImg(src, forApp) {
    var s = String(src == null ? '' : src);
    if (!s) return s;
    if (s.indexOf('data:') === 0 || s.indexOf('blob:') === 0) return s;
    if (/^https?:/i.test(s)) return s;
    if (s.charAt(0) !== '/') return s;   // a bundled art key goes through imgFor, not here
    if (PAGES_HOST) return PAGES_BASE + s.slice(1);
    var inApp = (typeof forApp === 'boolean') ? forApp : (String(location.hostname || '') !== LIVE_HOST);
    if (!inApp) return s;
    return LIVE_ORIGIN + s;
  }
  window.bnAppImg = window.bnAppImg || appImg;

  function localStore(id) {
    try { return STORES.find(function (s) { return s.id === id; }) || null; } catch (e) { return null; }
  }

  function imgFor(key, fallback) {
    try { return (key && IMGS[key]) ? IMGS[key] : (IMGS[fallback] || ''); } catch (e) { return ''; }
  }

  function logoOf(s) {
    var l = localStore(s.id);
    if (l && typeof getStoreLogoUrl === 'function') {
      var u = getStoreLogoUrl(l);
      if (u) return appImg(u);
    }
    if (s.image) return appImg(s.image);
    return appImg(l ? imgFor(l.cover, 'mart') : imgFor('mart', 'mart'));
  }

  // A shop's own cover, or nothing. The dish photo and the shared grill picture are not covers:
  // they read as a random image, so a shop without a cover gets a flat block with its name.
  function coverOf(s) {
    var real = String((s && s.cover_image) || '');
    if (/^(data:|https?:|\/)/.test(real)) return appImg(real);
    var l = localStore(s.id);
    if (l && l.cover) return appImg(imgFor(l.cover, ''));
    return '';
  }
  function flatHero(s) {
    var tint = ({ restaurant: '#FFF6CC', supermarket: '#FFF1C2', cafe: '#FFF3D0', pharmacy: '#FFF0BF' })[(s && s.pillar) || ''] || '#FFF6CC';
    return '<div class="sp-hero-flat" style="background:' + tint + '"><span>' + esc((s && s.name) || '') + '</span></div>';
  }
  function heroCover(s) {
    var u = coverOf(s);
    return u ? '<img src="' + u + '" alt="' + esc(s.name) + '" />' : flatHero(s);
  }

  function cuisineOf(s) {
    var l = localStore(s.id);
    return (l && l.cuisine) || s.category || s.type || '';
  }

  function etaOf(s) {
    var l = localStore(s.id);
    if (l && l.etaMin) return l.etaMin + '–' + l.etaMax + ' د';
    return s.eta || '';
  }

  function feeOf(s) {
    var l = localStore(s.id);
    return l && l.fee != null ? l.fee : null;
  }

  /* ---------------- L1: home category tiles ---------------- */
  function storeCount(pillars) {
    try {
      return STORES.filter(function (s) { return pillars.indexOf(s.pillar) >= 0; }).length;
    } catch (e) { return 0; }
  }

  var tilesCache = null;

  var FALLBACK_TILES = [
    { key: 'supermarket', name: 'سوبر ماركت', badge: 'بقالة', img: 'mart', pillars: ['supermarket'] },
    { key: 'restaurant', name: 'مطاعم', badge: 'أكل', img: 'grill', pillars: ['restaurant', 'cafe'] },
    { key: 'pharmacy', name: 'صيدليات', badge: '24 ساعة', img: 'pharmacy', pillars: ['pharmacy'] }
  ];

  function tileCount(t) {
    // Only a server count is printed. The offline fallback used to guess from pillars and printed
    // retired numbers (مطاعم 95) on a phone that had not refreshed yet.
    return t.count != null ? t.count : '';
  }

  function paintTiles(tiles) {
    var pane = document.getElementById('pane-home');
    if (!pane) return;
    var host = document.getElementById('bnHomeCats');
    if (!host) {
      host = document.createElement('div');
      host.className = 'bn-cats';
      host.id = 'bnHomeCats';
      pane.insertBefore(host, pane.firstChild);
    }
    host.innerHTML =
      '<div class="bn-cats-head"><h2 class="bn-cats-title">تسوّق من الأقصر</h2>' +
      '<span class="bn-cats-sub">' + storeCount(['restaurant', 'cafe', 'supermarket', 'pharmacy']) + ' متجر مسجّل</span></div>' +
      '<div class="bn-cats-grid">' +
      tiles.map(function (c) {
        return '<button type="button" class="bn-cat-tile" onclick="bnOpenTile(\'' + c.key + '\')">' +
          '<img class="bn-cat-icon" src="' + appImg(c.icon || imgFor(c.img, 'mart')) + '" alt="' + esc(c.name) + '" loading="lazy" />' +
          '<span class="bn-cat-tile-body"><span class="bn-cat-name">' + esc(c.name) + '</span>' +
          '<span class="bn-cat-count">' + (tileCount(c) === '' ? '' : tileCount(c) + (c.kind === 'menu' ? ' متجر يبيعها' : ' متجر')) + '</span></span>' +
          '</button>';
      }).join('') +
      '</div>';
  }

  function renderHomeCategories() {
    if (tilesCache) { paintTiles(tilesCache); return; }
    paintTiles(FALLBACK_TILES);
    api('/api/tiles').then(function (tiles) {
      if (Array.isArray(tiles) && tiles.length) {
        tilesCache = tiles;
        paintTiles(tiles);
      }
    }).catch(function () {});
  }

  /* ---------------- L2: category page ---------------- */
  function typeTokens(stores) {
    var counts = {};
    stores.forEach(function (s) {
      cuisineOf(s).split(/[\/·,]/).forEach(function (t) {
        t = t.trim();
        if (!t) return;
        t = TOKEN_CANON[t] || t;
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.keys(counts).map(function (k) { return { name: k, n: counts[k] }; })
      .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'ar'); });
  }

  function sortedStores() {
    var list = catState.stores.slice();
    if (facetFilter !== 'الكل' && catState.facets) {
      var f = catState.facets.filter(function (x) { return x.label === facetFilter; })[0];
      if (f) list = list.filter(function (s) { return f.store_ids.indexOf(s.id) >= 0; });
    }
    if (typeFilter !== 'الكل') {
      list = list.filter(function (s) { return cuisineOf(s).indexOf(typeFilter) >= 0; });
    }
    list.sort(function (a, b) {
      if (sortMode === 'eta') return (parseInt(etaOf(a), 10) || 99) - (parseInt(etaOf(b), 10) || 99);
      if (sortMode === 'fee') {
        var fa = feeOf(a), fb = feeOf(b);
        return (fa == null ? 99 : fa) - (fb == null ? 99 : fb);
      }
      return (b.rating || 0) - (a.rating || 0);
    });
    return list;
  }

  function renderStoreCard(s) {
    var fee = feeOf(s);
    var l = localStore(s.id);
    return '<button type="button" class="bn-store-card" onclick="bnOpenStore(\'' + s.id + '\')">' +
      '<img class="bn-store-logo" src="' + logoOf(s) + '" alt="' + esc(s.name) + '" loading="lazy" ' +
        (coverOf(s) ? 'onerror="this.onerror=null;this.src=\'' + coverOf(s) + '\';" ' : '') + '/>' +
      '<span class="bn-store-body">' +
        '<span class="bn-store-name">' + esc(s.name) + '</span>' +
        '<span class="bn-store-sub">' + esc(cuisineOf(s)) + ' · ' + esc(s.area || '') + '</span>' +
        '<span class="bn-store-meta">' +
          (s.rating ? '<span class="bn-pill hot">★ ' + Number(s.rating).toFixed(1) + (l && l.reviews ? ' (' + l.reviews + ')' : '') + '</span>' : '') +
          (etaOf(s) ? '<span class="bn-pill">⏱ ' + etaOf(s) + '</span>' : '') +
          (fee != null ? '<span class="bn-pill">توصيل ' + fee + ' ج.م</span>' : '') +
          (l && l.freePromo ? '<span class="bn-pill off">خصم 20%</span>' : '') +
          (s.is_open === 0 ? '<span class="bn-pill off">مغلق الآن</span>' : '') +
        '</span>' +
      '</span>' +
      '</button>';
  }

  function renderCategoryBody() {
    var box = document.getElementById('bnCatBody');
    if (!box) return;
    var list = sortedStores();
    var chips = typeTokens(catState.stores);
    var html = '';

    // A chip whose count is the whole page opens the same list it sits on, so it is noise. Only
    // facets that genuinely narrow the list are shown; if none do, the row is dropped.
    var facets = (catState.facets || []).filter(function (f) {
      return f && f.count > 0 && f.count < catState.stores.length;
    });
    var chipsHtml;
    if (facets.length) {
      chipsHtml = '<div class="bn-facet-row">' +
        '<button type="button" class="bn-facet-chip ' + (facetFilter === 'الكل' ? 'active' : '') + '" onclick="bnSetFacet(\'الكل\')">الكل<small>' + catState.stores.length + '</small></button>' +
        facets.map(function (f) {
          return '<button type="button" class="bn-facet-chip ' + (facetFilter === f.label ? 'active' : '') + '" onclick="bnSetFacet(\'' + esc(f.label) + '\')">' +
            esc(f.label) + '<small>' + f.count + '</small></button>';
        }).join('') +
      '</div>';
    } else {
      chipsHtml = '<div class="bn-type-chips">' +
        '<button type="button" class="bn-type-chip ' + (typeFilter === 'الكل' ? 'active' : '') + '" onclick="bnSetType(\'الكل\')">' +
          '<img src="' + imgFor(((tilesCache || []).filter(function (c) { return c.key === catState.key; })[0] || {}).img, 'mart') + '" alt="الكل" />' +
          '<span>الكل</span></button>' +
        chips.map(function (t) {
          var ic = TOKEN_ICON[t.name];
          return '<button type="button" class="bn-type-chip ' + (typeFilter === t.name ? 'active' : '') + '" onclick="bnSetType(\'' + esc(t.name) + '\')">' +
            (ic ? '<img class="bn-chip-icon" src="' + ic + '" alt="' + esc(t.name) + '" loading="lazy" />'
                : '<img src="' + imgFor(TOKEN_IMG[t.name], 'grill_1') + '" alt="' + esc(t.name) + '" loading="lazy" />') +
            '<span>' + esc(t.name) + '</span></button>';
        }).join('') +
      '</div>';
    }

    html += '<div class="bn-sticky">' + chipsHtml +
      '<div class="bn-sort-strip">' +
        '<button type="button" class="bn-sort-chip ' + (sortMode === 'rating' ? 'active' : '') + '" onclick="bnSetSort(\'rating\')">الأعلى تقييماً</button>' +
        '<button type="button" class="bn-sort-chip ' + (sortMode === 'eta' ? 'active' : '') + '" onclick="bnSetSort(\'eta\')">الأسرع توصيلاً</button>' +
        '<button type="button" class="bn-sort-chip ' + (sortMode === 'fee' ? 'active' : '') + '" onclick="bnSetSort(\'fee\')">الأقل رسوم توصيل</button>' +
      '</div>' +
    '</div>';

    if (!list.length) {
      html += '<div class="bn-empty">مفيش متاجر مطابقة للفلتر ده حاليًا. جرّب «الكل».</div>';
    } else {
      html += '<div class="bn-sec-head"><h2>' + esc(catState.title) + (facetFilter !== 'الكل' ? ' · ' + esc(facetFilter) : '') + ' في الأقصر</h2>' +
        '<small>' + list.length + (catState.kind === 'menu' ? ' متجر يبيعها' : ' متجر') + '</small></div>' +
        '<div class="bn-store-list">' + list.map(renderStoreCard).join('') + '</div>';
    }
    box.innerHTML = html;
  }

  window.bnSetType = function (t) { typeFilter = t; renderCategoryBody(); };
  window.bnSetFacet = function (l) { facetFilter = l; renderCategoryBody(); };
  window.bnSetSort = function (m) { sortMode = m; renderCategoryBody(); };

  function findTile(key, cb) {
    var hit = (tilesCache || []).filter(function (t) { return t.key === key; })[0] ||
              FALLBACK_TILES.filter(function (t) { return t.key === key; })[0];
    if (hit) { cb(hit); return; }
    api('/api/tiles').then(function (tiles) {
      if (Array.isArray(tiles) && tiles.length) tilesCache = tiles;
      var t = (tilesCache || []).filter(function (x) { return x.key === key; })[0];
      if (t) cb(t);
    }).catch(function () {});
  }

  window.bnOpenTile = function (key) {
    findTile(key, function (tile) { openTilePage(tile); });
  };

  function openTilePage(tile) {
    var c = { key: tile.key, name: tile.name, kind: tile.kind || 'category', pillars: tile.pillars || [], ids: tile.store_ids || null, img: tile.img };
    catState = { key: c.key, kind: c.kind, pillars: c.pillars, ids: c.ids, stores: [], title: c.name, facets: tile.facets || [] };
    typeFilter = 'الكل';
    facetFilter = 'الكل';
    sortMode = 'rating';

    var sub = document.getElementById('subPage');
    document.getElementById('mainShell').style.display = 'none';
    sub.classList.add('open');
    sub.innerHTML = '<div class="bn-cat-page">' +
      '<div class="bn-cat-hero"><div class="bn-cat-hero-top">' +
        '<button type="button" class="bn-cat-back" onclick="bnCloseCategory()">‹</button>' +
        '<div><h1>' + c.name + '</h1><p>' + (c.kind === 'menu' ? 'المتاجر اللي عندها ' + c.name + ' على منيوها' : 'كل متاجر ' + c.name + ' المسجّلة في الأقصر') + '</p></div>' +
      '</div></div>' +
      '<div id="bnCatBody"><div class="bn-loading">بنجهّز المتاجر…</div></div>' +
      '</div>';
    window.scrollTo(0, 0);

    api('/api/stores').then(function (all) {
      if (!Array.isArray(all)) throw new Error('bad list');
      var merged = c.ids ? all.filter(function (s) { return c.ids.indexOf(s.id) >= 0; }) : all;
      if (c.pillars.length && !c.ids) merged = merged.filter(function (s) { return c.pillars.indexOf(s.pillar) >= 0; });
      catState.stores = merged;
      renderCategoryBody();
    }).catch(function () {
      var merged = [];
      try {
        STORES.filter(function (s) { return !c.ids || c.ids.indexOf(s.id) >= 0; }).forEach(function (s) {
          merged.push({ id: s.id, name: s.name, type: s.type, pillar: s.pillar, area: s.area, rating: s.rating, eta: s.eta, is_open: 1 });
        });
      } catch (e) {}
      catState.stores = merged;
      renderCategoryBody();
    });
  };

  window.bnOpenCategory = function (key) { return window.bnOpenTile(key); };

  window.bnCloseCategory = function () {
    bnShopTeardown();
    var sub = document.getElementById('subPage');
    sub.classList.remove('open');
    sub.innerHTML = '';
    document.getElementById('mainShell').style.display = 'block';
    if (typeof updateHeaderAndStats === 'function') updateHeaderAndStats();
    window.scrollTo(0, 0);
  };

  /* ---------------- L3: store sections + products ---------------- */
  function termsOf(store) {
    var fee = (store && store.delivery_fee != null) ? Number(store.delivery_fee) : 20;
    var min = Number((store && store.min_order) || 0);
    return 'توصيل ' + fee + ' ج.م' + (min > 0 ? ' · الحد الأدنى للطلب ' + min + ' ج.م' : '');
  }

  // A catalogue photo is a real path; a bundled art key is not. Only the first goes straight
  // into an <img src>, the other still goes through the bundled image map.
  function itemImg(it) {
    var u = String((it && it.img) || '');
    return /^(data:|\/|https?:)/.test(u) ? appImg(u) : appImg(imgFor(u, 'grill_1'));
  }

  // ---- shop page: one row of the menu list ------------------------------------------------
  // Pulled out of renderMenu so the first paint and every later chunk build identical rows.
  function bnRowHTML(store, it) {
    var sn = esc(it.name).replace(/'/g, '&#39;');
    var sd = esc(it.desc || '').replace(/'/g, '&#39;');
    var ss = esc(store.name).replace(/'/g, '&#39;');
    var sa = it.attrs ? encodeURIComponent(JSON.stringify(it.attrs)) : '';
    return '<div class="menu-row" onclick="openItemCustomSheet(\'' + it.id + '\',\'' + sn + '\',\'' + sd + '\',' + it.price + ',\'' + ss + '\',\'' + (it.img || 'grill_1') + '\',\'' + sa + '\')">' +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:4px;">' +
        '<div style="font-size:14px;font-weight:800;">' + esc(it.name) + '</div>' +
        '<div style="font-size:11px;color:var(--brown-muted);font-weight:600;">' + esc(it.desc || '') + '</div>' +
        '<div style="font-size:13.5px;font-weight:900;color:var(--brown);">' + it.price + ' ج.م' +
          (it.oldPrice ? '<span style="font-size:10.5px;color:#9A8874;text-decoration:line-through;margin-inline-start:5px;">' + it.oldPrice + '</span>' : '') +
          (it.confirmed === 0 ? '<span class="unconfirmed-pill">التوفر غير مؤكد</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="menu-row-media"><img ' + (window.bnImgAttrs ? window.bnImgAttrs(itemImg(it), '(max-width: 480px) 22vw, 96px') : 'src="' + itemImg(it) + '"') + ' alt="' + esc(it.name) + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.style.display=\'none\'" />' +
        '<button type="button" class="menu-quick-add" onclick="event.stopPropagation();addToCart(\'' + it.id + '\',\'' + sn + '\',' + it.price + ',\'' + ss + '\',\'\',\'' + (it.img || 'grill_1') + '\')">+</button>' +
      '</div>' +
    '</div>';
  }

  function bnSecHeadHTML(s) {
    return '<h3 class="bn-sec-title" data-sec="' + esc(s.id) + '" style="margin:16px 14px 6px;font-size:15px;font-weight:900;color:var(--brown);">' +
      esc(secLabel(s)) + '<small style="font-size:11px;font-weight:700;color:var(--brown-muted);margin-inline-start:6px;">' + (s.items || []).length + '</small></h3>';
  }

  // ---- shop page: chunked painting, the section bar following the scroll --------------------
  // The page used to paint every section of the menu in one frame. It now paints the first chunk
  // and appends the next as the sentinel below the list comes near the viewport, so a long menu
  // never holds up the first paint. The bar follows the heading the customer is actually in, and
  // a tap on a chip jumps to that section instead of re-painting the page.
  window.__bnShop = null;

  function bnShopTeardown() {
    var st = window.__bnShop;
    if (!st) return;
    if (st.spy) { try { st.spy.disconnect(); } catch (e) {} }
    if (st.sent) { try { st.sent.disconnect(); } catch (e) {} }
    if (st.onScroll) { try { window.removeEventListener('scroll', st.onScroll); } catch (e) {} }
    if (st.pin) { st.pin.style.position = ''; st.pin.style.top = ''; st.pin.style.left = ''; st.pin.style.right = ''; }
    if (st.space) { st.space.style.height = '0px'; }
    if (st.settle) { try { clearTimeout(st.settle); } catch (e) {} }
    window.__bnShop = null;
  }

  function bnShopAppend() {
    var st = window.__bnShop;
    if (!st) return 0;
    var body = document.getElementById('bnMenuBody');
    if (!body) return 0;
    var html = '', added = 0;
    while (st.next < st.sections.length && (added < st.chunk || !html)) {
      var s = st.sections[st.next++];
      var items = s.items || [];
      html += '<section class="bn-menu-sec" id="bn-sec-' + esc(s.id) + '" data-sec="' + esc(s.id) + '">' +
        bnSecHeadHTML(s) + items.map(function (it) { return bnRowHTML(st.store, it); }).join('') + '</section>';
      added += items.length;
    }
    if (html) body.insertAdjacentHTML('beforeend', html);
    bnShopObserveHeads();
    if (st.next >= st.sections.length) {
      var sen = document.getElementById('bnMenuSentinel');
      if (sen) sen.style.display = 'none';
      if (st.sent) { try { st.sent.disconnect(); } catch (e) {} st.sent = null; }
    }
    return added;
  }

  function bnShopSetActive(id) {
    if (!id) return;
    // A tap owns the strip for a few seconds: the jump appends chunks and the page keeps moving
    // under the bar, and the spy would otherwise light up whichever heading passes first.
    var lockState = window.__bnShop;
    if (lockState && lockState.lock && lockState.lock !== id) return;
    window.__bnActiveSection = id;
    var chips = document.querySelectorAll('.bn-sec-strip .bn-sec-btn');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-sec') === id;
      if (on) chips[i].classList.add('active'); else chips[i].classList.remove('active');
      if (on) {
        var strip = chips[i].parentNode;
        if (strip && strip.scrollWidth > strip.clientWidth) {
          // Measured against the strip's own box, not offsetLeft: the strip is RTL, so a chip to
          // the right of the first one has a negative offsetLeft and the old maths pinned the
          // strip at 0 and left the active chip off screen.
          var sr = strip.getBoundingClientRect();
          var cr = chips[i].getBoundingClientRect();
          strip.scrollLeft += Math.round(cr.left - sr.left - (sr.width - cr.width) / 2);
        }
      }
    }
  }

  // position:sticky does not hold inside the shop page's ancestors, so the bar is pinned with
  // fixed positioning once its own place in the flow scrolls under the top bar. The spacer keeps
  // the layout from jumping when that happens.
  function bnPinSync() {
    var st = window.__bnShop;
    if (!st || !st.pin || !st.space) return;
    var top = st.topOffset;
    var flowTop = (st.pinFixed ? st.space : st.pin).getBoundingClientRect().top;
    if (!st.pinFixed && flowTop <= top) {
      st.space.style.height = st.pin.offsetHeight + 'px';
      st.pin.style.position = 'fixed';
      st.pin.style.top = top + 'px';
      st.pin.style.left = '0';
      st.pin.style.right = '0';
      st.pinFixed = true;
    } else if (st.pinFixed && flowTop > top) {
      st.pin.style.position = '';
      st.pin.style.top = '';
      st.pin.style.left = '';
      st.pin.style.right = '';
      st.space.style.height = '0px';
      st.pinFixed = false;
    }
  }

  function bnShopObserveHeads() {
    var st = window.__bnShop;
    if (!st || !st.spy) return;
    var heads = document.querySelectorAll('#bnMenuBody .bn-sec-title');
    for (var i = 0; i < heads.length; i++) {
      var id = heads[i].getAttribute('data-sec');
      if (!st.seen[id]) { st.seen[id] = 1; st.spy.observe(heads[i]); }
    }
  }

  function bnShopStart(store, sections, q) {
    bnShopTeardown();
    if (q || !sections || !sections.length) return;
    var body = document.getElementById('bnMenuBody');
    if (!body) return;
    var bar = document.querySelector('.bn-shop-pin');
    var barH = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
    var st = { store: store, sections: sections, next: 0, chunk: 40, barH: barH, spy: null, sent: null, seen: {}, pinFixed: false };
    st.pin = document.querySelector('.bn-shop-pin');
    st.space = document.getElementById('bnPinSpace');
    st.topOffset = (function () { var t = document.querySelector('.sub-top-bar'); return t ? Math.round(t.getBoundingClientRect().height) : 0; })();
    window.__bnShop = st;
    bnShopAppend();
    bnPinSync();
    if ('IntersectionObserver' in window) {
      // A heading counts as current once it sits under the pinned bar, so the chip matches the
      // section the customer is reading rather than the one just scrolled past.
      st.spy = new IntersectionObserver(function (entries) {
        var pick = null;
        entries.forEach(function (e) { if (e.isIntersecting) pick = e.target.getAttribute('data-sec'); });
        if (pick) bnShopSetActive(pick);
      }, { rootMargin: '-' + Math.max(0, barH - 4) + 'px 0px -65% 0px', threshold: 0 });
      bnShopObserveHeads();
      var sen = document.getElementById('bnMenuSentinel');
      if (sen) {
        st.sent = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { if (e.isIntersecting) bnShopAppend(); });
        }, { rootMargin: '0px 0px 700px 0px' });
        st.sent.observe(sen);
      }
      // A fling or a jump can skip a heading entirely, which leaves the chip on the section the
      // customer scrolled past. One pass when the scrolling stops puts it right; it is not a
      // per-frame loop.
      st.onScroll = function () {
        if (!st.raf) st.raf = window.requestAnimationFrame(function () { st.raf = null; bnPinSync(); });
        if (st.settle) clearTimeout(st.settle);
        st.settle = setTimeout(function () {
          if (st.lock) return;
          var heads = document.querySelectorAll('#bnMenuBody .bn-sec-title');
          var pin = document.querySelector('.bn-shop-pin');
          var band = pin ? pin.getBoundingClientRect().height : 0;
          var best = null;
          for (var i = 0; i < heads.length; i++) {
            // A heading counts as current while its top sits in the band from 4 px above the bar
            // to 12 px below it: a chip tap lands the heading at bar + 4, and the settle pass must
            // not flip the chip to the next section right after that jump.
            if (heads[i].getBoundingClientRect().top - band <= 12) best = heads[i].getAttribute('data-sec');
          }
          if (best) bnShopSetActive(best);
        }, 140);
      };
      window.addEventListener('scroll', st.onScroll, { passive: true });
    }
  }

  function renderMenu(store, data) {
    var sections = (data && data.sections) || [];
    if (!sections.length) {
      document.getElementById('subPage').innerHTML = '<div class="bn-cat-page">' +
        '<div class="bn-cat-hero"><div class="bn-cat-hero-top">' +
        '<button type="button" class="bn-cat-back" onclick="bnCloseCategory()">‹</button>' +
        '<div><h1>' + esc(store.name) + '</h1><p>المتجر مسجّل لكن لسه مفيش أقسام</p></div></div></div>' +
        '<div class="bn-empty">المتجر ده ملوش أقسام ولا منتجات مضافة لحد الآن.</div></div>';
      return;
    }
    var active = window.__bnActiveSection && sections.some(function (s) { return s.id === window.__bnActiveSection; })
      ? window.__bnActiveSection : sections[0].id;
    window.__bnActiveSection = active;
    var sec = sections.filter(function (s) { return s.id === active; })[0] || sections[0];
    var l = localStore(store.id);
    // The box searches the whole shop, not only the section that happens to be on screen.
    var q = String(window.__bnStoreQ || '').trim().toLowerCase();
    var searchItems = q
      ? sections.reduce(function (all, s) {
          return all.concat(s.items.map(function (it) { return Object.assign({}, it, { __sec: s.name }); }));
        }, []).filter(function (it) {
          return ((it.name || '') + ' ' + (it.desc || '') + ' ' + (it.__sec || '')).toLowerCase().indexOf(q) !== -1;
        })
      : sec.items;

    var staleBanner = window.__bnStaleMenu
      ? '<div style="background:#FFF4D6;border-bottom:1px solid #E0A800;color:#6B4E00;font-weight:900;font-size:12.5px;line-height:1.55;padding:9px 12px;position:relative;z-index:3;">الأسعار مش محدّثة · منيو المتجر مش راضية تتحمّل دلوقتي، واللي بتشوفه قائمة قديمة. جرّب تحديث الصفحة قبل ما تطلب.' +
        '<button type="button" onclick="bnRetryMenu(\'' + esc(store.id) + '\')" style="margin-top:7px;display:inline-block;background:#4A1C00;color:#FFD21F;border:0;border-radius:8px;padding:7px 14px;font:900 12.5px/1 Tahoma,Arial,sans-serif;">جرّب تاني</button></div>'
      : '';
    var html = '<div class="bn-cat-page">' +
      // above the hero, in the flow: the info card overlaps the hero and used to cover this
      staleBanner +
      '<div class="sp-hero' + (coverOf(store) ? '' : ' is-flat') + '">' + heroCover(store) +
        '<div class="sp-hero-bar"><button type="button" class="sp-icon-btn" onclick="bnCloseCategory()">‹</button></div>' +
      '</div>' +
      '<div class="sp-info-card">' +
        '<div style="display:flex;align-items:center;gap:9px;min-width:0;">' +
          '<img class="store-hero-logo" src="' + logoOf(store) + '" alt="' + esc(store.name) + '" onerror="this.style.display=\'none\'" />' +
          '<div style="min-width:0;"><div style="font-size:16px;font-weight:900;">' + esc(store.name) + '</div>' +
          '<div style="font-size:11.5px;color:var(--brown-muted);font-weight:600;">' + esc(enLabel(cuisineOf(store))) + ' · ' + esc(enLabel(store.area || '')) + '</div></div>' +
        '</div>' +
        '<div class="bn-store-meta" style="margin-top:8px;">' +
          (store.rating ? '<span class="bn-pill hot">★ ' + Number(store.rating).toFixed(1) + '</span>' : '') +
          (etaOf(store) ? '<span class="bn-pill">⏱ ' + etaOf(store) + '</span>' : '') +
          '<span class="bn-pill">' + sections.length + ' قسم · ' + sections.reduce(function (n, s) { return n + s.items.length; }, 0) + ' منتج</span>' +
        '</div>' +
        '<div class="bn-terms" style="margin-top:7px;font-size:11.5px;font-weight:800;color:var(--brown-muted);">' + termsOf(store) + '</div>' +
      '</div>' +
      '<div style="padding:2px 12px 8px;"><input id="bnStoreSearch" type="text" class="input-field" style="margin-top:0" placeholder="' + (window.BN_LOCALE === 'en' ? 'Search this store…' : 'ابحث داخل ' + esc(store.name) + '...') + '" value="' + esc(window.__bnStoreQ || '') + '" oninput="bnStoreSearch(this.value)" /></div>' +
      '<div class="bn-sec-head"><h2>' + esc(window.BN_LOCALE === 'en' ? 'Sections' : 'أقسام ' + store.name) + '</h2><small>' + (window.BN_LOCALE === 'en' ? 'Tap a section' : 'اضغط على القسم') + '</small></div>' +
      '<div class="bn-sec-grid">' +
        sections.map(function (s) {
          // The tile shows a real photo from the section itself: the first item that has one,
          // through the same /thumb path, at a small width. No photo means a cream tile, not an invented picture.
          var pic = '';
          for (var i = 0; i < s.items.length; i++) {
            var im = s.items[i] && String(s.items[i].img || '');
            if (im.indexOf('/thumb') === 0) { pic = im.replace(/w=\d+/, 'w=240'); break; }
            // a shop's own row carries a bundled asset path; it goes through the same thumbnail route
            if (im.indexOf('assets/products/') === 0) { pic = '/thumb' + im + '?w=240'; break; }
          }
          var _secUrl = (window.bnSectionImage ? window.bnSectionImage(s.name, s.image || s.img) : '');
          var initialImg = _secUrl
            ? '<img src="' + esc(_secUrl) + '" alt="" loading="lazy" decoding="async" />'
            : (pic ? '<img ' + (window.bnImgAttrs ? window.bnImgAttrs(appImg(pic), '(max-width: 480px) 31vw, 150px') : 'src="' + esc(appImg(pic)) + '"') + ' alt="" loading="lazy" decoding="async" />' : '<span class="bn-sec-noimg"></span>');
          return '<button type="button" class="bn-sec-tile"' + (_secUrl ? ' data-sec-img="' + esc(_secUrl) + '"' : '') + ' onclick="bnPickSection(\'' + s.id + '\')">' +
            initialImg +
            '<span class="bn-sec-name">' + esc(secLabel(s)) + '</span>' +
            '<span class="bn-sec-count">' + s.items.length + '</span></button>';
        }).join('') +
      '</div>' +
      '<div id="bnPinSpace" style="height:0"></div><div class="bn-shop-pin" style="z-index:20;background:var(--bn-cream);padding:8px 0 6px;border-bottom:1px solid rgba(74,28,0,.07);"><div class="bn-sec-strip">' +
        sections.map(function (s) {
          return '<button type="button" class="bn-sec-btn ' + (s.id === active ? 'active' : '') + '" data-sec="' + esc(s.id) + '" onclick="bnPickSection(\'' + s.id + '\')">' +
            esc(secLabel(s)) + '<small>' + s.items.length + '</small></button>';
        }).join('') +
      '</div></div>' +
      (q
        ? '<div style="padding:4px 0 90px;">' +
            (searchItems.length ? searchItems.map(function (it) { return bnRowHTML(store, it); }).join('') : '<div class="bn-empty" style="margin:14px 12px">مفيش نتائج داخل المتجر للكلمة دي — جرّب كلمة تانية</div>') +
          '</div>'
        : '<div id="bnMenuBody" style="padding:4px 0 0;"></div><div id="bnMenuSentinel" style="height:90px"></div>') +
      '</div>';
    document.getElementById('subPage').innerHTML = html;
    if (typeof syncAllCartUI === 'function') syncAllCartUI();
    bnShopStart(store, sections, q);
  }

  // typing re-renders the list from the whole menu; focus and caret are put back so the
  // keyboard never closes mid-word
  window.bnStoreSearch = function (value) {
    window.__bnStoreQ = value;
    if (window.__bnLastMenu) renderMenu(window.__bnLastStore, window.__bnLastMenu);
    var el = document.getElementById('bnStoreSearch');
    if (el) { el.focus(); try { el.setSelectionRange(value.length, value.length); } catch (e) {} }
  };

  window.bnPickSection = function (id) {
    window.__bnActiveSection = id;
    var st = window.__bnShop;
    var el = document.getElementById('bn-sec-' + id);
    if (st) {
      var guard = 0;
      // a section further down the menu may not be painted yet: paint up to it, then jump
      while (!el && st.next < st.sections.length && guard++ < 40) {
        bnShopAppend();
        el = document.getElementById('bn-sec-' + id);
      }
    }
    if (!el) {
      if (window.__bnLastMenu) renderMenu(window.__bnLastStore, window.__bnLastMenu);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    var bar = document.querySelector('.bn-shop-pin');
    var off = (bar ? bar.getBoundingClientRect().height : 0) + 4;
    var y = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - off;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    bnShopSetActive(id);
    // the chip the customer tapped stays the active one until the page settles, so the
    // correction pass cannot flip it back to the section above
    if (st) {
      st.lock = id;
      setTimeout(function () { if (st.lock === id) st.lock = null; }, 3000);
    }
  };

  // A store with nothing to sell must never open, whichever surface asked for it.
  window.__bnEmptyStores = window.__bnEmptyStores || {};
  function bnMenuHasItems(data) {
    var secs = (data && data.sections) || [];
    for (var i = 0; i < secs.length; i++) {
      var items = (secs[i] && secs[i].items) || [];
      for (var j = 0; j < items.length; j++) if (items[j] && items[j].available !== false) return true;
    }
    return false;
  }
  function bnRefuseEmptyStore(id) {
    window.__bnEmptyStores[id] = true;
    var sub = document.getElementById('subPage');
    var main = document.getElementById('mainShell');
    if (sub) { sub.classList.remove('open'); sub.innerHTML = ''; }
    if (main) main.style.display = '';
    if (typeof window.__bnOwnsStorePage !== 'undefined') window.__bnOwnsStorePage = false;
    var name = ((typeof localStore === 'function' ? localStore(id) : null) || {}).name || id;
    var msg = '«' + name + '» لسه مضافش أصناف، فمينفعش يتفتح للطلب دلوقتي';
    if (typeof window.showToast === 'function') window.showToast(msg); else alert(msg);
    var cards = document.querySelectorAll('[onclick*="bnOpenStore(\'' + id + '\')"]');
    for (var k = 0; k < cards.length; k++) cards[k].style.opacity = '.55';
    return false;
  }
  window.bnOpenStore = function (id) {
    if (window.__bnEmptyStores[id]) return bnRefuseEmptyStore(id);
    // This renderer owns the store page while it is open; the older one in index.html must not
    // repaint over it (it used to overwrite a loaded menu with its loading state).
    window.__bnOwnsStorePage = true;
    window.__bnStoreQ = '';
    var sub = document.getElementById('subPage');
    document.getElementById('mainShell').style.display = 'none';
    sub.classList.add('open');
    sub.innerHTML = '<div class="bn-loading">بنجيب منيو المتجر…</div>';
    window.scrollTo(0, 0);
    var cached = menuCache[id];
    var go = function (data) {
      window.__bnMenuIndex = {};
      window.__bnConfirmed = window.__bnConfirmed || {};
      ((data && data.sections) || []).forEach(function (sec) {
        (sec.items || []).forEach(function (it) {
          if (it && it.id) {
            window.__bnMenuIndex[it.id] = it;
            window.__bnConfirmed[it.id] = (it.confirmed === 0 ? 0 : 1);
          }
        });
      });
      var store = (data && data.store) || localStore(id) || { id: id, name: id };
      window.__bnLastStore = store;
      // the server's shop row carries the fee and the minimum; the cart and the
      // checkout read them from here so the customer sees the shop's own terms
      if (typeof STATE !== 'undefined') {
        // the catalogue entry keeps the card fields (eta, cover, pillar); the server row
        // brings the live fee and minimum, and wins where both exist
        var base = localStore(id) || {};
        var merged = Object.assign({}, base, store);
        STATE.activeStore = merged;
        STATE.storeMode = STATE.storeMode || 'delivery';
        // a search or a section from the last shop must not follow the customer into this one
        STATE.storeSearchQ = '';
        STATE.activeStoreTab = '';
      }
      window.__bnLastMenu = data;
      window.__bnActiveSection = null;
      renderMenu(store, data);
    };
    if (cached) { if (!bnMenuHasItems(cached)) return bnRefuseEmptyStore(id); window.__bnStaleMenu = false; go(cached); return; }
    // One load at a time, with a deadline. A menu request that never answers must not leave the
    // page on «بنجيب منيو المتجر…» for ever, and a second open must not be orphaned by a first.
    var token = (window.__bnLoadToken = (window.__bnLoadToken || 0) + 1);
    var settled = false;
    var fallback = function () {
      if (settled || token !== window.__bnLoadToken) return;
      settled = true;
      clearTimeout(deadline);
      window.__bnStaleMenu = true;
      if (typeof STATE !== 'undefined') STATE.storeMenuMode = 'offline';
      var s = localStore(id);
      if (!s) { sub.innerHTML = '<div class="bn-empty">مش قادرين نجيب منيو المتجر ده.</div>'; return; }
      // offline fallback: the bundled menu builder
      var sections = (typeof buildStoreMenu === 'function' ? buildStoreMenu(s) : []).map(function (sec, i) {
        return { id: 'local-' + i, name: sec.tab, items: sec.items };
      });
      go({ store: s, sections: sections });
    };
    // A customer seeing an old price is worse than waiting: the bundled catalogue is the last
    // resort, never the quiet default. A slow but real menu is worth fifteen seconds, and the
    // loading skeleton holds the page while it arrives.
    var deadline = setTimeout(fallback, 15000);
    api('/api/stores/' + encodeURIComponent(id) + '/menu').then(function (data) {
      if (settled || token !== window.__bnLoadToken) return;
      settled = true;
      clearTimeout(deadline);
      menuCache[id] = data;
      if (!bnMenuHasItems(data)) { delete menuCache[id]; settled = true; clearTimeout(deadline); return bnRefuseEmptyStore(id); }
      // a menu the server answered from its last copy is real data that may be old: it still gets
      // the stale banner, so nobody reads an old price as a current one
      window.__bnStaleMenu = !!data.stale;
      if (typeof STATE !== 'undefined') STATE.storeMenuMode = data.stale ? 'offline' : 'live';
      go(data);
    }).catch(fallback);
  };

  // The retry button on the stale banner: drop the cached answer and load this shop again.
  window.bnRetryMenu = function (id) {
    delete menuCache[id];
    window.bnOpenStore(id);
  };

  // route every existing store card through the API-backed store page
  if (typeof window.openStore === 'function') {
    window.openStore = window.bnOpenStore;
  }

  /* The old explore tab listed every grocery product at category level, which is
     exactly the cross-store aggregation that must not exist above a store. It now
     opens the three categories instead. */
  function renderExploreChooser() {
    var pane = document.getElementById('pane-explore');
    if (!pane) return;
    pane.innerHTML = '<div class="bn-cats" style="padding-top:16px;">' +
      '<div class="bn-cats-head"><h2 class="bn-cats-title">الأقسام</h2>' +
      '<span class="bn-cats-sub">اختار القسم الأول</span></div>' +
      '<div class="bn-cats-grid" style="grid-template-columns:1fr;gap:11px;">' +
      (tilesCache || FALLBACK_TILES).map(function (c) {
        return '<button type="button" class="bn-cat-tile" style="display:flex;align-items:center;gap:12px;padding:0;text-align:start;" onclick="bnOpenTile(\'' + c.key + '\')">' +
          '<img class="bn-cat-icon" src="' + appImg(c.icon || imgFor(c.img, 'mart')) + '" alt="' + esc(c.name) + '" style="width:96px;height:86px;flex:0 0 auto;padding:8px;" loading="lazy" />' +
          '<span class="bn-cat-tile-body" style="flex:1;padding:0 0 0 4px;">' +
            '<span class="bn-cat-name" style="font-size:15.5px;">' + c.name + '</span>' +
            '<span class="bn-cat-count">' + (tileCount(c) === '' ? '' : tileCount(c) + (c.kind === 'menu' ? ' متجر يبيعها' : ' متجر في الأقصر')) + '</span></span>' +
          '<span style="padding-inline-end:12px;font-size:18px;color:#4A1C00;">‹</span>' +
          '</button>';
      }).join('') +
      '</div>' +
      '<p style="font-size:11.5px;font-weight:700;color:#725C46;margin:12px 2px 0;">المنتجات بتظهر جوه المتجر نفسه، مش على مستوى القسم.</p>' +
      '</div>';
  }

  // switchTab('explore') re-renders the old aggregated list; keep the chooser instead
  window.renderExploreContent = function () { renderExploreChooser(); };

  window.openExplorePillar = function (p) {
    var key = p === 'pharmacy' ? 'pharmacy' : (p === 'supermarket' ? 'supermarket' : 'restaurant');
    window.bnOpenCategory(key);
  };

  function routeHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    var tabs = ['home', 'explore', 'search', 'cart', 'orders', 'account', 'ai'];
    if (parts[0] && tabs.indexOf(parts[0]) >= 0) { if (typeof switchTab === 'function') switchTab(parts[0]); return true; }
    if (parts[0] === 'cat' && parts[1]) { window.bnOpenCategory(parts[1]); return true; }
    if (parts[0] === 'tile' && parts[1]) { window.bnOpenTile(parts[1]); return true; }
    if (parts[0] === 'store' && parts[1]) { window.bnOpenStore(parts[1]); return true; }
    return false;
  }
  window.bnRouteHash = routeHash;
  window.addEventListener('hashchange', routeHash);

  // The home is drawn once by the app itself. The old three-tile block used to be
  // injected on load and then replaced, so the first frame was an old layout; it is
  // gone now. The same chooser still lives on the explore tab and in the category pages.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', routeHash);
  } else {
    routeHash();
  }
  setTimeout(routeHash, 600);
})();

/* ==== section images: name-keyed read path ==== */
(function () {
  /* The registry is a data file, not a hashed asset, so it is the one thing a long-lived CDN
     cache can pin to an old version. It is requested under the same build stamp the shell was
     served with, so a deploy always asks for the registry that deploy shipped. */
  var SELF_SRC = (document.currentScript && document.currentScript.src) || '';
  var BUILD_STAMP = (SELF_SRC.match(/[?&]v=([^&]+)/) || [])[1] || '';
  var MANIFEST = 'assets/sections/index.json' + (BUILD_STAMP ? '?v=' + encodeURIComponent(BUILD_STAMP) : '');
  var MAP = null;
  var TRIED = {};
  var loading = false;

  function clean(name) { return String(name == null ? '' : name).trim(); }

  // A section's design is looked up by its name, so the name has to match the registry exactly
  // or the tile draws blank. Merchants type the same section a dozen ways (أ/ا, ة/ه, with and
  // without ال, with diacritics), and a design filed under one language used to be thrown away
  // in the other shell: 212 of the 279 designs are filed Arabic, so the English shell had art
  // for almost nothing. Both are fixed here. The name is normalised before the lookup, then
  // matched by shared words, and a design is used whatever language it was filed under, with
  // the shell's own language preferred when one section exists under two keys.
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0649/g, '\u064A')
      .replace(/[\u200B-\u200F\u202A-\u202E]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function bare(s) { return norm(s).replace(/^\u0627\u0644/, ''); }
  function words(s) { return bare(s).split(' ').filter(function (w) { return w.length > 1; }); }
  var NORM = null;
  function buildNorm() {
    if (NORM || !MAP) return;
    NORM = {};
    var want = window.BN_LOCALE || 'ar';
    Object.keys(MAP).forEach(function (k) {
      var n = bare(k);
      if (!n) return;
      var lang = (typeof MAP[k] === 'string') ? 'ar' : (MAP[k].lang || 'ar');
      var cur = NORM[n];
      if (!cur || (lang === want && cur.lang !== want)) NORM[n] = { key: k, lang: lang };
    });
  }
  function closest(name) {
    var want = words(name);
    if (!want.length || !NORM) return null;
    var best = null, bestScore = 0;
    Object.keys(NORM).forEach(function (n) {
      var have = n.split(' ').filter(function (w) { return w.length > 1; });
      if (!have.length) return;
      var shared = 0;
      for (var i = 0; i < want.length; i++) if (have.indexOf(want[i]) >= 0) shared++;
      if (!shared) return;
      var score = shared / Math.max(want.length, have.length);
      if (score > bestScore) { bestScore = score; best = NORM[n].key; }
    });
    // Half the words in common is a real match; "ألبان وأجبان" against "ألبان وبيض" is not.
    return bestScore >= 0.5 ? best : null;
  }
  /* Merchants name the same aisle from the other side: "قهوة" for the shelf that holds
     coffee, "الألبان" for the dairy one, "مستلزمات حيوانات أليفة" for pet supplies. The
     word-overlap match cannot reach those (a one-word name against a three-word design
     scores a third), so the ones the sweep found are mapped here by hand. This table is
     consulted only after the exact, normalised and word-overlap lookups have all missed,
     so it can never take art away from a section that already had it. */
  var ALIAS = {
    'قهوه': 'قهوة ومشروبات ساخنة',
    'مشويات علي الفحم': 'مشويات',
    'مستلزمات حيوانات اليفه': 'العناية بالحيوانات الأليفة',
    'البان': 'لبن وعصائر'
  };

  function entryFor(name) {
    if (!MAP) return null;
    buildNorm();
    var key = clean(name);
    var e = MAP[key];
    if (!e && NORM) { var n = NORM[bare(key)]; if (n) e = MAP[n.key]; }
    if (!e) { var c = closest(key); if (c) e = MAP[c]; }
    if (!e) { var a = ALIAS[bare(key)]; if (a && MAP[a]) e = MAP[a]; }
    if (!e) return null;
    var file = (typeof e === 'string') ? e : (e.file || '');
    return file || null;
  }
  window.bnSectionImage = function (name, apiImage) {
    var direct = apiImage ? String(apiImage) : '';
    if (direct) return (window.appImg ? appImg(direct) : direct);
    var file = entryFor(name);
    if (!file) return '';
    // A design is stored at 1000 px and drawn in a ~120 px tile, so the tile asks for the width
    // it needs: twelve tiles then cost a few hundred KB instead of about two megabytes.
    var url = 'assets/sections/' + file + '?w=240';
    return (window.appImg ? appImg(url) : url);
  };

  function paint(tile, url) {
    // The tile may have started as a product photo with a srcset; the designed art replaces it
    // outright, so the srcset goes with it or the browser keeps choosing the photo.
    // The designed picture is the tile: the section name and the item count come off it, the
    // same way the home grid shows art alone. Tiles without one keep name and count.
    tile.classList.add('has-art');
    var img = tile.querySelector('img');
    if (img) {
      if (img.getAttribute('src') !== url) {
        img.removeAttribute('srcset');
        img.removeAttribute('sizes');
        img.src = url;
      }
      return;
    }
    var holder = tile.querySelector('.bn-sec-noimg');
    img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = url;
    if (holder && holder.parentNode) holder.parentNode.replaceChild(img, holder);
    else tile.insertBefore(img, tile.firstChild);
  }

  /* The tile carries the section name in the DOM, so this works whatever rendered it and
     whenever it rendered: the image is fetched by name and painted only once it really loads. */
  function consider(tile) {
    if (!MAP || tile.__bnSecDone) return;
    var nameEl = tile.querySelector('.bn-sec-name');
    var name = nameEl ? clean(nameEl.textContent) : '';
    if (!name) return;
    var url = window.bnSectionImage(name, '');
    tile.__bnSecDone = true;
    if (!url) return;
    if (TRIED[url] === false) return;
    if (TRIED[url] === true) { paint(tile, url); return; }
    var probe = new Image();
    probe.onload = function () { TRIED[url] = true; paint(tile, url); };
    probe.onerror = function () { TRIED[url] = false; };
    probe.src = url;
  }

  function scan(root) {
    var tiles = (root || document).querySelectorAll('.bn-sec-tile');
    for (var i = 0; i < tiles.length; i++) consider(tiles[i]);
  }

  function ready() {
    if (!window.MutationObserver) return;
    new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
  }

  window.bnLoadSectionImages = function () {
    if (loading || MAP) return;
    loading = true;
    try {
      fetch(MANIFEST, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          loading = false;
          if (!data || typeof data !== 'object') return;
          MAP = {};
          Object.keys(data).forEach(function (k) {
            var v = data[k];
            if (typeof v === 'string' && v) MAP[k] = { file: v, lang: 'ar' };
            else if (v && typeof v === 'object' && v.file) MAP[k] = { file: String(v.file), lang: v.lang === 'en' ? 'en' : 'ar' };
          });
          var tiles = document.querySelectorAll('.bn-sec-tile');
          for (var i = 0; i < tiles.length; i++) tiles[i].__bnSecDone = false;
          scan();
        })
        .catch(function () { loading = false; });
    } catch (e) { loading = false; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { ready(); window.bnLoadSectionImages(); });
  } else { ready(); window.bnLoadSectionImages(); }
})();
/* ==== end section images ==== */
