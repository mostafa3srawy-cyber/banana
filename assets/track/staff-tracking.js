(function () {
  let dialog, timer, controller, active = '', serial = 0, locked = false;
  // The map surface keeps its own gestures: a pinch with one finger drifting down must
  // never turn into a page refresh on the phone.
  function lockMap(el) {
    if (!el || locked) return;
    locked = true;
    const block = e => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchmove', block, { passive: false });
    el.addEventListener('touchstart', e => { if (e.touches && e.touches.length > 1) block(e); }, { passive: false });
    try { if (window.BananaShell && BananaShell.setPullToRefresh) BananaShell.setPullToRefresh(false); } catch (_) {}
    document.documentElement.style.overscrollBehavior = 'none';
  }
  function end() {
    active = ''; serial++; clearInterval(timer);
    document.documentElement.style.overscrollBehavior = '';
    if (controller) controller.destroy(); controller = null;
  }
  function open(id) {
    if (!window.OPS || !OPS.token()) return;
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.className = 'banana-staff-track';
      dialog.innerHTML = '<div class="banana-track-head"><span>متابعة التوصيل · <bdi></bdi></span><button type="button" aria-label="إغلاق">إغلاق</button></div><div class="banana-track-stage"><div class="banana-track-canvas"></div></div><div class="banana-track-info" aria-live="polite"></div>';
      dialog.querySelector('button').addEventListener('click', () => dialog.close());
      lockMap(dialog.querySelector('.banana-track-stage'));
      dialog.addEventListener('close', end);
      document.body.append(dialog);
    }
    end(); active = id;
    const seq = serial, info = dialog.querySelector('.banana-track-info');
    dialog.querySelector('bdi').textContent = id;
    info.textContent = 'بنحمّل بيانات التوصيل…';
    if (!dialog.open) dialog.showModal();
    let data, mapState = '', busy = false;
    function text() {
      if (!data) return;
      const status = {ON_THE_WAY:'في الطريق', OUT_FOR_DELIVERY:'في الطريق', PENDING:'طلب جديد', ACCEPTED:'قيد التجهيز', PREPARING:'قيد التجهيز', READY:'جاهز للكابتن', DELIVERED:'تم التسليم', CANCELLED:'تم الإلغاء'};
      let line = status[data.status] || 'حالة الطلب';
      if (data.captain) line += ' · الكابتن ' + data.captain.name;
      if (data.etaMinutes != null) line += ' · وصول متوقع ' + data.etaMinutes + ' دقيقة (' + data.distanceKm + ' كم)';
      if (!data.finished) {
        if (!data.gpsAvailable) line += ' · مشاركة موقع الكابتن مش متاحة للطلب ده';
        else if (data.lastKnown && !data.live) line += ' · آخر إشارة قبل ' + Math.max(1, Math.round((data.positionAgeSeconds || 0) / 60)) + ' دقيقة';
        else if (!data.position) line += ' · مستنيين أول إشارة من الكابتن';
      }
      if (mapState === 'unavailable') line += ' · الخريطة مش متاحة';
      const stages = (data.timeline && Array.isArray(data.timeline.stages)) ? data.timeline.stages : [];
      const chips = stages.map(st => '<span class="banana-staff-stage ' + st.state + '">' + OPS.esc(st.label) + '</span>').join('');
      info.innerHTML = (chips ? '<div class="banana-staff-stages">' + chips + '</div>' : '') + '<div>' + OPS.esc(line) + '</div>';
    }
    controller = BananaLiveMap.create(dialog.querySelector('.banana-track-canvas'), 'staff', v => { mapState = v; text(); });
    async function poll() {
      if (active !== id || busy) return;
      busy = true;
      try {
        const token = OPS.token(); if (!token) { dialog.close(); return; }
        const r = await fetch('/api/ops/orders/'+encodeURIComponent(id)+'/tracking',{cache:'no-store',headers:{Authorization:'Bearer '+token}});
        if (seq !== serial) return;
        if (!r.ok) {
          if ([401,403,404].includes(r.status)) { controller.destroy(); clearInterval(timer); }
          info.textContent = r.status < 500 ? 'مش مسموح نعرض تتبع الطلب ده.' : 'التحديث مش متاح دلوقتي. بنحاول تاني.'; return;
        }
        const got = await r.json(); if (seq !== serial) return;
        data = got; controller.update(data); text();
        if (data.finished) clearInterval(timer);
      } catch (_) { if (seq === serial) info.textContent = 'الاتصال انقطع. بنحاول نحدّث حالة التوصيل.'; }
      finally { busy = false; }
    }
    timer = setInterval(poll,10000); poll();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-track-order]');
    if (b) open(b.dataset.trackOrder);
  });
})();
