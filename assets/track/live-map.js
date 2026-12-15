/* Both order maps are driven only by reported fixes. No demo data enters this module.
   The base map is the local Luxor street graph that ships with the app: no tile server,
   no third-party map request, so no coordinate ever leaves the customer's device. */
(function () {
  const lib = 'assets/vendor/maplibre-gl';
  const roadsUrl = 'assets/track/luxor-roads.json';
  let loading, roadsLoading;

  function stylesheet() {
    if (document.getElementById('banana-maplibre-css')) return;
    const css = document.createElement('link');
    css.id = 'banana-maplibre-css';
    css.rel = 'stylesheet'; css.href = lib + '.css';
    document.head.append(css);
  }

  function library() {
    if (window.maplibregl) return Promise.resolve(maplibregl);
    stylesheet();
    if (!loading) loading = new Promise((resolve, reject) => {
      const js = document.createElement('script');
      const timer = setTimeout(() => { js.remove(); reject(new Error('Map unavailable')); }, 10000);
      js.src = lib + '.js';
      js.onload = () => { clearTimeout(timer); resolve(maplibregl); };
      js.onerror = () => { clearTimeout(timer); reject(new Error('Map unavailable')); };
      document.head.append(js);
    }).catch(e => { loading = null; throw e; });
    return loading;
  }

  // The street graph is a static file: fetched once per session, kept in memory.
  function roads() {
    if (window.__bananaRoads) return Promise.resolve(window.__bananaRoads);
    if (!roadsLoading) roadsLoading = fetch(roadsUrl, { cache: 'force-cache' })
      .then(r => { if (!r.ok) throw new Error('roads'); return r.json(); })
      .then(raw => {
        const features = [];
        for (const [a, b, c] of raw.e) {
          features.push({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: [raw.n[a], raw.n[b]] } });
        }
        window.__bananaRoads = { type: 'FeatureCollection', features };
        return window.__bananaRoads;
      })
      .catch(e => { roadsLoading = null; throw e; });
    return roadsLoading;
  }

  const W = z => ['interpolate', ['linear'], ['zoom'], 12, z * .45, 14, z * .8, 16, z * 1.5, 18, z * 3.1];
  function localStyle(data) {
    return {
      version: 8,
      sources: { roads: { type: 'geojson', data } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#F0E5D1' } },
        { id: 'road-minor-casing', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 3], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#DFD1B8', 'line-width': W(1.6) } },
        { id: 'road-minor', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 3], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFDF7', 'line-width': W(1.1) } },
        { id: 'road-mid-casing', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 2], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#D8C7AB', 'line-width': W(2.6) } },
        { id: 'road-mid', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 2], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFCF4', 'line-width': W(2) } },
        { id: 'road-major-casing', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#CDB894', 'line-width': W(4.2) } },
        { id: 'road-major', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFF9EC', 'line-width': W(3.4) } }
      ]
    };
  }

  const art = new Image(); art.src = 'assets/track/banana-rider-angles-v1.png';
  const angles = [0, 1, 2, 3, 4, 3, 2, 1];
  const angle = a => ((a % 360 + 540) % 360) - 180;
  function facing(a, b) {
    return Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI;
  }
  function coords(p) {
    return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? [p.lng, p.lat] : null;
  }
  const point = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function geometry(points) { return { type: 'FeatureCollection', features: points.length < 2 ? [] : [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points } }] }; }
  const pinShapes = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    store: '<path d="M4 10h16l-2-6H6l-2 6zm1 0v10h14V10m-10 10v-6h6v6"/>'
  };
  function element(kind, name) {
    const el = document.createElement('div'); el.className = 'banana-live-pin ' + kind;
    el.setAttribute('aria-label', name);
    el.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">' + pinShapes[kind] + '</svg>';
    if (kind === 'home') { const text = document.createElement('span'); text.textContent = name; el.append(text); }
    return el;
  }

  function factory(target, mode, onState) {
    let map, data, dead = false, available = false, started = false, timer, rider, riderCanvas, home, store, location, reported, heading = null, frame, loadedDestination, errorCount = 0;
    const staff = mode === 'staff';
    const state = text => { if (!dead) onState(text); };
    function destroy() { dead = true; cancelAnimationFrame(frame); clearTimeout(timer); if (map) map.remove(); map = null; }
    function fallback() { clearTimeout(timer); available = false; state('unavailable'); }
    function riderPaint(coordinate) {
      const ctx = riderCanvas.getContext('2d');
      const el = rider.getElement();
      el.firstElementChild.style.transform = 'rotate(' + map.getBearing() + 'deg)';
      const yaw = ((angle((heading == null ? map.getBearing() : heading) - map.getBearing()) + 360) % 360) / 45;
      const sector = Math.floor(yaw), weight = yaw - sector;
      const blend = Math.max(0, Math.min(1, (weight - .43) / .14));
      const mix = blend * blend * (3 - 2 * blend);
      ctx.clearRect(0, 0, 144, 144);
      if (heading != null && art.complete && art.naturalWidth === 720) {
        const draw = (i, alpha) => {
          const n = i % 8;
          ctx.save(); ctx.globalAlpha = alpha;
          if (n > 4) { ctx.translate(144, 0); ctx.scale(-1, 1); }
          ctx.drawImage(art, 144 * angles[n], 0, 144, 144, 0, 0, 144, 144); ctx.restore();
        };
        draw(sector, 1 - mix); ctx.globalCompositeOperation = 'lighter'; draw(sector + 1, mix); ctx.globalCompositeOperation = 'source-over';
      } else { ctx.fillStyle = '#FFD21F'; ctx.beginPath(); ctx.arc(72, 123, 14, 0, Math.PI * 2); ctx.fill(); }
      rider.setLngLat(coordinate);
    }
    function dropRider() {
      if (rider) rider.remove(); rider = null; reported = null; location = null; heading = null;
      cancelAnimationFrame(frame);
      if (map && map.getSource('order-connection')) map.getSource('order-connection').setData(geometry([]));
    }
    function render() {
      if (!available || !data || dead) return;
      const dest = coords(data.delivery), shop = coords(data.store);
      if (!dest) { fallback(); return; }
      const pin = (current, coord, kind, name) => {
        if (!coord) { if (current) current.remove(); return null; }
        if (!current) return new maplibregl.Marker({ element: element(kind, name), anchor: 'center' }).setLngLat(coord).addTo(map);
        return current.setLngLat(coord);
      };
      home = pin(home, dest, 'home', data.delivery.precise ? 'مكان التوصيل' : 'منطقة التوصيل تقريبًا');
      store = pin(store, shop, 'store', 'المتجر');
      if (!loadedDestination) { loadedDestination = dest; map.jumpTo({ center: dest, zoom: 14.4, pitch: staff ? 52 : 36, bearing: 0 }); }

      // A fix older than the live window is history, not a live rider: show it dimmed and
      // without a route or ETA so nobody reads a frozen position as current.
      const liveFix = coords(data.position);
      const staleFix = !liveFix && data.lastKnown ? coords(data.lastKnown) : null;
      if (data.finished || (!liveFix && !staleFix)) {
        dropRider(); state(data.finished ? 'finished' : 'waiting'); return;
      }
      if (staleFix) {
        dropRider();
        reported = null;
        if (!rider) {
          const el = document.createElement('div'); el.className = 'banana-live-rider is-stale';
          el.setAttribute('aria-label', 'آخر موقع معروف للكابتن');
          el.innerHTML = '<div><canvas width="144" height="144"></canvas></div><span class="banana-stale-tag">آخر موقع معروف</span>';
          riderCanvas = el.querySelector('canvas');
          rider = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(staleFix).addTo(map);
        } else rider.setLngLat(staleFix);
        const ctx = riderCanvas.getContext('2d');
        ctx.clearRect(0, 0, 144, 144); ctx.globalAlpha = .5;
        if (art.complete && art.naturalWidth === 720) ctx.drawImage(art, 0, 0, 144, 144, 0, 0, 144, 144);
        else { ctx.fillStyle = '#9b8b7a'; ctx.beginPath(); ctx.arc(72, 123, 14, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
        state('stale');
        return;
      }
      if (rider && rider.getElement().classList.contains('is-stale')) { dropRider(); }
      if (rider && rider.getPopup()) rider.getPopup().setText(data.captain?.name || 'الكابتن');
      const old = reported;
      if (old && old[0] === liveFix[0] && old[1] === liveFix[1]) {
        if (map.getSource('order-connection')) map.getSource('order-connection').setData(geometry(data.roadRoute?.coordinates || []));
        state('live');
        return;
      }
      const previousHeading = heading;
      const nextHeading = old ? facing(old, liveFix) : Number.isFinite(data.position.heading) ? data.position.heading : null;
      if (heading == null) heading = nextHeading;
      const first = !rider;
      reported = liveFix;
      if (!rider) {
        const el = document.createElement('div'); el.className = 'banana-live-rider';
        el.setAttribute('aria-label', 'موقع الكابتن');
        el.innerHTML = '<div><canvas width="144" height="144" aria-label="موقع الكابتن"></canvas></div>';
        riderCanvas = el.querySelector('canvas');
        rider = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'viewport' }).setLngLat(liveFix).setPopup(new maplibregl.Popup({ offset: [0, -42], className: 'banana-track-popup' }).setText(data.captain?.name || 'الكابتن')).addTo(map);
      }
      if (map.getSource('order-connection')) map.getSource('order-connection').setData(geometry(data.roadRoute?.coordinates || []));
      if (staff) {
        const hd = nextHeading == null ? facing(liveFix, dest) : nextHeading;
        const at = { center: liveFix, bearing: hd - 9, pitch: 52, zoom: 16.2 };
        if (first) map.jumpTo(at); else map.easeTo({ ...at, duration: 850 });
      } else {
        // Frame the rider and the door together: the customer always sees both, and the
        // view follows the rider in as he gets closer.
        const box = [[Math.min(dest[0], liveFix[0]), Math.min(dest[1], liveFix[1])], [Math.max(dest[0], liveFix[0]), Math.max(dest[1], liveFix[1])]];
        map.fitBounds(box, { padding: { top: 96, bottom: 150, left: 48, right: 48 }, maxZoom: 15.8, duration: first ? 0 : 700 });
      }
      cancelAnimationFrame(frame);
      const from = location || liveFix, start = performance.now(), travelMs = staff ? 850 : 1400;
      function move(now) {
        if (dead || !rider) return;
        const t = Math.min(1, (now - start) / travelMs), smoothed = t * t * (3 - 2 * t);
        if (previousHeading != null && nextHeading != null) heading = previousHeading + angle(nextHeading - previousHeading) * smoothed;
        location = point(from, liveFix, smoothed);
        riderPaint(location);
        state('live');
        if (t < 1) frame = requestAnimationFrame(move);
      }
      move(start);
    }
    async function init() {
      try {
        await mapLibrary(); if (dead) return;
        const dest = coords(data.delivery); if (!dest) { fallback(); return; }
        let base = null;
        try { base = localStyle(await roads()); } catch (_) { base = null; }
        if (dead) return;
        map = new maplibregl.Map({ container: target, style: base || { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#F0E5D1' } }] }, center: dest, zoom: 14.4, pitch: staff ? 52 : 36, attributionControl: false, interactive: staff });
        map.dragRotate.disable(); map.touchZoomRotate.disableRotation();
        timer = setTimeout(fallback, 12000);
        map.on('error', () => { if (++errorCount > 8) fallback(); });
        map.on('load', () => {
          if (dead) return;
          clearTimeout(timer); available = true;
          map.addSource('order-connection', { type: 'geojson', data: geometry([]) });
          map.addLayer({ id: 'order-shadow', type: 'line', source: 'order-connection', layout: { 'line-cap': 'round' }, paint: { 'line-width': 13, 'line-blur': 5, 'line-opacity': .35, 'line-color': '#4A1C00', 'line-translate': [2, 3] } });
          map.addLayer({ id: 'order-path', type: 'line', source: 'order-connection', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 6, 'line-color': '#FFCB0B', ...(staff ? { 'line-dasharray': [1, 2] } : {}) } });
          render();
        });
      } catch (_) { fallback(); }
    }
    return { update(value) { data = value; if (!started) { started = true; init(); } else render(); }, destroy };
  }

  async function mapLibrary() {
    const renderer = await library();
    return renderer;
  }

  async function pick(target, zone, existing, choose) {
    const [lib_, base] = await Promise.all([mapLibrary(), roads().catch(() => null)]);
    const initial = existing || await fetch('/api/delivery-map-center?zone=' + encodeURIComponent(zone)).then(r => r.json()).then(coords);
    if (!target.isConnected) return null;
    const map = new maplibregl.Map({ container: target, style: base ? localStyle(base) : { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#F0E5D1' } }] }, center: initial, zoom: 15.5, attributionControl: false });
    map.dragRotate.disable(); map.touchZoomRotate.disableRotation();
    map.on('load', () => { if (target.isConnected) choose(map.getCenter()); });
    map.on('moveend', () => { if (map.isStyleLoaded() && target.isConnected) choose(map.getCenter()); });
    if (existing) choose(map.getCenter());
    return map;
  }
  window.BananaLiveMap = { create: factory, pick };
})();
